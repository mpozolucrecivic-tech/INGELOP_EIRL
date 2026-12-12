import { ZodError } from 'zod';
import { EstadoCobro, EstadoEntidad, EstadoRevision } from '../../generated/prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { toNumber } from '../../utils/helpers';
import { hoyEnLima } from '../notificaciones/notificaciones.service';
import type { ActualizarEntregableInput, CrearEntregableInput, EstadoEntidadInput } from './entregables.schema';

/** Contenido típico de un expediente técnico de obra (Perú) */
export const PLANTILLA_EXPEDIENTE = [
  'Memoria descriptiva',
  'Estudio topográfico',
  'Estudio de mecánica de suelos',
  'Planos de arquitectura',
  'Planos de estructuras',
  'Planos de instalaciones sanitarias',
  'Planos de instalaciones eléctricas',
  'Especificaciones técnicas',
  'Planilla de metrados',
  'Análisis de costos unitarios',
  'Presupuesto de obra',
  'Fórmula polinómica',
  'Cronograma de ejecución de obra',
  'Panel fotográfico',
];

const include = { responsable: { select: { id: true, nombre: true } } } as const;
const invalido = (campo: string, message: string) => new ZodError([{ code: 'custom', path: ['body', campo], message }]);

/** Vencido: pasó la fecha límite y aún debe trabajo (sin aprobar, o devuelto por la entidad) */
const conVencimiento = <T extends { fechaLimite: Date | null; estado: EstadoRevision; estadoEntidad: EstadoEntidad | null }>(e: T, hoy = hoyEnLima()) => ({
  ...e,
  vencido: !!e.fechaLimite && (e.estado !== EstadoRevision.APROBADO || e.estadoEntidad === EstadoEntidad.OBSERVADO) && e.fechaLimite < hoy,
});

async function assertResponsable(id: number | null | undefined) {
  if (!id) return;
  const u = await prisma.usuario.findUnique({ where: { id }, select: { activo: true } });
  if (!u || !u.activo) throw AppError.badRequest('responsableId: el usuario no existe o está inactivo');
}

export async function listarPorProyecto(proyectoId: number) {
  const entregables = await prisma.entregable.findMany({
    where: { proyectoId },
    include,
    orderBy: [{ orden: 'asc' }, { id: 'asc' }],
  });
  return entregables.map((e) => conVencimiento(e));
}

/** Para la jefatura: con el cobro enlazado (el equipo técnico no ve dinero) */
export async function listarConCobros(proyectoId: number) {
  const [entregables, cobros] = await Promise.all([
    listarPorProyecto(proyectoId),
    prisma.cobro.findMany({ where: { proyectoId, entregableId: { not: null } }, select: { id: true, entregableId: true, concepto: true, monto: true, estado: true } }),
  ]);
  const porEntregable = new Map(cobros.map(({ entregableId, ...c }) => [entregableId, { ...c, monto: toNumber(c.monto) }]));
  return entregables.map((e) => ({ ...e, cobro: porEntregable.get(e.id) ?? null }));
}

/**
 * Registro ante la entidad: presentar (exige la aprobación interna) → observado → presentar otra vez → conforme.
 * Devuelve el cobro enlazado si quedó listo para facturar.
 */
export async function registrarEntidad(id: number, data: EstadoEntidadInput) {
  const e = await prisma.entregable.findUnique({ where: { id }, include: { cobro: { select: { id: true, estado: true } } } });
  if (!e) throw AppError.notFound('Entregable no encontrado');
  const desde = e.estadoEntidad;
  let cambios: Partial<Pick<typeof e, 'estadoEntidad' | 'fechaPresentacion' | 'fechaConformidad' | 'documentoConformidad'>>;

  if (data.estado === 'PENDIENTE') {
    if (e.cobro && (e.cobro.estado === EstadoCobro.FACTURADO || e.cobro.estado === EstadoCobro.COBRADO)) throw AppError.conflict('Su cobro ya se facturó: no se puede deshacer la conformidad');
    cambios = { estadoEntidad: null, fechaPresentacion: null, fechaConformidad: null, documentoConformidad: null };
  } else if (data.estado === EstadoEntidad.PRESENTADO) {
    if (e.estado !== EstadoRevision.APROBADO) throw AppError.conflict('Primero aprueba el entregable en la revisión interna');
    if (desde === EstadoEntidad.PRESENTADO) throw AppError.conflict('Ya está presentado: registra si la entidad lo observó o dio su conformidad');
    if (desde === EstadoEntidad.CONFORME) throw AppError.conflict('Ya tiene la conformidad de la entidad');
    cambios = { estadoEntidad: EstadoEntidad.PRESENTADO, fechaPresentacion: data.fechaPresentacion ?? hoyEnLima() };
  } else {
    if (desde !== EstadoEntidad.PRESENTADO) throw AppError.conflict(desde === EstadoEntidad.CONFORME ? 'Ya tiene la conformidad de la entidad' : 'Primero registra que se presentó a la entidad');
    if (data.estado === EstadoEntidad.OBSERVADO) cambios = { estadoEntidad: EstadoEntidad.OBSERVADO };
    else {
      if (e.fechaPresentacion && data.fechaConformidad < e.fechaPresentacion) throw invalido('fechaConformidad', 'La conformidad no puede ser anterior a la presentación');
      if (data.fechaConformidad > hoyEnLima()) throw invalido('fechaConformidad', 'La fecha de conformidad no puede ser futura');
      cambios = { estadoEntidad: EstadoEntidad.CONFORME, fechaConformidad: data.fechaConformidad, documentoConformidad: data.documentoConformidad ?? null };
    }
  }
  // Condicionado al estado leído: si otra persona lo cambió mientras tanto, 409
  const deshace = data.estado === 'PENDIENTE';
  await prisma.$transaction(async (tx) => {
    // Bloquea su cobro: así no se factura justo mientras se deshace la conformidad
    if (deshace && e.cobro) {
      const [cobro] = await tx.$queryRaw<{ estado: EstadoCobro }[]>`SELECT "estado" FROM "Cobro" WHERE "id" = ${e.cobro.id} FOR UPDATE`;
      if (cobro?.estado === EstadoCobro.FACTURADO || cobro?.estado === EstadoCobro.COBRADO) throw AppError.conflict('Su cobro ya se facturó: no se puede deshacer la conformidad');
    }
    const { count } = await tx.entregable.updateMany({ where: { id, estadoEntidad: desde, estado: e.estado }, data: cambios });
    if (count === 0) throw AppError.conflict('El entregable cambió mientras tanto: vuelve a cargarlo');
  });
  const actual = await prisma.entregable.findUniqueOrThrow({ where: { id }, include });
  return { ...conVencimiento(actual), cobroPorFacturar: cambios.estadoEntidad === EstadoEntidad.CONFORME && e.cobro?.estado === EstadoCobro.PROGRAMADO ? e.cobro.id : null };
}

export async function crear(proyectoId: number, data: CrearEntregableInput) {
  await assertResponsable(data.responsableId);
  const ultimo = await prisma.entregable.aggregate({ where: { proyectoId }, _max: { orden: true } });
  const creado = await prisma.entregable.create({
    data: { ...data, proyectoId, orden: (ultimo._max.orden ?? -1) + 1 },
    include,
  });
  return conVencimiento(creado);
}

/** Agrega los entregables estándar que el proyecto aún no tenga (por nombre) */
export async function aplicarPlantilla(proyectoId: number) {
  const existentes = await prisma.entregable.findMany({ where: { proyectoId }, select: { nombre: true, orden: true } });
  const nombres = new Set(existentes.map((e) => e.nombre.toLowerCase()));
  let orden = existentes.reduce((m, e) => Math.max(m, e.orden), -1) + 1;
  const nuevos = PLANTILLA_EXPEDIENTE.filter((n) => !nombres.has(n.toLowerCase())).map((nombre) => ({
    proyectoId,
    nombre,
    orden: orden++,
  }));
  if (nuevos.length) await prisma.entregable.createMany({ data: nuevos });
  return { agregados: nuevos.length, entregables: await listarPorProyecto(proyectoId) };
}

export async function actualizar(id: number, data: ActualizarEntregableInput) {
  await assertResponsable(data.responsableId);
  const actual = await prisma.entregable.findUnique({ where: { id } });
  if (!actual) throw AppError.notFound('Entregable no encontrado');

  if (data.estado && data.estado !== EstadoRevision.APROBADO && (actual.estadoEntidad === EstadoEntidad.PRESENTADO || actual.estadoEntidad === EstadoEntidad.CONFORME)) {
    throw AppError.conflict('Ya se presentó a la entidad: primero deshaz ese registro');
  }

  // Al aprobar sin fecha de entrega se registra la fecha de hoy
  const fechaEntrega =
    data.estado === EstadoRevision.APROBADO && data.fechaEntrega === undefined && !actual.fechaEntrega
      ? hoyEnLima()
      : data.fechaEntrega;

  // Si cambia el estado interno, solo si el registro ante la entidad sigue como se leyó
  const { count } = await prisma.entregable.updateMany({ where: { id, ...(data.estado && { estadoEntidad: actual.estadoEntidad }) }, data: { ...data, fechaEntrega } });
  if (count === 0) throw AppError.conflict('El entregable cambió mientras tanto: vuelve a cargarlo');
  return conVencimiento(await prisma.entregable.findUniqueOrThrow({ where: { id }, include }));
}

export async function eliminar(id: number) {
  await prisma.entregable.delete({ where: { id } });
}
