import clsx from 'clsx';
import { CalendarCheck2 } from 'lucide-react';
import { useVencimientos } from '@/api/vencimientos';
import { ListaVencimientos } from '@/components/vencimientos/ListaVencimientos';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState, ErrorState, PageHeader } from '@/components/ui/Display';
import { Select } from '@/components/ui/Field';
import { SkeletonBloque } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { enLista, useFiltrosUrl } from '@/lib/filtrosUrl';
import { TIPO_VENCIMIENTO } from '@/lib/format';
import type { RangoVencimiento, TipoVencimiento } from '@/types/api';

const RANGOS: { valor: RangoVencimiento; label: string; vacio: string }[] = [
  { valor: 'semana', label: 'Esta semana', vacio: 'Nada vence hasta el domingo' },
  { valor: 'mes', label: 'Este mes', vacio: 'Nada vence este mes' },
  { valor: '30dias', label: '30 días', vacio: 'Nada vence en los próximos 30 días' },
  { valor: 'vencidos', label: 'Vencidos', vacio: 'Nada vencido' },
  { valor: 'todos', label: 'Todos', vacio: 'No hay vencimientos registrados' },
];
const POR_DEFECTO: RangoVencimiento = '30dias';
const TIPOS = Object.keys(TIPO_VENCIMIENTO) as TipoVencimiento[];
const FILTROS = ['rango', 'tipo', 'proyecto'] as const;

export default function VencimientosPage() {
  const { esAdmin } = useAuth();
  const [filtros, cambiar] = useFiltrosUrl(FILTROS);
  const rango = enLista(filtros.rango, RANGOS.map((r) => r.valor)) || POR_DEFECTO;
  const tipo = enLista(filtros.tipo, TIPOS) || undefined;
  const proyectoId = /^\d+$/.test(filtros.proyecto) ? Number(filtros.proyecto) : undefined;
  const { data, isLoading, isPlaceholderData, error, refetch } = useVencimientos({ rango, ...(tipo && { tipo }), ...(proyectoId && { proyectoId }) });
  const filtrando = !!tipo || !!proyectoId;

  return (
    <>
      <PageHeader
        title="Vencimientos"
        subtitle={esAdmin ? 'Entregables, observaciones, cartas fianza, cobros, plazos, oportunidades, cotizaciones y documentos de toda la empresa, por fecha.' : 'Tus entregables, etapas, observaciones y plazos, por fecha.'}
      />

      <div className="mb-5 flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3 lg:flex-row lg:items-center">
        <div role="group" aria-label="Cuándo vencen" className="-mx-3 flex gap-1 overflow-x-auto px-3 lg:mx-0 lg:flex-1 lg:px-0">
          {RANGOS.map((r) => (
            <button
              key={r.valor}
              type="button"
              aria-pressed={rango === r.valor}
              onClick={() => cambiar({ rango: r.valor === POR_DEFECTO ? '' : r.valor })}
              className={clsx(
                'inline-flex h-10 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 max-sm:h-11',
                rango === r.valor ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100',
              )}
            >
              {r.label}
              {data && <span className={clsx('cifra text-xs', rango === r.valor ? 'text-slate-200' : 'text-slate-600')}>{data.conteos[r.valor]}</span>}
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:w-[30rem]">
          <Select aria-label="Filtrar por tipo" value={tipo ?? ''} onChange={(e) => cambiar({ tipo: e.target.value })}>
            <option value="">Todos los tipos</option>
            {(data?.tipos ?? TIPOS).map((t) => (
              <option key={t} value={t}>
                {TIPO_VENCIMIENTO[t].label}
              </option>
            ))}
          </Select>
          <Select aria-label="Filtrar por proyecto" value={proyectoId ?? ''} onChange={(e) => cambiar({ proyecto: e.target.value })}>
            <option value="">Todos los proyectos</option>
            {data?.proyectos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {isLoading ? (
        <SkeletonBloque lineas={8} />
      ) : error || !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <Card className={clsx('overflow-hidden transition-opacity', isPlaceholderData && 'opacity-60')}>
          {data.vencimientos.length ? (
            <ListaVencimientos items={data.vencimientos} />
          ) : (
            <EmptyState
              icon={<CalendarCheck2 className="size-6" />}
              title={RANGOS.find((r) => r.valor === rango)!.vacio}
              description={filtrando ? 'Con los filtros elegidos.' : undefined}
              action={
                filtrando ? (
                  <Button variant="secondary" onClick={() => cambiar({ tipo: '', proyecto: '' })}>
                    Quitar filtros
                  </Button>
                ) : undefined
              }
            />
          )}
        </Card>
      )}
    </>
  );
}
