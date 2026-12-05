import { EstadoEtapa, TipoEtapa, type Etapa } from '../../generated/prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { assertProjectAccess } from '../../utils/access';
import type { UsuarioAutenticado } from '../../types/express';
import type { EditarEtapaInput, IniciarEtapaInput } from './etapas.schema';

/** Orden fijo de las etapas de un proyecto */
export const ORDEN_ETAPAS: TipoEtapa[] = [TipoEtapa.PREINVERSION, TipoEtapa.EXPEDIENTE_TECNICO, TipoEtapa.SUPERVISION, TipoEtapa.LIQUIDACION];
const posicion = (t: TipoEtapa) => ORDEN_ETAPAS.indexOf(t);
const NOMBRE: Record<TipoEtapa, string> = {
  PREINVERSION: 'preinversión',
  EXPEDIENTE_TECNICO: 'expediente técnico',
  SUPERVISION: 'supervisión',
  LIQUIDACION: 'liquidación',
};

const incluir = {
  observadoPor: { select: { id: true, nombre: true } },
  encargados: { select: { usuario: { select: { id: true, nombre: true } } } },
} as const;

/** La etapa con su equipo como lista simple [{ id, nombre }] */
export function plana<T extends { encargados: { usuario: { id: number; nombre: string } }[] }>(e: T) {
  return { ...e, encargados: e.encargados.map((x) => x.usuario).sort((a, b) => a.nombre.localeCompare(b.nombre)) };
}

/**
 * Define el equipo de la etapa. Quien no tenga acceso al proyecto lo recibe en ese momento.
 * Devuelve quiénes entraron nuevos al equipo y a quiénes se les dio acceso al proyecto.
 */
async function ponerEquipo(etapaId: number, proyectoId: number, ids: number[]) {
  const unicos = [...new Set(ids)];
  const usuarios = await prisma.usuario.findMany({ where: { id: { in: unicos } }, select: { id: true, activo: true, rol: true, proyectosAsignados: { where: { proyectoId }, select: { proyectoId: true } } } });
  if (usuarios.length !== unicos.length || usuarios.some((u) => !u.activo)) throw AppError.badRequest('Una de las personas elegidas no existe o está desactivada');
  const sinAcceso = usuarios.filter((u) => u.rol !== 'ADMIN' && !u.proyectosAsignados.length).map((u) => u.id);
  const antes = (await prisma.etapaEncargado.findMany({ where: { etapaId }, select: { usuarioId: true } })).map((x) => x.usuarioId);
  await prisma.$transaction([
    prisma.usuarioProyecto.createMany({ data: sinAcceso.map((usuarioId) => ({ usuarioId, proyectoId })), skipDuplicates: true }),
    prisma.etapaEncargado.deleteMany({ where: { etapaId, usuarioId: { notIn: unicos } } }),
    prisma.etapaEncargado.createMany({ data: unicos.map((usuarioId) => ({ etapaId, usuarioId })), skipDuplicates: true }),
  ]);
  return { nuevos: unicos.filter((id) => !antes.includes(id)), conAccesoNuevo: sinAcceso };
}

/** Etapas del proyecto en su orden. El estado lo ven todos los asignados al proyecto. */
export async function listar(proyectoId: number) {
  const etapas = await prisma.etapa.findMany({ where: { proyectoId }, include: incluir });
  return etapas.sort((a, b) => posicion(a.tipo) - posicion(b.tipo)).map(plana);
}

async function buscar(id: number) {
  const etapa = await prisma.etapa.findUnique({ where: { id } });
  if (!etapa) throw AppError.notFound('Etapa no encontrada');
  return etapa;
}

/** ¿Existe una etapa posterior a esta en el mismo proyecto? */
async function tienePosterior(etapa: Etapa) {
  const otras = await prisma.etapa.findMany({ where: { proyectoId: etapa.proyectoId }, select: { tipo: true } });
  return otras.some((o) => posicion(o.tipo) > posicion(etapa.tipo));
}

/**
 * Inicia una etapa. Regla: la primera puede ser cualquiera; las siguientes solo si la última
 * existente está APROBADA, y nunca una etapa anterior a otra ya iniciada.
 */
export async function iniciar(proyectoId: number, data: IniciarEtapaInput) {
  const existentes = await prisma.etapa.findMany({ where: { proyectoId } });
  if (existentes.some((e) => e.tipo === data.tipo)) throw AppError.conflict(`La etapa de ${NOMBRE[data.tipo]} ya fue iniciada`);
  const ultima = existentes.sort((a, b) => posicion(b.tipo) - posicion(a.tipo))[0];
  if (ultima) {
    if (posicion(data.tipo) < posicion(ultima.tipo)) {
      throw AppError.conflict(`No se puede volver a ${NOMBRE[data.tipo]}: el proyecto ya está en ${NOMBRE[ultima.tipo]}`);
    }
    if (ultima.estado !== EstadoEtapa.APROBADO) {
      throw AppError.conflict(`Para iniciar ${NOMBRE[data.tipo]}, primero debe aprobarse la etapa de ${NOMBRE[ultima.tipo]}`);
    }
  }
  if (data.fechaInicio && data.fechaFin && data.fechaFin < data.fechaInicio) {
    throw AppError.badRequest('La fecha de fin debe ser posterior a la de inicio');
  }
  const creada = await prisma.etapa.create({
    data: { proyectoId, tipo: data.tipo, ...(data.fechaInicio && { fechaInicio: data.fechaInicio }), fechaFin: data.fechaFin ?? null },
  });
  const cambios = data.encargadosIds?.length ? await ponerEquipo(creada.id, proyectoId, data.encargadosIds) : { nuevos: [], conAccesoNuevo: [] };
  return { etapa: plana(await prisma.etapa.findUniqueOrThrow({ where: { id: creada.id }, include: incluir })), ...cambios };
}

export async function editarFechas(id: number, data: EditarEtapaInput) {
  const etapa = await buscar(id);
  const inicio = data.fechaInicio ?? etapa.fechaInicio;
  const fin = data.fechaFin === undefined ? etapa.fechaFin : data.fechaFin;
  if (fin && fin < inicio) throw AppError.badRequest('La fecha de fin debe ser posterior a la de inicio');
  await prisma.etapa.update({ where: { id }, data: { fechaInicio: inicio, fechaFin: fin } });
  const cambios = data.encargadosIds !== undefined ? await ponerEquipo(id, etapa.proyectoId, data.encargadosIds) : { nuevos: [], conAccesoNuevo: [] };
  return { etapa: plana(await prisma.etapa.findUniqueOrThrow({ where: { id }, include: incluir })), ...cambios };
}

/** El responsable (cualquier asignado al proyecto) envía la etapa a revisión de la jefatura */
export async function enviarARevision(usuario: UsuarioAutenticado, id: number) {
  const etapa = await buscar(id);
  await assertProjectAccess(usuario, etapa.proyectoId);
  // Solo el equipo de la etapa (o la jefatura) la envía a revisión
  if (usuario.rol !== 'ADMIN' && !(await prisma.etapaEncargado.findUnique({ where: { etapaId_usuarioId: { etapaId: id, usuarioId: usuario.id } } }))) {
    throw AppError.forbidden('Solo el equipo de esta etapa puede enviarla a revisión');
  }
  if (etapa.estado !== EstadoEtapa.EN_ELABORACION && etapa.estado !== EstadoEtapa.OBSERVADO) {
    throw AppError.conflict(etapa.estado === EstadoEtapa.EN_REVISION ? 'La etapa ya está en revisión' : 'La etapa ya está aprobada');
  }
  return prisma.etapa.update({ where: { id }, data: { estado: EstadoEtapa.EN_REVISION }, include: incluir });
}

export async function aprobar(id: number) {
  const etapa = await buscar(id);
  if (etapa.estado === EstadoEtapa.APROBADO) throw AppError.conflict('La etapa ya está aprobada');
  return prisma.etapa.update({
    where: { id },
    data: { estado: EstadoEtapa.APROBADO, fechaAprobacion: new Date(), observacion: null, observadoEn: null, observadoPorId: null },
    include: incluir,
  });
}

/** La jefatura observa con un comentario: el responsable corrige y vuelve a enviar */
export async function observar(id: number, observacion: string, jefaturaId: number) {
  const etapa = await buscar(id);
  if (etapa.estado === EstadoEtapa.APROBADO && (await tienePosterior(etapa))) {
    throw AppError.conflict('No se puede observar una etapa aprobada cuando ya se inició la siguiente');
  }
  return prisma.etapa.update({
    where: { id },
    data: { estado: EstadoEtapa.OBSERVADO, observacion, observadoEn: new Date(), observadoPorId: jefaturaId, fechaAprobacion: null },
    include: incluir,
  });
}

/** Solo la última etapa y sin documentos (para corregir un inicio por error) */
export async function eliminar(id: number) {
  const etapa = await buscar(id);
  if (await tienePosterior(etapa)) throw AppError.conflict('Solo se puede eliminar la última etapa del proyecto');
  if (await prisma.documento.count({ where: { etapaId: id } })) throw AppError.conflict('La etapa tiene documentos: elimínalos antes');
  await prisma.etapa.delete({ where: { id } });
}
