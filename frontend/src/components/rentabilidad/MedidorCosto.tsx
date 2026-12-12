import clsx from 'clsx';
import { EstadoPlazo, type NivelPlazo } from '@/components/ui/EstadoPlazo';
import { formatPorcentaje } from '@/lib/format';
import type { NivelCosto, Rentabilidad, UmbralesCosto } from '@/types/api';

const NIVEL: Record<NivelCosto, { plazo: NivelPlazo; barra: string; texto: string }> = {
  AL_DIA: { plazo: 'aldia', barra: 'bg-aldia', texto: 'Dentro de lo previsto' },
  AVISO: { plazo: 'porvencer', barra: 'bg-porvencer', texto: 'Cerca del límite' },
  EXCEDIDO: { plazo: 'vencido', barra: 'bg-vencido', texto: 'Pasó lo previsto' },
};

/** Estado del costo en palabras, con su ícono: el color nunca va solo */
export function EstadoCosto({ nivel, className }: { nivel: NivelCosto; className?: string }) {
  return (
    <EstadoPlazo nivel={NIVEL[nivel].plazo} className={className}>
      {NIVEL[nivel].texto}
    </EstadoPlazo>
  );
}

/** Barra «gastado / costo previsto», con una marca donde empieza el aviso */
export function MedidorCosto({ r, umbrales, etiqueta }: { r: Pick<Rentabilidad, 'nivel' | 'porcentajeCosto'>; umbrales: UmbralesCosto; etiqueta: string }) {
  if (r.nivel === null || r.porcentajeCosto === null) return null;
  return (
    <div
      className="relative h-2.5 w-full rounded-full bg-slate-200"
      role="meter"
      aria-label={etiqueta}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(100, Math.round(r.porcentajeCosto))}
      aria-valuetext={`${formatPorcentaje(r.porcentajeCosto)} del costo previsto`}
      title={`${formatPorcentaje(r.porcentajeCosto)} del costo previsto. Avisa al pasar ${formatPorcentaje(umbrales.avisoPct)}.`}
    >
      <div className={clsx('h-full rounded-full', NIVEL[r.nivel].barra)} style={{ width: `${Math.min(100, r.porcentajeCosto)}%` }} />
      <span aria-hidden className="absolute -inset-y-0.5 w-0.5 bg-slate-600" style={{ left: `${umbrales.avisoPct}%` }} />
    </div>
  );
}
