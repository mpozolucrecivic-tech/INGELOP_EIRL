import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation, useParams } from 'react-router';
import clsx from 'clsx';
import { Archive, Briefcase, FileSignature, MapPin, User } from 'lucide-react';
import { useProyecto } from '@/api/proyectos';
import { EstadoProyectoBadge } from '@/components/Common';
import { ErrorState } from '@/components/ui/Display';
import { SkeletonBloque } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { formatFecha, RUBRO_OBRA, TIPO_SERVICIO } from '@/lib/format';
import { BarraPlazo } from './BarraPlazo';
import { SECCIONES_CONTRATO, SECCIONES_DINERO, SECCIONES_EXPEDIENTE } from './secciones';

// Cada pestaña se descarga al abrirla (R1): la ficha del proyecto no arrastra el código de todas
const ResumenTab = lazy(() => import('./ResumenTab'));
const PlanosTab = lazy(() => import('./PlanosTab'));
const PresupuestosTab = lazy(() => import('./PresupuestosTab'));
const EntregablesTab = lazy(() => import('./EntregablesTab'));
const GastosTab = lazy(() => import('./GastosTab'));
const CobrosTab = lazy(() => import('./CobrosTab'));
const PlanificacionTab = lazy(() => import('./PlanificacionTab'));
const ObservacionesTab = lazy(() => import('./contrato/ObservacionesTab'));
const CorrespondenciaTab = lazy(() => import('./contrato/CorrespondenciaTab'));
const PlazoTab = lazy(() => import('./contrato/PlazoTab'));
const EvidenciasTab = lazy(() => import('./EvidenciasTab'));
const EtapasTab = lazy(() => import('./EtapasTab'));
const AjustesTab = lazy(() => import('./AjustesTab'));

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
  if (isLoading) return <div className="space-y-5"><SkeletonBloque lineas={3} /><SkeletonBloque lineas={6} /></div>;
  if (error || !proyecto) return <ErrorState error={error} onRetry={refetch} volverA={{ to: '/proyectos', label: 'Volver a proyectos' }} />;

  const base = `/proyectos/${id}`;
  const enExpediente = location.pathname.startsWith(`${base}/expediente`);
  const enRecursos = location.pathname.startsWith(`${base}/recursos`);
  const enContrato = location.pathname.startsWith(`${base}/contrato`);
  const primary = [
    { to: base, label: 'Resumen', active: location.pathname === base || location.pathname === `${base}/` },
    { to: `${base}/expediente/etapas`, label: 'Expediente', active: enExpediente },
    { to: `${base}/contrato/observaciones`, label: 'Contrato', active: enContrato },
    ...(esAdmin ? [{ to: `${base}/recursos/cobros`, label: 'Cobros y gastos', active: enRecursos }] : []),
    ...(esAdmin ? [{ to: `${base}/ajustes`, label: 'Ajustes', active: location.pathname.startsWith(`${base}/ajustes`) }] : []),
  ];
  const secciones = enExpediente ? SECCIONES_EXPEDIENTE : enContrato ? SECCIONES_CONTRATO : enRecursos ? SECCIONES_DINERO : null;
  // Fuera de «Resumen», en el celular la cabecera se reduce a una línea (nombre y estado) para dejar sitio a la pestaña
  const compacta = !primary[0].active;

  return (
    <>
      <div className="mb-5 overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className={clsx('px-4 pb-4 pt-5 sm:px-6', compacta && 'max-sm:py-3')}>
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
              <span className="flex items-center gap-1.5"><User className="size-4" />{proyecto.responsable.nombre}</span>
              {proyecto.numeroContrato && <span className="flex items-center gap-1.5"><FileSignature className="size-4" />{proyecto.numeroContrato}</span>}
              {proyecto.cotizacion && (
                <Link to={`/cotizaciones/${proyecto.cotizacion.id}`} className="flex items-center gap-1.5 font-medium text-brand-700 hover:underline">
                  Cotización {proyecto.cotizacion.codigo}
                </Link>
              )}
            </div>
          </div>
          <div className={clsx('mt-5', compacta && 'max-sm:hidden')}>
            <BarraPlazo proyectoId={id} estado={proyecto.estado} />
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
            <Link to={`${base}/ajustes`} className="font-semibold underline">
              Reactivar
            </Link>
          )}
        </div>
      )}

      {secciones && (
        <BarraDesplazable
          etiqueta={enExpediente ? 'Secciones del expediente' : enContrato ? 'Secciones del contrato' : 'Secciones de cobros y gastos'}
          fundido="from-slate-100"
          className="mb-6"
        >
          <div className="inline-flex gap-1 rounded-lg border border-slate-200 bg-white p-1">
            {secciones.map((s) => (
              <NavLink key={s.ruta} to={`${base}/${s.ruta}`} className={secondaryClass}>
                {s.ruta === 'contrato/plazo' && !esAdmin ? 'Plazo' : s.label}
              </NavLink>
            ))}
          </div>
        </BarraDesplazable>
      )}

      <Suspense fallback={<SkeletonBloque lineas={6} />}>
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
            <Route path="recursos" element={<Navigate to={`${base}/recursos/cobros`} replace />} />
            <Route path="recursos/gastos" element={<GastosTab proyecto={proyecto} />} />
            <Route path="recursos/cobros" element={<CobrosTab proyectoId={id} />} />
            <Route path="ajustes" element={<AjustesTab proyecto={proyecto} />} />
            {/* Direcciones antiguas */}
            <Route path="configuracion" element={<Navigate to={`${base}/ajustes`} replace />} />
            <Route path="cobros" element={<Navigate to={`${base}/recursos/cobros`} replace />} />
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
        <Route path="*" element={<Navigate to={base} replace />} />
      </Routes>
      </Suspense>
    </>
  );
}
