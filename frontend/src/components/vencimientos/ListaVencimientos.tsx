import { Link } from 'react-router';
import { EstadoPlazo, textoDias, type NivelPlazo } from '@/components/ui/EstadoPlazo';
import { formatFecha, formatSoles, TIPO_ETAPA, TIPO_VENCIMIENTO } from '@/lib/format';
import type { TipoEtapa, Vencimiento } from '@/types/api';

const NIVEL: Record<Vencimiento['nivel'], NivelPlazo> = { VENCIDO: 'vencido', POR_VENCER: 'porvencer', AL_DIA: 'aldia' };

/** Cada fila lleva al sitio donde se resuelve. La fecha manda: es lo primero que se lee en el celular. */
export function ListaVencimientos({ items }: { items: Vencimiento[] }) {
  return (
    <ul className="divide-y divide-slate-200">
      {items.map((v) => (
        <li key={v.clave}>
          <Link
            to={v.enlace}
            className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-1 px-4 py-3 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500 sm:grid-cols-[6.5rem_minmax(0,1fr)_10rem] sm:items-center sm:px-5"
          >
            <span className="cifra text-sm font-medium text-slate-900">{formatFecha(v.fecha)}</span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-slate-900">{v.tipo === 'etapas' ? `Etapa: ${TIPO_ETAPA[v.titulo as TipoEtapa] ?? v.titulo}` : v.titulo}</span>
              <span className="mt-0.5 block text-sm text-slate-600">
                {[v.tipo === 'entregables' && TIPO_VENCIMIENTO.entregables.uno, v.detalle, v.proyecto?.nombre].filter(Boolean).join(' · ')}
                {v.monto !== undefined && (
                  <>
                    {' · '}
                    <span className="cifra whitespace-nowrap">{formatSoles(v.monto)}</span>
                  </>
                )}
              </span>
            </span>
            <span className="col-start-2 sm:col-start-auto">
              <EstadoPlazo nivel={NIVEL[v.nivel]}>{textoDias(v.dias)}</EstadoPlazo>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
