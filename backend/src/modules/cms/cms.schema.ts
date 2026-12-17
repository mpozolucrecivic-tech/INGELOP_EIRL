import { z } from 'zod';
import { limpiarHtml } from './cms.html';

const htmlSchema = z.string().max(40000).transform(limpiarHtml).pipe(z.string().max(20000));

export const slugSchema = z.string().trim().min(1).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
// Solo enlaces locales a páginas PHP o HTTPS; nunca javascript:, data: ni //host.
export const enlaceSchema = z.string().trim().max(500).refine(
  (v) => v === '' || /^https:\/\/[^\s]+$/.test(v) || /^(?:[a-z0-9-]+\.php)(?:[?#][a-zA-Z0-9%=&_#.-]*)?$/.test(v),
  'Usa un enlace HTTPS o una página local .php',
);
export const tarjetaSchema = z.object({
  id: z.string().min(1).max(80),
  titulo: z.string().trim().max(200).default(''),
  texto: z.string().trim().max(3000).default(''),
  tituloHtml: htmlSchema.default(''),
  textoHtml: htmlSchema.default(''),
  items: z.array(z.string().trim().max(200)).max(20).default([]),
  icono: z.string().regex(/^[a-z-]{0,30}$/).default(''),
  medioId: z.number().int().positive().nullable().default(null),
});
export const bloqueSchema = z.object({
  id: z.string().min(1).max(80),
  tipo: z.enum(['texto', 'servicios', 'portafolio', 'credibilidad', 'contacto', 'portada', 'tarjetas', 'cta', 'galeria', 'preguntas']),
  visible: z.boolean().default(true),
  titulo: z.string().trim().max(200).default(''),
  texto: z.string().trim().max(10000).default(''),
  tituloHtml: htmlSchema.default(''),
  textoHtml: htmlSchema.default(''),
  medioId: z.number().int().positive().nullable().default(null),
  botonTexto: z.string().trim().max(80).default(''),
  botonUrl: enlaceSchema.default(''),
  // Cómo se ve el bloque (web/temas/*/partes/<tipo>-<variante>.php). Sin variante, la que fija el tema.
  variante: z.string().max(40).optional(),
  tarjetas: z.array(tarjetaSchema).max(40).default([]),
  fondo: z.enum(['blanco', 'suave', 'marca']).default('blanco'),
});
export const paginaSchema = z.object({
  tipo: z.literal('pagina'), slug: slugSchema,
  titulo: z.string().trim().min(1).max(200),
  descripcion: z.string().trim().max(300).default(''),
  imagenSocialId: z.number().int().positive().nullable().default(null),
  bloques: z.array(bloqueSchema).max(40),
}).superRefine((p, ctx) => {
  if (new Set(p.bloques.map((b) => b.id)).size !== p.bloques.length)
    ctx.addIssue({ code: 'custom', path: ['bloques'], message: 'Los bloques deben tener identificadores distintos' });
  const contactos = p.bloques.filter((b) => b.tipo === 'contacto' && b.visible).length;
  if (contactos > 1 || (contactos && p.slug !== 'contacto'))
    ctx.addIssue({ code: 'custom', path: ['bloques'], message: 'El formulario solo puede aparecer una vez en la página contacto' });
  // Sin el formulario, los clientes no podrían escribir a la empresa desde la web
  if (p.slug === 'contacto' && contactos === 0)
    ctx.addIssue({ code: 'custom', path: ['bloques'], message: 'La página de contacto debe incluir el formulario visible' });
});
/**
 * Las 5 páginas originales de la web se editan SOBRE SU PLANTILLA PHP: se guardan solo los textos y las fotos
 * que se cambiaron (por clave, p. ej. "portada.titulo"); lo demás usa el texto que trae la plantilla.
 */
export const PAGINAS_PLANTILLA = ['inicio', 'nosotros', 'servicios', 'proyectos', 'contacto'] as const;
const claveCampo = z.string().max(80).regex(/^[a-z0-9]+(?:[._-][a-z0-9]+)*$/);
export const plantillaSchema = z.object({
  tipo: z.literal('plantilla'),
  slug: z.enum(PAGINAS_PLANTILLA),
  titulo: z.string().trim().min(1).max(200),
  descripcion: z.string().trim().max(300).default(''),
  imagenSocialId: z.number().int().positive().nullable().default(null),
  campos: z.record(claveCampo, z.string().max(3000)).default({})
    .refine((c) => Object.keys(c).length <= 400, 'Demasiados textos'),
  camposHtml: z.record(claveCampo, htmlSchema).default({})
    .refine((c) => Object.keys(c).length <= 400, 'Demasiados textos'),
  fotos: z.record(claveCampo, z.number().int().positive()).default({})
    .refine((f) => Object.keys(f).length <= 60, 'Demasiadas fotos'),
  listas: z.record(claveCampo, z.array(tarjetaSchema).max(40)).default({})
    .refine((l) => Object.keys(l).length <= 20, 'Demasiadas listas'),
  // Orden de las partes fijas y bloques añadidos (p. ej. "portada" o id de bloque)
  orden: z.array(z.string().regex(/^[A-Za-z0-9_-]+$/).max(80)).max(70).default([]),
  ocultas: z.array(z.string().regex(/^[a-z]+$/).max(40)).max(30).default([]),
  bloques: z.array(bloqueSchema).max(40).default([]),
}).superRefine((p, ctx) => {
  if (new Set(p.bloques.map((b) => b.id)).size !== p.bloques.length)
    ctx.addIssue({ code: 'custom', path: ['bloques'], message: 'Los bloques deben tener identificadores distintos' });
});

export const configuracionSchema = z.object({
  tipo: z.literal('configuracion'),
  nombre: z.string().trim().min(1).max(100),
  subtitulo: z.string().trim().max(120),
  descripcion: z.string().trim().max(500),
  logoId: z.number().int().positive().nullable().default(null),
  // Tema de la web: carpeta web/temas/<slug>/ (si no existe, la web usa el tema base)
  diseno: z.string().regex(/^[a-z0-9-]{1,40}$/).default('fotografico'),
  paleta: z.enum(['verde', 'azul', 'petroleo', 'terracota', 'grafito', 'vino']).default('verde'),
  menu: z.array(z.object({ etiqueta: z.string().trim().min(1).max(60), slug: slugSchema })).max(20),
});
export const contenidoSchema = z.union([paginaSchema, plantillaSchema, configuracionSchema]);
export const guardarCmsSchema = z.object({ version: z.number().int().nonnegative(), contenido: contenidoSchema });
export const versionSchema = z.object({ version: z.number().int().positive() });
export const claveParams = z.object({ clave: z.string().regex(/^(configuracion|pagina\.[a-z0-9]+(?:-[a-z0-9]+)*)$/).max(90) });
export const medioParams = z.object({ id: z.coerce.number().int().positive() });
export type ContenidoCms = z.infer<typeof contenidoSchema>;
