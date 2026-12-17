import { Prisma, type Sitio } from '../../generated/prisma/client';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { cargarClaves } from '../sitio/sitio.service';
import { cargarProyectosIniciales } from '../portafolio/portafolio.service';
import type { ActualizarSitioInput, CrearSitioInput } from './sitios.schema';

// Las webs cambian muy poco y se consultan en cada petición (contenido público y CORS): se guardan
// un minuto en memoria y se recargan al crear o editar una. Con varias instancias de la API, otra
// instancia tarda como máximo ese minuto en enterarse.
const CACHE_MS = 60_000;
let cache: { sitios: Sitio[]; expira: number } | null = null;

export async function todos(): Promise<Sitio[]> {
  if (cache && cache.expira > Date.now()) return cache.sitios;
  const sitios = await prisma.sitio.findMany({ orderBy: { id: 'asc' } });
  cache = { sitios, expira: Date.now() + CACHE_MS };
  return sitios;
}

export function olvidarCache() {
  cache = null;
}

/** La web principal es la primera (la de INGELOP): la que se usa cuando no se indica ninguna */
export async function principal(): Promise<Sitio> {
  const [primera] = await todos();
  if (!primera) throw new AppError(500, 'No hay ninguna web registrada. Aplica las migraciones de la base de datos.');
  return primera;
}

export const esPrincipal = async (sitio: Sitio) => (await principal()).id === sitio.id;

export async function porId(id: number) {
  return (await todos()).find((s) => s.id === id) ?? null;
}

export async function porSlug(slug: string) {
  return (await todos()).find((s) => s.slug === slug) ?? null;
}

/**
 * Dirección pública de la web, sin "/" final. La principal usa CMS_WEB_URL mientras no tenga una propia
 * (así sigue igual que antes); otra web sin dirección devuelve ''.
 */
export async function urlPublica(sitio: Sitio) {
  if (sitio.url) return sitio.url.replace(/\/$/, '');
  return (await esPrincipal(sitio)) ? env.CMS_WEB_URL.replace(/\/$/, '') : '';
}

/** Dirección donde abrir la vista previa: la de la web o, si aún no tiene, la principal (la vista previa lleva su propio contenido) */
export async function urlVistaPrevia(sitio: Sitio) {
  return (await urlPublica(sitio)) || env.CMS_WEB_URL.replace(/\/$/, '');
}

/** Orígenes (esquema://host[:puerto]) de las webs activas: se agregan solos a CORS */
export async function origenesActivos(): Promise<string[]> {
  const origenes: string[] = [];
  for (const s of await todos()) {
    if (!s.activo || !s.url) continue;
    try { origenes.push(new URL(s.url).origin); } catch { /* dirección inválida: se ignora */ }
  }
  return origenes;
}

/** Intranet: todas las webs con lo que tiene cada una */
export async function listar() {
  const principalId = (await principal()).id;
  const sitios = await prisma.sitio.findMany({
    orderBy: { id: 'asc' },
    include: { _count: { select: { servicios: { where: { activo: true } }, proyectos: { where: { activo: true } }, documentos: { where: { publicado: { not: Prisma.DbNull } } } } } },
  });
  const nuevos = await prisma.mensajeContacto.groupBy({ by: ['sitioId'], where: { estado: 'NUEVO' }, _count: { _all: true } });
  const porSitio = new Map(nuevos.map((n) => [n.sitioId, n._count._all]));
  return Promise.all(sitios.map(async ({ _count, ...s }) => ({
    ...s,
    principal: s.id === principalId,
    urlPublica: await urlPublica(s),
    resumen: { servicios: _count.servicios, proyectos: _count.proyectos, publicados: _count.documentos, mensajesNuevos: porSitio.get(s.id) ?? 0 },
  })));
}

export async function crear({ slug, nombre, url }: CrearSitioInput) {
  try {
    const sitio = await prisma.sitio.create({ data: { slug, nombre, url: url ?? null } });
    olvidarCache();
    await cargarClaves(sitio.id); // teléfono, correo, redes… vacíos y ocultos, como en la web principal
    await cargarProyectosIniciales(sitio.id); // los 5 proyectos realizados iniciales por especialidad
    return sitio;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')
      throw AppError.conflict('Ya existe una web con ese identificador');
    throw err;
  }
}

export async function actualizar(id: number, data: ActualizarSitioInput) {
  const sitio = await prisma.sitio.findUnique({ where: { id } });
  if (!sitio) throw AppError.notFound('Web no encontrada');
  if (data.activo === false && id === (await principal()).id) throw AppError.badRequest('La web principal no se puede pausar');
  const actualizado = await prisma.sitio.update({ where: { id }, data });
  olvidarCache();
  return actualizado;
}
