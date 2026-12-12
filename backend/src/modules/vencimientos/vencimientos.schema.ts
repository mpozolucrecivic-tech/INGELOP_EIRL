import { z } from 'zod';
import { emptyToUndefined } from '../../utils/schemas';

export const TIPOS_VENCIMIENTO = ['entregables', 'etapas', 'observaciones', 'fianzas', 'cobros', 'plazos', 'oportunidades', 'cotizaciones', 'empresa'] as const;
/** Todos incluyen lo ya vencido; cambian hasta dónde miran: domingo, fin de mes, 30 días o sin límite */
export const RANGOS = ['semana', 'mes', '30dias', 'vencidos', 'todos'] as const;

export const vencimientosQuery = z.object({
  tipo: z.preprocess(emptyToUndefined, z.enum(TIPOS_VENCIMIENTO, { errorMap: () => ({ message: `Tipo: ${TIPOS_VENCIMIENTO.join(', ')}` }) }).optional()),
  rango: z.preprocess(emptyToUndefined, z.enum(RANGOS, { errorMap: () => ({ message: `Rango: ${RANGOS.join(', ')}` }) }).default('30dias')),
  proyectoId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
});

export type TipoVencimiento = (typeof TIPOS_VENCIMIENTO)[number];
export type VencimientosQuery = z.infer<typeof vencimientosQuery>;
