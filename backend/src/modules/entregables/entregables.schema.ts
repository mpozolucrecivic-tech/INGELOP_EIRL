import { z } from 'zod';
import { EstadoEntidad, Especialidad, EstadoRevision } from '../../generated/prisma/client';

const base = z.object({
  nombre: z.string().trim().min(3, 'Nombre muy corto').max(200),
  descripcion: z.string().trim().max(1000).nullable().optional(),
  fechaLimite: z.coerce.date({ invalid_type_error: 'Fecha inválida' }).nullable().optional(),
  responsableId: z.coerce.number().int().positive().nullable().optional(),
  especialidad: z.nativeEnum(Especialidad).nullable().optional(),
});

export const crearEntregableSchema = base;

export const actualizarEntregableSchema = base
  .extend({
    estado: z.nativeEnum(EstadoRevision),
    fechaEntrega: z.coerce.date({ invalid_type_error: 'Fecha inválida' }).nullable(),
    orden: z.coerce.number().int().min(0),
  })
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: 'Debe enviar al menos un campo a actualizar' });

const fecha = z.coerce
  .date({ invalid_type_error: 'Fecha inválida', required_error: 'Indica la fecha' })
  .refine((d) => d.getUTCFullYear() >= 1990 && d.getUTCFullYear() <= 2100, { message: 'Fecha fuera de rango' });

/** Lo que responde la entidad. PENDIENTE deshace el registro (por ejemplo, si se marcó el equivocado) */
export const estadoEntidadSchema = z.discriminatedUnion(
  'estado',
  [
    z.object({ estado: z.literal(EstadoEntidad.PRESENTADO), fechaPresentacion: fecha.optional() }),
    z.object({ estado: z.literal(EstadoEntidad.OBSERVADO) }),
    z.object({
      estado: z.literal(EstadoEntidad.CONFORME),
      fechaConformidad: fecha,
      documentoConformidad: z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? null : v), z.string().trim().max(200).nullable().optional()),
    }),
    z.object({ estado: z.literal('PENDIENTE') }),
  ],
  { errorMap: (e, ctx) => ({ message: e.code === 'invalid_union_discriminator' ? 'Estado: PRESENTADO, OBSERVADO, CONFORME o PENDIENTE' : ctx.defaultError }) },
);

export type EstadoEntidadInput = z.infer<typeof estadoEntidadSchema>;
export type CrearEntregableInput = z.infer<typeof crearEntregableSchema>;
export type ActualizarEntregableInput = z.infer<typeof actualizarEntregableSchema>;
