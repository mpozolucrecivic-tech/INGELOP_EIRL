import { useState, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { AlertTriangle, CheckCircle2, FileSignature, Pencil, RotateCcw, Trash2, XCircle } from 'lucide-react';
import { useEliminarOportunidad, useEstadoOportunidad, useOportunidad } from '@/api/oportunidades';
import { useParametro } from '@/api/parametros';
import { PorConfirmar } from '@/components/PorConfirmar';
import { Button } from '@/components/ui/Button';
import { Badge, Card, CardHeader, ErrorState } from '@/components/ui/Display';
import { EstadoPlazo, nivelDe, textoDias } from '@/components/ui/EstadoPlazo';
import { useConfirm } from '@/components/ui/Modal';
import { SkeletonBloque } from '@/components/ui/Skeleton';
import { ESTADO_OPORTUNIDAD, formatFecha, formatSoles, ORIGEN_OPORTUNIDAD, RUBRO_OBRA } from '@/lib/format';
import { textoRnp } from '@/lib/rnp';
import type { OportunidadDetalle } from '@/types/api';
import { CotizarModal } from './CotizarModal';
import { DescartarModal } from './DescartarModal';
import { OportunidadModal } from './OportunidadModal';

const ICONO_RNP = { aldia: [CheckCircle2, 'text-aldia'], porvencer: [AlertTriangle, 'text-porvencer'], vencido: [XCircle, 'text-vencido'] } as const;

export default function OportunidadPage() {
  const id = Number(useParams().id);
  const { data, isLoading, error, refetch } = useOportunidad(id);
  if (!Number.isInteger(id) || id <= 0) return <Navigate to="/oportunidades" replace />;
  if (isLoading)
    return (
      <div className="space-y-5">
        <SkeletonBloque lineas={2} />
        <div className="grid gap-5 lg:grid-cols-2">
          <SkeletonBloque lineas={4} />
          <SkeletonBloque lineas={4} />
        </div>
      </div>
    );
  if (error || !data) return <ErrorState error={error} onRetry={refetch} volverA={{ to: '/oportunidades', label: 'Volver a oportunidades' }} />;
  return <Contenido o={data} />;
}

function Contenido({ o }: { o: OportunidadDetalle }) {
  const navigate = useNavigate();
  const [dialogo, setDialogo] = useState<'editar' | 'cotizar' | 'descartar' | null>(null);
  const estado = useEstadoOportunidad(o.id);
  const eliminar = useEliminarOportunidad();
  const { confirm, dialog } = useConfirm();
  const umbral = useParametro('aviso_oportunidad_dias')?.valor ?? 0;
  const e = ESTADO_OPORTUNIDAD[o.estado];
  const abierta = o.estado === 'NUEVA' || o.estado === 'EN_EVALUACION';
  const cerrar = () => setDialogo(null);
  const rnp = o.rnp && o.rubro ? textoRnp(o.rnp, o.rubro) : null;
  const [IconoRnp, colorRnp] = ICONO_RNP[rnp?.nivel ?? 'aldia'];

  return (
    <>
      <header className="mb-5 rounded-lg border border-slate-200 bg-white px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 basis-80">
            <p className="mb-1 flex flex-wrap items-center gap-2">
              {o.nomenclatura && <span className="cifra text-sm font-medium text-slate-700">{o.nomenclatura}</span>}
              <Badge color={e.color}>{e.label}</Badge>
            </p>
            <h1 className="text-xl font-bold tracking-tight text-slate-950">{o.objeto}</h1>
            <p className="mt-1 text-sm text-slate-600">
              {o.cliente?.nombre ?? o.entidad} · {ORIGEN_OPORTUNIDAD[o.origen]}
            </p>
            {o.motivoDescarte && (
              <p className="mt-2 text-sm text-slate-700">
                <b className="font-semibold">Se descartó:</b> {o.motivoDescarte}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setDialogo('editar')}>
              Editar
            </Button>
            {o.estado === 'NUEVA' && (
              <Button variant="secondary" loading={estado.isPending} onClick={() => estado.mutate({ estado: 'EN_EVALUACION' })}>
                Evaluar
              </Button>
            )}
            {abierta && (
              <Button variant="secondary" onClick={() => setDialogo('descartar')}>
                Descartar
              </Button>
            )}
            {!o.cotizacion && (
              <Button
                variant="ghost"
                icon={<Trash2 className="size-4" />}
                onClick={() =>
                  confirm({
                    title: 'Eliminar oportunidad',
                    message: 'Se borra del registro y no se puede deshacer. Si solo no vas a postular, descártala: así queda el motivo.',
                    onConfirm: () => eliminar.mutateAsync(o.id).then(() => navigate('/oportunidades')),
                  })
                }
              >
                Eliminar
              </Button>
            )}
            {o.estado === 'DESCARTADA' ? (
              <Button icon={<RotateCcw className="size-4" />} loading={estado.isPending} onClick={() => estado.mutate({ estado: 'EN_EVALUACION' })}>
                Retomar
              </Button>
            ) : o.cotizacion ? (
              <Link to={`/cotizaciones/${o.cotizacion.id}`} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 max-sm:h-11">
                <FileSignature className="size-4" aria-hidden /> Ver {o.cotizacion.codigo}
              </Link>
            ) : (
              <Button icon={<FileSignature className="size-4" />} onClick={() => setDialogo('cotizar')}>
                Cotizar
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Fechas del proceso" action={<PorConfirmar claves={['aviso_oportunidad_dias']} />} />
          <dl className="divide-y divide-slate-200 text-sm">
            <Dato nombre="Consultas hasta">{o.fechaConsultas ? formatFecha(o.fechaConsultas) : null}</Dato>
            <Dato nombre="Presentación de propuesta">
              {o.fechaPresentacion && (
                <>
                  {formatFecha(o.fechaPresentacion)}
                  {o.diasParaPresentar !== null && <EstadoPlazo nivel={nivelDe(o.diasParaPresentar, umbral)}>{textoDias(o.diasParaPresentar)}</EstadoPlazo>}
                </>
              )}
            </Dato>
            <Dato nombre="Buena pro">{o.fechaBuenaPro ? formatFecha(o.fechaBuenaPro) : null}</Dato>
          </dl>
        </Card>
        <Card>
          <CardHeader title="Lo que piden" />
          {rnp && (
            <Link to="/empresa/capacidad" className="flex min-h-11 items-start gap-2 border-b border-slate-200 px-5 py-3 text-sm text-slate-800 hover:bg-slate-50">
              <IconoRnp className={`mt-0.5 size-4 shrink-0 ${colorRnp}`} aria-hidden />
              {rnp.texto}
            </Link>
          )}
          <dl className="divide-y divide-slate-200 text-sm">
            <Dato nombre="Especialidad">{o.rubro && RUBRO_OBRA[o.rubro]}</Dato>
            <Dato nombre="Categoría exigida">{o.categoriaExigida && `${o.categoriaExigida} o superior`}</Dato>
            <Dato nombre="Valor referencial">{o.valorReferencial !== null && <span className="cifra">{formatSoles(o.valorReferencial)}</span>}</Dato>
            <Dato nombre="Tipo de procedimiento">{o.tipoProcedimiento}</Dato>
          </dl>
        </Card>
      </div>

      <OportunidadModal open={dialogo === 'editar'} onClose={cerrar} oportunidad={o} />
      <CotizarModal open={dialogo === 'cotizar'} onClose={cerrar} oportunidad={o} />
      <DescartarModal open={dialogo === 'descartar'} onClose={cerrar} id={o.id} />
      {dialog}
    </>
  );
}

function Dato({ nombre, children }: { nombre: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3">
      <dt className="text-slate-600">{nombre}</dt>
      <dd className="flex flex-wrap items-center gap-x-3 font-medium text-slate-900">{children || <span className="font-normal text-slate-600">Sin dato</span>}</dd>
    </div>
  );
}
