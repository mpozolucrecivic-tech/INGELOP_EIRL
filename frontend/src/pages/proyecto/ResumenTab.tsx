import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { AlertTriangle, ArrowRight, Calculator, Camera, CheckCircle2, ClipboardList, FileStack, FileText, Layers, Wallet } from 'lucide-react';
import { useDashboardProyecto, useRentabilidad } from '@/api/proyectos';
import { useEtapas } from '@/api/documentos';
import { ErrorState, Spinner } from '@/components/ui/Display';
import { useAuth } from '@/context/AuthContext';
import { formatFecha, formatFechaHora, formatPorcentaje, formatSoles, TIPO_ETAPA, TIPO_EVIDENCIA } from '@/lib/format';

type Pendiente = { texto: string; detalle?: string; to: string; icono: ReactNode; tono: 'rojo' | 'ambar' | 'azul' | 'verde' };

const TONOS = {
  rojo: 'bg-red-50 text-red-600',
  ambar: 'bg-amber-50 text-amber-600',
  azul: 'bg-sky-50 text-sky-600',
  verde: 'bg-brand-50 text-brand-700',
};

/** Anillo de progreso (cuánto del plazo ya pasó) */
function Anillo({ valor, alerta }: { valor: number; alerta: boolean }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, valor));
  return (
    <svg viewBox="0 0 64 64" className="size-16 shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="32" cy="32" r={r} fill="none" strokeWidth="7" className="stroke-slate-100" />
      <circle cx="32" cy="32" r={r} fill="none" strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (v / 100) * c}
        className={alerta ? 'stroke-red-500' : 'stroke-brand-500'} />
    </svg>
  );
}

function Numero({ icono, tono, titulo, valor, detalle, extra, alerta }: {
  icono: ReactNode; tono: keyof typeof TONOS; titulo: string; valor: string; detalle: string; extra?: ReactNode; alerta?: boolean;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
      {extra ?? <span className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${TONOS[tono]}`}>{icono}</span>}
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-500">{titulo}</p>
        <p className={`whitespace-nowrap text-xl font-bold tracking-tight 2xl:text-2xl ${alerta ? 'text-red-600' : 'text-slate-900'}`}>{valor}</p>
        <p className="line-clamp-2 text-xs text-slate-500">{detalle}</p>
      </div>
    </div>
  );
}

/** Resumen sencillo del proyecto: los números clave y lo que falta hacer */
export default function ResumenTab({ proyectoId }: { proyectoId: number }) {
  const { esAdmin } = useAuth();
  const { data, isLoading, error, refetch } = useDashboardProyecto(proyectoId);
  const { data: renta } = useRentabilidad(proyectoId, esAdmin);
  const { data: etapas = [] } = useEtapas(proyectoId);

  if (isLoading) return <Spinner />;
  if (error || !data) return <ErrorState error={error} onRetry={refetch} />;

  const { finanzas, tiempo, planos, entregables, presupuestos, evidencias } = data;
  const base = `/proyectos/${proyectoId}`;
  const enCurso = data.proyecto.estado !== 'FINALIZADA';
  const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
  const plazoVencido = tiempo.vencido && enCurso;

  // Lo que falta, en orden de urgencia
  const pendientes: Pendiente[] = [];
  if (plazoVencido) pendientes.push({ texto: `El plazo venció el ${formatFecha(data.proyecto.fechaFin)}`, detalle: 'Revisa si hay una ampliación de plazo aprobada.', to: `${base}/contrato/plazo`, icono: <AlertTriangle className="size-5" />, tono: 'rojo' });
  if (entregables.vencidos > 0) pendientes.push({ texto: plural(entregables.vencidos, 'entregable vencido', 'entregables vencidos'), detalle: 'Pasó su fecha límite y aún no está aprobado.', to: `${base}/expediente/entregables`, icono: <AlertTriangle className="size-5" />, tono: 'rojo' });
  // La etapa en curso y quién está a cargo
  const etapa = [...etapas].reverse().find((e) => e.estado !== 'APROBADO');
  if (etapa) {
    const nombre = TIPO_ETAPA[etapa.tipo];
    const cargo = etapa.encargados.length ? `Equipo: ${etapa.encargados.map((e) => e.nombre).join(', ')}` : 'Sin equipo asignado';
    if (!etapa.encargados.length && esAdmin) pendientes.push({ texto: `Asignar el equipo de ${nombre.toLowerCase()}`, detalle: 'Quienes trabajarán en esta etapa. Cada uno recibirá un aviso.', to: `${base}/expediente/etapas`, icono: <Layers className="size-5" />, tono: 'ambar' });
    else if (etapa.estado === 'EN_REVISION') pendientes.push({ texto: esAdmin ? `Revisar la etapa de ${nombre.toLowerCase()}` : `${nombre}: espera la revisión de la jefatura`, detalle: cargo, to: `${base}/expediente/etapas`, icono: <Layers className="size-5" />, tono: 'azul' });
    else pendientes.push({ texto: etapa.estado === 'OBSERVADO' ? `Corregir la etapa de ${nombre.toLowerCase()} (observada)` : `${nombre} en elaboración`, detalle: cargo, to: `${base}/expediente/etapas`, icono: <Layers className="size-5" />, tono: etapa.estado === 'OBSERVADO' ? 'ambar' : 'azul' });
  }
  if (renta?.nivel === 'EXCEDIDO' || renta?.nivel === 'AVISO')
    pendientes.push({
      texto: renta.nivel === 'EXCEDIDO' ? `Se gastó ${formatSoles(renta.desviacion ?? 0)} más de lo previsto` : `Se gastó el ${formatPorcentaje(renta.porcentajeCosto ?? 0)} del costo previsto`,
      detalle: 'Revisa los gastos del proyecto.',
      to: `${base}/recursos/gastos`, icono: <Wallet className="size-5" />, tono: renta.nivel === 'EXCEDIDO' ? 'rojo' : 'ambar',
    });
  if (planos.porEstado.OBSERVADO > 0) pendientes.push({ texto: `Corregir ${plural(planos.porEstado.OBSERVADO, 'plano observado', 'planos observados')}`, to: `${base}/expediente/planos`, icono: <FileStack className="size-5" />, tono: 'ambar' });
  if (planos.porEstado.EN_REVISION > 0) pendientes.push({
    texto: esAdmin ? `Revisar ${plural(planos.porEstado.EN_REVISION, 'plano que espera', 'planos que esperan')} aprobación` : `${plural(planos.porEstado.EN_REVISION, 'plano espera', 'planos esperan')} la revisión de la jefatura`,
    to: `${base}/expediente/planos`, icono: <FileStack className="size-5" />, tono: 'azul',
  });
  for (const e of entregables.proximos.filter((x) => !x.vencido).slice(0, 2)) {
    pendientes.push({ texto: `Entregar «${e.nombre}»`, detalle: e.fechaLimite ? `Vence el ${formatFecha(e.fechaLimite)}` : undefined, to: `${base}/expediente/entregables`, icono: <ClipboardList className="size-5" />, tono: 'azul' });
  }
  if (planos.total === 0) pendientes.push({ texto: 'Registrar los planos del proyecto', detalle: 'Arquitectura, estructuras, instalaciones…', to: `${base}/expediente/planos`, icono: <FileStack className="size-5" />, tono: 'verde' });
  if (entregables.total === 0) pendientes.push({ texto: 'Definir los entregables del expediente', detalle: 'Puedes cargar la lista estándar con un clic.', to: `${base}/expediente/entregables`, icono: <ClipboardList className="size-5" />, tono: 'verde' });
  if (presupuestos.length === 0) pendientes.push({ texto: 'Preparar el presupuesto', detalle: 'Partidas, metrados y precios unitarios.', to: `${base}/expediente/presupuestos`, icono: <Calculator className="size-5" />, tono: 'verde' });

  return (
    <div className="space-y-6">
      <div className={`grid gap-4 sm:grid-cols-2 ${esAdmin ? 'xl:grid-cols-4' : 'xl:grid-cols-3'}`}>
        <Numero
          icono={null} tono="verde" titulo="Plazo"
          extra={<Anillo valor={tiempo.porcentajeTiempo} alerta={plazoVencido} />}
          valor={tiempo.vencido ? 'Vencido' : `${tiempo.diasRestantes} días`}
          detalle={tiempo.vencido ? `desde el ${formatFecha(data.proyecto.fechaFin)}` : `para terminar · vence el ${formatFecha(data.proyecto.fechaFin)}`}
          alerta={plazoVencido}
        />
        <Numero
          icono={<FileStack className="size-6" />} tono="azul" titulo="Planos aprobados"
          valor={planos.total ? `${planos.porEstado.APROBADO} de ${planos.total}` : 'Aún no hay'}
          detalle={planos.total ? `${planos.porEstado.EN_REVISION} en revisión · ${planos.porEstado.OBSERVADO} observados` : 'Regístralos en Expediente'}
        />
        <Numero
          icono={<ClipboardList className="size-6" />} tono={entregables.vencidos ? 'rojo' : 'ambar'} titulo="Entregables aprobados"
          valor={entregables.total ? `${entregables.aprobados} de ${entregables.total}` : 'Aún no hay'}
          detalle={entregables.total ? (entregables.vencidos ? `${plural(entregables.vencidos, 'vencido', 'vencidos')}` : 'Ninguno atrasado') : 'Defínelos en Expediente'}
          alerta={entregables.vencidos > 0}
        />
        {esAdmin && (
          <Numero
            icono={<Wallet className="size-6" />} tono="verde" titulo="Margen"
            valor={formatSoles(finanzas.saldo).replace(/\.00$/, '')}
            detalle={renta?.porcentajeCosto != null ? `${formatPorcentaje(renta.porcentajeCosto)} del costo previsto gastado` : `Contrato ${formatSoles(finanzas.montoContrato).replace(/\.00$/, '')} · gastado ${formatSoles(finanzas.totalGastado).replace(/\.00$/, '')}`}
            alerta={finanzas.saldo < 0}
          />
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70 lg:col-span-2">
          <div className="flex items-center justify-between px-6 pb-2 pt-5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">¿Qué falta?</h2>
              <p className="text-sm text-slate-500">Lo pendiente del proyecto, lo más urgente primero.</p>
            </div>
            {pendientes.length > 0 && <span className="rounded-full bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white">{pendientes.length}</span>}
          </div>
          {pendientes.length ? (
            <ul className="space-y-1 p-3">
              {pendientes.map((p) => (
                <li key={p.texto}>
                  <Link to={p.to} className="group flex items-center gap-4 rounded-xl px-3 py-3 transition hover:bg-slate-50">
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${TONOS[p.tono]}`}>{p.icono}</span>
                    <span className="min-w-0 flex-1">
                      <span className={`block font-medium ${p.tono === 'rojo' ? 'text-red-700' : 'text-slate-800'}`}>{p.texto}</span>
                      {p.detalle && <span className="block truncate text-sm text-slate-500">{p.detalle}</span>}
                    </span>
                    <span className="flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700 transition group-hover:bg-brand-600 group-hover:text-white">
                      Ir <ArrowRight className="size-4" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex items-center gap-3 px-6 pb-8 pt-4">
              <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><CheckCircle2 className="size-5" /></span>
              <p className="text-slate-700">Todo al día. No hay nada pendiente.</p>
            </div>
          )}
        </section>

        <section className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
          <div className="flex items-center justify-between px-6 pb-2 pt-5">
            <h2 className="text-lg font-semibold text-slate-900">Lo último</h2>
            {evidencias.ultimas.length > 0 && <Link to={`${base}/expediente/fotos`} className="text-sm font-medium text-brand-700 hover:underline">Ver todo</Link>}
          </div>
          {evidencias.ultimas.length ? (
            <ul className="space-y-1 p-3">
              {evidencias.ultimas.slice(0, 4).map((e) => (
                <li key={e.id} className="flex items-center gap-3 rounded-xl px-3 py-2.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><FileText className="size-4" /></span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-slate-800">{e.titulo}</span>
                    <span className="block truncate text-xs text-slate-500">{TIPO_EVIDENCIA[e.tipo]} · {e.usuario.nombre} · {formatFechaHora(e.fecha)}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 pb-8 pt-4 text-center">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400"><Camera className="size-7" /></span>
              <p className="text-sm text-slate-500">Aquí verás las fotos de visitas, actas e informes del proyecto.</p>
              <Link to={`${base}/expediente/fotos`} className="inline-flex h-11 items-center rounded-md bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700 sm:h-10">
                Subir el primero
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
