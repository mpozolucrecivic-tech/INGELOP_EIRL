import { EstadoCotizacion, EstadoMensaje, EstadoOportunidad, EstadoProyecto, Prisma, Rol, TipoCliente, TipoCobro, TipoServicio } from '../../generated/prisma/client';
import { ZodError } from 'zod';
import { prisma } from '../../config/prisma';
import { storage, toStorageKey } from '../../config/storage';
import { AppError } from '../../utils/AppError';
import { round2, toNumber } from '../../utils/helpers';
import { calcularTotales } from '../../utils/totales';
import { verificarFirmaArchivo } from '../../utils/firmaArchivo';
import { hoyEnLima } from '../notificaciones/notificaciones.service';
import { parametros } from '../parametros/parametros.service';
import { verificarRnp } from '../empresa/empresa.service';
import type {
  ActualizarCotizacionInput,
  CalcularInput,
  CambiarEstadoInput,
  ConvertirInput,
  CrearCotizacionInput,
  EnviarInput,
  GuardarVersionInput,
  ListarCotizacionesQuery,
} from './cotizaciones.schema';
import type { CotizarOportunidadInput } from '../oportunidades/oportunidades.schema';

const DIA_MS = 86_400_000;
const sumarDias = (d: Date, dias: number) => new Date(d.getTime() + dias * DIA_MS);
/** Mismo formato 422 que el middleware validate, para que el formulario lo muestre en el campo */
const invalido = (campo: string, message: string) => new ZodError([{ code: 'custom', path: ['body', campo], message }]);

/** Estados en los que ya no se edita ni se envía nada */
const FINALES: EstadoCotizacion[] = [EstadoCotizacion.GANADA, EstadoCotizacion.PERDIDA, EstadoCotizacion.DESIERTA];
/** Con una versión enviada y a la espera del cliente */
const EN_CURSO: EstadoCotizacion[] = [EstadoCotizacion.ENVIADA, EstadoCotizacion.EN_EVALUACION];

// ---------- Formato ----------

/** Monto de cada hito. Si suman 100 %, el último absorbe el redondeo para que den exactamente el total */
function montosDeHitos(total: number, porcentajes: number[]) {
  const completos = Math.abs(porcentajes.reduce((s, p) => s + p, 0) - 100) < 0.001;
  let acumulado = 0;
  return porcentajes.map((p, i) => {
    const monto = completos && i === porcentajes.length - 1 ? round2(total - acumulado) : round2((total * p) / 100);
    acumulado = round2(acumulado + monto);
    return monto;
  });
}

const incluirVersion = {
  partidas: { orderBy: { orden: 'asc' } },
  hitos: { orderBy: { orden: 'asc' } },
  creadoPor: { select: { id: true, nombre: true } },
} as const satisfies Prisma.CotizacionVersionInclude;

type VersionCompleta = Prisma.CotizacionVersionGetPayload<{ include: typeof incluirVersion }>;

/** Montos como número, partidas con su parcial, hitos con su monto y los totales de la versión */
export function formatearVersion(v: VersionCompleta) {
  const partidas = v.partidas.map((p) => ({
    ...p,
    cantidad: toNumber(p.cantidad),
    precioUnitario: toNumber(p.precioUnitario),
    parcial: round2(toNumber(p.cantidad) * toNumber(p.precioUnitario)),
  }));
  const totales = calcularTotales(
    partidas.reduce((s, p) => s + p.parcial, 0),
    toNumber(v.gastosGeneralesPct),
    toNumber(v.utilidadPct),
    toNumber(v.igvPct),
  );
  const indicePartida = new Map(partidas.map((p, i) => [p.id, i]));
  const montos = montosDeHitos(totales.total, v.hitos.map((h) => toNumber(h.porcentaje)));
  const hitos = v.hitos.map((h, i) => ({
    ...h,
    porcentaje: toNumber(h.porcentaje),
    partidaIndice: h.partidaId != null ? (indicePartida.get(h.partidaId) ?? null) : null,
    monto: montos[i]!,
  }));
  return {
    ...v,
    gastosGeneralesPct: toNumber(v.gastosGeneralesPct),
    utilidadPct: toNumber(v.utilidadPct),
    igvPct: toNumber(v.igvPct),
    enviada: v.enviadaEn !== null,
    partidas,
    hitos,
    sumaHitos: round2(hitos.reduce((s, h) => s + h.porcentaje, 0)),
    totales,
  };
}

/** Totales de una versión sin guardarla: los montos se calculan siempre aquí, no en el navegador */
export function calcular(d: CalcularInput) {
  const parciales = d.partidas.map((p) => round2(p.cantidad * p.precioUnitario));
  const totales = calcularTotales(parciales.reduce((s, p) => s + p, 0), d.gastosGeneralesPct, d.utilidadPct, d.igvPct);
  return {
    parciales,
    totales,
    montosHitos: montosDeHitos(totales.total, d.hitos.map((h) => h.porcentaje)),
    sumaHitos: round2(d.hitos.reduce((s, h) => s + h.porcentaje, 0)),
  };
}

/** Fecha en que vence la última versión enviada (y días que faltan; negativo = venció) */
function vigencia(c: { estado: EstadoCotizacion; fechaEnvio: Date | null; validezDias: number }, hoy = hoyEnLima()) {
  if (!c.fechaEnvio) return { venceEl: null, diasParaVencer: null };
  const venceEl = sumarDias(c.fechaEnvio, c.validezDias);
  return { venceEl, diasParaVencer: EN_CURSO.includes(c.estado) ? Math.round((venceEl.getTime() - hoy.getTime()) / DIA_MS) : null };
}

// ---------- Consultas ----------

export async function listar({ estado, clienteId, q }: ListarCotizacionesQuery) {
  const where: Prisma.CotizacionWhereInput = {
    ...(estado === 'ABIERTAS' ? { estado: { in: [EstadoCotizacion.BORRADOR, ...EN_CURSO] } } : estado && { estado }),
    ...(clienteId && { clienteId }),
    ...(q && {
      OR: [
        { codigo: { contains: q, mode: 'insensitive' } },
        { objeto: { contains: q, mode: 'insensitive' } },
        { cliente: { nombre: { contains: q, mode: 'insensitive' } } },
      ],
    }),
  };
  const hoy = hoyEnLima();
  const filas = await prisma.cotizacion.findMany({
    where,
    orderBy: [{ actualizadoEn: 'desc' }, { id: 'desc' }],
    include: {
      cliente: { select: { id: true, nombre: true, tipo: true } },
      responsable: { select: { id: true, nombre: true } },
      proyecto: { select: { id: true, nombre: true } },
      versiones: { orderBy: { numero: 'desc' }, take: 2, include: incluirVersion },
    },
  });
  return filas.map(({ versiones, ...c }) => {
    // Con una versión ante el cliente manda la enviada, no el borrador que se esté preparando
    const elegida = (c.estado !== EstadoCotizacion.BORRADOR && versiones.find((x) => x.enviadaEn)) || versiones[0];
    const v = elegida ? formatearVersion(elegida) : null;
    return { ...c, montoAdjudicado: c.montoAdjudicado === null ? null : toNumber(c.montoAdjudicado), version: v?.numero ?? null, total: v?.totales.total ?? 0, ...vigencia(c, hoy) };
  });
}

export async function obtener(id: number) {
  const c = await prisma.cotizacion.findUnique({
    where: { id },
    include: {
      cliente: { select: { id: true, nombre: true, tipo: true, documento: true, contacto: true } },
      responsable: { select: { id: true, nombre: true } },
      mensaje: { select: { id: true, nombre: true, fecha: true } },
      oportunidad: { select: { id: true, objeto: true, nomenclatura: true, fechaPresentacion: true } },
      proyecto: { select: { id: true, nombre: true } },
      adjuntos: { orderBy: { id: 'asc' }, include: { usuario: { select: { id: true, nombre: true } } } },
      versiones: { orderBy: { numero: 'desc' }, include: incluirVersion },
    },
  });
  if (!c) throw AppError.notFound('Cotización no encontrada');
  const versiones = c.versiones.map(formatearVersion);
  return {
    ...c,
    montoAdjudicado: c.montoAdjudicado === null ? null : toNumber(c.montoAdjudicado),
    adjuntos: c.adjuntos.map(({ ruta: _ruta, ...a }) => ({ ...a, descargaUrl: `/api/v1/adjuntos-cotizacion/${a.id}/archivo` })),
    versiones,
    // La versión que se edita (si hay borrador) y la última enviada (la que vale ante el cliente)
    borrador: FINALES.includes(c.estado) ? null : (versiones.find((v) => !v.enviada) ?? null),
    vigente: versiones.find((v) => v.enviada) ?? null,
    ...vigencia(c),
    // ¿La empresa puede postular con su RNP? Se revisa también al enviar
    rnp: await verificarRnp(c.rubro, c.categoriaExigida),
  };
}

/** Embudo comercial del año: cantidad y monto por estado, cotizado frente a ganado y tasa de éxito */
export async function resumen(anio = hoyEnLima().getUTCFullYear()) {
  const desde = new Date(Date.UTC(anio, 0, 1));
  const hasta = new Date(Date.UTC(anio + 1, 0, 1));
  // creadoEn es una hora real: el año empieza a medianoche de Lima (UTC-5). fechaEnvio es solo fecha.
  const enLima = (d: Date) => new Date(d.getTime() + 5 * 3_600_000);
  const filas = await prisma.cotizacion.findMany({
    where: { OR: [{ creadoEn: { gte: enLima(desde), lt: enLima(hasta) } }, { fechaEnvio: { gte: desde, lt: hasta } }] },
    include: { versiones: { where: { enviadaEn: { not: null } }, orderBy: { numero: 'desc' }, take: 1, include: incluirVersion } },
  });
  const porEstado = Object.fromEntries(Object.values(EstadoCotizacion).map((e) => [e, { cantidad: 0, monto: 0 }])) as Record<EstadoCotizacion, { cantidad: number; monto: number }>;
  let cotizado = 0;
  let ganado = 0;
  for (const c of filas) {
    const total = c.versiones[0] ? formatearVersion(c.versiones[0]).totales.total : 0;
    porEstado[c.estado].cantidad++;
    porEstado[c.estado].monto = round2(porEstado[c.estado].monto + total);
    if (c.fechaEnvio) cotizado += total;
    if (c.estado === EstadoCotizacion.GANADA) ganado += c.montoAdjudicado !== null ? toNumber(c.montoAdjudicado) : total;
  }
  const resueltas = porEstado.GANADA.cantidad + porEstado.PERDIDA.cantidad + porEstado.DESIERTA.cantidad;
  return {
    anio,
    porEstado,
    cotizado: round2(cotizado),
    ganado: round2(ganado),
    tasaExito: resueltas ? round2((porEstado.GANADA.cantidad / resueltas) * 100) : null,
    resueltas,
  };
}

// ---------- Validaciones comunes ----------

async function assertClienteActivo(id: number) {
  const c = await prisma.cliente.findUnique({ where: { id }, select: { activo: true } });
  if (!c?.activo) throw invalido('clienteId', 'El cliente no existe o está inactivo');
}

/** Decisión 10: el equipo técnico no ve cotizaciones, así que el responsable es de la jefatura */
async function assertResponsableJefatura(id: number) {
  const u = await prisma.usuario.findUnique({ where: { id }, select: { activo: true, rol: true } });
  if (!u?.activo) throw invalido('responsableId', 'El responsable no existe o está inactivo');
  if (u.rol !== Rol.ADMIN) throw invalido('responsableId', 'El responsable de una cotización debe ser de la jefatura');
}

async function buscar(id: number) {
  const c = await prisma.cotizacion.findUnique({ where: { id } });
  if (!c) throw AppError.notFound('Cotización no encontrada');
  return c;
}

function assertNoFinal(c: { estado: EstadoCotizacion }) {
  if (FINALES.includes(c.estado)) throw AppError.conflict('La cotización ya tiene resultado: no se puede modificar');
}

/** COT-NNN-AAAA: correlativo que se reinicia cada año (el índice único evita duplicados en una carrera -> 409) */
async function siguienteCodigo(tx: Prisma.TransactionClient) {
  const anio = hoyEnLima().getUTCFullYear();
  const codigos = await tx.cotizacion.findMany({ where: { codigo: { endsWith: `-${anio}` } }, select: { codigo: true } });
  const mayor = codigos.reduce((m, { codigo }) => Math.max(m, Number(codigo.split('-')[1]) || 0), 0);
  return `COT-${String(mayor + 1).padStart(3, '0')}-${anio}`;
}

async function porcentajesIniciales() {
  const p = await parametros('gastos_generales_pct', 'utilidad_pct', 'igv_pct');
  return { gastosGeneralesPct: p.gastos_generales_pct, utilidadPct: p.utilidad_pct, igvPct: p.igv_pct };
}

// ---------- Crear y editar ----------

export async function crear(usuarioId: number, data: CrearCotizacionInput) {
  const responsableId = data.responsableId ?? usuarioId;
  await Promise.all([assertClienteActivo(data.clienteId), assertResponsableJefatura(responsableId)]);
  const validezDias = data.validezDias ?? (await parametros('cotizacion_validez_dias')).cotizacion_validez_dias;
  const pcts = await porcentajesIniciales();
  const nueva = await prisma.$transaction(async (tx) =>
    tx.cotizacion.create({
      data: {
        ...data,
        validezDias,
        responsableId,
        codigo: await siguienteCodigo(tx),
        versiones: { create: { numero: 1, ...pcts, creadoPorId: usuarioId } },
      },
    }),
  );
  return obtener(nueva.id);
}

// Servicio de la web (slug) -> tipo de servicio de la intranet
const SERVICIO_POR_SLUG: Record<string, TipoServicio> = {
  preinversion: TipoServicio.ESTUDIO_PREINVERSION,
  expedientes: TipoServicio.EXPEDIENTE_TECNICO,
  diseno: TipoServicio.DISENO_ARQUITECTONICO,
  supervision: TipoServicio.SUPERVISION,
  liquidacion: TipoServicio.LIQUIDACION_OBRA,
  consultoria: TipoServicio.CONSULTORIA,
};

/**
 * «Crear cotización» desde un mensaje de la web: busca el cliente por correo o por nombre (o lo crea),
 * copia servicio, ubicación y TDR, y deja el mensaje como respondido. Un mensaje da una sola cotización.
 */
export async function crearDesdeMensaje(usuarioId: number, mensajeId: number) {
  const m = await prisma.mensajeContacto.findUnique({ where: { id: mensajeId }, include: { cotizacion: { select: { id: true } } } });
  if (!m) throw AppError.notFound('Mensaje no encontrado');
  if (m.cotizacion) throw AppError.conflict('Este mensaje ya tiene una cotización', { cotizacionId: m.cotizacion.id });
  await assertResponsableJefatura(usuarioId);

  const nombreCliente = (m.entidad || m.nombre).trim();
  const servicio = m.servicioSlug ? await prisma.servicio.findFirst({ where: { sitioId: m.sitioId, slug: m.servicioSlug }, select: { nombre: true } }) : null;
  const primeraLinea = m.mensaje.split(/\r?\n/).find((l) => l.trim())?.trim() ?? '';
  const objeto = `${servicio?.nombre ?? 'Consulta'}: ${primeraLinea}`.slice(0, 300).padEnd(5, '.');
  const [validez, pcts] = await Promise.all([parametros('cotizacion_validez_dias'), porcentajesIniciales()]);

  const creada = await prisma.$transaction(async (tx) => {
    const existente = await tx.cliente.findFirst({
      where: { activo: true, OR: [{ email: { equals: m.correo, mode: 'insensitive' } }, { nombre: { equals: nombreCliente, mode: 'insensitive' } }] },
      orderBy: { id: 'asc' },
      select: { id: true },
    });
    const clienteId =
      existente?.id ??
      (
        await tx.cliente.create({
          data: {
            nombre: nombreCliente,
            tipo: m.tipoCliente ?? (m.entidad ? TipoCliente.EMPRESA_PRIVADA : TipoCliente.PERSONA),
            contacto: m.entidad ? m.nombre : null,
            telefono: m.telefono,
            email: m.correo,
          },
          select: { id: true },
        })
      ).id;
    const cot = await tx.cotizacion.create({
      data: {
        codigo: await siguienteCodigo(tx),
        clienteId,
        mensajeId: m.id,
        objeto,
        tipoServicio: (m.servicioSlug && SERVICIO_POR_SLUG[m.servicioSlug]) || TipoServicio.OTRO,
        // El mensaje no trae la especialidad: se propone Edificaciones y se corrige en la cotización
        rubro: 'EDIFICACIONES',
        ubicacion: m.ubicacion,
        plazoDias: 0,
        validezDias: validez.cotizacion_validez_dias,
        responsableId: usuarioId,
        versiones: { create: { numero: 1, ...pcts, creadoPorId: usuarioId, nota: 'Creada desde el mensaje de la web' } },
        // El TDR del mensaje se comparte (misma key): no se copia el archivo
        ...(m.adjuntoRuta && {
          adjuntos: {
            create: { esTdr: true, nombreArchivo: m.adjuntoNombre ?? 'tdr', ruta: m.adjuntoRuta, tamano: m.adjuntoTamano ?? 0, tipoArchivo: 'application/pdf', usuarioId },
          },
        }),
      },
    });
    await tx.mensajeContacto.update({
      where: { id: m.id },
      data: { estado: EstadoMensaje.RESPONDIDO, leido: true, ...(!m.respondidoEn && { respondidoEn: new Date() }) },
    });
    return cot;
  }); // mensaje ya usado por una carrera -> P2002 -> 409
  return obtener(creada.id);
}

/**
 * «Cotizar» desde una oportunidad: crea la cotización con su cliente (o lo registra con el nombre de la entidad),
 * objeto, especialidad y categoría exigida. Una oportunidad solo tiene una cotización a la vez.
 */
export async function crearDesdeOportunidad(usuarioId: number, oportunidadId: number, data: CotizarOportunidadInput) {
  const o = await prisma.oportunidad.findUnique({
    where: { id: oportunidadId },
    include: { cliente: { select: { activo: true } }, cotizaciones: { select: { id: true }, orderBy: { id: 'desc' }, take: 1 } },
  });
  if (!o) throw AppError.notFound('Oportunidad no encontrada');
  if (o.cotizaciones[0]) throw AppError.conflict('Esta oportunidad ya tiene una cotización', { cotizacionId: o.cotizaciones[0].id });
  if (o.estado === EstadoOportunidad.DESCARTADA) throw AppError.conflict('La oportunidad está descartada: vuelve a evaluarla antes de cotizar');
  if (o.cliente && !o.cliente.activo) throw AppError.conflict('El cliente está inactivo: actívalo antes de cotizar');
  const rubro = o.rubro ?? data.rubro;
  if (!rubro) throw invalido('rubro', 'Selecciona la especialidad del RNP');
  const existente = o.clienteId
    ? null
    : await prisma.cliente.findFirst({ where: { activo: true, nombre: { equals: o.entidad!, mode: 'insensitive' } }, orderBy: { id: 'asc' }, select: { id: true } });
  if (!o.clienteId && !existente && !data.tipoCliente) throw invalido('tipoCliente', 'Indica qué tipo de cliente es, para registrarlo');
  await assertResponsableJefatura(usuarioId);
  const [validez, pcts] = await Promise.all([parametros('cotizacion_validez_dias'), porcentajesIniciales()]);

  const creada = await prisma.$transaction(async (tx) => {
    const clienteId = o.clienteId ?? existente?.id ?? (await tx.cliente.create({ data: { nombre: o.entidad!, tipo: data.tipoCliente! }, select: { id: true } })).id;
    // Cambia el estado primero: con dos clics a la vez, el segundo no encuentra la oportunidad abierta
    const { count } = await tx.oportunidad.updateMany({
      where: { id: o.id, estado: o.estado, cotizaciones: { none: {} } },
      data: { estado: EstadoOportunidad.COTIZADA, clienteId, entidad: null, rubro },
    });
    if (count === 0) throw AppError.conflict('La oportunidad cambió mientras tanto: vuelve a cargarla');
    return tx.cotizacion.create({
      data: {
        codigo: await siguienteCodigo(tx),
        clienteId,
        oportunidadId: o.id,
        objeto: o.objeto,
        tipoServicio: data.tipoServicio,
        rubro,
        categoriaExigida: o.categoriaExigida,
        plazoDias: 0, // se exige al enviar
        validezDias: validez.cotizacion_validez_dias,
        responsableId: usuarioId,
        versiones: { create: { numero: 1, ...pcts, creadoPorId: usuarioId } },
      },
    });
  });
  return obtener(creada.id);
}

export async function actualizar(id: number, data: ActualizarCotizacionInput) {
  const c = await buscar(id);
  assertNoFinal(c);
  await Promise.all([
    data.clienteId && data.clienteId !== c.clienteId ? assertClienteActivo(data.clienteId) : null,
    data.responsableId ? assertResponsableJefatura(data.responsableId) : null,
  ]);
  if (data.plazoDias === 0 && c.estado !== EstadoCotizacion.BORRADOR) throw invalido('plazoDias', 'Indica el plazo de ejecución en días');
  const { count } = await prisma.cotizacion.updateMany({ where: { id, estado: { notIn: FINALES } }, data });
  if (count === 0) throw AppError.conflict('La cotización cambió mientras tanto: vuelve a cargarla');
  return obtener(id);
}

/** Solo una cotización que nunca se envió se puede eliminar; las demás quedan como historial */
export async function eliminar(id: number) {
  const c = await prisma.cotizacion.findUnique({ where: { id }, include: { adjuntos: true, mensaje: { select: { adjuntoRuta: true } } } });
  if (!c) throw AppError.notFound('Cotización no encontrada');
  if (c.fechaEnvio || c.estado !== EstadoCotizacion.BORRADOR) throw AppError.conflict('Solo se elimina una cotización que nunca se envió');
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.cotizacion.deleteMany({ where: { id, estado: EstadoCotizacion.BORRADOR, fechaEnvio: null } });
    if (count === 0) throw AppError.conflict('La cotización cambió mientras tanto: vuelve a cargarla');
    // Su oportunidad vuelve a quedar por decidir
    if (c.oportunidadId) await tx.oportunidad.updateMany({ where: { id: c.oportunidadId, cotizaciones: { none: {} } }, data: { estado: EstadoOportunidad.EN_EVALUACION } });
  });
  for (const a of c.adjuntos) {
    if (a.ruta === c.mensaje?.adjuntoRuta) continue; // el archivo sigue siendo del mensaje
    await storage.remove(a.ruta).catch((e) => console.error('[COTIZACIONES] No se pudo borrar el adjunto', a.ruta, e));
  }
}

// ---------- Versiones ----------

async function borradorDe(cotizacionId: number) {
  return prisma.cotizacionVersion.findFirst({ where: { cotizacionId, enviadaEn: null }, orderBy: { numero: 'desc' } });
}

/** Reemplaza partidas e hitos de la versión en borrador (el editor guarda la versión completa) */
export async function guardarVersion(id: number, data: GuardarVersionInput) {
  const c = await buscar(id);
  assertNoFinal(c);
  const borrador = await borradorDe(id);
  if (!borrador) throw AppError.conflict('La versión vigente ya se envió: crea una versión nueva para cambiarla');
  const { partidas, hitos, ...cabecera } = data;
  await prisma.$transaction(async (tx) => {
    // Primero la cabecera: bloquea la fila, así ni otro guardado ni un envío simultáneo mezclan las partidas
    const { count } = await tx.cotizacionVersion.updateMany({ where: { id: borrador.id, enviadaEn: null }, data: cabecera });
    if (count === 0) throw AppError.conflict('Esta versión ya se envió: crea una versión nueva para cambiarla');
    await tx.hitoPago.deleteMany({ where: { versionId: borrador.id } });
    await tx.partidaHonorario.deleteMany({ where: { versionId: borrador.id } });
    const creadas = partidas.length
      ? await tx.partidaHonorario.createManyAndReturn({
          data: partidas.map((p, orden) => ({ ...p, orden, versionId: borrador.id })),
          select: { id: true, orden: true },
        })
      : [];
    const idPorOrden = new Map(creadas.map((p) => [p.orden, p.id]));
    if (hitos.length) {
      await tx.hitoPago.createMany({
        data: hitos.map(({ partidaIndice, ...h }, orden) => ({ ...h, orden, versionId: borrador.id, partidaId: partidaIndice != null ? idPorOrden.get(partidaIndice) : null })),
      });
    }
    await tx.cotizacion.update({ where: { id }, data: { actualizadoEn: new Date() } });
  });
  return obtener(id);
}

/** Copia la última versión en una nueva (borrador). Una vencida se reabre así. */
export async function nuevaVersion(id: number, usuarioId: number) {
  const c = await buscar(id);
  assertNoFinal(c);
  if (await borradorDe(id)) throw AppError.conflict('Ya hay una versión en borrador: edítala o envíala');
  const ultima = await prisma.cotizacionVersion.findFirst({ where: { cotizacionId: id }, orderBy: { numero: 'desc' }, include: incluirVersion });
  if (!ultima) throw AppError.conflict('La cotización no tiene versiones');
  await prisma.$transaction(async (tx) => {
    const v = await tx.cotizacionVersion.create({
      data: {
        cotizacionId: id,
        numero: ultima.numero + 1,
        gastosGeneralesPct: ultima.gastosGeneralesPct,
        utilidadPct: ultima.utilidadPct,
        igvPct: ultima.igvPct,
        creadoPorId: usuarioId,
      },
    }); // dos versiones nuevas a la vez -> P2002 -> 409
    const creadas = ultima.partidas.length
      ? await tx.partidaHonorario.createManyAndReturn({
          data: ultima.partidas.map(({ id: _id, versionId: _v, ...p }) => ({ ...p, versionId: v.id })),
          select: { id: true, orden: true },
        })
      : [];
    const ordenPorIdAnterior = new Map(ultima.partidas.map((p) => [p.id, p.orden]));
    const idPorOrden = new Map(creadas.map((p) => [p.orden, p.id]));
    if (ultima.hitos.length) {
      await tx.hitoPago.createMany({
        data: ultima.hitos.map(({ id: _id, versionId: _v, partidaId, ...h }) => ({
          ...h,
          versionId: v.id,
          partidaId: partidaId != null ? (idPorOrden.get(ordenPorIdAnterior.get(partidaId) ?? -1) ?? null) : null,
        })),
      });
    }
    if (c.estado === EstadoCotizacion.VENCIDA) await tx.cotizacion.update({ where: { id }, data: { estado: EstadoCotizacion.BORRADOR } });
  });
  return obtener(id);
}

const PROBLEMA_RNP = {
  SIN_INSCRIPCION: 'La empresa no tiene inscripción en el RNP para esta especialidad',
  VENCIDA: 'La inscripción en el RNP para esta especialidad está vencida',
  CATEGORIA_MENOR: 'La categoría del RNP es menor a la que piden las bases',
} as const;

/** Congela el borrador y lo deja como versión vigente ante el cliente. Si el RNP no alcanza, exige un motivo. */
export async function enviar(id: number, { motivoRnp }: EnviarInput = {}) {
  const c = await buscar(id);
  assertNoFinal(c);
  const borrador = await prisma.cotizacionVersion.findFirst({ where: { cotizacionId: id, enviadaEn: null }, orderBy: { numero: 'desc' }, include: incluirVersion });
  if (!borrador) throw AppError.conflict('No hay una versión en borrador para enviar');
  const v = formatearVersion(borrador);
  if (!v.partidas.length) throw invalido('partidas', 'Agrega al menos una partida de honorarios');
  if (v.totales.total <= 0) throw invalido('partidas', 'El total de la cotización debe ser mayor a 0');
  if (c.plazoDias <= 0) throw invalido('plazoDias', 'Indica el plazo de ejecución en días');
  if (!v.hitos.length || Math.abs(v.sumaHitos - 100) > 0.001) throw invalido('hitos', `Los hitos de pago deben sumar 100 % (ahora suman ${v.sumaHitos} %)`);
  const rnp = await verificarRnp(c.rubro, c.categoriaExigida);
  if (rnp.problema && !motivoRnp) throw AppError.conflict(`${PROBLEMA_RNP[rnp.problema]}. Para enviarla de todos modos, indica el motivo`, { rnp });
  await prisma.$transaction(async (tx) => {
    // Atómico: si dos personas envían a la vez, solo una congela la versión
    const { count } = await tx.cotizacionVersion.updateMany({ where: { id: borrador.id, enviadaEn: null }, data: { enviadaEn: new Date() } });
    if (count === 0) throw AppError.conflict('Esta versión ya se envió');
    await tx.cotizacion.update({ where: { id }, data: { estado: EstadoCotizacion.ENVIADA, fechaEnvio: hoyEnLima(), motivoRnp: rnp.problema ? motivoRnp : null } });
  });
  return obtener(id);
}

/** En evaluación, ganada, perdida (con motivo) o desierta. Solo desde enviada o en evaluación. */
export async function cambiarEstado(id: number, data: CambiarEstadoInput) {
  const c = await buscar(id);
  const desde = data.estado === EstadoCotizacion.EN_EVALUACION ? [EstadoCotizacion.ENVIADA] : EN_CURSO;
  if (!desde.includes(c.estado)) {
    throw AppError.conflict(
      c.estado === EstadoCotizacion.BORRADOR ? 'Primero envía la cotización al cliente' : `No se puede pasar de ${c.estado} a ${data.estado}`,
    );
  }
  const resultado =
    data.estado === EstadoCotizacion.EN_EVALUACION
      ? {}
      : {
          fechaResultado: data.fechaResultado ?? hoyEnLima(),
          detalleResultado: data.detalleResultado ?? null,
          motivoPerdida: data.estado === EstadoCotizacion.PERDIDA ? data.motivoPerdida : null,
          montoAdjudicado: data.estado === EstadoCotizacion.GANADA ? (data.montoAdjudicado ?? null) : null,
        };
  const { count } = await prisma.cotizacion.updateMany({ where: { id, estado: { in: desde } }, data: { estado: data.estado, ...resultado } });
  if (count === 0) throw AppError.conflict('La cotización cambió mientras tanto: vuelve a cargarla');
  return obtener(id);
}

// ---------- Conversión a proyecto ----------

/**
 * Crea el proyecto de una cotización ganada, en una sola transacción: el proyecto (cliente, monto, plazo,
 * contrato y costo previsto), un entregable por cada partida marcada como entregable y un cobro programado
 * por cada hito de pago. Solo una vez: proyectoId es único y se asigna con una actualización condicionada.
 */
export async function convertir(id: number, data: ConvertirInput) {
  const c = await prisma.cotizacion.findUnique({ where: { id }, include: { cliente: { select: { direccion: true } } } });
  if (!c) throw AppError.notFound('Cotización no encontrada');
  if (c.proyectoId) throw AppError.conflict('Esta cotización ya tiene su proyecto', { proyectoId: c.proyectoId });
  if (c.estado !== EstadoCotizacion.GANADA) throw AppError.conflict('Solo una cotización ganada se convierte en proyecto');
  const responsable = await prisma.usuario.findUnique({ where: { id: data.responsableId }, select: { activo: true } });
  if (!responsable?.activo) throw invalido('responsableId', 'El responsable no existe o está inactivo');
  if (data.fechaContrato && data.fechaContrato > sumarDias(data.fechaInicio, 3650)) throw invalido('fechaContrato', 'Fecha del contrato fuera de rango');

  const version = await prisma.cotizacionVersion.findFirst({ where: { cotizacionId: id, enviadaEn: { not: null } }, orderBy: { numero: 'desc' }, include: incluirVersion });
  if (!version) throw AppError.conflict('La cotización no tiene una versión enviada');
  const v = formatearVersion(version);
  const adjudicado = c.montoAdjudicado !== null ? toNumber(c.montoAdjudicado) : null;
  const montoContrato = data.usarMontoAdjudicado && adjudicado ? adjudicado : v.totales.total;
  const inicio = data.fechaInicio;

  const proyecto = await prisma.$transaction(async (tx) => {
    const p = await tx.proyecto.create({
      data: {
        nombre: c.objeto.slice(0, 200),
        clienteId: c.clienteId,
        tipoServicio: c.tipoServicio,
        rubro: c.rubro,
        ubicacion: (c.ubicacion || c.cliente.direccion || 'Por definir').slice(0, 300),
        fechaInicio: inicio,
        fechaFin: sumarDias(inicio, c.plazoDias),
        montoContrato,
        estado: EstadoProyecto.PLANIFICADA,
        responsableId: data.responsableId,
        numeroContrato: data.numeroContrato ?? null,
        fechaContrato: data.fechaContrato ?? null,
        costoPrevisto: v.totales.costoDirecto,
      },
    });
    // Atómico: si dos personas convierten a la vez, la segunda no encuentra proyectoId vacío y se deshace todo
    const { count } = await tx.cotizacion.updateMany({ where: { id, proyectoId: null, estado: EstadoCotizacion.GANADA }, data: { proyectoId: p.id } });
    if (count === 0) throw AppError.conflict('Esta cotización ya tiene su proyecto');

    const entregables = v.partidas.filter((x) => x.esEntregable);
    const entregablePorPartida = new Map<number, number>();
    if (entregables.length) {
      const creados = await tx.entregable.createManyAndReturn({
        select: { id: true, orden: true },
        data: entregables.map((x, orden) => ({
          proyectoId: p.id,
          orden,
          nombre: x.descripcion.slice(0, 200),
          especialidad: x.especialidad,
          fechaLimite: x.diasDesdeInicio != null ? sumarDias(inicio, x.diasDesdeInicio) : null,
        })),
      });
      const idPorOrden = new Map(creados.map((e) => [e.orden, e.id]));
      entregables.forEach((x, orden) => entregablePorPartida.set(v.partidas.indexOf(x), idPorOrden.get(orden)!));
    }
    // Un entregable tiene un solo cobro: si dos hitos dependen de la misma partida, se enlaza el primero
    const enlazados = new Set<number>();
    const montos = montosDeHitos(montoContrato, v.hitos.map((h) => h.porcentaje));
    const cobros = v.hitos.map((h, i) => {
      const partida = h.partidaIndice != null ? v.partidas[h.partidaIndice] : null;
      const fechaProgramada = h.tipo === TipoCobro.ADELANTO ? inicio : partida?.diasDesdeInicio != null ? sumarDias(inicio, partida.diasDesdeInicio) : null;
      const candidato = h.tipo === TipoCobro.ADELANTO || h.partidaIndice == null ? undefined : entregablePorPartida.get(h.partidaIndice);
      const entregableId = candidato !== undefined && !enlazados.has(candidato) ? candidato : null;
      if (entregableId !== null) enlazados.add(entregableId);
      return { proyectoId: p.id, concepto: `${h.concepto} – ${h.porcentaje} %`.slice(0, 200), tipo: h.tipo, entregableId, monto: montos[i]!, fechaProgramada };
    });
    if (cobros.length) await tx.cobro.createMany({ data: cobros });
    return { id: p.id, nombre: p.nombre, entregables: entregables.length, cobros: cobros.length };
  });
  return proyecto;
}

// ---------- Adjuntos (TDR y anexos) ----------

export async function subirAdjunto(cotizacionId: number, usuarioId: number, esTdr: boolean, archivo?: Express.Multer.File) {
  if (!archivo) throw AppError.badRequest('Adjunta un archivo en el campo "archivo"');
  await buscar(cotizacionId);
  await verificarFirmaArchivo(archivo.path, archivo.originalname);
  const a = await prisma.adjuntoCotizacion.create({
    data: { cotizacionId, usuarioId, esTdr, nombreArchivo: archivo.originalname, ruta: toStorageKey(archivo.path), tamano: archivo.size, tipoArchivo: archivo.mimetype },
  });
  const { ruta: _ruta, ...publico } = a;
  return { ...publico, descargaUrl: `/api/v1/adjuntos-cotizacion/${a.id}/archivo` };
}

export async function archivoAdjunto(id: number) {
  const a = await prisma.adjuntoCotizacion.findUnique({ where: { id }, select: { ruta: true, nombreArchivo: true } });
  if (!a || !(await storage.exists(a.ruta))) throw AppError.notFound('Archivo no encontrado');
  return { ruta: a.ruta, nombre: a.nombreArchivo };
}

export async function eliminarAdjunto(id: number) {
  const previo = await prisma.adjuntoCotizacion.findUnique({ where: { id }, select: { cotizacion: { select: { estado: true } } } });
  if (previo) assertNoFinal(previo.cotizacion); // los documentos de una cotización resuelta quedan como historial
  const a = await prisma.adjuntoCotizacion.delete({ where: { id }, include: { cotizacion: { select: { mensaje: { select: { adjuntoRuta: true } } } } } }); // P2025 -> 404
  if (a.ruta !== a.cotizacion.mensaje?.adjuntoRuta) {
    await storage.remove(a.ruta).catch((e) => console.error('[COTIZACIONES] No se pudo borrar el adjunto', a.ruta, e));
  }
}

// ---------- Vencimiento (lo llama el mantenimiento de avisos) ----------

/**
 * Enviadas o en evaluación cuya validez ya pasó: pasan a VENCIDA. Devuelve todas las vencidas de los últimos
 * 30 días (no solo las recién marcadas): si el aviso falló, sale en la siguiente pasada, y la clave evita repetirlo.
 */
export async function marcarVencidas() {
  const hoy = hoyEnLima();
  const candidatas = await prisma.cotizacion.findMany({
    where: { estado: { in: EN_CURSO }, fechaEnvio: { not: null } },
    select: { id: true, codigo: true, objeto: true, fechaEnvio: true, validezDias: true, responsableId: true },
  });
  const vencidas = candidatas.filter((c) => sumarDias(c.fechaEnvio!, c.validezDias) < hoy);
  if (vencidas.length) {
    await prisma.cotizacion.updateMany({ where: { id: { in: vencidas.map((c) => c.id) }, estado: { in: EN_CURSO } }, data: { estado: EstadoCotizacion.VENCIDA } });
  }
  const yaVencidas = await prisma.cotizacion.findMany({
    where: { estado: EstadoCotizacion.VENCIDA, fechaEnvio: { not: null } },
    select: { id: true, codigo: true, objeto: true, fechaEnvio: true, validezDias: true, responsableId: true },
  });
  // Por la fecha en que vencieron, no por la última edición: tocar una antigua no repite el aviso
  const desde = sumarDias(hoy, -30);
  const recientes = yaVencidas.filter((c) => sumarDias(c.fechaEnvio!, c.validezDias) >= desde);
  return { vencidas: recientes, porVencer: candidatas.filter((c) => !vencidas.includes(c)) };
}
