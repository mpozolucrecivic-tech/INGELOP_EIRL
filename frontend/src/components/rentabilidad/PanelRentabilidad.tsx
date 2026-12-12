import { useState } from 'react';
import { Link } from 'react-router';
import { Pencil } from 'lucide-react';
import { useRentabilidad } from '@/api/proyectos';
import { PorConfirmar } from '@/components/PorConfirmar';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, ErrorState } from '@/components/ui/Display';
import { SkeletonBloque } from '@/components/ui/Skeleton';
import { formatPorcentaje, formatSoles } from '@/lib/format';
import { CostoPrevistoModal } from './CostoPrevistoModal';
import { EstadoCosto, MedidorCosto } from './MedidorCosto';

/** Costo previsto frente a gasto real de un proyecto (jefatura) */
export function PanelRentabilidad({ proyecto }: { proyecto: { id: number; nombre: string } }) {
  const { data: r, isLoading, error, refetch } = useRentabilidad(proyecto.id);
  const [editar, setEditar] = useState(false);
  if (isLoading) return <SkeletonBloque lineas={3} />;
  if (error || !r) return <ErrorState error={error} onRetry={refetch} />;

  const filas: [string, string, boolean?][] = [
    ['Contrato', formatSoles(r.montoContrato)],
    ['Costo previsto', r.costoPrevisto === null ? 'Sin definir' : formatSoles(r.costoPrevisto)],
    ['Gastado', formatSoles(r.gastado)],
    ['Margen a la fecha', formatSoles(r.margen), r.margen < 0],
  ];

  return (
    <Card>
      <CardHeader
        title="Rentabilidad"
        subtitle={
          r.cotizacion ? (
            <>
              El costo previsto viene de los honorarios de la{' '}
              <Link to={`/cotizaciones/${r.cotizacion.id}`} className="font-medium text-brand-700 hover:underline">
                cotización {r.cotizacion.codigo}
              </Link>
              . El contrato incluye IGV.
            </>
          ) : (
            'Lo que se esperaba gastar frente a lo gastado en este proyecto.'
          )
        }
        action={
          <Button size="sm" variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setEditar(true)}>
            {r.costoPrevisto === null ? 'Definir costo previsto' : 'Costo previsto'}
          </Button>
        }
      />
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 px-5 py-4 min-[420px]:grid-cols-2 lg:grid-cols-4">
        {filas.map(([k, v, alerta]) => (
          <div key={k} className="min-w-0">
            <dt className="text-sm text-slate-600">{k}</dt>
            <dd className={`cifra mt-0.5 text-lg font-semibold ${alerta ? 'text-vencido' : 'text-slate-950'}`}>{v}</dd>
          </div>
        ))}
      </dl>
      {r.nivel !== null && r.desviacion !== null && r.porcentajeCosto !== null ? (
        <div className="space-y-2 border-t border-slate-200 px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <span className="flex flex-wrap items-center gap-2">
              <EstadoCosto nivel={r.nivel} />
              <PorConfirmar claves={['costo_aviso_pct', 'costo_limite_pct']} />
            </span>
            <span className="cifra text-sm font-semibold text-slate-900">{formatPorcentaje(r.porcentajeCosto)}</span>
          </div>
          <MedidorCosto r={r} umbrales={r.umbrales} etiqueta={`Costo de ${proyecto.nombre}`} />
          <p className="text-sm text-slate-700">
            {r.desviacion > 0 ? (
              <>
                Se gastó <b className="cifra">{formatSoles(r.desviacion)}</b> más de lo previsto.
              </>
            ) : (
              <>
                Quedan <b className="cifra">{formatSoles(Math.abs(r.desviacion))}</b> del costo previsto.
              </>
            )}{' '}
            El margen previsto era de <span className="cifra">{formatSoles(r.margenPrevisto ?? 0)}</span>.
          </p>
        </div>
      ) : (
        <p className="border-t border-slate-200 px-5 py-4 text-sm text-slate-700">Define cuánto esperas gastar y la intranet te dirá si el proyecto se está pasando.</p>
      )}
      <p className="border-t border-slate-200 px-5 py-3 text-xs text-slate-600">Solo cuenta los gastos registrados en este proyecto. Los sueldos y demás gastos de la oficina no se reparten entre proyectos.</p>
      {editar && <CostoPrevistoModal proyecto={{ ...proyecto, montoContrato: r.montoContrato, costoPrevisto: r.costoPrevisto }} onClose={() => setEditar(false)} />}
    </Card>
  );
}
