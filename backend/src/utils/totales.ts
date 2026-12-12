import { round2 } from './helpers';

/**
 * Costo directo + gastos generales + utilidad + IGV. Lo comparten los presupuestos de obra y las
 * cotizaciones de honorarios: los porcentajes llegan de cada documento (y estos, de ParametroNegocio).
 */
export function calcularTotales(costoDirecto: number, gastosGeneralesPct: number, utilidadPct: number, igvPct: number) {
  const cd = round2(costoDirecto);
  const gastosGenerales = round2((cd * gastosGeneralesPct) / 100);
  const utilidad = round2((cd * utilidadPct) / 100);
  const subtotal = round2(cd + gastosGenerales + utilidad);
  const igv = round2((subtotal * igvPct) / 100);
  return { costoDirecto: cd, gastosGenerales, utilidad, subtotal, igv, total: round2(subtotal + igv) };
}
