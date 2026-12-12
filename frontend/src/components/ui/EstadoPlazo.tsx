import clsx from 'clsx';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

export type NivelPlazo = 'aldia' | 'porvencer' | 'vencido';

const NIVELES = {
  aldia: { icono: CheckCircle2, relleno: 'text-aldia', texto: 'text-aldia-texto', nombre: 'Al día' },
  porvencer: { icono: AlertTriangle, relleno: 'text-porvencer', texto: 'text-porvencer-texto', nombre: 'Por vencer' },
  vencido: { icono: XCircle, relleno: 'text-vencido', texto: 'text-vencido', nombre: 'Vencido' },
} as const;

export const nivelDe = (dias: number, umbral: number): NivelPlazo => (dias < 0 ? 'vencido' : dias <= umbral ? 'porvencer' : 'aldia');

/** «Vence hoy», «vence en 3 días», «venció hace 2 días» */
export function textoDias(dias: number) {
  if (dias === 0) return 'Vence hoy';
  const n = Math.abs(dias);
  const unidad = n === 1 ? 'día' : 'días';
  return dias > 0 ? `Vence en ${n} ${unidad}` : `Venció hace ${n} ${unidad}`;
}

/** Estado de un plazo: siempre ícono + texto, nunca solo el color */
export function EstadoPlazo({ nivel, children, className }: { nivel: NivelPlazo; children?: string; className?: string }) {
  const n = NIVELES[nivel];
  const Icono = n.icono;
  return (
    <span className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium', n.texto, className)}>
      <Icono className={clsx('size-4 shrink-0', n.relleno)} aria-hidden />
      {children ?? n.nombre}
    </span>
  );
}
