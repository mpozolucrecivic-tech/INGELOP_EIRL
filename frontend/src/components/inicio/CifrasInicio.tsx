import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { FileSignature, Landmark, ShieldCheck, Target } from 'lucide-react';
import { useResumenComercial } from '@/api/cotizaciones';
import { StatCard } from '@/components/ui/Display';
import { formatPorcentaje, formatSoles } from '@/lib/format';
import type { DashboardGeneral } from '@/types/api';

const Enlace = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} className="inline-flex items-center font-medium text-brand-700 hover:underline max-sm:min-h-11">
    {children}
  </Link>
);

/** ¿Cómo va el año? Cuatro cifras sueltas: lo que falta cobrar, lo comercial y las garantías */
export function CifrasInicio({ cobranzas }: { cobranzas: DashboardGeneral['cobranzas'] }) {
  const { data: c, isError } = useResumenComercial();
  const espera = isError ? 'Sin datos' : '…';
  const n = cobranzas.fianzasPorVencer;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Por cobrar"
        value={formatSoles(cobranzas.porCobrar)}
        icon={<Landmark className="size-5" />}
        hint={<Enlace to="/cobros">Cobrado {formatSoles(cobranzas.cobrado)}</Enlace>}
      />
      <StatCard
        label={`Ganado en ${c?.anio ?? 'el año'}`}
        value={c ? formatSoles(c.ganado) : espera}
        icon={<FileSignature className="size-5" />}
        hint={<Enlace to="/cotizaciones">{c ? `de ${formatSoles(c.cotizado)} cotizados` : 'Ver cotizaciones'}</Enlace>}
      />
      <StatCard
        label="Tasa de éxito"
        value={c ? (c.tasaExito === null ? 'Sin resultados' : formatPorcentaje(c.tasaExito)) : espera}
        icon={<Target className="size-5" />}
        hint={c && c.resueltas > 0 ? `${c.porEstado.GANADA.cantidad} ${c.porEstado.GANADA.cantidad === 1 ? 'ganada' : 'ganadas'} de ${c.resueltas} con resultado` : 'Aparece con el primer resultado del año'}
      />
      <StatCard
        label="Cartas fianza por vencer"
        value={n}
        tone={n ? 'warning' : 'default'}
        icon={<ShieldCheck className="size-5" />}
        hint={<Enlace to="/vencimientos?tipo=fianzas">{n ? `Vencen en ${cobranzas.avisoFianzaDias} días o ya vencieron` : `Ninguna en ${cobranzas.avisoFianzaDias} días`}</Enlace>}
      />
    </div>
  );
}
