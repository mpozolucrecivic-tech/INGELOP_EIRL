import { useDeferredValue, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import clsx from 'clsx';
import { FileSignature, Plus, Search } from 'lucide-react';
import { useCotizaciones } from '@/api/cotizaciones';
import { useParametro } from '@/api/parametros';
import { Button } from '@/components/ui/Button';
import { Badge, Card, EmptyState, ErrorState, PageHeader, Table, td, th } from '@/components/ui/Display';
import { EstadoPlazo, nivelDe, textoDias } from '@/components/ui/EstadoPlazo';
import { Input, Select } from '@/components/ui/Field';
import { SkeletonTabla } from '@/components/ui/Skeleton';
import { enLista, useFiltrosUrl } from '@/lib/filtrosUrl';
import { ESTADO_COTIZACION, formatFecha, formatSoles, TIPO_SERVICIO } from '@/lib/format';
import type { EstadoCotizacion } from '@/types/api';
import { DatosCotizacionModal } from './cotizacion/DatosCotizacionModal';

const ESTADOS = Object.keys(ESTADO_COTIZACION) as EstadoCotizacion[];
const FILTROS = ['q', 'estado'] as const;
const COLUMNAS = ['Cotización', 'Cliente', 'Estado', 'Validez', 'Total con IGV'];

export default function CotizacionesPage() {
  const navigate = useNavigate();
  const [filtros, cambiarFiltros] = useFiltrosUrl(FILTROS);
  // Por defecto, las que siguen vivas; «todas» va explícito en la URL
  const estado = filtros.estado === 'todas' ? 'todas' : enLista(filtros.estado, ESTADOS) || 'ABIERTAS';
  const [q, setQ] = useState(filtros.q);
  const busqueda = useDeferredValue(q.trim());
  const [creando, setCreando] = useState(false);
  const umbral = useParametro('aviso_cotizacion_dias')?.valor ?? 0;
  const { data, isLoading, isPlaceholderData, error, refetch } = useCotizaciones({
    ...(busqueda && { q: busqueda }),
    ...(estado !== 'todas' && { estado }),
  });
  const filtrando = !!busqueda || estado !== 'ABIERTAS';

  return (
    <>
      <PageHeader
        title="Cotizaciones"
        subtitle="Propuestas a clientes y entidades. Al ganar una, se convierte en proyecto con sus entregables y cobros."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setCreando(true)}>
            Nueva cotización
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <Input
            placeholder="Buscar por código, objeto o cliente…"
            aria-label="Buscar cotizaciones"
            className="pl-9"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              cambiarFiltros({ q: e.target.value.trim() });
            }}
          />
        </div>
        <Select aria-label="Filtrar por estado" wrapperClassName="sm:w-56" value={estado} onChange={(e) => cambiarFiltros({ estado: e.target.value === 'ABIERTAS' ? '' : e.target.value })}>
          <option value="ABIERTAS">Abiertas</option>
          <option value="todas">Todas</option>
          {ESTADOS.map((e) => (
            <option key={e} value={e}>
              {ESTADO_COTIZACION[e].label}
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
            icon={<FileSignature className="size-6" />}
            title={filtrando ? 'Sin resultados' : 'No hay cotizaciones abiertas'}
            description={filtrando ? 'Prueba con otra búsqueda o estado.' : 'Crea una aquí, o desde un mensaje de la web para no volver a escribir los datos del cliente.'}
            action={
              filtrando ? undefined : (
                <Link to="/mensajes" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 hover:underline">
                  Ver mensajes de la web
                </Link>
              )
            }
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
                {data.map((c) => (
                  <tr key={c.id} className="cursor-pointer hover:bg-slate-50" onClick={() => navigate(`/cotizaciones/${c.id}`)}>
                    <td className={td}>
                      <Link to={`/cotizaciones/${c.id}`} onClick={(e) => e.stopPropagation()} className="block max-w-md font-medium text-slate-900 hover:text-brand-700 max-sm:min-h-11">
                        <span className="cifra block text-xs text-slate-600">
                          {c.codigo}
                          {c.version && c.version > 1 ? ` v${c.version}` : ''}
                        </span>
                        <span className="line-clamp-2">{c.objeto}</span>
                      </Link>
                    </td>
                    <td className={td}>
                      <span className="text-slate-800">{c.cliente.nombre}</span>
                      <p className="text-xs text-slate-600">{TIPO_SERVICIO[c.tipoServicio]}</p>
                    </td>
                    <td className={td}>
                      <Badge color={ESTADO_COTIZACION[c.estado].color}>{ESTADO_COTIZACION[c.estado].label}</Badge>
                    </td>
                    <td className={td}>
                      {c.diasParaVencer !== null ? (
                        <EstadoPlazo nivel={nivelDe(c.diasParaVencer, umbral)}>{textoDias(c.diasParaVencer)}</EstadoPlazo>
                      ) : c.fechaResultado ? (
                        <span className="cifra text-xs text-slate-600">{formatFecha(c.fechaResultado)}</span>
                      ) : (
                        <span className="text-xs text-slate-600">{c.estado === 'BORRADOR' ? 'Sin enviar' : 'No aplica'}</span>
                      )}
                    </td>
                    <td className={clsx(td, 'cifra text-right font-medium text-slate-900')}>{formatSoles(c.total)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </Card>

      <DatosCotizacionModal open={creando} onClose={() => setCreando(false)} onCreada={(c) => navigate(`/cotizaciones/${c.id}`)} />
    </>
  );
}
