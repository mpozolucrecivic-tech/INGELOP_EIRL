import clsx from 'clsx';
import { Link } from 'react-router';
import { Card, CardHeader } from '@/components/ui/Display';
import { formatFecha, formatFechaHora, formatSoles, MOTIVO_PERDIDA } from '@/lib/format';
import { useCotizacionActual } from './CotizacionProvider';

/** Versiones (se elige cuál ver), resultado y mensaje de origen */
export function Historial() {
  const { cotizacion: c, version, verVersion, sinGuardar } = useCotizacionActual();
  return (
    <Card>
      <CardHeader title="Historial" subtitle={sinGuardar ? 'Guarda el borrador para ver otra versión.' : undefined} />
      <ul className="p-2">
        {c.versiones.map((v) => {
          const enPantalla = v.id === version.id;
          return (
            <li key={v.id}>
              <button
                type="button"
                aria-pressed={enPantalla}
                disabled={sinGuardar && !enPantalla}
                onClick={() => verVersion(v.id)}
                className={clsx(
                  'flex min-h-11 w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-50',
                  enPantalla ? 'bg-slate-100' : 'hover:bg-slate-50',
                )}
              >
                <span className="min-w-0">
                  <span className="block font-medium text-slate-900">
                    Versión {v.numero}
                    {!v.enviada && ' en borrador'}
                  </span>
                  <span className="block text-xs text-slate-600">
                    {v.enviadaEn ? `Enviada el ${formatFechaHora(v.enviadaEn)}` : `Creada por ${v.creadoPor.nombre}`}
                  </span>
                  {v.nota && <span className="mt-0.5 block text-xs text-slate-600">{v.nota}</span>}
                </span>
                <span className="cifra shrink-0 text-slate-900">{formatSoles(v.totales.total)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {(c.fechaResultado || c.mensaje || c.motivoRnp) && (
        <dl className="space-y-2 border-t border-slate-200 px-5 py-4 text-sm">
          {c.motivoRnp && (
            <div>
              <dt className="text-slate-600">Enviada sin que el RNP alcanzara</dt>
              <dd className="text-slate-900">{c.motivoRnp}</dd>
            </div>
          )}
          {c.fechaResultado && (
            <div>
              <dt className="text-slate-600">Resultado</dt>
              <dd className="text-slate-900">
                {formatFecha(c.fechaResultado)}
                {c.motivoPerdida && ` · ${MOTIVO_PERDIDA[c.motivoPerdida]}`}
                {c.montoAdjudicado !== null && (
                  <>
                    {' · adjudicado '}
                    <span className="cifra">{formatSoles(c.montoAdjudicado)}</span>
                  </>
                )}
                {c.detalleResultado && <p className="mt-0.5 text-slate-700">{c.detalleResultado}</p>}
              </dd>
            </div>
          )}
          {c.mensaje && (
            <div>
              <dt className="text-slate-600">Solicitud de origen</dt>
              <dd className="text-slate-900">
                <Link to="/mensajes" className="font-medium text-brand-700 hover:underline">
                  Mensaje de {c.mensaje.nombre}
                </Link>{' '}
                del {formatFecha(c.mensaje.fecha)}
              </dd>
            </div>
          )}
        </dl>
      )}
    </Card>
  );
}
