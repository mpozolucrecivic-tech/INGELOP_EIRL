import { Link } from 'react-router';
import { useResumenComercial } from '@/api/cotizaciones';
import { Card, CardHeader, ErrorState } from '@/components/ui/Display';
import { SkeletonBloque } from '@/components/ui/Skeleton';
import { ESTADO_COTIZACION, formatPorcentaje, formatSoles } from '@/lib/format';
import type { EstadoCotizacion } from '@/types/api';

const ETAPAS: EstadoCotizacion[] = ['BORRADOR', 'ENVIADA', 'EN_EVALUACION', 'GANADA'];

/**
 * Dónde se quedan las cotizaciones del año: barras en el orden del proceso, un solo tono, con la cantidad y el
 * monto escritos en cada fila (el rótulo ya es la tabla de datos; no hace falta pasar el cursor).
 */
export function EmbudoComercial() {
  const { data, isLoading, error, refetch } = useResumenComercial();
  if (isLoading) return <SkeletonBloque lineas={4} />;
  if (error || !data) return <ErrorState error={error} onRetry={refetch} />;
  const maximo = Math.max(1, ...ETAPAS.map((e) => data.porEstado[e].cantidad));
  const fuera = data.porEstado.PERDIDA.cantidad + data.porEstado.DESIERTA.cantidad + data.porEstado.VENCIDA.cantidad;

  return (
    <Card>
      <CardHeader
        title={`Cotizaciones de ${data.anio}`}
        subtitle={data.tasaExito === null ? 'La tasa de éxito aparece cuando registres el primer resultado.' : `Tasa de éxito ${formatPorcentaje(data.tasaExito)}: ${data.porEstado.GANADA.cantidad} ${data.porEstado.GANADA.cantidad === 1 ? 'ganada' : 'ganadas'} de ${data.resueltas} con resultado`}
        action={
          <Link to="/cotizaciones" className="inline-flex items-center text-sm font-semibold text-brand-700 hover:underline max-sm:min-h-11">
            Ver cotizaciones
          </Link>
        }
      />
      <ol className="space-y-1 px-3 py-3">
        {ETAPAS.map((e) => {
          const { cantidad, monto } = data.porEstado[e];
          return (
            <li key={e}>
              <Link to={`/cotizaciones?estado=${e}`} className="grid min-h-11 grid-cols-[7rem_1fr] items-center gap-x-3 rounded-md px-2 py-1 text-sm hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 sm:grid-cols-[7rem_1fr_9rem]">
                <span className="text-slate-700">{ESTADO_COTIZACION[e].label}</span>
                <span className="flex items-center gap-2">
                  <span aria-hidden className="h-4 rounded-r bg-brand-600" style={{ width: cantidad ? `max(4px, ${(cantidad / maximo) * 85}%)` : 0 }} />
                  <span className="cifra font-semibold text-slate-900">{cantidad}</span>
                </span>
                <span className="cifra text-right text-slate-700 max-sm:col-start-2 max-sm:text-left">{monto > 0 ? formatSoles(monto) : ''}</span>
              </Link>
            </li>
          );
        })}
      </ol>
      <p className="border-t border-slate-200 px-5 py-3 text-sm text-slate-600">
        {fuera > 0 ? `Además, ${fuera} ${fuera === 1 ? 'terminó' : 'terminaron'} sin ganarse (perdida, desierta o vencida).` : 'Ninguna perdida, desierta ni vencida este año.'}
      </p>
    </Card>
  );
}
