import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import clsx from 'clsx';
import { AlertTriangle, Copy, FolderPlus, Pencil, Save, Send, Trash2, Trophy, XCircle } from 'lucide-react';
import { useCotizacion, useEliminarCotizacion, useNuevaVersion, useResultadoCotizacion } from '@/api/cotizaciones';
import { useParametro } from '@/api/parametros';
import { Button } from '@/components/ui/Button';
import { Badge, ErrorState } from '@/components/ui/Display';
import { EstadoPlazo, nivelDe, textoDias } from '@/components/ui/EstadoPlazo';
import { useConfirm } from '@/components/ui/Modal';
import { SkeletonBloque } from '@/components/ui/Skeleton';
import { ESTADO_COTIZACION, formatFecha, formatSoles, RUBRO_OBRA, TIPO_SERVICIO } from '@/lib/format';
import { textoRnp } from '@/lib/rnp';
import { Adjuntos } from './Adjuntos';
import { ConvertirModal } from './ConvertirModal';
import { CotizacionProvider, useCalculo, useCotizacionActual } from './CotizacionProvider';
import { DatosCotizacionModal } from './DatosCotizacionModal';
import { EnviarModal } from './EnviarModal';
import { Historial } from './Historial';
import { Hitos } from './Hitos';
import { Partidas } from './Partidas';
import { Resumen } from './Resumen';
import { ResultadoModal } from './ResultadoModal';

type Dialogo = 'datos' | 'enviar' | 'resultado' | 'convertir' | null;

export default function CotizacionPage() {
  const id = Number(useParams().id);
  const { data, isLoading, error, refetch } = useCotizacion(id);
  if (!Number.isInteger(id) || id <= 0) return <Navigate to="/cotizaciones" replace />;
  if (isLoading)
    return (
      <div className="space-y-5">
        <SkeletonBloque lineas={2} />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <SkeletonBloque lineas={8} />
          <SkeletonBloque lineas={5} />
        </div>
      </div>
    );
  if (error || !data) return <ErrorState error={error} onRetry={refetch} volverA={{ to: '/cotizaciones', label: 'Volver a cotizaciones' }} />;
  return (
    <CotizacionProvider key={data.id} cotizacion={data}>
      <Contenido />
    </CotizacionProvider>
  );
}

const SECCIONES = [
  { clave: 'partidas', label: 'Partidas' },
  { clave: 'pago', label: 'Pago' },
  { clave: 'resumen', label: 'Resumen' },
  { clave: 'archivos', label: 'Archivos' },
] as const;
type ClaveSeccion = (typeof SECCIONES)[number]['clave'];

function Contenido() {
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  // En el celular se ve una sección a la vez; las demás siguen montadas para no perder lo escrito
  const [seccion, setSeccion] = useState<ClaveSeccion>('partidas');
  const cerrar = () => setDialogo(null);
  const oculta = (s: ClaveSeccion) => (s === seccion ? undefined : 'max-lg:hidden');

  return (
    <>
      <Cabecera abrir={setDialogo} />
      <div role="group" aria-label="Sección de la cotización" className="mb-4 grid grid-cols-4 gap-1 rounded-lg border border-slate-200 bg-white p-1 lg:hidden">
        {SECCIONES.map((s) => (
          <button
            key={s.clave}
            type="button"
            aria-pressed={seccion === s.clave}
            onClick={() => setSeccion(s.clave)}
            className={clsx('min-h-11 rounded-md px-1 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500', seccion === s.clave ? 'bg-slate-900 text-white' : 'text-slate-700')}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div className="grid items-start gap-5 pb-20 lg:grid-cols-[minmax(0,1fr)_22rem] lg:pb-0">
        <div className="min-w-0 space-y-5">
          <div className={oculta('partidas')}>
            <Partidas />
          </div>
          <div className={oculta('pago')}>
            <Hitos />
          </div>
        </div>
        <aside className="min-w-0 space-y-5 lg:sticky lg:top-20" aria-label="Resumen de la cotización">
          <div className={oculta('resumen')}>
            <Resumen />
          </div>
          <div className={oculta('archivos')}>
            <Adjuntos />
          </div>
          <div className={oculta('resumen')}>
            <Historial />
          </div>
        </aside>
      </div>
      <BarraInferior abrir={setDialogo} />

      <Dialogos dialogo={dialogo} cerrar={cerrar} abrir={setDialogo} />
    </>
  );
}

function Dialogos({ dialogo, cerrar, abrir }: { dialogo: Dialogo; cerrar: () => void; abrir: (d: Dialogo) => void }) {
  const { cotizacion } = useCotizacionActual();
  return (
    <>
      <DatosCotizacionModal open={dialogo === 'datos'} onClose={cerrar} cotizacion={cotizacion} />
      {dialogo === 'enviar' && <EnviarModal open onClose={cerrar} onEditarDatos={() => abrir('datos')} />}
      <ResultadoModal open={dialogo === 'resultado'} onClose={cerrar} />
      <ConvertirModal open={dialogo === 'convertir'} onClose={cerrar} />
    </>
  );
}

/** La acción que toca según el estado; es el único botón verde de la pantalla */
function AccionPrincipal({ abrir, className }: { abrir: (d: Dialogo) => void; className?: string }) {
  const { cotizacion: c, editable } = useCotizacionActual();
  if (c.proyecto)
    return (
      <Link to={`/proyectos/${c.proyecto.id}`} className={clsx('inline-flex h-10 items-center justify-center gap-2 rounded-md border border-brand-600 bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700 max-sm:h-11', className)}>
        Ver el proyecto
      </Link>
    );
  if (c.estado === 'GANADA')
    return (
      <Button className={className} icon={<FolderPlus className="size-4" />} onClick={() => abrir('convertir')}>
        Crear proyecto
      </Button>
    );
  if (editable)
    return (
      <Button className={className} icon={<Send className="size-4" />} onClick={() => abrir('enviar')}>
        Enviar al cliente
      </Button>
    );
  if (c.estado === 'ENVIADA' || c.estado === 'EN_EVALUACION')
    return (
      <Button className={className} icon={<Trophy className="size-4" />} onClick={() => abrir('resultado')}>
        Registrar resultado
      </Button>
    );
  return null;
}

function Cabecera({ abrir }: { abrir: (d: Dialogo) => void }) {
  const navigate = useNavigate();
  const { cotizacion: c, editable, sinGuardar, guardar, guardando, version } = useCotizacionActual();
  const umbral = useParametro('aviso_cotizacion_dias')?.valor ?? 0;
  const nueva = useNuevaVersion(c.id);
  const evaluacion = useResultadoCotizacion(c.id);
  const eliminar = useEliminarCotizacion();
  const { confirm, dialog } = useConfirm();
  const final = ['GANADA', 'PERDIDA', 'DESIERTA'].includes(c.estado);
  const enCurso = c.estado === 'ENVIADA' || c.estado === 'EN_EVALUACION';
  const e = ESTADO_COTIZACION[c.estado];
  const rnp = textoRnp(c.rnp, c.rubro);

  return (
    <header className="mb-5 rounded-lg border border-slate-200 bg-white px-4 py-5 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 basis-80">
          <p className="mb-1 flex flex-wrap items-center gap-2">
            <span className="cifra text-sm font-medium text-slate-700">{c.codigo}</span>
            <Badge color={e.color}>{e.label}</Badge>
            {c.versiones.length > 1 && <span className="text-sm text-slate-600">Versión {version.numero}</span>}
          </p>
          <h1 className="text-xl font-bold tracking-tight text-slate-950">{c.objeto}</h1>
          <p className="mt-1 text-sm text-slate-600">
            {c.cliente.nombre} · {TIPO_SERVICIO[c.tipoServicio]} · {RUBRO_OBRA[c.rubro]}
            {c.ubicacion && ` · ${c.ubicacion}`}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-700">
            <span>{c.plazoDias > 0 ? `Plazo ${c.plazoDias} días` : 'Plazo sin definir'}</span>
            <span>Validez {c.validezDias} días</span>
            {c.oportunidad && (
              <Link to={`/oportunidades/${c.oportunidad.id}`} className="inline-flex items-center font-medium text-brand-700 hover:underline max-sm:min-h-11">
                {c.oportunidad.fechaPresentacion && c.estado === 'BORRADOR' ? `Se presenta el ${formatFecha(c.oportunidad.fechaPresentacion)}` : 'Ver oportunidad'}
              </Link>
            )}
            {c.diasParaVencer !== null && <EstadoPlazo nivel={nivelDe(c.diasParaVencer, umbral)}>{textoDias(c.diasParaVencer)}</EstadoPlazo>}
            {!final && rnp.nivel !== 'aldia' && (
              <Link to="/empresa/capacidad" className="flex items-start gap-1.5 hover:underline max-sm:min-h-11 max-sm:items-center">
                {rnp.nivel === 'vencido' ? <XCircle className="mt-0.5 size-4 shrink-0 text-vencido max-sm:mt-0" aria-hidden /> : <AlertTriangle className="mt-0.5 size-4 shrink-0 text-porvencer max-sm:mt-0" aria-hidden />}
                {rnp.texto}
              </Link>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {!final && (
            <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={() => abrir('datos')}>
              Datos
            </Button>
          )}
          {editable && (
            <Button variant="secondary" icon={<Save className="size-4" />} loading={guardando} disabled={!sinGuardar} onClick={() => void guardar()}>
              {sinGuardar ? 'Guardar borrador' : 'Guardado'}
            </Button>
          )}
          {!final && !c.borrador && (
            <Button variant="secondary" icon={<Copy className="size-4" />} loading={nueva.isPending} onClick={() => nueva.mutate()}>
              Nueva versión
            </Button>
          )}
          {c.estado === 'ENVIADA' && (
            <Button variant="secondary" loading={evaluacion.isPending} onClick={() => evaluacion.mutate({ estado: 'EN_EVALUACION' })}>
              En evaluación
            </Button>
          )}
          {enCurso && editable && (
            <Button variant="secondary" onClick={() => abrir('resultado')}>
              Registrar resultado
            </Button>
          )}
          {c.estado === 'BORRADOR' && !c.fechaEnvio && (
            <Button
              variant="ghost"
              icon={<Trash2 className="size-4" />}
              onClick={() =>
                confirm({
                  title: 'Eliminar cotización',
                  message: `¿Eliminar ${c.codigo}? Nunca se envió, así que no queda historial. No se puede deshacer.`,
                  onConfirm: () => eliminar.mutateAsync(c.id).then(() => navigate('/cotizaciones')),
                })
              }
            >
              Eliminar
            </Button>
          )}
          <AccionPrincipal abrir={abrir} className="max-lg:hidden" />
        </div>
      </div>
      {dialog}
    </header>
  );
}

/** Total y acción principal siempre a mano en el celular */
function BarraInferior({ abrir }: { abrir: (d: Dialogo) => void }) {
  const { totales } = useCalculo();
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-slate-300 bg-white px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 lg:hidden">
      <p className="text-xs text-slate-600">
        Total
        <span className="cifra block text-base font-semibold text-slate-950">{formatSoles(totales.total)}</span>
      </p>
      <AccionPrincipal abrir={abrir} />
    </div>
  );
}
