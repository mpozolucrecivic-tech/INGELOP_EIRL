import { Fragment } from 'react';
import { Link, useLocation } from 'react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCotizacion } from '@/api/cotizaciones';
import { useOportunidad } from '@/api/oportunidades';
import { useProyecto } from '@/api/proyectos';
import { AREAS } from '@/pages/proyecto/secciones';
import { seccionDe } from './navegacion';

interface Miga {
  label: string;
  to?: string;
}

/** Ruta de navegación. En el celular solo se ve el nivel anterior, como enlace para volver. */
function Ruta({ migas }: { migas: Miga[] }) {
  const actual = migas[migas.length - 1];
  const anterior = migas.slice(0, -1).reverse().find((m) => m.to);
  return (
    <nav aria-label="Ruta de navegación" className="min-w-0 flex-1 text-sm">
      {anterior?.to ? (
        <Link to={anterior.to} className="-ml-1 flex min-h-11 min-w-0 items-center gap-0.5 rounded-md font-semibold text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 sm:hidden">
          <ChevronLeft className="size-4 shrink-0 text-slate-500" aria-hidden />
          <span className="truncate">{anterior.label}</span>
        </Link>
      ) : (
        <span className="block truncate font-semibold text-slate-700 sm:hidden">{actual.label}</span>
      )}
      <ol className="hidden min-w-0 items-center gap-1 sm:flex">
        {migas.map((m, i) => {
          const ultima = i === migas.length - 1;
          return (
            <Fragment key={`${i}-${m.label}`}>
              {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-slate-400" aria-hidden />}
              <li className={i === 0 || ultima ? 'shrink-0' : 'min-w-0'} {...(ultima && { 'aria-current': 'page' as const })}>
                {m.to && !ultima ? (
                  <Link to={m.to} title={m.label} className="block truncate rounded text-slate-600 hover:text-slate-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
                    {m.label}
                  </Link>
                ) : (
                  <span className={ultima ? 'block max-w-[18rem] truncate font-semibold text-slate-800' : 'block truncate text-slate-600'}>{m.label}</span>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

function MigasProyecto({ id, resto }: { id: number; resto: string }) {
  const { data } = useProyecto(id); // la misma consulta que usa la página: no se pide dos veces
  const base = `/proyectos/${id}`;
  const area = AREAS.find((a) => resto === a.prefijo || resto.startsWith(`${a.prefijo}/`));
  const seccion = area?.secciones.find((s) => resto.startsWith(s.ruta));
  return (
    <Ruta
      migas={[
        { label: 'Proyectos', to: '/proyectos' },
        { label: data?.nombre ?? 'Proyecto', to: base },
        ...(area ? [{ label: area.label }] : []),
        ...(seccion ? [{ label: seccion.label }] : []),
      ]}
    />
  );
}

function MigasCotizacion({ id }: { id: number }) {
  const { data } = useCotizacion(id);
  return <Ruta migas={[{ label: 'Comercial' }, { label: 'Cotizaciones', to: '/cotizaciones' }, { label: data?.codigo ?? 'Cotización' }]} />;
}

function MigasOportunidad({ id }: { id: number }) {
  const { data } = useOportunidad(id);
  return <Ruta migas={[{ label: 'Comercial' }, { label: 'Oportunidades', to: '/oportunidades' }, { label: data?.nomenclatura ?? data?.objeto ?? 'Oportunidad' }]} />;
}

export function Migas() {
  const { pathname } = useLocation();
  const proyecto = pathname.match(/^\/proyectos\/(\d+)\/?(.*)$/);
  if (proyecto) return <MigasProyecto id={Number(proyecto[1])} resto={proyecto[2]} />;
  const cotizacion = pathname.match(/^\/cotizaciones\/(\d+)/);
  if (cotizacion) return <MigasCotizacion id={Number(cotizacion[1])} />;
  const oportunidad = pathname.match(/^\/oportunidades\/(\d+)/);
  if (oportunidad) return <MigasOportunidad id={Number(oportunidad[1])} />;
  if (pathname === '/mi-cuenta') return <Ruta migas={[{ label: 'Mi cuenta' }]} />;
  return <Ruta migas={[{ label: seccionDe(pathname)?.label ?? 'Intranet' }]} />;
}
