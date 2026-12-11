import { z } from 'zod';

export const claveParamSchema = z.object({
  clave: z.string().regex(/^[a-z_]{3,60}$/, 'Clave no válida'),
});

export const actualizarParametroSchema = z
  .object({
    valor: z.coerce.number({ invalid_type_error: 'Debe ser un número' }).finite().min(0, 'No puede ser negativo').max(100000).optional(),
    // Marca que la empresa (o la norma) confirmó el valor
    confirmado: z.boolean().optional(),
    fuente: z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? null : v), z.string().trim().max(300).nullable().optional()),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Indica el valor, la fuente o si está confirmado' });

export type ActualizarParametroInput = z.infer<typeof actualizarParametroSchema>;
