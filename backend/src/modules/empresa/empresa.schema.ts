import { z } from 'zod';
import { Especialidad, RubroObra } from '../../generated/prisma/client';
import { decimal, emptyToUndefined } from '../../utils/schemas';

/** De menor a mayor. [por confirmar con la normativa vigente: categorías del RNP para consultores de obras] */
export const CATEGORIAS_RNP = ['A', 'B', 'C', 'D'] as const;
export type CategoriaRnp = (typeof CATEGORIAS_RNP)[number];
export const categoriaRnp = z.enum(CATEGORIAS_RNP, { errorMap: () => ({ message: `Categoría: ${CATEGORIAS_RNP.join(', ')}` }) });

const vacioANull = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? null : v);
const fecha = z.coerce
  .date({ errorMap: () => ({ message: 'Fecha inválida' }) })
  .refine((d) => d.getUTCFullYear() >= 1990 && d.getUTCFullYear() <= 2100, { message: 'Fecha fuera de rango' });
const fechaOpcional = z.preprocess(vacioANull, fecha.nullable().optional());

// ---------- RNP ----------

export const rubroParam = z.object({ rubro: z.nativeEnum(RubroObra, { errorMap: () => ({ message: 'Especialidad no válida' }) }) });
export const inscripcionSchema = z.object({ categoria: categoriaRnp, vigenteHasta: fechaOpcional });

// ---------- Experiencia acreditada (multipart: los campos llegan como texto) ----------

const experiencia = {
  proyectoId: z.preprocess((v) => (v === '' ? null : v), z.coerce.number().int().positive().nullable().optional()),
  cliente: z.string({ required_error: 'Indica el cliente' }).trim().min(2, 'Indica el cliente').max(200),
  objeto: z.string({ required_error: 'Describe el servicio' }).trim().min(5, 'Describe el servicio (mínimo 5 caracteres)').max(500),
  rubro: z.nativeEnum(RubroObra, { errorMap: () => ({ message: 'Selecciona la especialidad' }) }),
  especialidad: z.preprocess(vacioANull, z.nativeEnum(Especialidad).nullable().optional()),
  monto: decimal.refine((n) => n > 0 && n < 1e12, { message: 'Indica un monto mayor a 0' }),
  fechaConformidad: fecha,
  tipoDocumento: z.string({ required_error: 'Indica el documento' }).trim().min(2, 'Indica el documento').max(80),
};
export const crearExperienciaSchema = z.object(experiencia);
export const actualizarExperienciaSchema = z.object(experiencia).partial();

export const listarExperienciasQuery = z.object({
  rubro: z.preprocess(emptyToUndefined, z.nativeEnum(RubroObra).optional()),
  desde: z.preprocess(emptyToUndefined, fecha.optional()),
  q: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
});

// ---------- Documentos de la empresa ----------

const documento = {
  tipo: z.string({ required_error: 'Indica el tipo' }).trim().min(2, 'Indica el tipo').max(80),
  nombre: z.string({ required_error: 'Indica el nombre' }).trim().min(2, 'Indica el nombre').max(200),
  venceEl: fechaOpcional,
};
export const crearDocumentoSchema = z.object(documento);
export const actualizarDocumentoSchema = z.object(documento).partial();

export type InscripcionInput = z.infer<typeof inscripcionSchema>;
export type CrearExperienciaInput = z.infer<typeof crearExperienciaSchema>;
export type ActualizarExperienciaInput = z.infer<typeof actualizarExperienciaSchema>;
export type ListarExperienciasQuery = z.infer<typeof listarExperienciasQuery>;
export type CrearDocumentoInput = z.infer<typeof crearDocumentoSchema>;
export type ActualizarDocumentoInput = z.infer<typeof actualizarDocumentoSchema>;
