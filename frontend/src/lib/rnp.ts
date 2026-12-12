import type { NivelPlazo } from '@/components/ui/EstadoPlazo';
import type { RubroObra, VerificacionRnp } from '@/types/api';
import { formatFecha, RUBRO_OBRA } from './format';

/** Lo que dice el RNP sobre una cotización, en una frase y con su nivel */
export function textoRnp(v: VerificacionRnp, rubro: RubroObra): { nivel: NivelPlazo; texto: string } {
  const especialidad = RUBRO_OBRA[rubro];
  const categoria = `RNP en ${especialidad}, categoría ${v.categoria}`;
  if (v.problema === 'SIN_INSCRIPCION') return { nivel: 'vencido', texto: `La empresa no tiene inscripción en el RNP para ${especialidad}` };
  if (v.problema === 'VENCIDA') return { nivel: 'vencido', texto: `${categoria}: venció el ${formatFecha(v.vigenteHasta!)}` };
  if (v.problema === 'CATEGORIA_MENOR') return { nivel: 'vencido', texto: `${categoria}: las bases piden ${v.categoriaExigida} o superior` };
  if (v.estado === 'SIN_FECHA') return { nivel: 'porvencer', texto: `${categoria}: falta registrar hasta cuándo está vigente` };
  if (v.estado === 'POR_VENCER') return { nivel: 'porvencer', texto: `${categoria}: vence el ${formatFecha(v.vigenteHasta!)}` };
  return { nivel: 'aldia', texto: `${categoria}, vigente hasta el ${formatFecha(v.vigenteHasta!)}` };
}
