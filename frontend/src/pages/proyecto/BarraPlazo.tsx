import clsx from 'clsx';
import { useEntregables } from '@/api/consultoria';
import { usePlazo } from '@/api/contrato';
import { useParametro } from '@/api/parametros';
import { EstadoPlazo, nivelDe, textoDias } from '@/components/ui/EstadoPlazo';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatFecha } from '@/lib/format';
import type { Entregable, EstadoProyecto } from '@/types/api';

const DIA = 86_400_000;
const t = (iso: string) => new Date(iso).getTime();

/** Aprobado (lleno verde), vencido (rombo rojo) o pendiente (hueco): la forma también cambia, no solo el color */
function Marca({ e, izquierda }: { e: Entregable; izquierda: number }) {
  const estado = e.estado === 'APROBADO' ? 'aprobado' : e.vencido ? 'vencido' : 'pendiente';
  return (
    <li
      className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
      style={{ left: `${izquierda}%` }}
      title={`${e.nombre}: ${estado}, ${formatFecha(e.fechaLimite!)}`}
    >
      <span className="sr-only">
        {e.nombre}: {estado}, fecha límite {formatFecha(e.fechaLimite!)}
      </span>
      <span
        aria-hidden
        className={clsx(
          'block size-3 border-2',
          estado === 'aprobado' && 'rounded-full border-white bg-aldia ring-1 ring-aldia',
          estado === 'pendiente' && 'rounded-full border-slate-600 bg-white',
          estado === 'vencido' && 'rotate-45 border-white bg-vencido ring-1 ring-vencido',
        )}
      />
    </li>
  );
}

/**
 * Plazo del proyecto en la cabecera: inicio, hoy, fin original y fin vigente (con las ampliaciones aprobadas),
 * y los entregables como marcas en su fecha límite.
 */
export function BarraPlazo({ proyectoId, estado }: { proyectoId: number; estado: EstadoProyecto }) {
  const { data } = usePlazo(proyectoId);
  const { data: entregables = [] } = useEntregables(proyectoId);
  const umbral = useParametro('aviso_plazo_proyecto_dias')?.valor ?? 0;
  if (!data) return <Skeleton className="h-14 w-full" />;

  const { fechaInicio, fechaFin, fechaFinOriginal, diasAmpliados, diasRestantes } = data.plazo;
  const inicio = t(fechaInicio);
  const fin = Math.max(t(fechaFin), inicio + DIA);
  const pos = (ms: number) => Math.min(100, Math.max(0, ((ms - inicio) / (fin - inicio)) * 100));
  const ahora = new Date();
  const hoy = pos(Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()));
  const original = pos(t(fechaFinOriginal));
  const conFecha = entregables.filter((e) => e.fechaLimite);
  const terminado = estado === 'FINALIZADA';

  return (
    <section aria-label="Plazo del proyecto">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-sm text-slate-600">
          Plazo
          {diasAmpliados > 0 && <span> con ampliación de {diasAmpliados} {diasAmpliados === 1 ? 'día' : 'días'}</span>}
        </p>
        {terminado ? <EstadoPlazo nivel="aldia">Proyecto finalizado</EstadoPlazo> : <EstadoPlazo nivel={nivelDe(diasRestantes, umbral)}>{textoDias(diasRestantes)}</EstadoPlazo>}
      </div>
      <div className="relative h-2 rounded-full bg-slate-200">
        <div className="absolute inset-y-0 left-0 rounded-full bg-slate-500" style={{ width: `${terminado ? 100 : hoy}%` }} />
        {diasAmpliados > 0 && (
          <>
            <div className="absolute inset-y-0 rounded-r-full bg-[repeating-linear-gradient(135deg,var(--color-slate-400)_0_3px,transparent_3px_7px)]" style={{ left: `${original}%`, right: 0 }} aria-hidden />
            <div className="absolute -inset-y-1 w-0.5 bg-slate-700" style={{ left: `${original}%` }} title={`Fin original: ${formatFecha(fechaFinOriginal)}`} />
          </>
        )}
        {!terminado && <div className="absolute -inset-y-2 w-0.5 bg-slate-950" style={{ left: `${hoy}%` }} aria-hidden />}
        {conFecha.length > 0 && (
          <ul aria-label="Entregables en el plazo" className="absolute inset-0">
            {conFecha.map((e) => (
              <Marca key={e.id} e={e} izquierda={pos(t(e.fechaLimite!))} />
            ))}
          </ul>
        )}
      </div>
      <dl className="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-0.5 text-xs text-slate-600">
        <div className="flex gap-1.5">
          <dt>Inicio</dt>
          <dd className="cifra text-slate-800">{formatFecha(fechaInicio)}</dd>
        </div>
        {diasAmpliados > 0 && (
          <div className="flex gap-1.5">
            <dt>Fin original</dt>
            <dd className="cifra text-slate-800">{formatFecha(fechaFinOriginal)}</dd>
          </div>
        )}
        <div className="flex gap-1.5">
          <dt>{diasAmpliados > 0 ? 'Fin vigente' : 'Fin'}</dt>
          <dd className="cifra text-slate-800">{formatFecha(fechaFin)}</dd>
        </div>
      </dl>
    </section>
  );
}
