import { z } from 'zod';

/** Dirección pública de una web: https (o http solo en localhost para probar), sin parámetros ni "#" */
const urlSchema = z
  .string()
  .trim()
  .max(200)
  .url('Debe ser una dirección completa, ej. https://obras.ingelop.pe')
  .refine((u) => /^https:\/\//.test(u) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(u), 'Debe empezar con https://')
  .refine((u) => !/[?#]/.test(u), 'Sin parámetros ni "#"')
  .transform((u) => u.replace(/\/+$/, ''));

// "" o null = sin dirección todavía
const urlOpcional = z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? null : v), urlSchema.nullable());

export const crearSitioSchema = z.object({
  // Es el valor de SITIO en la web PHP: no se puede cambiar después
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, 'Mínimo 2 caracteres')
    .max(40, 'Máximo 40 caracteres')
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Solo minúsculas, números y guiones (ej. obras)'),
  nombre: z.string().trim().min(2, 'Escribe el nombre de la web').max(80),
  url: urlOpcional.optional(),
});

export const actualizarSitioSchema = z
  .object({
    nombre: z.string().trim().min(2, 'Escribe el nombre de la web').max(80).optional(),
    url: urlOpcional.optional(),
    activo: z.boolean().optional(),
  })
  .refine((d) => d.nombre !== undefined || d.url !== undefined || d.activo !== undefined, { message: 'Indica qué cambiar' });

export type CrearSitioInput = z.infer<typeof crearSitioSchema>;
export type ActualizarSitioInput = z.infer<typeof actualizarSitioSchema>;
