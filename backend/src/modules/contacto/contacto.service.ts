import { Prisma, type MensajeContacto, type Sitio } from '../../generated/prisma/client';
import { ZodError } from 'zod';
import { env } from '../../config/env';
import { enviarEnSegundoPlano, escaparHtml } from '../../config/mailer';
import { prisma } from '../../config/prisma';
import { storage, toStorageKey } from '../../config/storage';
import { AppError } from '../../utils/AppError';
import { verificarFirmaArchivo } from '../../utils/firmaArchivo';
import type { ActualizarMensajeInput, CrearMensajeInput, ListarMensajesQuery } from './contacto.schema';
import { esPrincipal } from '../sitios/sitios.service';

const TIPOS_CLIENTE: Record<string, string> = {
  MUNICIPALIDAD: 'Municipalidad',
  GOBIERNO_REGIONAL: 'Gobierno regional',
  EMPRESA_PRIVADA: 'Empresa privada',
  PERSONA: 'Persona',
};
const TIPOS: Record<string, string> = { CONTACTO: 'Contacto', CONSULTA_TECNICA: 'Consulta técnica' };

/**
 * Guarda un mensaje del formulario de la web.
 * Devuelve false si era un bot (campo trampa lleno): no se guarda, pero se le responde igual que a una persona.
 */
export async function crear(sitio: Sitio, { sitio_web, servicio, ...data }: CrearMensajeInput, ip: string | undefined, archivo?: Express.Multer.File) {
  if (sitio_web) {
    if (archivo) await storage.remove(toStorageKey(archivo.path)).catch(() => {});
    return false;
  }
  if (archivo) await verificarFirmaArchivo(archivo.path, archivo.originalname);

  const servicioElegido = servicio
    ? await prisma.servicio.findFirst({ where: { sitioId: sitio.id, slug: servicio, activo: true }, select: { nombre: true } })
    : null;
  if (servicio && !servicioElegido) {
    // Mismo formato 422 que el middleware validate
    throw new ZodError([{ code: 'custom', path: ['body', 'servicio'], message: 'Selecciona un servicio de la lista.' }]);
  }

  const mensaje = await prisma.mensajeContacto.create({ data: {
      ...data,
      sitioId: sitio.id,
      servicioSlug: servicio,
      ip,
      ...(archivo && { adjuntoRuta: toStorageKey(archivo.path), adjuntoNombre: archivo.originalname.slice(0, 200), adjuntoTamano: archivo.size }),
    },
  });
  // El mensaje ya está guardado: si el correo falla, no se pierde ni se demora la respuesta.
  // Los de la web principal se avisan igual que siempre; los de otra web dicen de cuál llegaron.
  const web = (await esPrincipal(sitio)) ? null : sitio.nombre;
  if (env.CONTACTO_EMAIL) enviarEnSegundoPlano(avisoMensaje(mensaje, servicioElegido?.nombre ?? null, web), `aviso del mensaje ${mensaje.id}`);
  return true;
}

/** Correo a la empresa con el mensaje completo; "Responder" va directo a quien escribió */
function avisoMensaje(m: MensajeContacto, servicioNombre: string | null, web: string | null) {
  const filas: [string, string | null][] = [
    ['Web', web],
    ['Nombre', m.nombre],
    ['Correo', m.correo],
    ['Teléfono', m.telefono],
    ['Entidad / empresa', m.entidad],
    ['Tipo', TIPOS[m.tipo] ?? m.tipo],
    ['Servicio de interés', servicioNombre],
    ['Tipo de cliente', m.tipoCliente ? (TIPOS_CLIENTE[m.tipoCliente] ?? m.tipoCliente) : null],
    ['Ubicación de la obra', m.ubicacion],
    ['Plazo deseado', m.plazoDeseado],
    ['Términos de referencia', m.adjuntoNombre ? `${m.adjuntoNombre} (descárgalo en la intranet)` : null],
  ];
  const visibles = filas.filter((f): f is [string, string] => !!f[1]);
  const enlace = env.INTRANET_URL ? `${env.INTRANET_URL}/mensajes` : null;
  const pie = 'Responde a este correo para contestarle directamente.';
  return {
    para: env.CONTACTO_EMAIL!,
    responderA: m.correo,
    // Sin saltos de línea en el asunto (el nombre viene de un formulario público)
    asunto: `Nuevo mensaje de la web${web ? ` ${web.replace(/[\r\n]+/g, ' ')}` : ''}: ${m.nombre.replace(/[\r\n]+/g, ' ').slice(0, 80)}`,
    texto: [
      'Llegó un mensaje desde el formulario de contacto de la web.',
      '',
      ...visibles.map(([k, v]) => `${k}: ${v}`),
      '',
      m.mensaje,
      '',
      pie,
      ...(enlace ? [`También puedes verlo en la intranet: ${enlace}`] : []),
    ].join('\n'),
    html: `<p>Llegó un mensaje desde el formulario de contacto de la web.</p>
<table cellpadding="4" style="border-collapse:collapse;font-size:14px">${visibles
      .map(([k, v]) => `<tr><td style="color:#64748b">${escaparHtml(k)}</td><td><strong>${escaparHtml(v)}</strong></td></tr>`)
      .join('')}</table>
<p style="white-space:pre-wrap;background:#f8fafc;padding:12px;border-radius:8px;font-size:14px">${escaparHtml(m.mensaje)}</p>
<p style="color:#64748b;font-size:13px">${pie}${enlace ? ` También puedes verlo en la <a href="${escaparHtml(enlace)}">intranet</a>.` : ''}</p>`,
  };
}

export async function listar(filtros: ListarMensajesQuery) {
  const where: Prisma.MensajeContactoWhereInput = {
    ...(filtros.sitioId && { sitioId: filtros.sitioId }),
    ...(filtros.tipo && { tipo: filtros.tipo }),
    ...(filtros.leido !== undefined && { leido: filtros.leido }),
    ...(filtros.estado === 'PENDIENTES' ? { estado: { not: 'ARCHIVADO' } } : filtros.estado && { estado: filtros.estado }),
    ...(filtros.q && {
      OR: [
        { nombre: { contains: filtros.q, mode: 'insensitive' } },
        { correo: { contains: filtros.q, mode: 'insensitive' } },
        { entidad: { contains: filtros.q, mode: 'insensitive' } },
        { mensaje: { contains: filtros.q, mode: 'insensitive' } },
      ],
    }),
  };
  // Una sola bandeja para todas las webs: cada mensaje dice de cuál llegó
  const mensajes = await prisma.mensajeContacto.findMany({ where, orderBy: { fecha: 'desc' }, include: { sitio: { select: { id: true, nombre: true } }, cotizacion: { select: { id: true, codigo: true, estado: true } } } });

  // Nombre legible del servicio de interés (el slug se guarda sin FK y se busca en la web del mensaje)
  const slugs = [...new Set(mensajes.map((m) => m.servicioSlug).filter((s): s is string => !!s))];
  const servicios = slugs.length
    ? await prisma.servicio.findMany({ where: { slug: { in: slugs } }, select: { sitioId: true, slug: true, nombre: true } })
    : [];
  const nombres = new Map(servicios.map((s) => [`${s.sitioId}:${s.slug}`, s.nombre]));
  return mensajes.map(({ adjuntoRuta, ...m }) => ({
    ...m,
    adjuntoUrl: adjuntoRuta ? `/api/v1/contacto/${m.id}/adjunto` : null,
    servicioNombre: m.servicioSlug ? (nombres.get(`${m.sitioId}:${m.servicioSlug}`) ?? m.servicioSlug) : null,
  }));
}

export async function marcarLeido(id: number, leido: boolean) {
  return prisma.mensajeContacto.update({ where: { id }, data: { leido } }); // inexistente -> P2025 -> 404
}

/** Estado y nota interna. Al pasar a RESPONDIDO guarda la fecha; cambiar el estado también lo marca como leído */
export async function actualizar(id: number, { estado, nota }: ActualizarMensajeInput) {
  const actual = await prisma.mensajeContacto.findUniqueOrThrow({ where: { id }, select: { estado: true } }); // P2025 -> 404
  return prisma.mensajeContacto.update({
    where: { id },
    data: {
      ...(nota !== undefined && { nota }),
      ...(estado && {
        estado,
        leido: true,
        ...(estado === 'RESPONDIDO' && actual.estado !== 'RESPONDIDO' && { respondidoEn: new Date() }),
        ...(estado === 'NUEVO' && { respondidoEn: null }),
      }),
    },
  });
}

export async function archivoAdjunto(id: number) {
  const m = await prisma.mensajeContacto.findUnique({ where: { id }, select: { adjuntoRuta: true, adjuntoNombre: true } });
  if (!m?.adjuntoRuta || !(await storage.exists(m.adjuntoRuta))) throw AppError.notFound('Archivo no encontrado');
  return { ruta: m.adjuntoRuta, nombre: m.adjuntoNombre ?? 'tdr.pdf' };
}

export async function eliminar(id: number) {
  const m = await prisma.mensajeContacto.delete({ where: { id } }); // inexistente -> P2025 -> 404
  // Si una cotización usa el TDR, el archivo se conserva (comparten la misma key)
  if (m.adjuntoRuta && !(await prisma.adjuntoCotizacion.count({ where: { ruta: m.adjuntoRuta } }))) {
    await storage.remove(m.adjuntoRuta).catch((e) => console.error('[CONTACTO] No se pudo borrar el adjunto', m.adjuntoRuta, e));
  }
}
