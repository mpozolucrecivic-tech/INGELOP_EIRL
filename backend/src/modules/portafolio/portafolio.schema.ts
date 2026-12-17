import { z } from 'zod';
import { RubroObra } from '../../generated/prisma/client';
import { emptyToUndefined } from '../../utils/schemas';

const textoOpcional = (max: number) => z.preprocess(emptyToUndefined, z.string().trim().max(max).nullable().optional());

/** "" borra el valor (a diferencia de emptyToUndefined, que lo deja como estaba) */
const vacioANull = (v: unknown) => (v === '' ? null : v);

const proyectoWebBase = z.object({
  titulo: z.string().trim().min(3, 'Título muy corto (mínimo 3 caracteres)').max(200),
  cliente: textoOpcional(150),
  ubicacion: textoOpcional(120),
  anio: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(2000, 'Año no válido').max(new Date().getFullYear() + 1, 'Año no válido').nullable().optional(),
  ),
  servicio: textoOpcional(120),
  // Especialidad: la web filtra los proyectos por ella
  rubro: z.preprocess(vacioANull, z.nativeEnum(RubroObra, { errorMap: () => ({ message: 'Especialidad no válida' }) }).nullable().optional()),
  detalle: textoOpcional(2000),
  experienciaId: z.preprocess(vacioANull, z.coerce.number().int().positive().nullable().optional()),
  orden: z.coerce.number().int().min(0).max(9999).optional(),
  activo: z.boolean().default(true),
});

export const crearProyectoWebSchema = proyectoWebBase;

export const actualizarProyectoWebSchema = proyectoWebBase
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: 'Debe enviar al menos un campo a actualizar' });

export type CrearProyectoWebInput = z.infer<typeof crearProyectoWebSchema>;
export type ActualizarProyectoWebInput = z.infer<typeof actualizarProyectoWebSchema>;
