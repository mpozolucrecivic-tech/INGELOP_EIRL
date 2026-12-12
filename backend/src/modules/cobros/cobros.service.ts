import { EstadoCobro, EstadoGarantia, Prisma, TipoCobro, TipoGarantia, type Cobro } from '../../generated/prisma/client';
import { ZodError } from 'zod';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { porcentaje, round2, toNumber } from '../../utils/helpers';
import { hoyEnLima } from '../notificaciones/notificaciones.service';
import { parametro, parametros } from '../parametros/parametros.service';
import type {
  ActualizarCartaInput,
  ActualizarCobroInput,
  CalcularCobroInput,
  CrearCartaInput,
  CrearCobroInput,
  ListarCartasQuery,
  ListarCobrosQuery,
  RenovarCartaInput,
} from './cobros.schema';

const DIA_MS = 86_400_000;
const proyectoResumido = { select: { id: true, nombre: true, cliente: { select: { nombre: true } } } } as const;

/** Mismo formato 422 que el middleware validate, para que el formulario lo muestre en el campo */
const invalido = (campo: string, message: string) => new ZodError([{ code: 'custom', path: ['body', campo], message }]);

// ---------- Cobros ----------

type DatosCobro = Pick<Cobro, 'monto' | 'detraccion' | 'penalidad' | 'amortizacion' | 'estado' | 'comprobante' | 'fechaEmision' | 'fechaCobro'>;
type Tx = Prisma.TransactionClient;
type Importes = { monto: number; detraccion: number; penalidad: number; amortizacion: number };

const incluirCobro = {
  entregable: { select: { id: true, nombre: true, estado: true, estadoEntidad: true, fechaConformidad: true } },
  cartaAdelanto: { select: { id: true, numero: true } },
} as const;

/** Lo que llega a la cuenta de la empresa: sin detracción, penalidad ni adelanto amortizado */
const netoDe = (c: Importes) => round2(c.monto - c.detraccion - c.penalidad - c.amortizacion);

/** Coherencia del cobro completo (al crear, o el registro ya combinado con los cambios al editar) */
function validarCobro(c: Importes & { tipo: TipoCobro; estado: EstadoCobro; comprobante?: string | null; fechaEmision?: Date | null; fechaCobro?: Date | null }) {
  if (c.tipo === TipoCobro.ADELANTO && c.amortizacion > 0) throw invalido('amortizacion', 'Un adelanto no se amortiza a sí mismo: descuéntalo en los pagos siguientes');
  if (netoDe(c) < 0) throw invalido('detraccion', 'La detracción, la penalidad y la amortización no pueden superar el monto');
  if (c.estado === EstadoCobro.FACTURADO || c.estado === EstadoCobro.COBRADO) {
    if (!c.comprobante) throw invalido('comprobante', 'Indica el comprobante emitido (serie y número)');
    if (!c.fechaEmision) throw invalido('fechaEmision', 'Indica la fecha de emisión del comprobante');
  }
  if (c.estado === EstadoCobro.COBRADO) {
    if (!c.fechaCobro) throw invalido('fechaCobro', 'Indica la fecha en que se recibió el pago');
    if (c.fechaEmision && c.fechaCobro < c.fechaEmision) throw invalido('fechaCobro', 'El pago no puede ser anterior a la emisión del comprobante');
  }
}

/**
 * El entregable enlazado es del mismo proyecto y no tiene otro cobro, y lo amortizado nunca supera lo adelantado.
 * `c` es el cobro completo, ya combinado con los cambios.
 */
async function validarRelaciones(tx: Tx, proyectoId: number, c: { id?: number; tipo: TipoCobro; estado: EstadoCobro; monto: number; amortizacion: number; entregableId?: number | null }) {
  if (c.entregableId) {
    const e = await tx.entregable.findUnique({ where: { id: c.entregableId }, select: { proyectoId: true, cobro: { select: { id: true } } } });
    if (e?.proyectoId !== proyectoId) throw invalido('entregableId', 'El entregable no pertenece a este proyecto');
    if (e.cobro && e.cobro.id !== c.id) throw invalido('entregableId', 'Ese entregable ya tiene su cobro');
  }
  const otros = await adelantoDe(tx, proyectoId, c.id);
  const activo = c.estado !== EstadoCobro.ANULADO;
  const adelantado = round2(otros.adelanto + (activo && c.tipo === TipoCobro.ADELANTO ? c.monto : 0));
  const amortizado = round2(otros.amortizado + (activo ? c.amortizacion : 0));
  if (amortizado > adelantado) {
    throw c.amortizacion > 0
      ? invalido('amortizacion', `Supera lo que falta amortizar del adelanto (S/ ${round2(adelantado - otros.amortizado).toFixed(2)})`)
      : invalido('monto', `Ya se amortizaron S/ ${amortizado.toFixed(2)} de este adelanto: corrige primero esos pagos`);
  }
}

/** Los cobros de un proyecto se guardan de uno en uno: el saldo del adelanto se valida sin carreras */
async function conProyectoBloqueado<T>(proyectoId: number, fn: (tx: Tx) => Promise<T>) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Proyecto" WHERE "id" = ${proyectoId} FOR UPDATE`;
    return fn(tx);
  });
}

/** Adelanto pactado y lo ya amortizado en los cobros no anulados del proyecto (sin contar `excepto`) */
async function adelantoDe(tx: Tx, proyectoId: number, excepto?: number) {
  const cobros = await tx.cobro.findMany({
    where: { proyectoId, estado: { not: EstadoCobro.ANULADO }, ...(excepto && { id: { not: excepto } }) },
    select: { tipo: true, estado: true, monto: true, amortizacion: true },
  });
  const suma = (f: (c: (typeof cobros)[number]) => number) => round2(cobros.reduce((s, c) => s + f(c), 0));
  return {
    adelanto: suma((c) => (c.tipo === TipoCobro.ADELANTO ? toNumber(c.monto) : 0)),
    amortizado: suma((c) => toNumber(c.amortizacion)),
    pagos: suma((c) => (c.tipo === TipoCobro.ADELANTO ? 0 : toNumber(c.monto))),
    programado: suma((c) => toNumber(c.monto) - toNumber(c.amortizacion)),
    // Pagos que todavía pueden llevarse su parte del adelanto
    porAmortizar: cobros.filter((c) => c.tipo !== TipoCobro.ADELANTO && c.estado === EstadoCobro.PROGRAMADO && toNumber(c.amortizacion) === 0).length,
  };
}

/**
 * Sugerencias para el formulario de cobro, con los parámetros vigentes (el navegador solo las muestra):
 * - detracción: porcentaje del comprobante, redondeada sin decimales;
 * - amortización proporcional del adelanto: adelanto × monto / contrato, hasta agotar el saldo.
 *   Si los cobros ya suman el contrato con el adelanto incluido (así salen de una cotización, cuyos
 *   hitos suman 100 %), no se sugiere nada: descontarlo otra vez cobraría de menos.
 */
export async function calcular(proyectoId: number, d: CalcularCobroInput) {
  const proyecto = await prisma.proyecto.findUnique({ where: { id: proyectoId }, select: { montoContrato: true } });
  if (!proyecto) throw AppError.notFound('Proyecto no encontrado');
  const { detraccion_pct: detraccionPct, amortizacion_adelanto_modo: modo } = await parametros('detraccion_pct', 'amortizacion_adelanto_modo');
  const contrato = toNumber(proyecto.montoContrato);
  const { adelanto, amortizado, pagos, programado, porAmortizar } = await adelantoDe(prisma, proyectoId, d.cobroId);
  const saldoAdelanto = round2(adelanto - amortizado);

  const detraccion = Math.round((d.monto * detraccionPct) / 100);
  let amortizacion = 0;
  let motivo: 'SIN_ADELANTO' | 'YA_INCLUIDO' | 'PROPORCIONAL' = 'SIN_ADELANTO';
  if (d.tipo !== TipoCobro.ADELANTO && saldoAdelanto > 0 && contrato > 0) {
    if (amortizado === 0 && Math.abs(programado + d.monto - contrato) < 1) motivo = 'YA_INCLUIDO';
    else if (modo === 1) {
      motivo = 'PROPORCIONAL';
      // El último pago del contrato (no queda otro por amortizar) se lleva todo el saldo
      const ultimo = porAmortizar === 0 && pagos + d.monto >= contrato - 1;
      const parte = ultimo ? saldoAdelanto : Math.min(saldoAdelanto, round2((adelanto * d.monto) / contrato));
      amortizacion = Math.max(0, Math.min(parte, round2(d.monto - detraccion - d.penalidad))); // el neto nunca queda negativo
    }
  }
  return {
    detraccionPct,
    sugerido: { detraccion, amortizacion, motivo },
    adelanto,
    saldoAdelanto,
    neto: netoDe(d),
  };
}

/** Montos como número y lo que llega a la cuenta de la empresa (sin detracción, penalidad ni amortización) */
function formatear<T extends DatosCobro>(c: T, hoy = hoyEnLima()) {
  const monto = toNumber(c.monto);
  const detraccion = toNumber(c.detraccion);
  const penalidad = toNumber(c.penalidad);
  const amortizacion = toNumber(c.amortizacion);
  return {
    ...c,
    monto,
    detraccion,
    penalidad,
    amortizacion,
    neto: netoDe({ monto, detraccion, penalidad, amortizacion }),
    // Facturado y aún sin cobrar: días desde la emisión
    diasPorCobrar: c.estado === EstadoCobro.FACTURADO && c.fechaEmision ? Math.max(0, Math.floor((hoy.getTime() - c.fechaEmision.getTime()) / DIA_MS)) : null,
  };
}

function resumir(cobros: (ReturnType<typeof formatear> & { tipo: TipoCobro })[], montoContrato: number) {
  const suma = (lista: typeof cobros, campo: 'detraccion' | 'penalidad' | 'amortizacion' | 'neto') => round2(lista.reduce((s, c) => s + c[campo], 0));
  // Frente al contrato, lo amortizado ya se contó en el adelanto
  const importe = (lista: typeof cobros) => round2(lista.reduce((s, c) => s + c.monto - c.amortizacion, 0));
  const activos = cobros.filter((c) => c.estado !== EstadoCobro.ANULADO);
  const facturados = activos.filter((c) => c.estado !== EstadoCobro.PROGRAMADO);
  const cobrados = activos.filter((c) => c.estado === EstadoCobro.COBRADO);
  const programado = importe(activos);
  const facturado = importe(facturados);
  const cobrado = importe(cobrados);
  const adelantos = importe(activos.filter((c) => c.tipo === TipoCobro.ADELANTO));
  const amortizado = suma(activos, 'amortizacion');
  return {
    montoContrato,
    programado,
    facturado,
    cobrado,
    porCobrar: round2(facturado - cobrado), // comprobantes emitidos que aún no se pagan
    porFacturar: round2(Math.max(0, montoContrato - facturado)),
    sinProgramar: round2(montoContrato - programado), // negativo: lo pactado supera el contrato (¿adicionales?)
    netoRecibido: suma(cobrados, 'neto'),
    detracciones: suma(cobrados, 'detraccion'),
    penalidades: suma(cobrados, 'penalidad'),
    adelantos,
    amortizado,
    saldoAdelanto: round2(adelantos - amortizado),
    porcentajeCobrado: porcentaje(cobrado, montoContrato),
  };
}

export async function listarPorProyecto(proyectoId: number) {
  const proyecto = await prisma.proyecto.findUnique({ where: { id: proyectoId }, select: { montoContrato: true } });
  if (!proyecto) throw AppError.notFound('Proyecto no encontrado');
  const hoy = hoyEnLima();
  const cobros = (
    await prisma.cobro.findMany({ where: { proyectoId }, include: incluirCobro, orderBy: [{ fechaProgramada: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }] })
  ).map((c) => formatear(c, hoy));
  return { resumen: resumir(cobros, toNumber(proyecto.montoContrato)), cobros };
}

export async function crear(proyectoId: number, data: CrearCobroInput) {
  const datos = { ...data, fechaCobro: data.estado === EstadoCobro.COBRADO ? data.fechaCobro : null };
  validarCobro(datos);
  return conProyectoBloqueado(proyectoId, async (tx) => {
    await validarRelaciones(tx, proyectoId, datos);
    return formatear(await tx.cobro.create({ data: { ...datos, proyectoId }, include: incluirCobro }));
  });
}

export async function actualizar(id: number, data: ActualizarCobroInput) {
  const previo = await prisma.cobro.findUnique({ where: { id }, select: { proyectoId: true } });
  if (!previo) throw AppError.notFound('Cobro no encontrado');
  return conProyectoBloqueado(previo.proyectoId, (tx) => actualizarEn(tx, id, data));
}

async function actualizarEn(tx: Tx, id: number, data: ActualizarCobroInput) {
  const actual = await tx.cobro.findUniqueOrThrow({ where: { id }, include: { cartaAdelanto: { select: { numero: true } } } });
  const estado = data.estado ?? actual.estado;
  const combinado = {
    id,
    tipo: data.tipo ?? actual.tipo,
    entregableId: data.entregableId === undefined ? actual.entregableId : data.entregableId,
    amortizacion: data.amortizacion ?? toNumber(actual.amortizacion),
    monto: data.monto ?? toNumber(actual.monto),
    detraccion: data.detraccion ?? toNumber(actual.detraccion),
    penalidad: data.penalidad ?? toNumber(actual.penalidad),
    estado,
    comprobante: data.comprobante === undefined ? actual.comprobante : data.comprobante,
    fechaEmision: data.fechaEmision === undefined ? actual.fechaEmision : data.fechaEmision,
    // La fecha de pago solo tiene sentido si está cobrado: al volver atrás se borra
    fechaCobro: estado !== EstadoCobro.COBRADO ? null : data.fechaCobro === undefined ? actual.fechaCobro : data.fechaCobro,
  };
  validarCobro(combinado);
  if (actual.cartaAdelanto && combinado.tipo !== TipoCobro.ADELANTO) throw invalido('tipo', `La carta fianza N.° ${actual.cartaAdelanto.numero} garantiza este adelanto: desenlázala primero`);
  await validarRelaciones(tx, actual.proyectoId, combinado);
  return formatear(await tx.cobro.update({ where: { id }, data: { ...data, fechaCobro: combinado.fechaCobro }, include: incluirCobro }));
}

export async function eliminar(id: number) {
  const actual = await prisma.cobro.findUnique({ where: { id }, select: { proyectoId: true, tipo: true } });
  if (!actual) throw AppError.notFound('Cobro no encontrado');
  await conProyectoBloqueado(actual.proyectoId, async (tx) => {
    if (actual.tipo === TipoCobro.ADELANTO) {
      const otros = await adelantoDe(tx, actual.proyectoId, id);
      if (otros.amortizado > otros.adelanto) throw AppError.conflict('Este adelanto ya se amortizó en otros pagos: quita primero esa amortización');
    }
    await tx.cobro.delete({ where: { id } });
  });
}

/** Vista de toda la empresa: cobros (por defecto los pendientes) y totales */
export async function listarTodos({ estado, proyectoId }: ListarCobrosQuery) {
  const where: Prisma.CobroWhereInput = {
    ...(proyectoId && { proyectoId }),
    ...(estado === 'PENDIENTES' ? { estado: { in: [EstadoCobro.PROGRAMADO, EstadoCobro.FACTURADO] } } : estado && { estado }),
  };
  const hoy = hoyEnLima();
  const inicioAnio = new Date(Date.UTC(hoy.getUTCFullYear(), 0, 1));
  const [cobros, cobradosAnio, pendientes, diasSinCobrar] = await Promise.all([
    prisma.cobro.findMany({
      where,
      orderBy: [{ fechaProgramada: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }],
      include: { ...incluirCobro, proyecto: proyectoResumido },
    }),
    prisma.cobro.findMany({ where: { estado: EstadoCobro.COBRADO, fechaCobro: { gte: inicioAnio, lt: new Date(Date.UTC(hoy.getUTCFullYear() + 1, 0, 1)) } }, select: { monto: true, detraccion: true, penalidad: true, amortizacion: true } }),
    prisma.cobro.findMany({ where: { estado: { in: [EstadoCobro.PROGRAMADO, EstadoCobro.FACTURADO] } }, select: { monto: true, amortizacion: true, estado: true, fechaEmision: true } }),
    parametro('factura_sin_cobrar_dias'),
  ]);
  const importe = (lista: { monto: Prisma.Decimal; amortizacion: Prisma.Decimal }[]) => round2(lista.reduce((s, c) => s + toNumber(c.monto) - toNumber(c.amortizacion), 0));
  const facturadoPendiente = pendientes.filter((c) => c.estado === EstadoCobro.FACTURADO);
  return {
    resumen: {
      porCobrar: importe(facturadoPendiente),
      // Facturas atrasadas: los días salen del parámetro factura_sin_cobrar_dias
      diasSinCobrar,
      facturasAtrasadas: facturadoPendiente.filter((c) => c.fechaEmision && hoy.getTime() - c.fechaEmision.getTime() > diasSinCobrar * DIA_MS).length,
      programadoSinFacturar: importe(pendientes.filter((c) => c.estado === EstadoCobro.PROGRAMADO)),
      cobradoAnio: importe(cobradosAnio),
      netoRecibidoAnio: round2(importe(cobradosAnio) - cobradosAnio.reduce((s, c) => s + toNumber(c.detraccion) + toNumber(c.penalidad), 0)),
      detraccionesAnio: round2(cobradosAnio.reduce((s, c) => s + toNumber(c.detraccion), 0)),
    },
    cobros: cobros.map((c) => formatear(c, hoy)),
  };
}

// ---------- Cartas fianza ----------

function formatearCarta<T extends { monto: Prisma.Decimal; estado: EstadoGarantia; fechaVencimiento: Date; cobroAdelanto: { id: number; concepto: string; monto: Prisma.Decimal } | null }>(c: T, hoy = hoyEnLima()) {
  return {
    ...c,
    monto: toNumber(c.monto),
    ...(c.cobroAdelanto && { cobroAdelanto: { ...c.cobroAdelanto, monto: toNumber(c.cobroAdelanto.monto) } }),
    // Solo para las vigentes: negativo = ya venció
    diasParaVencer: c.estado === EstadoGarantia.VIGENTE ? Math.round((c.fechaVencimiento.getTime() - hoy.getTime()) / DIA_MS) : null,
  };
}

const incluirCarta = {
  renovadaDe: { select: { id: true, numero: true } },
  renovadaPor: { select: { id: true, numero: true } },
  cobroAdelanto: { select: { id: true, concepto: true, monto: true } },
} as const;

/** El adelanto garantizado es un cobro ADELANTO del mismo proyecto, y solo en una carta de tipo ADELANTO */
async function validarAdelanto(proyectoId: number, tipo: TipoGarantia, cobroAdelantoId: number | null | undefined, cartaId?: number) {
  if (!cobroAdelantoId) return;
  if (tipo !== TipoGarantia.ADELANTO) throw invalido('cobroAdelantoId', 'Solo una carta de tipo Adelanto garantiza un adelanto');
  const cobro = await prisma.cobro.findUnique({ where: { id: cobroAdelantoId }, select: { proyectoId: true, tipo: true, cartaAdelanto: { select: { id: true, numero: true } } } });
  if (cobro?.proyectoId !== proyectoId || cobro.tipo !== TipoCobro.ADELANTO) throw invalido('cobroAdelantoId', 'Elige un adelanto de este proyecto');
  if (cobro.cartaAdelanto && cobro.cartaAdelanto.id !== cartaId) throw invalido('cobroAdelantoId', `Ya lo garantiza la carta N.° ${cobro.cartaAdelanto.numero}`);
}

/** Monto habitual de la garantía: porcentaje del contrato (parámetro) o el adelanto que falta garantizar */
export async function sugerirCarta(proyectoId: number, tipo: TipoGarantia) {
  const proyecto = await prisma.proyecto.findUnique({ where: { id: proyectoId }, select: { montoContrato: true } });
  if (!proyecto) throw AppError.notFound('Proyecto no encontrado');
  if (tipo === TipoGarantia.FIEL_CUMPLIMIENTO) {
    const pct = await parametro('fianza_fiel_cumplimiento_pct');
    return { tipo, monto: round2((toNumber(proyecto.montoContrato) * pct) / 100), porcentaje: pct, cobroAdelantoId: null };
  }
  if (tipo === TipoGarantia.ADELANTO) {
    const adelanto = await prisma.cobro.findFirst({
      where: { proyectoId, tipo: TipoCobro.ADELANTO, estado: { not: EstadoCobro.ANULADO }, cartaAdelanto: null },
      orderBy: { id: 'asc' },
      select: { id: true, monto: true },
    });
    if (adelanto) return { tipo, monto: toNumber(adelanto.monto), porcentaje: null, cobroAdelantoId: adelanto.id };
  }
  return { tipo, monto: null, porcentaje: null, cobroAdelantoId: null };
}

export async function listarCartasPorProyecto(proyectoId: number) {
  const hoy = hoyEnLima();
  const cartas = await prisma.cartaFianza.findMany({ where: { proyectoId }, orderBy: [{ fechaVencimiento: 'desc' }, { id: 'desc' }], include: incluirCarta });
  return cartas.map((c) => formatearCarta(c, hoy));
}

export async function listarCartas({ estado, proyectoId }: ListarCartasQuery) {
  const hoy = hoyEnLima();
  const cartas = await prisma.cartaFianza.findMany({
    where: { ...(estado && { estado }), ...(proyectoId && { proyectoId }) },
    orderBy: [{ fechaVencimiento: 'asc' }, { id: 'asc' }],
    include: { ...incluirCarta, proyecto: proyectoResumido },
  });
  return cartas.map((c) => formatearCarta(c, hoy));
}

export async function crearCarta(proyectoId: number, data: CrearCartaInput) {
  await validarAdelanto(proyectoId, data.tipo, data.cobroAdelantoId);
  return formatearCarta(await prisma.cartaFianza.create({ data: { ...data, proyectoId }, include: incluirCarta }));
}

export async function actualizarCarta(id: number, data: ActualizarCartaInput) {
  const actual = await prisma.cartaFianza.findUnique({ where: { id } });
  if (!actual) throw AppError.notFound('Carta fianza no encontrada');
  if (actual.estado === EstadoGarantia.RENOVADA && data.estado) {
    throw AppError.conflict('Esta carta ya fue reemplazada por su renovación; cambia el estado de la carta nueva');
  }
  const emision = data.fechaEmision ?? actual.fechaEmision;
  const vencimiento = data.fechaVencimiento ?? actual.fechaVencimiento;
  if (vencimiento <= emision) throw invalido('fechaVencimiento', 'El vencimiento debe ser posterior a la emisión');
  await validarAdelanto(actual.proyectoId, data.tipo ?? actual.tipo, data.cobroAdelantoId === undefined ? actual.cobroAdelantoId : data.cobroAdelantoId, id);
  return formatearCarta(await prisma.cartaFianza.update({ where: { id }, data, include: incluirCarta }));
}

/** La carta vigente pasa a RENOVADA y se crea la nueva, enlazada a la anterior */
export async function renovarCarta(id: number, data: RenovarCartaInput) {
  const actual = await prisma.cartaFianza.findUnique({ where: { id } });
  if (!actual) throw AppError.notFound('Carta fianza no encontrada');
  if (actual.estado !== EstadoGarantia.VIGENTE) throw AppError.conflict('Solo se renueva una carta vigente');
  const nueva = await prisma.$transaction(async (tx) => {
    // Atómico: si dos personas renuevan a la vez, solo una lo logra
    const { count } = await tx.cartaFianza.updateMany({ where: { id, estado: EstadoGarantia.VIGENTE }, data: { estado: EstadoGarantia.RENOVADA, cobroAdelantoId: null } });
    if (count === 0) throw AppError.conflict('Solo se renueva una carta vigente');
    return tx.cartaFianza.create({
      data: {
        proyectoId: actual.proyectoId,
        tipo: actual.tipo,
        numero: data.numero,
        entidadFinanciera: data.entidadFinanciera ?? actual.entidadFinanciera,
        monto: data.monto ?? actual.monto,
        fechaEmision: data.fechaEmision,
        fechaVencimiento: data.fechaVencimiento,
        observacion: data.observacion,
        renovadaDeId: id,
        cobroAdelantoId: actual.cobroAdelantoId, // la garantía del adelanto sigue en la carta nueva
      },
      include: incluirCarta,
    });
  });
  return formatearCarta(nueva);
}

/** Si era una renovación (registrada por error), la carta anterior recupera su lugar: mismo estado y mismo adelanto garantizado */
export async function eliminarCarta(id: number) {
  await prisma.$transaction(async (tx) => {
    const carta = await tx.cartaFianza.delete({ where: { id }, include: { renovadaPor: { select: { numero: true } }, renovadaDe: { select: { tipo: true } } } }); // inexistente -> P2025 -> 404
    // Al lanzar dentro de la transacción, el borrado se deshace
    if (carta.renovadaPor) throw AppError.conflict(`La carta N.° ${carta.renovadaPor.numero} la renueva: elimina primero esa`);
    if (carta.renovadaDeId) {
      await tx.cartaFianza.updateMany({
        where: { id: carta.renovadaDeId, estado: EstadoGarantia.RENOVADA },
        data: { estado: carta.estado, cobroAdelantoId: carta.renovadaDe?.tipo === TipoGarantia.ADELANTO ? carta.cobroAdelantoId : null },
      });
    }
  });
}
