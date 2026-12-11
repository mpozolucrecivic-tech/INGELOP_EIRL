import type { Servicio } from '../../generated/prisma/client';
import { prisma } from '../../config/prisma';
import { storage, toStorageKey } from '../../config/storage';
import { AppError } from '../../utils/AppError';
import type { ActualizarServicioInput, CrearServicioInput } from './servicios.schema';

/**
 * Respuesta pública: nunca expone la ruta interna del archivo.
 * fotoUrl es relativa a la URL base de la API (ej. "/servicios/3/foto?v=1696000000000");
 * ?v= cambia al actualizar el servicio para que el navegador no muestre una foto vieja.
 */
// sitioId tampoco sale: la web ya sabe cuál es y la respuesta queda igual que antes de que hubiera varias webs
const aPublico = ({ foto, sitioId: _sitioId, ...servicio }: Servicio) => ({
  ...servicio,
  fotoUrl: foto ? `/servicios/${servicio.id}/foto?v=${servicio.actualizadoEn.getTime()}` : null,
});

const orden = [{ orden: 'asc' as const }, { id: 'asc' as const }];

/** Web pública: solo los activos de una web, en el orden definido por la empresa */
export async function listarActivos(sitioId: number) {
  const servicios = await prisma.servicio.findMany({ where: { sitioId, activo: true }, orderBy: orden });
  return servicios.map(aPublico);
}

/** Intranet (ADMIN): todos, incluidos los inactivos */
export async function listarTodos(sitioId: number) {
  const servicios = await prisma.servicio.findMany({ where: { sitioId }, orderBy: orden });
  return servicios.map(aPublico);
}

/** Sin sitioId (foto pública) busca en todas las webs; con él, solo en esa web */
async function buscar(id: number, sitioId?: number) {
  const servicio = await prisma.servicio.findUnique({ where: { id } });
  if (!servicio || (sitioId !== undefined && servicio.sitioId !== sitioId)) throw AppError.notFound('Servicio no encontrado');
  return servicio;
}

export async function crear(sitioId: number, data: CrearServicioInput) {
  // Sin orden explícito, el servicio nuevo va al final de su web
  const ordenFinal = data.orden ?? ((await prisma.servicio.aggregate({ where: { sitioId }, _max: { orden: true } }))._max.orden ?? 0) + 1;
  const servicio = await prisma.servicio.create({ data: { ...data, sitioId, orden: ordenFinal } }); // slug duplicado en la misma web -> 409
  return aPublico(servicio);
}

export async function actualizar(sitioId: number, id: number, data: ActualizarServicioInput) {
  await buscar(id, sitioId);
  return aPublico(await prisma.servicio.update({ where: { id }, data }));
}

/** Baja lógica: deja de mostrarse en la web, pero se conserva para poder reactivarlo */
export async function desactivar(sitioId: number, id: number) {
  await buscar(id, sitioId);
  await prisma.servicio.update({ where: { id }, data: { activo: false } });
}

/** Ruta local de la foto. Solo se sirven fotos de servicios activos (la web es pública). */
export async function obtenerFoto(id: number, incluirInactivos = false) {
  const servicio = await buscar(id);
  if ((!servicio.activo && !incluirInactivos) || !servicio.foto || !(await storage.exists(servicio.foto))) {
    throw AppError.notFound('El servicio no tiene foto');
  }
  return servicio.foto; // key del almacenamiento
}

/**
 * Reemplaza la foto. Si falla la BD, el middleware de subida borra el archivo nuevo;
 * si la BD se actualiza, se borra la foto anterior.
 */
export async function cambiarFoto(sitioId: number, id: number, archivo: Express.Multer.File | undefined) {
  if (!archivo) throw AppError.badRequest('Adjunta una foto en el campo "archivo"');
  const anterior = await buscar(id, sitioId);
  const servicio = await prisma.servicio.update({ where: { id }, data: { foto: toStorageKey(archivo.path) } });
  if (anterior.foto) await storage.remove(anterior.foto).catch(() => {});
  return aPublico(servicio);
}

/** Quita la foto: la web vuelve a mostrar el icono */
export async function quitarFoto(sitioId: number, id: number) {
  const anterior = await buscar(id, sitioId);
  const servicio = await prisma.servicio.update({ where: { id }, data: { foto: null } });
  if (anterior.foto) await storage.remove(anterior.foto).catch(() => {});
  return aPublico(servicio);
}
