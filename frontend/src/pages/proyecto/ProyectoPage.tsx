import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation, useParams } from 'react-router';
import clsx from 'clsx';
import { Archive, ArrowLeft, Briefcase, Building2, Calendar, MapPin, User } from 'lucide-react';
import { useProyecto } from '@/api/proyectos';
import { EstadoProyectoBadge } from '@/components/Common';
import { ErrorState, Spinner } from '@/components/ui/Display';
import { useAuth } from '@/context/AuthContext';
import { formatFecha, RUBRO_OBRA, TIPO_SERVICIO } from '@/lib/format';
import ResumenTab from './ResumenTab';
import PlanosTab from './PlanosTab';
import PresupuestosTab from './PresupuestosTab';
import EntregablesTab from './EntregablesTab';
import GastosTab from './GastosTab';
import CobrosTab from './CobrosTab';
import PlanificacionTab from './PlanificacionTab';
import ObservacionesTab from './contrato/ObservacionesTab';
import CorrespondenciaTab from './contrato/CorrespondenciaTab';
import PlazoTab from './contrato/PlazoTab';
import EvidenciasTab from './EvidenciasTab';
import EtapasTab from './EtapasTab';
import AjustesTab from './AjustesTab';

const primaryClass = (active: boolean) =>
  clsx(
    'whitespace-nowrap border-b-2 px-3 py-3.5 text-sm font-semibold transition-colors',
    active ? 'border-brand-500 text-slate-950' : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800',
  );

const secondaryClass = ({ isActive }: { isActive: boolean }) =>
  clsx(
    'inline-flex items-center whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors max-sm:min-h-11',
    isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  );

/**
 * Barra de pestañas con desplazamiento horizontal. En el celular no se ve la barra de desplazamiento:
 * un degradado en el borde avisa de que hay más opciones y, al cambiar de ruta, la pestaña activa
 * (aria-current="page") se centra en la barra.
 */
function BarraDesplazable({
  etiqueta,
  fundido,
  className,
  navClassName,
  children,
}: {
  etiqueta: string;
  /** Color del fondo sobre el que se funde el degradado, ej. "from-white" */
  fundido: string;
  className?: string;
  navClassName?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const [bordes, setBordes] = useState({ izquierda: false, derecha: false });

  useEffect(() => {
    const nav = ref.current;
    if (!nav) return;
    const medir = () => {
      const izquierda = nav.scrollLeft > 1;
      const derecha = nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1;
      setBordes((b) => (b.izquierda === izquierda && b.derecha === derecha ? b : { izquierda, derecha }));
    };
    medir();
    nav.addEventListener('scroll', medir, { passive: true });
    // El ancho del contenido cambia con la sección (otras pestañas) y con la fuente al cargar
    const observador = new ResizeObserver(medir);
    observador.observe(nav);
    for (const hijo of nav.children) observador.observe(hijo);
    return () => {
      nav.removeEventListener('scroll', medir);
      observador.disconnect();
    };
  }, [pathname]);

  useEffect(() => {
    // Como scrollIntoView({ inline: 'center' }), pero solo en horizontal: nunca mueve el scroll vertical de la página
    const nav = ref.current;
    const activa = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !activa) return;
    const n = nav.getBoundingClientRect();
    const a = activa.getBoundingClientRect();
    nav.scrollLeft += a.left - n.left - (n.width - a.width) / 2;
  }, [pathname]);

  return (
    <div className={clsx('relative', className)}>
      <nav ref={ref} aria-label={etiqueta} className={clsx('overflow-x-auto overflow-y-hidden [scrollbar-width:none]', navClassName)}>
        {children}
      </nav>
      <span aria-hidden className={clsx('pointer-events-none absolute inset-y-0 left-0 w-10 bg-linear-to-r to-transparent transition-opacity', fundido, bordes.izquierda ? 'opacity-100' : 'opacity-0')} />
      <span aria-hidden className={clsx('pointer-events-none absolute inset-y-0 right-0 w-10 bg-linear-to-l to-transparent transition-opacity', fundido, bordes.derecha ? 'opacity-100' : 'opacity-0')} />
    </div>
  );
}

export default function ProyectoPage() {
  const id = Number(useParams().id);
  const location = useLocation();
  const { esAdmin } = useAuth();
  const { data: proyecto, isLoading, error, refetch } = useProyecto(id);

  if (!Number.isInteger(id) || id <= 0) return <Navigate to="/proyectos" replace />;
  if (isLoading) return <Spinner />;
  if (error || !proyecto) return <ErrorState error={error} onRetry={refetch} />;

  const base = `/proyectos/${id}`;
  const enExpediente = location.pathname.startsWith(`${base}/expediente`);
  const enRecursos = location.pathname.startsWith(`${base}/recursos`);
  const enContrato = location.pathname.startsWith(`${base}/contrato`);
  const primary = [
    { to: base, label: 'Resumen', active: location.pathname === base || location.pathname === `${base}/` },
    { to: `${base}/expediente/etapas`, label: 'Expediente', active: enExpediente },
    { to: `${base}/contrato/observaciones`, label: 'Contrato', active: enContrato },
    ...(esAdmin ? [{ to: `${base}/recursos/gastos`, label: 'Dinero', active: enRecursos }] : []),
    ...(esAdmin ? [{ to: `${base}/configuracion`, label: 'Ajustes', active: location.pathname.startsWith(`${base}/configuracion`) }] : []),
  ];
  const expediente = [
    { to: `${base}/expediente/etapas`, label: 'Etapas y documentos' },
    { to: `${base}/expediente/planos`, label: 'Planos' },
    { to: `${base}/expediente/entregables`, label: 'Entregables' },
    { to: `${base}/expediente/presupuestos`, label: 'Presupuestos' },
    { to: `${base}/expediente/fotos`, label: 'Fotos y visitas' },
    { to: `${base}/expediente/cronograma`, label: 'Cronograma y tareas' },
  ];
  const contrato = [
    { to: `${base}/contrato/observaciones`, label: 'Observaciones de la entidad' },
    { to: `${base}/contrato/correspondencia`, label: 'Correspondencia' },
    { to: `${base}/contrato/plazo`, label: esAdmin ? 'Plazo y penalidades' : 'Plazo' },
  ];
  const recursos = [
    { to: `${base}/recursos/gastos`, label: 'Gastos' },
    { to: `${base}/recursos/cobros`, label: 'Cobros y garantías' },
  ];
  // Fuera de «Resumen», en el celular la cabecera se reduce a una línea (nombre y estado) para dejar sitio a la pestaña
  const compacta = !primary[0].active;

  return (
    <>
      <Link to="/proyectos" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 max-sm:mb-1 max-sm:min-h-11">
        <ArrowLeft className="size-4" />
        Todos los proyectos
      </Link>

      <div className="relative mb-5 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
        <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-brand-100/60 blur-3xl" aria-hidden="true" />
        <div className={clsx('relative flex items-start gap-4 px-4 pb-4 pt-5 sm:px-6 sm:pt-6', compacta && 'max-sm:py-3')}>
          <span className="hidden size-14 shrink-0 items-center justify-center rounded-2xl bg-brand-600 sm:flex text-white shadow-sm"><Building2 className="size-7" /></span>
          <div className={clsx('min-w-0 flex-1', compacta && 'max-sm:flex max-sm:items-center max-sm:gap-2')}>
            <div className={clsx('mb-1 flex flex-wrap items-center gap-2', compacta && 'max-sm:mb-0 max-sm:shrink-0')}>
              <EstadoProyectoBadge estado={proyecto.estado} />
              <span className={clsx('text-xs font-medium text-slate-500', compacta && 'max-sm:hidden')}>{TIPO_SERVICIO[proyecto.tipoServicio]} · {RUBRO_OBRA[proyecto.rubro]}</span>
            </div>
            <h1 className={clsx('text-xl font-bold tracking-tight text-slate-950 sm:text-2xl', compacta && 'max-sm:order-first max-sm:min-w-0 max-sm:flex-1 max-sm:truncate max-sm:text-base')}>
              {proyecto.nombre}
            </h1>
            <div className={clsx('mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500', compacta && 'max-sm:hidden')}>
              <span className="flex items-center gap-1.5"><Briefcase className="size-4" />{proyecto.cliente.nombre}</span>
              <span className="flex items-center gap-1.5"><MapPin className="size-4" />{proyecto.ubicacion}</span>
              <span className="flex items-center gap-1.5"><Calendar className="size-4" />{formatFecha(proyecto.fechaInicio)} al {formatFecha(proyecto.fechaFin)}</span>
              <span className="flex items-center gap-1.5"><User className="size-4" />{proyecto.responsable.nombre}</span>
            </div>
          </div>
        </div>
        <BarraDesplazable etiqueta="Áreas del proyecto" fundido="from-white" className="border-t border-slate-100" navClassName="flex gap-1 px-4">
          {primary.map((item) => (
            <Link key={item.to} to={item.to} aria-current={item.active ? 'page' : undefined} className={primaryClass(item.active)}>
              {item.label}
            </Link>
          ))}
        </BarraDesplazable>
      </div>

      {proyecto.archivadoEn && (
        <div className="mb-5 flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
          <Archive className="size-4 shrink-0" />
          <span>
            Proyecto archivado el {formatFecha(proyecto.archivadoEn)}: no aparece en las listas y solo la jefatura puede verlo.
          </span>
          {esAdmin && (
            <Link to={`${base}/configuracion`} className="font-semibold underline">
              Reactivar
            </Link>
          )}
        </div>
      )}


      {(enExpediente || enRecursos || enContrato) && (
        <BarraDesplazable
          etiqueta={enExpediente ? 'Secciones del expediente' : enContrato ? 'Secciones del contrato' : 'Secciones de dinero'}
          fundido="from-slate-100"
          className="mb-6"
        >
          <div className="inline-flex gap-1 rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200/70">
            {(enExpediente ? expediente : enContrato ? contrato : recursos).map((item) => (
              <NavLink key={item.to} to={item.to} className={secondaryClass}>{item.label}</NavLink>
            ))}
          </div>
        </BarraDesplazable>
      )}
      {!enExpediente && !enRecursos && !enContrato && <div className="mb-1" />}

      <Routes>
        <Route index element={<ResumenTab proyectoId={id} />} />
        <Route path="expediente" element={<Navigate to={`${base}/expediente/etapas`} replace />} />
        <Route path="expediente/etapas" element={<EtapasTab proyectoId={id} />} />
        <Route path="expediente/planos" element={<PlanosTab proyectoId={id} />} />
        <Route path="expediente/entregables" element={<EntregablesTab proyectoId={id} />} />
        <Route path="expediente/presupuestos" element={<PresupuestosTab proyectoId={id} />} />
        <Route path="expediente/fotos" element={<EvidenciasTab proyectoId={id} />} />
        <Route path="expediente/cronograma" element={<PlanificacionTab proyectoId={id} />} />
        <Route path="planificacion" element={<Navigate to={`${base}/expediente/cronograma`} replace />} />
        <Route path="contrato" element={<Navigate to={`${base}/contrato/observaciones`} replace />} />
        <Route path="contrato/observaciones" element={<ObservacionesTab proyectoId={id} />} />
        <Route path="contrato/correspondencia" element={<CorrespondenciaTab proyectoId={id} />} />
        <Route path="contrato/plazo" element={<PlazoTab proyectoId={id} />} />
        {esAdmin && (
          <>
            <Route path="recursos" element={<Navigate to={`${base}/recursos/gastos`} replace />} />
            <Route path="recursos/gastos" element={<GastosTab proyectoId={id} />} />
            <Route path="recursos/cobros" element={<CobrosTab proyectoId={id} />} />
            <Route path="configuracion" element={<AjustesTab proyecto={proyecto} />} />
          </>
        )}

        <Route path="etapas" element={<Navigate to={`${base}/expediente/etapas`} replace />} />
        <Route path="planos" element={<Navigate to={`${base}/expediente/planos`} replace />} />
        <Route path="entregables" element={<Navigate to={`${base}/expediente/entregables`} replace />} />
        <Route path="presupuestos" element={<Navigate to={`${base}/expediente/presupuestos`} replace />} />
        <Route path="fotos" element={<Navigate to={`${base}/expediente/fotos`} replace />} />
        <Route path="documentos" element={<Navigate to={`${base}/expediente/fotos`} replace />} />
        <Route path="tablero" element={<Navigate to={`${base}/expediente/cronograma`} replace />} />
        {esAdmin && <Route path="gastos" element={<Navigate to={`${base}/recursos/gastos`} replace />} />}
        {esAdmin && <Route path="ajustes" element={<Navigate to={`${base}/configuracion`} replace />} />}
        <Route path="*" element={<Navigate to={base} replace />} />
      </Routes>
    </>
  );
}
