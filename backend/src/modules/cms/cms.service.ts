import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { open } from 'node:fs/promises';
import { Prisma } from '../../generated/prisma/client';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { storage, toStorageKey } from '../../config/storage';
import { contenidoSchema, PAGINAS_PLANTILLA, type ContenidoCms } from './cms.schema';
import { predeterminados } from './cms.defaults';
import { esImagenPermitida } from './cms.images';

export async function listar() {
  const guardados = await prisma.documentoCms.findMany({ orderBy: { clave: 'asc' } });
  const claves = new Set(guardados.map((d) => d.clave));
  return [...guardados, ...Object.entries(predeterminados).filter(([c]) => !claves.has(c)).map(([clave, borrador]) =>
    ({ clave, borrador, publicado: null, version: 0, publicadoEn: null, actualizadoEn: null }))];
}

/** Clave del documento al que pertenece un contenido */
const claveDe = (c: ContenidoCms) => (c.tipo === 'configuracion' ? 'configuracion' : `pagina.${c.slug}`);

/** Imágenes de la biblioteca que usa un contenido (solo las visibles, si se pide) */
function idsMedios(c: ContenidoCms, soloVisibles = false): number[] {
  const ids = c.tipo === 'pagina'
    ? [c.imagenSocialId, ...c.bloques.filter((b) => !soloVisibles || b.visible).map((b) => b.medioId)]
    : c.tipo === 'plantilla' ? [c.imagenSocialId, ...Object.values(c.fotos)] : [c.logoId];
  return ids.filter((id): id is number => id !== null);
}

async function validarContenido(clave: string, contenido: ContenidoCms) {
  if (clave !== claveDe(contenido)) throw AppError.badRequest('La clave no coincide con el contenido');
  // Las páginas originales se editan sobre su plantilla; los bloques eran del editor anterior
  if (contenido.tipo === 'pagina' && (PAGINAS_PLANTILLA as readonly string[]).includes(contenido.slug))
    throw AppError.badRequest('Esta versión se hizo con el editor anterior y ya no se puede usar en esta página');
  const unicos = [...new Set(idsMedios(contenido))];
  if (unicos.length && await prisma.medioCms.count({ where: { id: { in: unicos } } }) !== unicos.length)
    throw AppError.badRequest('Una de las imágenes seleccionadas ya no existe');
}

/** Control optimista: dos editores no pueden sobrescribir sus cambios silenciosamente. */
export async function cambiar(clave: string, version: number, autorId: number, accion: 'GUARDAR' | 'PUBLICAR' | 'RETIRAR' | 'RESTAURAR', contenido?: ContenidoCms, revisionId?: number) {
  try {
    return await prisma.$transaction(async (tx) => {
      const autor = await tx.usuario.findUniqueOrThrow({ where: { id: autorId }, select: { nombre: true } });
      const actual = await tx.documentoCms.findUnique({ where: { clave } });
      if ((actual?.version ?? 0) !== version) throw AppError.conflict('Otra persona cambió este documento. Recarga antes de guardar.');
      if (!actual && accion !== 'GUARDAR') throw AppError.notFound('Guarda primero el borrador');
      let siguiente = contenido ?? (actual?.borrador as ContenidoCms);
      if (accion === 'RESTAURAR') {
        const revision = await tx.revisionCms.findFirst({ where: { id: revisionId, documentoClave: clave } });
        if (!revision) throw AppError.notFound('Revisión no encontrada');
        siguiente = contenidoSchema.parse(revision.contenido);
      }
      siguiente = contenidoSchema.parse(siguiente);
      await validarContenido(clave, siguiente);
      const json = siguiente as Prisma.InputJsonValue;
      const datos = {
        borrador: json, version: version + 1,
        ...(accion === 'PUBLICAR' ? { publicado: json, publicadoEn: new Date() } : {}),
        ...(accion === 'RETIRAR' ? { publicado: Prisma.DbNull, publicadoEn: null } : {}),
      };
      if (actual) {
        const r = await tx.documentoCms.updateMany({ where: { clave, version }, data: datos });
        if (!r.count) throw AppError.conflict('Otra persona cambió este documento. Recarga antes de guardar.');
      } else await tx.documentoCms.create({ data: { clave, ...datos } });
      await tx.revisionCms.create({ data: { documentoClave: clave, contenido: json, accion, autorId, autorNombre: autor.nombre } });
      return tx.documentoCms.findUniqueOrThrow({ where: { clave } });
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')
      throw AppError.conflict('Otra persona creó este documento. Recarga antes de guardar.');
    throw err;
  }
}

export function historial(clave: string) {
  return prisma.revisionCms.findMany({ where: { documentoClave: clave }, orderBy: { id: 'desc' }, take: 100 });
}

/**
 * Documentos publicados y válidos. Uno que no cumpla el esquema (p. ej. guardado con una versión
 * anterior) se omite y se registra: nunca debe dejar sin contenido al resto de la web.
 */
export async function publicados(): Promise<Record<string, ContenidoCms>> {
  const documentos = await prisma.documentoCms.findMany({ where: { publicado: { not: Prisma.DbNull } }, select: { clave: true, publicado: true } });
  const validos: Record<string, ContenidoCms> = {};
  for (const d of documentos) {
    const r = contenidoSchema.safeParse(d.publicado);
    if (r.success) validos[d.clave] = r.data;
    else console.error(`[CMS] Documento publicado inválido omitido: ${d.clave}`);
  }
  return validos;
}

export async function mediosPublicados() {
  const docs = Object.values(await publicados());
  const ids = docs.flatMap((d) => idsMedios(d, true));
  return (await prisma.medioCms.findMany({ where: { id: { in: ids } } })).map(medioPublico);
}

export async function crearVistaPrevia(clave: string, version: number, autorId: number) {
  const doc = await prisma.documentoCms.findUnique({ where: { clave } });
  if (!doc || doc.version !== version) throw AppError.conflict('Guarda el borrador antes de abrir la vista previa');
  const token = jwt.sign({ purpose: 'cms-preview', clave, version, autorId }, env.JWT_SECRET, { expiresIn: '10m' });
  return { url: urlVistaPrevia(contenidoSchema.parse(doc.borrador), token), minutos: 10 };
}

/** Página de la web donde se revisa un contenido: el diseño, los colores y el menú, sobre la página de inicio real */
function urlVistaPrevia(contenido: ContenidoCms, token: string) {
  const base = env.CMS_WEB_URL.replace(/\/$/, '');
  if (contenido.tipo === 'configuracion') return `${base}/index.php?vista_previa=${token}`;
  // Las páginas originales se ven en su propia plantilla (index.php, nosotros.php…)
  if (contenido.tipo === 'plantilla') return `${base}/${contenido.slug === 'inicio' ? 'index' : contenido.slug}.php?vista_previa=${token}`;
  const slug = contenido.slug;
  return `${base}/${slug === 'contacto' ? 'contacto.php?' : `pagina.php?slug=${slug}&`}vista_previa=${token}`;
}

// ---------- Vista en vivo: lo que se está editando, todavía SIN guardar ----------
// Se guarda solo en memoria unos minutos (no crea versiones ni historial). Con varias instancias de la API
// haría falta un almacén compartido; el despliegue actual usa una sola.
const VIVO_MS = 10 * 60_000;
const MAX_VIVO = 500;
const enVivo = new Map<string, { clave: string; contenido: ContenidoCms; autorId: number; expira: number }>();

export function crearVistaEnVivo(clave: string, contenido: ContenidoCms, autorId: number) {
  if (clave !== claveDe(contenido)) throw AppError.badRequest('El contenido no corresponde a este documento');
  const ahora = Date.now();
  for (const [id, v] of enVivo) if (v.expira < ahora) enVivo.delete(id);
  while (enVivo.size >= MAX_VIVO) enVivo.delete(enVivo.keys().next().value!);
  const id = randomUUID();
  enVivo.set(id, { clave, contenido, autorId, expira: ahora + VIVO_MS });
  const token = jwt.sign({ purpose: 'cms-preview-live', id, autorId }, env.JWT_SECRET, { expiresIn: '10m' });
  return { url: urlVistaPrevia(contenido, token) };
}

export async function leerVistaPrevia(token: string) {
  let payload: jwt.JwtPayload;
  try {
    const p = jwt.verify(token, env.JWT_SECRET);
    if (typeof p === 'string' || typeof p.autorId !== 'number') throw new Error();
    if (p.purpose === 'cms-preview-live' ? typeof p.id !== 'string' : p.purpose !== 'cms-preview' || typeof p.clave !== 'string') throw new Error();
    payload = p;
  } catch { throw AppError.unauthorized('La vista previa expiró o no es válida'); }
  const autor = await prisma.usuario.findUnique({ where: { id: payload.autorId } });
  if (!autor?.activo || (autor.rol !== 'ADMIN' && !autor.puedeEditarWeb)) throw AppError.forbidden();
  if (payload.purpose === 'cms-preview-live') {
    const vivo = enVivo.get(payload.id as string);
    if (!vivo || vivo.expira < Date.now() || vivo.autorId !== payload.autorId) throw AppError.unauthorized('La vista previa expiró o no es válida');
    return { clave: vivo.clave, contenido: vivo.contenido };
  }
  const doc = await prisma.documentoCms.findUnique({ where: { clave: payload.clave } });
  if (!doc || doc.version !== payload.version) throw AppError.conflict('El borrador cambió. Genera otra vista previa');
  return { clave: doc.clave, contenido: doc.borrador };
}

/** true si la imagen está en el borrador de una vista previa válida (sin import dinámico) */
export async function medioEnVistaPrevia(token: string, id: number) {
  const { contenido } = await leerVistaPrevia(token);
  return idsMedios(contenidoSchema.parse(contenido)).includes(id);
}

export async function editarMedio(id: number, textoAlternativo: string) {
  await prisma.medioCms.update({ where: { id }, data: { textoAlternativo } }); // inexistente -> P2025 -> 404
}

const medioPublico = ({ archivo, ...m }: { archivo: string; id: number; nombre: string; textoAlternativo: string; tamano: number; creadoEn: Date }) =>
  ({ ...m, url: `/cms/medios/${m.id}/archivo` });
export async function medios() {
  return (await prisma.medioCms.findMany({ orderBy: { id: 'desc' } })).map(medioPublico);
}
export async function subirMedio(archivo?: Express.Multer.File) {
  if (!archivo) throw AppError.badRequest('Adjunta una imagen');
  const handle = await open(archivo.path, 'r');
  try {
    const firma = Buffer.alloc(12);
    const { bytesRead } = await handle.read(firma, 0, 12, 0);
    if (!esImagenPermitida(firma.subarray(0, bytesRead), archivo.mimetype)) throw AppError.badRequest('El archivo no corresponde a una imagen JPG, PNG o WEBP');
  } finally { await handle.close(); }
  return medioPublico(await prisma.medioCms.create({ data: { archivo: toStorageKey(archivo.path), nombre: archivo.originalname, tamano: archivo.size } }));
}
export async function archivoMedio(id: number, preview = false) {
  const medio = await prisma.medioCms.findUnique({ where: { id } });
  if (!medio || !(await storage.exists(medio.archivo))) throw AppError.notFound('Imagen no encontrada');
  if (!preview) {
    const docs = Object.values(await publicados());
    const usado = docs.some((d) => idsMedios(d, true).includes(id));
    if (!usado) throw AppError.notFound('Imagen no publicada');
  }
  return medio.archivo; // key del almacenamiento
}
