import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { open } from 'node:fs/promises';
import { Prisma, type Sitio } from '../../generated/prisma/client';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { storage, toStorageKey } from '../../config/storage';
import { contenidoSchema, PAGINAS_PLANTILLA, type ContenidoCms } from './cms.schema';
import { predeterminados } from './cms.defaults';
import { esImagenPermitida } from './cms.images';
import { esPrincipal, porId, principal, urlVistaPrevia as baseVistaPrevia } from '../sitios/sitios.service';

/** Documentos iniciales de una web nueva: los mismos de INGELOP, pero con su propio nombre */
async function predeterminadosDe(sitio: Sitio): Promise<Record<string, ContenidoCms>> {
  if (await esPrincipal(sitio)) return predeterminados;
  const config = predeterminados.configuracion;
  return { ...predeterminados, configuracion: config.tipo === 'configuracion' ? { ...config, nombre: sitio.nombre, subtitulo: '', descripcion: '' } : config };
}

export async function listar(sitio: Sitio) {
  const guardados = await prisma.documentoCms.findMany({ where: { sitioId: sitio.id }, orderBy: { clave: 'asc' } });
  const claves = new Set(guardados.map((d) => d.clave));
  return [...guardados, ...Object.entries(await predeterminadosDe(sitio)).filter(([c]) => !claves.has(c)).map(([clave, borrador]) =>
    ({ sitioId: sitio.id, clave, borrador, publicado: null, version: 0, publicadoEn: null, actualizadoEn: null }))];
}

/** Clave del documento al que pertenece un contenido */
const claveDe = (c: ContenidoCms) => (c.tipo === 'configuracion' ? 'configuracion' : `pagina.${c.slug}`);

/** Imágenes de la biblioteca que usa un contenido (solo las visibles, si se pide) */
function idsMedios(c: ContenidoCms, soloVisibles = false): number[] {
  const deBloques = (bloques: { visible: boolean; medioId: number | null; tarjetas: { medioId: number | null }[] }[]) =>
    bloques
      .filter((b) => !soloVisibles || b.visible)
      .flatMap((b) => [b.medioId, ...b.tarjetas.map((t) => t.medioId)]);
  const ids = c.tipo === 'pagina'
    ? [c.imagenSocialId, ...deBloques(c.bloques)]
    : c.tipo === 'plantilla'
      ? [
          c.imagenSocialId,
          ...Object.values(c.fotos),
          ...deBloques(c.bloques),
          ...Object.values(c.listas).flatMap((lista) => lista.map((t) => t.medioId)),
        ]
      : [c.logoId];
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
export async function cambiar(sitioId: number, clave: string, version: number, autorId: number, accion: 'GUARDAR' | 'PUBLICAR' | 'RETIRAR' | 'RESTAURAR', contenido?: ContenidoCms, revisionId?: number) {
  const id = { sitioId_clave: { sitioId, clave } };
  try {
    return await prisma.$transaction(async (tx) => {
      const autor = await tx.usuario.findUniqueOrThrow({ where: { id: autorId }, select: { nombre: true } });
      const actual = await tx.documentoCms.findUnique({ where: id });
      if ((actual?.version ?? 0) !== version) throw AppError.conflict('Otra persona cambió este documento. Recarga antes de guardar.');
      if (!actual && accion !== 'GUARDAR') throw AppError.notFound('Guarda primero el borrador');
      let siguiente = contenido ?? (actual?.borrador as ContenidoCms);
      if (accion === 'RESTAURAR') {
        const revision = await tx.revisionCms.findFirst({ where: { id: revisionId, sitioId, documentoClave: clave } });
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
        const r = await tx.documentoCms.updateMany({ where: { sitioId, clave, version }, data: datos });
        if (!r.count) throw AppError.conflict('Otra persona cambió este documento. Recarga antes de guardar.');
      } else await tx.documentoCms.create({ data: { sitioId, clave, ...datos } });
      await tx.revisionCms.create({ data: { sitioId, documentoClave: clave, contenido: json, accion, autorId, autorNombre: autor.nombre } });
      return tx.documentoCms.findUniqueOrThrow({ where: id });
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')
      throw AppError.conflict('Otra persona creó este documento. Recarga antes de guardar.');
    throw err;
  }
}

export function historial(sitioId: number, clave: string) {
  return prisma.revisionCms.findMany({ where: { sitioId, documentoClave: clave }, orderBy: { id: 'desc' }, take: 100 });
}

/**
 * Documentos publicados y válidos de una web. Uno que no cumpla el esquema (p. ej. guardado con una versión
 * anterior) se omite y se registra: nunca debe dejar sin contenido al resto de la web.
 */
export async function publicados(sitioId: number): Promise<Record<string, ContenidoCms>> {
  const documentos = await prisma.documentoCms.findMany({ where: { sitioId, publicado: { not: Prisma.DbNull } }, select: { clave: true, publicado: true } });
  const validos: Record<string, ContenidoCms> = {};
  for (const d of documentos) {
    const r = contenidoSchema.safeParse(d.publicado);
    if (r.success) validos[d.clave] = r.data;
    else console.error(`[CMS] Documento publicado inválido omitido: web ${sitioId}, ${d.clave}`);
  }
  return validos;
}

/** Publicados de TODAS las webs activas: la biblioteca de fotos es compartida */
async function publicadosDeTodas(): Promise<ContenidoCms[]> {
  const documentos = await prisma.documentoCms.findMany({ where: { publicado: { not: Prisma.DbNull }, sitio: { activo: true } }, select: { publicado: true } });
  return documentos.flatMap((d) => { const r = contenidoSchema.safeParse(d.publicado); return r.success ? [r.data] : []; });
}

export async function mediosPublicados(sitioId: number) {
  const docs = Object.values(await publicados(sitioId));
  const ids = docs.flatMap((d) => idsMedios(d, true));
  return (await prisma.medioCms.findMany({ where: { id: { in: ids } } })).map(medioPublico);
}

export async function crearVistaPrevia(sitio: Sitio, clave: string, version: number, autorId: number) {
  const doc = await prisma.documentoCms.findUnique({ where: { sitioId_clave: { sitioId: sitio.id, clave } } });
  if (!doc || doc.version !== version) throw AppError.conflict('Guarda el borrador antes de abrir la vista previa');
  const token = jwt.sign({ purpose: 'cms-preview', sitioId: sitio.id, clave, version, autorId }, env.JWT_SECRET, { expiresIn: '10m' });
  return { url: urlVistaPrevia(await baseVistaPrevia(sitio), contenidoSchema.parse(doc.borrador), token), minutos: 10 };
}

/**
 * Página de la web donde se revisa un contenido: el diseño, los colores y el menú, sobre la página de inicio real.
 * El token lleva la web: aunque se abra en la dirección de otra, se ve el contenido de la suya.
 */
function urlVistaPrevia(base: string, contenido: ContenidoCms, token: string) {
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
const enVivo = new Map<string, { sitioId: number; clave: string; contenido: ContenidoCms; autorId: number; expira: number }>();

export async function crearVistaEnVivo(sitio: Sitio, clave: string, contenido: ContenidoCms, autorId: number) {
  if (clave !== claveDe(contenido)) throw AppError.badRequest('El contenido no corresponde a este documento');
  const ahora = Date.now();
  for (const [id, v] of enVivo) if (v.expira < ahora) enVivo.delete(id);
  while (enVivo.size >= MAX_VIVO) enVivo.delete(enVivo.keys().next().value!);
  const id = randomUUID();
  enVivo.set(id, { sitioId: sitio.id, clave, contenido, autorId, expira: ahora + VIVO_MS });
  const token = jwt.sign({ purpose: 'cms-preview-live', id, autorId }, env.JWT_SECRET, { expiresIn: '10m' });
  return { url: urlVistaPrevia(await baseVistaPrevia(sitio), contenido, token) };
}

export async function leerVistaPrevia(token: string) {
  let payload: jwt.JwtPayload;
  try {
    const p = jwt.verify(token, env.JWT_SECRET);
    if (typeof p === 'string' || typeof p.autorId !== 'number') throw new Error();
    if (p.purpose === 'cms-preview-live' ? typeof p.id !== 'string' : p.purpose !== 'cms-preview' || typeof p.clave !== 'string') throw new Error();
    // Los enlaces creados antes de que hubiera varias webs no llevan sitioId: son de la principal
    if (p.sitioId !== undefined && typeof p.sitioId !== 'number') throw new Error();
    payload = p;
  } catch { throw AppError.unauthorized('La vista previa expiró o no es válida'); }
  const autor = await prisma.usuario.findUnique({ where: { id: payload.autorId } });
  if (!autor?.activo || (autor.rol !== 'ADMIN' && !autor.puedeEditarWeb)) throw AppError.forbidden();
  if (payload.purpose === 'cms-preview-live') {
    const vivo = enVivo.get(payload.id as string);
    if (!vivo || vivo.expira < Date.now() || vivo.autorId !== payload.autorId) throw AppError.unauthorized('La vista previa expiró o no es válida');
    return { sitio: await sitioDeVistaPrevia(vivo.sitioId), clave: vivo.clave, contenido: vivo.contenido };
  }
  const sitio = await sitioDeVistaPrevia(payload.sitioId as number | undefined);
  const doc = await prisma.documentoCms.findUnique({ where: { sitioId_clave: { sitioId: sitio.id, clave: payload.clave } } });
  if (!doc || doc.version !== payload.version) throw AppError.conflict('El borrador cambió. Genera otra vista previa');
  return { sitio, clave: doc.clave, contenido: doc.borrador };
}

/** Web de una vista previa (pausada también: se puede revisar antes de activarla) */
async function sitioDeVistaPrevia(sitioId: number | undefined) {
  const sitio = sitioId === undefined ? await principal() : await porId(sitioId);
  if (!sitio) throw AppError.unauthorized('La vista previa expiró o no es válida');
  return sitio;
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
    const docs = await publicadosDeTodas();
    const usado = docs.some((d) => idsMedios(d, true).includes(id));
    if (!usado) throw AppError.notFound('Imagen no publicada');
  }
  return medio.archivo; // key del almacenamiento
}
