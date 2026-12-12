import { useState } from 'react';
import { Link } from 'react-router';
import clsx from 'clsx';
import { Award, FileDown, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useDescarga } from '@/api/descarga';
import { useCandidatosExperiencia, useEliminarExperiencia, useExperiencias } from '@/api/empresa';
import { Button, IconButton } from '@/components/ui/Button';
import { Badge, Card, CardHeader, EmptyState, ErrorState, Table, td, th } from '@/components/ui/Display';
import { Input, Select } from '@/components/ui/Field';
import { useConfirm } from '@/components/ui/Modal';
import { SkeletonBloque } from '@/components/ui/Skeleton';
import { enLista, useFiltrosUrl } from '@/lib/filtrosUrl';
import { ESPECIALIDAD, formatFecha, formatSoles, RUBRO_OBRA } from '@/lib/format';
import { useEnPausa } from '@/lib/useEnPausa';
import type { CandidatoExperiencia, Experiencia, RubroObra } from '@/types/api';
import { ExperienciaModal } from './ExperienciaModal';

const FILTROS = ['rubro', 'q'] as const;
const RUBROS = Object.keys(RUBRO_OBRA) as RubroObra[];

/** Servicios ya prestados, con la conformidad o constancia que los acredita */
export function Experiencias() {
  const [filtros, cambiar] = useFiltrosUrl(FILTROS);
  const rubro = enLista(filtros.rubro, RUBROS) || undefined;
  const q = useEnPausa<string>(filtros.q.trim());
  const { data, isLoading, isPlaceholderData, error, refetch } = useExperiencias({ ...(rubro && { rubro }), ...(q && { q }) });
  const eliminar = useEliminarExperiencia();
  const { descargar, descargando } = useDescarga();
  const { confirm, dialog } = useConfirm();
  const [modal, setModal] = useState<{ experiencia?: Experiencia; candidato?: CandidatoExperiencia } | null>(null);
  const filtrando = !!rubro || !!q;

  return (
    <Card>
      <CardHeader
        title="Experiencia acreditada"
        subtitle={data ? `${data.experiencias.length} ${data.experiencias.length === 1 ? 'servicio' : 'servicios'} por ${formatSoles(data.total)}${data.sinDocumento ? ` · ${data.sinDocumento} sin documento` : ''}` : 'Conformidades y constancias'}
        action={
          <Button icon={<Plus className="size-4" />} onClick={() => setModal({})}>
            Experiencia
          </Button>
        }
      />
      <Candidatos onElegir={(candidato) => setModal({ candidato })} />
      <div className="grid gap-3 border-b border-slate-200 px-5 py-3 sm:grid-cols-[minmax(0,1fr)_16rem]">
        <Input aria-label="Buscar experiencia" type="search" placeholder="Buscar por cliente, servicio o documento" value={filtros.q} onChange={(e) => cambiar({ q: e.target.value })} />
        <Select aria-label="Filtrar por especialidad" value={rubro ?? ''} onChange={(e) => cambiar({ rubro: e.target.value })}>
          <option value="">Todas las especialidades</option>
          {RUBROS.map((r) => (
            <option key={r} value={r}>
              {RUBRO_OBRA[r]}
            </option>
          ))}
        </Select>
      </div>
      {isLoading ? (
        <div className="p-5">
          <SkeletonBloque lineas={4} />
        </div>
      ) : error || !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : data.experiencias.length === 0 ? (
        <EmptyState
          icon={<Award className="size-6" />}
          title={filtrando ? 'Nada coincide con los filtros' : 'Todavía no hay experiencia registrada'}
          description={filtrando ? undefined : 'Registra cada servicio con su conformidad: es lo que piden las bases para acreditar experiencia.'}
          action={
            filtrando ? (
              <Button variant="secondary" onClick={() => cambiar({ rubro: '', q: '' })}>
                Quitar filtros
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Table className={clsx('transition-opacity', isPlaceholderData && 'opacity-60')}>
          <thead>
            <tr>
              <th className={th}>Servicio</th>
              <th className={th}>Especialidad</th>
              <th className={th}>Conformidad</th>
              <th className={`${th} text-right`}>Monto</th>
              <th className={th} />
            </tr>
          </thead>
          <tbody>
            {data.experiencias.map((e) => (
              <tr key={e.id} className="hover:bg-slate-50">
                <td className={`${td} min-w-64`}>
                  <p className="font-medium text-slate-900">{e.objeto}</p>
                  <p className="text-xs text-slate-600">
                    {e.cliente}
                    {e.proyecto && (
                      <>
                        {' · '}
                        <Link to={`/proyectos/${e.proyecto.id}`} className="font-medium text-brand-700 hover:underline">
                          Ver proyecto
                        </Link>
                      </>
                    )}
                  </p>
                </td>
                <td className={td}>
                  {RUBRO_OBRA[e.rubro]}
                  {e.especialidad && <p className="text-xs text-slate-600">{ESPECIALIDAD[e.especialidad].label}</p>}
                </td>
                <td className={`${td} whitespace-nowrap`}>
                  <p className="cifra text-sm">{formatFecha(e.fechaConformidad)}</p>
                  <p className="text-xs text-slate-600">{e.tipoDocumento}</p>
                </td>
                <td className={`${td} cifra whitespace-nowrap text-right font-semibold`}>{formatSoles(e.monto)}</td>
                <td className={td}>
                  <div className="flex items-center justify-end">
                    {e.descargaUrl ? (
                      <IconButton label={`Descargar ${e.nombreArchivo}`} disabled={descargando(e.descargaUrl)} onClick={() => void descargar({ url: e.descargaUrl!, modo: 'descargar', nombre: e.nombreArchivo ?? undefined })}>
                        {descargando(e.descargaUrl) ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />}
                      </IconButton>
                    ) : (
                      <Badge color="amber" className="mr-1">
                        Sin documento
                      </Badge>
                    )}
                    <IconButton label="Editar experiencia" onClick={() => setModal({ experiencia: e })}>
                      <Pencil className="size-4" />
                    </IconButton>
                    <IconButton
                      label="Eliminar experiencia"
                      className="hover:text-red-600"
                      onClick={() => confirm({ title: 'Eliminar experiencia', message: `¿Eliminar «${e.objeto}» y su documento? No se puede deshacer.`, onConfirm: () => eliminar.mutateAsync(e.id) })}
                    >
                      <Trash2 className="size-4" />
                    </IconButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      {modal && <ExperienciaModal {...modal} onClose={() => setModal(null)} />}
      {dialog}
    </Card>
  );
}

/** Proyectos terminados que aún no se registraron: sus datos ya están en la intranet */
function Candidatos({ onElegir }: { onElegir: (c: CandidatoExperiencia) => void }) {
  const { data } = useCandidatosExperiencia();
  if (!data?.length) return null;
  return (
    <section className="border-b border-slate-200 bg-slate-50 px-5 py-4" aria-label="Proyectos por registrar">
      <h3 className="text-sm font-semibold text-slate-900">
        {data.length === 1 ? 'Un proyecto terminado sin registrar' : `${data.length} proyectos terminados sin registrar`}
      </h3>
      <ul className="mt-2 space-y-2">
        {data.slice(0, 5).map((c) => (
          <li key={c.proyectoId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <span className="min-w-0 flex-1 basis-64 text-sm text-slate-800">
              {c.objeto} <span className="text-slate-600">· {c.cliente}</span>
            </span>
            <Button size="sm" variant="secondary" onClick={() => onElegir(c)}>
              Registrar
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
