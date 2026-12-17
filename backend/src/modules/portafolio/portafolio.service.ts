import { ZodError } from 'zod';
import type { ProyectoWeb } from '../../generated/prisma/client';
import { prisma } from '../../config/prisma';
import { storage, toStorageKey } from '../../config/storage';
import { AppError } from '../../utils/AppError';
import { PROYECTOS_WEB_INICIALES } from './portafolio.defaults';
import type { ActualizarProyectoWebInput, CrearProyectoWebInput } from './portafolio.schema';

export { PROYECTOS_WEB_INICIALES };

/** Crea los 5 proyectos iniciales en una web si todavía no tiene ninguno. */
export async function cargarProyectosIniciales(sitioId: number, db: Pick<typeof prisma, 'proyectoWeb'> = prisma) {
  if ((await db.proyectoWeb.count({ where: { sitioId } })) > 0) return 0;
  const { count } = await db.proyectoWeb.createMany({
    data: PROYECTOS_WEB_INICIALES.map((p, orden) => ({
      sitioId,
      titulo: p.titulo,
      rubro: p.rubro,
      detalle: p.detalle,
      orden,
      activo: true,
    })),
  });
  return count;
}

/** Nunca expone la ruta interna: fotoUrl es relativa a la URL de la API y cambia con ?v= al editar */
const aPublico = ({ foto, sitioId: _sitioId, ...p }: ProyectoWeb) => ({
  ...p,
  fotoUrl: foto ? `/portafolio/${p.id}/foto?v=${p.actualizadoEn.getTime()}` : null,
});

const orden = [{ orden: 'asc' as const }, { id: 'asc' as const }];

/** Web pública: solo los activos, en el orden definido */
export async function listarPublicos(sitioId: number) {
  return (await prisma.proyectoWeb.findMany({ where: { sitioId, activo: true }, orderBy: orden })).map((p) => {
    // El registro interno del que salió no le interesa a la web
    const { experienciaId: _experienciaId, ...publico } = aPublico(p);
    return publico;
  });
}

/** Intranet (ADMIN): todos, incluidos los ocultos */
export async function listarTodos(sitioId: number) {
  return (await prisma.proyectoWeb.findMany({ where: { sitioId }, orderBy: orden })).map(aPublico);
}

/** Sin sitioId (foto pública) busca en todas las webs; con él, solo en esa web */
async function buscar(id: number, sitioId?: number) {
  const proyecto = await prisma.proyectoWeb.findUnique({ where: { id } });
  if (!proyecto || (sitioId !== undefined && proyecto.sitioId !== sitioId)) throw AppError.notFound('Proyecto realizado no encontrado');
  return proyecto;
}

/** Un servicio acreditado se publica una sola vez */
async function assertExperiencia(experienciaId: number | null | undefined, proyectoId?: number) {
  if (!experienciaId) return;
  const invalido = (message: string) => new ZodError([{ code: 'custom', path: ['body', 'experienciaId'], message }]);
  const e = await prisma.experienciaAcreditada.findUnique({ where: { id: experienciaId }, select: { proyectoWeb: { select: { id: true, titulo: true } } } });
  if (!e) throw invalido('El servicio acreditado no existe');
  if (e.proyectoWeb && e.proyectoWeb.id !== proyectoId) throw AppError.conflict(`Ese servicio ya está en la web como «${e.proyectoWeb.titulo}»`);
}

export async function crear(sitioId: number, data: CrearProyectoWebInput) {
  await assertExperiencia(data.experienciaId);
  const ordenFinal = data.orden ?? ((await prisma.proyectoWeb.aggregate({ where: { sitioId }, _max: { orden: true } }))._max.orden ?? 0) + 1;
  return aPublico(await prisma.proyectoWeb.create({ data: { ...data, sitioId, orden: ordenFinal } }));
}

export async function actualizar(sitioId: number, id: number, data: ActualizarProyectoWebInput) {
  await buscar(id, sitioId);
  await assertExperiencia(data.experienciaId, id);
  return aPublico(await prisma.proyectoWeb.update({ where: { id }, data }));
}

/** Baja lógica: deja de verse en la web, pero se conserva */
export async function ocultar(sitioId: number, id: number) {
  await buscar(id, sitioId);
  await prisma.proyectoWeb.update({ where: { id }, data: { activo: false } });
}

/** Ruta local de la foto. Solo se sirven fotos de proyectos activos (la web es pública). */
export async function obtenerFoto(id: number) {
  const p = await buscar(id);
  if (!p.activo || !p.foto || !(await storage.exists(p.foto))) throw AppError.notFound('El proyecto no tiene foto');
  return p.foto; // key del almacenamiento
}

/** Reemplaza la foto. Si falla la BD, el middleware borra el archivo nuevo; si no, se borra la anterior. */
export async function cambiarFoto(sitioId: number, id: number, archivo: Express.Multer.File | undefined) {
  if (!archivo) throw AppError.badRequest('Adjunta una foto en el campo "archivo"');
  const anterior = await buscar(id, sitioId);
  const p = await prisma.proyectoWeb.update({ where: { id }, data: { foto: toStorageKey(archivo.path) } });
  if (anterior.foto) await storage.remove(anterior.foto).catch(() => {});
  return aPublico(p);
}

export async function quitarFoto(sitioId: number, id: number) {
  const anterior = await buscar(id, sitioId);
  const p = await prisma.proyectoWeb.update({ where: { id }, data: { foto: null } });
  if (anterior.foto) await storage.remove(anterior.foto).catch(() => {});
  return aPublico(p);
}
