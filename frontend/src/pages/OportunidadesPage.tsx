import { useDeferredValue, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import clsx from 'clsx';
import { Plus, Search, Target } from 'lucide-react';
import { useOportunidades } from '@/api/oportunidades';
import { useParametro } from '@/api/parametros';
import { Button } from '@/components/ui/Button';
import { Badge, Card, EmptyState, ErrorState, PageHeader, Table, td, th } from '@/components/ui/Display';
import { EstadoPlazo, nivelDe, textoDias } from '@/components/ui/EstadoPlazo';
import { Input, Select } from '@/components/ui/Field';
import { SkeletonTabla } from '@/components/ui/Skeleton';
import { enLista, useFiltrosUrl } from '@/lib/filtrosUrl';
import { ESTADO_OPORTUNIDAD, formatFecha, formatSoles, ORIGEN_OPORTUNIDAD, RUBRO_OBRA } from '@/lib/format';
import type { EstadoOportunidad } from '@/types/api';
import { OportunidadModal } from './oportunidad/OportunidadModal';

const ESTADOS = Object.keys(ESTADO_OPORTUNIDAD) as EstadoOportunidad[];
const FILTROS = ['q', 'estado'] as const;
const COLUMNAS = ['Oportunidad', 'Entidad', 'Estado', 'Presentación', 'Valor referencial'];

export default function OportunidadesPage() {
  const navigate = useNavigate();
  const [filtros, cambiarFiltros] = useFiltrosUrl(FILTROS);
  // Por defecto, las que falta decidir; «todas» va explícito en la URL
  const estado = filtros.estado === 'todas' ? 'todas' : enLista(filtros.estado, ESTADOS) || 'ABIERTAS';
  const [q, setQ] = useState(filtros.q);
  const busqueda = useDeferredValue(q.trim());
  const [creando, setCreando] = useState(false);
  const umbral = useParametro('aviso_oportunidad_dias')?.valor ?? 0;
  const { data, isLoading, isPlaceholderData, error, refetch } = useOportunidades({
    ...(busqueda && { q: busqueda }),
    ...(estado !== 'todas' && { estado }),
  });
  const filtrando = !!busqueda || estado !== 'ABIERTAS';

  return (
    <>
      <PageHeader
        title="Oportunidades"
        subtitle="Convocatorias y pedidos que todavía decides si cotizar. La campana avisa antes de las consultas y de la presentación."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setCreando(true)}>
            Nueva oportunidad
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <Input
            placeholder="Buscar por objeto, entidad o código del proceso…"
            aria-label="Buscar oportunidades"
            className="pl-9"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              cambiarFiltros({ q: e.target.value.trim() });
            }}
          />
        </div>
        <Select aria-label="Filtrar por estado" wrapperClassName="sm:w-56" value={estado} onChange={(e) => cambiarFiltros({ estado: e.target.value === 'ABIERTAS' ? '' : e.target.value })}>
          <option value="ABIERTAS">Por decidir</option>
          <option value="todas">Todas</option>
          {ESTADOS.map((e) => (
            <option key={e} value={e}>
              {ESTADO_OPORTUNIDAD[e].label}
            </option>
          ))}
        </Select>
      </div>

      <Card>
        {isLoading ? (
          <SkeletonTabla columnas={COLUMNAS} />
        ) : error ? (
          <div className="p-5">
            <ErrorState error={error} onRetry={refetch} />
          </div>
        ) : !data?.length ? (
          <EmptyState
            icon={<Target className="size-6" />}
            title={filtrando ? 'Sin resultados' : 'No hay oportunidades por decidir'}
            description={filtrando ? 'Prueba con otra búsqueda o estado.' : 'Registra aquí una convocatoria o un pedido por teléfono. Si decides postular, pulsa «Cotizar» y los datos pasan a la cotización.'}
          />
        ) : (
          <div className={clsx('transition-opacity', isPlaceholderData && 'opacity-60')} aria-busy={isPlaceholderData || undefined}>
            <Table>
              <thead>
                <tr>
                  {COLUMNAS.map((c, i) => (
                    <th key={c} className={clsx(th, i === COLUMNAS.length - 1 && 'text-right')}>
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((o) => (
                  <tr key={o.id} className="cursor-pointer hover:bg-slate-50" onClick={() => navigate(`/oportunidades/${o.id}`)}>
                    <td className={td}>
                      <Link to={`/oportunidades/${o.id}`} onClick={(e) => e.stopPropagation()} className="block max-w-md font-medium text-slate-900 hover:text-brand-700 max-sm:min-h-11">
                        {o.nomenclatura && <span className="cifra block text-xs text-slate-600">{o.nomenclatura}</span>}
                        <span className="line-clamp-2">{o.objeto}</span>
                      </Link>
                    </td>
                    <td className={td}>
                      <span className="text-slate-800">{o.cliente?.nombre ?? o.entidad}</span>
                      <p className="text-xs text-slate-600">
                        {ORIGEN_OPORTUNIDAD[o.origen]}
                        {o.rubro && ` · ${RUBRO_OBRA[o.rubro]}`}
                      </p>
                    </td>
                    <td className={td}>
                      <Badge color={ESTADO_OPORTUNIDAD[o.estado].color}>{ESTADO_OPORTUNIDAD[o.estado].label}</Badge>
                    </td>
                    <td className={td}>
                      {o.diasParaPresentar !== null ? (
                        <EstadoPlazo nivel={nivelDe(o.diasParaPresentar, umbral)}>{textoDias(o.diasParaPresentar)}</EstadoPlazo>
                      ) : (
                        <span className="text-xs text-slate-600">{o.fechaPresentacion ? formatFecha(o.fechaPresentacion) : 'Sin fecha'}</span>
                      )}
                    </td>
                    <td className={clsx(td, 'cifra text-right font-medium text-slate-900')}>{o.valorReferencial === null ? <span className="font-sans text-xs font-normal text-slate-600">Sin dato</span> : formatSoles(o.valorReferencial)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </Card>

      <OportunidadModal open={creando} onClose={() => setCreando(false)} onCreada={(o) => navigate(`/oportunidades/${o.id}`)} />
    </>
  );
}
