import { ZodError } from 'zod';
import { EstadoCotizacion, EstadoOportunidad, Prisma } from '../../generated/prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { toNumber } from '../../utils/helpers';
import { hoyEnLima } from '../notificaciones/notificaciones.service';
import { verificarRnp } from '../empresa/empresa.service';
import type { ActualizarOportunidadInput, CambiarEstadoOportunidadInput, CrearOportunidadInput, ListarOportunidadesQuery } from './oportunidades.schema';

const DIA_MS = 86_400_000;
const invalido = (campo: string, message: string) => new ZodError([{ code: 'custom', path: ['body', campo], message }]);

/** Todavía se decide si se postula */
export const ABIERTAS: EstadoOportunidad[] = [EstadoOportunidad.NUEVA, EstadoOportunidad.EN_EVALUACION];
/** La propuesta aún no salió: ni se descartó ni se envió la cotización */
export const SIN_PRESENTAR: Prisma.OportunidadWhereInput = {
  OR: [{ estado: { in: ABIERTAS } }, { estado: EstadoOportunidad.COTIZADA, cotizaciones: { some: { estado: EstadoCotizacion.BORRADOR, fechaEnvio: null } } }],
};

const incluir = {
  cliente: { select: { id: true, nombre: true, tipo: true } },
  cotizaciones: { select: { id: true, codigo: true, estado: true, fechaEnvio: true }, orderBy: { id: 'desc' } },
} as const satisfies Prisma.OportunidadInclude;
type Fila = Prisma.OportunidadGetPayload<{ include: typeof incluir }>;

function formatear({ cotizaciones, ...o }: Fila, hoy = hoyEnLima()) {
  const cotizacion = cotizaciones[0] ?? null;
  const sinPresentar = ABIERTAS.includes(o.estado) || (cotizacion?.estado === EstadoCotizacion.BORRADOR && !cotizacion.fechaEnvio);
  return {
    ...o,
    valorReferencial: o.valorReferencial === null ? null : toNumber(o.valorReferencial),
    cotizacion: cotizacion && { id: cotizacion.id, codigo: cotizacion.codigo, estado: cotizacion.estado },
    // Solo mientras la propuesta no haya salido
    diasParaPresentar: sinPresentar && o.fechaPresentacion ? Math.round((o.fechaPresentacion.getTime() - hoy.getTime()) / DIA_MS) : null,
  };
}

export async function listar({ estado, q }: ListarOportunidadesQuery) {
  const contiene = { contains: q, mode: 'insensitive' as const };
  const filas = await prisma.oportunidad.findMany({
    where: {
      ...(estado === 'ABIERTAS' ? { estado: { in: ABIERTAS } } : estado && { estado }),
      ...(q && { OR: [{ objeto: contiene }, { entidad: contiene }, { nomenclatura: contiene }, { cliente: { nombre: contiene } }] }),
    },
    include: incluir,
    // Lo que se presenta antes, primero; las que no tienen fecha, al final
    orderBy: [{ fechaPresentacion: { sort: 'asc', nulls: 'last' } }, { id: 'desc' }],
  });
  return filas.map((o) => formatear(o));
}

export async function obtener(id: number) {
  const o = await prisma.oportunidad.findUnique({ where: { id }, include: incluir });
  if (!o) throw AppError.notFound('Oportunidad no encontrada');
  // ¿Se puede postular con el RNP actual? Se sabe antes de invertir tiempo en cotizar
  return { ...formatear(o), rnp: o.rubro ? await verificarRnp(o.rubro, o.categoriaExigida) : null };
}

type Datos = Pick<CrearOportunidadInput, 'clienteId' | 'entidad' | 'fechaConsultas' | 'fechaPresentacion' | 'fechaBuenaPro'>;
async function revisar(d: Datos, clienteAnterior?: number | null) {
  if (!d.clienteId && !d.entidad) throw invalido('entidad', 'Indica el cliente o el nombre de la entidad');
  if (d.clienteId && d.clienteId !== clienteAnterior) {
    const c = await prisma.cliente.findUnique({ where: { id: d.clienteId }, select: { activo: true } });
    if (!c?.activo) throw invalido('clienteId', 'El cliente no existe o está inactivo');
  }
  if (d.fechaConsultas && d.fechaPresentacion && d.fechaConsultas > d.fechaPresentacion) throw invalido('fechaPresentacion', 'La presentación no puede ser antes de las consultas');
  const previa = d.fechaPresentacion ?? d.fechaConsultas;
  if (previa && d.fechaBuenaPro && previa > d.fechaBuenaPro) throw invalido('fechaBuenaPro', 'La buena pro no puede ser antes de la presentación');
}
/** Con cliente registrado, el nombre escrito sobra: manda el del cliente */
const sinDuplicar = <T extends { clienteId?: number | null; entidad?: string | null }>(d: T): T => (d.clienteId ? { ...d, entidad: null } : d);

export async function crear(data: CrearOportunidadInput) {
  await revisar(data);
  const o = await prisma.oportunidad.create({ data: sinDuplicar(data) });
  return obtener(o.id);
}

const EN_COTIZACION = ['clienteId', 'entidad', 'rubro', 'categoriaExigida'] as const;

export async function actualizar(id: number, data: ActualizarOportunidadInput) {
  const previa = await prisma.oportunidad.findUnique({ where: { id } });
  if (!previa) throw AppError.notFound('Oportunidad no encontrada');
  // Se copiaron a la cotización: cambiarlos solo aquí dejaría dos versiones distintas
  if (previa.estado === EstadoOportunidad.COTIZADA && EN_COTIZACION.some((c) => data[c] !== undefined && data[c] !== previa[c])) {
    throw AppError.conflict('Ya se cotizó: el cliente, la especialidad y la categoría se cambian en la cotización');
  }
  await revisar({ ...previa, ...data }, previa.clienteId);
  await prisma.oportunidad.update({ where: { id }, data: sinDuplicar(data) });
  return obtener(id);
}

/** Evaluar (también retoma una descartada) o descartar con su motivo. COTIZADA solo se llega al cotizar. */
export async function cambiarEstado(id: number, data: CambiarEstadoOportunidadInput) {
  const desde: EstadoOportunidad[] =
    data.estado === EstadoOportunidad.DESCARTADA ? ABIERTAS : [EstadoOportunidad.NUEVA, EstadoOportunidad.DESCARTADA];
  const { count } = await prisma.oportunidad.updateMany({
    where: { id, estado: { in: desde } },
    data: { estado: data.estado, motivoDescarte: data.estado === EstadoOportunidad.DESCARTADA ? data.motivoDescarte : null },
  });
  const o = await obtener(id); // inexistente -> 404
  if (count === 0) throw AppError.conflict(o.estado === EstadoOportunidad.COTIZADA ? 'Ya se cotizó: el resultado se registra en la cotización' : 'La oportunidad ya está en ese estado');
  return o;
}

export async function eliminar(id: number) {
  const { count } = await prisma.oportunidad.deleteMany({ where: { id, cotizaciones: { none: {} } } });
  if (count === 0) {
    await obtener(id); // inexistente -> 404
    throw AppError.conflict('La oportunidad tiene una cotización: descártala en lugar de eliminarla');
  }
}
