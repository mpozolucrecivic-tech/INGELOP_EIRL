import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { porcentaje, round2, toNumber } from '../../utils/helpers';
import { parametros } from '../parametros/parametros.service';

export type NivelCosto = 'AL_DIA' | 'AVISO' | 'EXCEDIDO';
export interface UmbralesCosto {
  avisoPct: number;
  limitePct: number;
}

export async function umbralesCosto(): Promise<UmbralesCosto> {
  const p = await parametros('costo_aviso_pct', 'costo_limite_pct');
  return { avisoPct: p.costo_aviso_pct, limitePct: p.costo_limite_pct };
}

/**
 * Costo previsto frente a gasto real de UN proyecto. Solo cuenta sus propios gastos: los de la oficina no se
 * reparten entre los proyectos. Sin costo previsto no hay desviación ni nivel (null), solo el margen del contrato.
 */
export function evaluar(contrato: number, costoPrevisto: number | null, gastado: number, umbrales: UmbralesCosto) {
  const previsto = costoPrevisto && costoPrevisto > 0 ? costoPrevisto : null;
  // Se compara sin redondear: 80.004 % ya superó el 80 %
  const pct = previsto ? (gastado / previsto) * 100 : null;
  const nivel: NivelCosto | null = pct === null ? null : pct > umbrales.limitePct ? 'EXCEDIDO' : pct > umbrales.avisoPct ? 'AVISO' : 'AL_DIA';
  return {
    costoPrevisto: previsto,
    gastado: round2(gastado),
    margen: round2(contrato - gastado),
    margenPrevisto: previsto ? round2(contrato - previsto) : null,
    /** Positiva: se gastó más de lo previsto */
    desviacion: previsto ? round2(gastado - previsto) : null,
    porcentajeCosto: previsto ? porcentaje(gastado, previsto) : null,
    nivel,
  };
}

export async function rentabilidadProyecto(proyectoId: number) {
  const [proyecto, gasto, umbrales] = await Promise.all([
    prisma.proyecto.findUnique({ where: { id: proyectoId }, select: { montoContrato: true, costoPrevisto: true, cotizacion: { select: { id: true, codigo: true } } } }),
    prisma.gasto.aggregate({ where: { proyectoId }, _sum: { monto: true } }),
    umbralesCosto(),
  ]);
  if (!proyecto) throw AppError.notFound('Proyecto no encontrado');
  const montoContrato = toNumber(proyecto.montoContrato);
  return {
    montoContrato,
    cotizacion: proyecto.cotizacion,
    ...evaluar(montoContrato, proyecto.costoPrevisto === null ? null : toNumber(proyecto.costoPrevisto), toNumber(gasto._sum.monto), umbrales),
    umbrales,
  };
}
