import { z } from 'zod';
import { Especialidad, EstadoCotizacion, MotivoPerdida, RubroObra, TipoCobro, TipoPartida, TipoServicio } from '../../generated/prisma/client';
import { decimal } from '../../utils/schemas';
import { categoriaRnp } from '../empresa/empresa.schema';

const fecha = z.coerce
  .date({ invalid_type_error: 'Fecha inválida' })
  .refine((d) => d.getUTCFullYear() >= 1990 && d.getUTCFullYear() <= 2100, { message: 'Fecha fuera de rango' });
const vacioANull = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? null : v);
const textoOpcional = (max: number) => z.preprocess(vacioANull, z.string().trim().max(max).nullable().optional());
const pct = z.coerce.number({ invalid_type_error: 'Debe ser un número' }).min(0, 'No puede ser negativo').max(100, 'No puede superar 100').refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, { message: 'Máximo 2 decimales' });
const monto = decimal.refine((n) => n < 1e10, { message: 'Monto demasiado grande' });

// ---------- Cabecera ----------

const cabecera = {
  clienteId: z.coerce.number().int().positive({ message: 'Selecciona un cliente' }),
  objeto: z.string({ required_error: 'Indica el objeto de la cotización' }).trim().min(5, 'Describe el objeto (mínimo 5 caracteres)').max(300),
  tipoServicio: z.nativeEnum(TipoServicio),
  rubro: z.nativeEnum(RubroObra),
  ubicacion: textoOpcional(300),
  // 0 = aún sin definir (se exige al enviar)
  plazoDias: z.coerce.number().int('Días enteros').min(0).max(3650),
  validezDias: z.coerce.number().int('Días enteros').min(1, 'Mínimo 1 día').max(365),
  responsableId: z.coerce.number().int().positive(),
  // Categoría del RNP que piden las bases (solo en procedimientos públicos)
  categoriaExigida: z.preprocess(vacioANull, categoriaRnp.nullable().optional()),
};

export const crearCotizacionSchema = z.object({
  ...cabecera,
  plazoDias: cabecera.plazoDias.default(0),
  validezDias: cabecera.validezDias.optional(), // por defecto, el parámetro cotizacion_validez_dias
  responsableId: cabecera.responsableId.optional(), // por defecto, quien la crea
});

export const actualizarCotizacionSchema = z
  .object(cabecera)
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: 'Debe enviar al menos un campo a actualizar' });

// ---------- Versión (se guarda completa: cabecera de %, partidas e hitos) ----------

const partidaSchema = z.object({
  tipo: z.nativeEnum(TipoPartida).default(TipoPartida.ENTREGABLE),
  descripcion: z.string().trim().min(2, 'Describe la partida').max(300),
  especialidad: z.nativeEnum(Especialidad).nullable().optional(),
  esEntregable: z.boolean().default(true),
  diasDesdeInicio: z.coerce.number().int().min(0).max(3650).nullable().optional(),
  cantidad: decimal.refine((n) => n > 0, { message: 'La cantidad debe ser mayor a 0' }).default(1),
  unidad: z.string().trim().min(1).max(20).default('glb'),
  precioUnitario: monto,
});

const hitoSchema = z.object({
  concepto: z.string().trim().min(2, 'Indica el concepto').max(200),
  tipo: z.nativeEnum(TipoCobro).default(TipoCobro.ENTREGABLE),
  porcentaje: pct.refine((n) => n > 0, { message: 'Mayor a 0' }),
  // Posición (desde 0) de la partida cuya conformidad dispara el pago
  partidaIndice: z.coerce.number().int().min(0).nullable().optional(),
});

export const guardarVersionSchema = z
  .object({
    gastosGeneralesPct: pct,
    utilidadPct: pct,
    igvPct: pct,
    nota: textoOpcional(500),
    partidas: z.array(partidaSchema).max(300, 'Máximo 300 partidas'),
    hitos: z.array(hitoSchema).max(50, 'Máximo 50 hitos'),
  })
  .superRefine((d, ctx) => {
    d.hitos.forEach((h, i) => {
      if (h.partidaIndice != null && h.partidaIndice >= d.partidas.length) {
        ctx.addIssue({ code: 'custom', path: ['hitos', i, 'partidaIndice'], message: 'La partida no existe' });
      }
    });
  });

/** Vista previa de los totales mientras se escribe: acepta filas a medio llenar (cuentan como 0) */
const numeroSuave = z.preprocess((v) => (v === '' || v == null || Number.isNaN(Number(v)) ? 0 : Number(v)), z.number().min(0).max(1e10));
export const calcularSchema = z.object({
  gastosGeneralesPct: numeroSuave,
  utilidadPct: numeroSuave,
  igvPct: numeroSuave,
  partidas: z.array(z.object({ cantidad: numeroSuave, precioUnitario: numeroSuave })).max(300),
  hitos: z.array(z.object({ porcentaje: numeroSuave })).max(50),
});

/** Motivo para enviar aunque el RNP no alcance (queda en la cotización y en la auditoría) */
export const enviarSchema = z.preprocess(
  (v) => v ?? {},
  z.object({ motivoRnp: z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : (v ?? undefined)), z.string().trim().min(10, 'Explica el motivo (mínimo 10 caracteres)').max(500).optional()) }),
);

// ---------- Resultado ----------

const resultadoComun = { fechaResultado: z.preprocess((v) => vacioANull(v) ?? undefined, fecha.optional()), detalleResultado: textoOpcional(1000) };

export const cambiarEstadoSchema = z.discriminatedUnion('estado', [
  z.object({ estado: z.literal(EstadoCotizacion.EN_EVALUACION) }),
  z.object({ estado: z.literal(EstadoCotizacion.GANADA), ...resultadoComun, montoAdjudicado: monto.refine((n) => n > 0, { message: 'Mayor a 0' }).nullable().optional() }),
  z.object({
    estado: z.literal(EstadoCotizacion.PERDIDA),
    ...resultadoComun,
    motivoPerdida: z.nativeEnum(MotivoPerdida, { required_error: 'Indica por qué se perdió', invalid_type_error: 'Motivo no válido' }),
  }),
  z.object({ estado: z.literal(EstadoCotizacion.DESIERTA), ...resultadoComun }),
]);

// ---------- Conversión a proyecto ----------

export const convertirSchema = z.object({
  fechaInicio: fecha,
  responsableId: z.coerce.number().int().positive(),
  numeroContrato: textoOpcional(100),
  fechaContrato: z.preprocess(vacioANull, fecha.nullable().optional()),
  // true: el monto del contrato es el adjudicado (si se registró); false: el total cotizado
  usarMontoAdjudicado: z.boolean().default(true),
});

export const listarCotizacionesQuery = z.object({
  estado: z.union([z.nativeEnum(EstadoCotizacion), z.literal('ABIERTAS')]).optional(), // ABIERTAS = borrador, enviada o en evaluación
  clienteId: z.coerce.number().int().positive().optional(),
  q: z.string().trim().min(1).max(100).optional(),
});

export const adjuntoBodySchema = z.object({
  esTdr: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .default('false'),
});

export type CrearCotizacionInput = z.infer<typeof crearCotizacionSchema>;
export type ActualizarCotizacionInput = z.infer<typeof actualizarCotizacionSchema>;
export type GuardarVersionInput = z.infer<typeof guardarVersionSchema>;
export type EnviarInput = z.infer<typeof enviarSchema>;
export type CalcularInput = z.infer<typeof calcularSchema>;
export type CambiarEstadoInput = z.infer<typeof cambiarEstadoSchema>;
export type ConvertirInput = z.infer<typeof convertirSchema>;
export type ListarCotizacionesQuery = z.infer<typeof listarCotizacionesQuery>;
