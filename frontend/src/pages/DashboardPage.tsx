import { Link } from 'react-router';
import { Briefcase, CheckCircle2, ChevronRight, Circle, Clock, FileStack, Wallet } from 'lucide-react';
import clsx from 'clsx';
import { useUsuarios } from '@/api/admin';
import { useDashboardGeneral } from '@/api/proyectos';
import { CobradoMensual } from '@/components/inicio/CobradoMensual';
import { EmbudoComercial } from '@/components/inicio/EmbudoComercial';
import { GastoCategoriaChart, GastoMensualApiladoChart } from '@/components/Charts';
import { EstadoProyectoBadge } from '@/components/Common';
import { VencimientosInicio } from '@/components/vencimientos/VencimientosInicio';
import { Badge, Card, CardHeader, ErrorState, PageHeader, ProgressBar, Spinner, StatCard, Table, td, th } from '@/components/ui/Display';
import { useAuth } from '@/context/AuthContext';
import { CATEGORIA_GASTO_EMPRESA, ESPECIALIDAD, formatFecha, formatPorcentaje, formatSoles, RUBRO_OBRA, TIPO_SERVICIO } from '@/lib/format';
import type { DashboardGeneral } from '@/types/api';

/** Guía para empezar: se muestra mientras falte alguno de los pasos básicos */
function PrimerosPasos({ data }: { data: DashboardGeneral }) {
  const { data: tecnicos } = useUsuarios({ rol: 'USUARIO', activo: true });
  if (!tecnicos) return null;

  const primerProyecto = data.resumenProyectos[0];
  const pasos = [
    { hecho: data.clientesActivos > 0, texto: 'Registrar un cliente', detalle: 'La municipalidad, entidad o empresa que contrata el servicio.', to: '/clientes' },
    { hecho: data.proyectos.total > 0, texto: 'Crear un proyecto', detalle: 'Con su cliente, ubicación, plazo y monto del contrato.', to: '/proyectos' },
    { hecho: tecnicos.length > 0, texto: 'Dar acceso a un arquitecto o ingeniero', detalle: 'Para que entre a la intranet y suba planos de sus proyectos.', to: '/usuarios' },
    {
      hecho: data.resumenProyectos.some((p) => p.planos.total > 0),
      texto: 'Subir el primer plano',
      detalle: 'Desde la pestaña Planos de un proyecto.',
      to: primerProyecto ? `/proyectos/${primerProyecto.id}/expediente/planos` : '/proyectos',
    },
  ];
  const hechos = pasos.filter((p) => p.hecho).length;
  if (hechos === pasos.length) return null;

  return (
    <Card className="mb-6">
      <CardHeader title="Primeros pasos" subtitle={`Para empezar a usar la intranet · ${hechos} de ${pasos.length} listos`} />
      <ol className="divide-y divide-slate-100">
        {pasos.map((p) => (
          <li key={p.texto}>
            <Link to={p.to} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
              {p.hecho ? <CheckCircle2 className="size-5 shrink-0 text-emerald-500" /> : <Circle className="size-5 shrink-0 text-slate-300" />}
              <div className="min-w-0 flex-1">
                <p className={clsx('text-sm font-medium', p.hecho ? 'text-slate-500 line-through' : 'text-slate-900')}>{p.texto}</p>
                {!p.hecho && <p className="text-xs text-slate-500">{p.detalle}</p>}
              </div>
              {!p.hecho && <ChevronRight className="size-4 text-slate-400" />}
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}

export default function DashboardPage() {
  const { usuario } = useAuth();
  const { data, isLoading, error, refetch } = useDashboardGeneral(12);

  if (isLoading) return <Spinner />;
  if (error || !data) return <ErrorState error={error} onRetry={refetch} />;

  const { finanzas, proyectos } = data;
  const enDesarrollo = proyectos.porEstado.EN_EJECUCION;

  return (
    <>
      <PageHeader title={`Hola, ${usuario?.nombre.split(' ')[0]}`} subtitle="Lo más importante de hoy: qué revisar, qué está vencido y cómo van los proyectos." />

      <PrimerosPasos data={data} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Proyectos en desarrollo"
          value={enDesarrollo}
          icon={<Briefcase className="size-5" />}
          hint={`${proyectos.total} en total · ${proyectos.porEstado.PLANIFICADA} por iniciar · ${data.clientesActivos} clientes`}
        />
        <StatCard
          label="Monto contratado"
          value={formatSoles(finanzas.montoContratado)}
          icon={<Wallet className="size-5" />}
          hint={
            <div className="space-y-1.5">
              <ProgressBar value={finanzas.porcentajeEjecutado} />
              <span>
                Gastos de obra {formatSoles(finanzas.gastoTotal)} ({formatPorcentaje(finanzas.porcentajeEjecutado)}) · margen {formatSoles(finanzas.margen)}
              </span>
              {finanzas.gastoEmpresa > 0 && <span className="block">Gastos de la empresa {formatSoles(finanzas.gastoEmpresa)}</span>}
              <Link to="/cobros" className="block font-medium max-sm:min-h-11 max-sm:py-1.5 text-brand-700 hover:underline">
                Cobrado {formatSoles(data.cobranzas.cobrado)} · por cobrar {formatSoles(data.cobranzas.porCobrar)}
                {data.cobranzas.fianzasPorVencer > 0 && (
                  <span className="text-amber-700">
                    {' '}
                    · {data.cobranzas.fianzasPorVencer} {data.cobranzas.fianzasPorVencer === 1 ? 'carta fianza vence' : 'cartas fianza vencen'} pronto
                  </span>
                )}
              </Link>
            </div>
          }
        />
        <StatCard
          label="Planos por revisar"
          value={data.planosPorRevisar.length}
          tone={data.planosPorRevisar.length ? 'warning' : 'success'}
          icon={<FileStack className="size-5" />}
          hint={data.planosPorRevisar.length ? 'Esperan tu aprobación u observación' : 'No hay planos pendientes de revisión'}
        />
        <StatCard
          label="Entregables vencidos"
          value={data.entregablesVencidos.length}
          tone={data.entregablesVencidos.length ? 'danger' : 'success'}
          icon={<Clock className="size-5" />}
          hint={data.entregablesVencidos.length ? 'Pasó su fecha límite y no están aprobados' : 'Ningún entregable atrasado'}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
        <VencimientosInicio />
        <div className="grid min-w-0 grid-cols-1 gap-6">
          <EmbudoComercial />
          {data.planosPorRevisar.length > 0 && (
            <Card>
              <CardHeader title="Planos esperando revisión" subtitle="Los más antiguos primero" />
              <ul className="divide-y divide-slate-100">
                {data.planosPorRevisar.slice(0, 8).map((p) => (
                  <li key={p.id}>
                    <Link to={`/proyectos/${p.proyecto.id}/expediente/planos`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-slate-50">
                      <span className="w-14 font-mono text-sm font-semibold text-slate-900">{p.codigo}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-slate-800">{p.titulo}</p>
                        <p className="truncate text-xs text-slate-500">
                          {ESPECIALIDAD[p.especialidad].label} · {p.proyecto.nombre}
                        </p>
                      </div>
                      <span className="text-xs text-slate-500">{formatFecha(p.actualizadoEn)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>

      <Card className="mt-6">
        <CardHeader title="Estado de los proyectos" subtitle="Cuántos planos están aprobados, cuántos entregables están listos y cuánto se ha gastado de lo contratado" />
        <Table>
          <thead>
            <tr>
              <th className={th}>Proyecto</th>
              <th className={th}>Estado</th>
              <th className={th}>Planos</th>
              <th className={th}>Entregables</th>
              <th className={th}>Gasto / contrato</th>
              <th className={th}>Plazo</th>
            </tr>
          </thead>
          <tbody>
            {data.resumenProyectos.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className={td}>
                  <Link to={`/proyectos/${p.id}`} className="font-medium text-slate-900 hover:text-brand-700">
                    {p.nombre}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {p.cliente.nombre} · {TIPO_SERVICIO[p.tipoServicio]} · {RUBRO_OBRA[p.rubro]}
                  </p>
                </td>
                <td className={td}>
                  <EstadoProyectoBadge estado={p.estado} />
                </td>
                <td className={`${td} w-40`}>
                  <div className="flex items-center gap-2">
                    <ProgressBar value={p.planos.total ? (p.planos.aprobados / p.planos.total) * 100 : 0} color="green" />
                    <span className="w-10 text-right text-xs tabular-nums">
                      {p.planos.aprobados}/{p.planos.total}
                    </span>
                  </div>
                  {p.planosPorRevisar > 0 && <p className="mt-1 text-xs text-sky-700">{p.planosPorRevisar} por revisar</p>}
                </td>
                <td className={`${td} w-40`}>
                  <div className="flex items-center gap-2">
                    <ProgressBar value={p.entregables.total ? (p.entregables.aprobados / p.entregables.total) * 100 : 0} color="blue" />
                    <span className="w-10 text-right text-xs tabular-nums">
                      {p.entregables.aprobados}/{p.entregables.total}
                    </span>
                  </div>
                </td>
                <td className={`${td} w-52`}>
                  <div className="flex items-center gap-2">
                    <ProgressBar value={p.porcentajeEjecutado} color={p.sobrepresupuesto ? 'red' : 'brand'} />
                    <span className="w-10 text-right text-xs tabular-nums">{Math.round(p.porcentajeEjecutado)}%</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatSoles(p.gastado)} / {formatSoles(p.montoContrato)}
                  </p>
                </td>
                <td className={td}>
                  {p.tiempo.vencido && p.estado !== 'FINALIZADA' ? (
                    <Badge color="red">Vencido</Badge>
                  ) : (
                    <span className="text-xs text-slate-600">{p.tiempo.diasRestantes} días restantes</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <CobradoMensual data={data.cobranzas.porMes} className="xl:col-span-2" />
        <Card className="xl:col-span-2">
          <CardHeader title="Gasto mensual" subtitle="Últimos 12 meses: gastos de las obras y de la oficina" />
          <div className="p-4">
            <GastoMensualApiladoChart data={finanzas.porMes} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Gastos de obra por categoría" />
          <div className="p-5">
            <GastoCategoriaChart data={finanzas.porCategoria} />
          </div>
        </Card>
        <Card>
          <CardHeader
            title="Gastos de la empresa por categoría"
            action={
              <Link to="/gastos-empresa" className="inline-flex items-center text-sm max-sm:min-h-11 font-medium text-brand-700 hover:underline">
                Ver gastos
              </Link>
            }
          />
          <div className="p-5">
            <GastoCategoriaChart data={finanzas.porCategoriaEmpresa} etiquetas={CATEGORIA_GASTO_EMPRESA} />
          </div>
        </Card>
      </div>
    </>
  );
}
