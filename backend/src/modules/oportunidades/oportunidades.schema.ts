import { z } from 'zod';
import { EstadoOportunidad, OrigenOportunidad, RubroObra, TipoCliente, TipoServicio } from '../../generated/prisma/client';
import { decimal, emptyToUndefined } from '../../utils/schemas';
import { categoriaRnp } from '../empresa/empresa.schema';

const vacioANull = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? null : v);
const textoOpcional = (max: number) => z.preprocess(vacioANull, z.string().trim().max(max, `Máximo ${max} caracteres`).nullable().optional());
const fecha = z.coerce
  .date({ errorMap: () => ({ message: 'Fecha inválida' }) })
  .refine((d) => d.getUTCFullYear() >= 2000 && d.getUTCFullYear() <= 2100, { message: 'Fecha fuera de rango' });
const fechaOpcional = z.preprocess(vacioANull, fecha.nullable().optional());

const campos = {
  origen: z.nativeEnum(OrigenOportunidad, { errorMap: () => ({ message: 'Indica de dónde salió' }) }),
  clienteId: z.preprocess(vacioANull, z.coerce.number().int().positive().nullable().optional()),
  entidad: textoOpcional(200), // si aún no es cliente
  objeto: z.string({ required_error: 'Describe el objeto' }).trim().min(5, 'Describe el objeto (mínimo 5 caracteres)').max(300),
  // Texto libre: los tipos de procedimiento dependen de la ley vigente [por confirmar: Ley 32069 y su reglamento]
  tipoProcedimiento: textoOpcional(120),
  nomenclatura: textoOpcional(120),
  valorReferencial: z.preprocess(vacioANull, decimal.refine((n) => n > 0 && n < 1e12, { message: 'Indica un monto mayor a 0' }).nullable().optional()),
  rubro: z.preprocess(vacioANull, z.nativeEnum(RubroObra, { errorMap: () => ({ message: 'Especialidad no válida' }) }).nullable().optional()),
  categoriaExigida: z.preprocess(vacioANull, categoriaRnp.nullable().optional()),
  fechaConsultas: fechaOpcional,
  fechaPresentacion: fechaOpcional,
  fechaBuenaPro: fechaOpcional,
};

// El orden de las fechas y «cliente o entidad» se revisan en el servicio, con los datos ya guardados
export const crearOportunidadSchema = z.object(campos);
export const actualizarOportunidadSchema = z
  .object(campos)
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: 'Debe enviar al menos un campo a actualizar' });

export const cambiarEstadoOportunidadSchema = z.discriminatedUnion('estado', [
  z.object({ estado: z.literal(EstadoOportunidad.EN_EVALUACION) }),
  z.object({
    estado: z.literal(EstadoOportunidad.DESCARTADA),
    motivoDescarte: z.string({ required_error: 'Indica por qué se descarta' }).trim().min(3, 'Indica por qué se descarta').max(500),
  }),
]);

export const cotizarOportunidadSchema = z.object({
  tipoServicio: z.nativeEnum(TipoServicio, { errorMap: () => ({ message: 'Selecciona el tipo de servicio' }) }),
  // Solo hacen falta si la oportunidad todavía no los tiene
  rubro: z.nativeEnum(RubroObra).optional(),
  tipoCliente: z.nativeEnum(TipoCliente).optional(),
});

export const listarOportunidadesQuery = z.object({
  // ABIERTAS = nueva o en evaluación
  estado: z.preprocess(emptyToUndefined, z.union([z.nativeEnum(EstadoOportunidad), z.literal('ABIERTAS')]).optional()),
  q: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
});

export type CrearOportunidadInput = z.infer<typeof crearOportunidadSchema>;
export type ActualizarOportunidadInput = z.infer<typeof actualizarOportunidadSchema>;
export type CambiarEstadoOportunidadInput = z.infer<typeof cambiarEstadoOportunidadSchema>;
export type CotizarOportunidadInput = z.infer<typeof cotizarOportunidadSchema>;
export type ListarOportunidadesQuery = z.infer<typeof listarOportunidadesQuery>;
