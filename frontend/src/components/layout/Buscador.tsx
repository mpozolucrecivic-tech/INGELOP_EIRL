import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router';
import clsx from 'clsx';
import { Archive, Briefcase, Building2, CornerDownLeft, FileSignature, Loader2, Search, Target, X, type LucideIcon } from 'lucide-react';
import { useBuscar } from '@/api/buscar';
import { IconButton } from '@/components/ui/Button';
import { useCapaModal } from '@/components/ui/useCapaModal';
import { useAuth } from '@/context/AuthContext';
import { ESTADO_COTIZACION, ESTADO_OPORTUNIDAD } from '@/lib/format';
import { pedirSalida } from '@/lib/salida';
import { navGestion, navWeb, puedeVer } from './navegacion';

interface Opcion {
  id: string;
  grupo: string;
  label: string;
  detalle?: string;
  to: string;
  icon: LucideIcon;
}

// Sin tildes ni mayúsculas: «auditoria» encuentra «Auditoría»
const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const esMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** Botón de la franja superior y atajo ⌘K / Ctrl+K */
export function Buscador() {
  const [abierto, setAbierto] = useState(false);
  useEffect(() => {
    const atajo = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setAbierto((a) => !a);
      }
    };
    window.addEventListener('keydown', atajo);
    return () => window.removeEventListener('keydown', atajo);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        aria-label="Buscar"
        aria-keyshortcuts="Meta+K Control+K"
        className="inline-flex size-11 shrink-0 items-center justify-center gap-2 rounded-md text-sm text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 sm:h-9 sm:w-auto sm:border sm:border-slate-300 sm:bg-white sm:px-3 sm:hover:border-slate-400 lg:w-56 lg:justify-start"
      >
        <Search className="size-5 sm:size-4" aria-hidden />
        <span className="hidden lg:inline">Buscar</span>
        <kbd className="ml-auto hidden rounded border border-slate-200 bg-slate-50 px-1.5 font-sans text-xs text-slate-600 sm:inline">{esMac ? '⌘K' : 'Ctrl K'}</kbd>
      </button>
      {abierto && <Dialogo onClose={() => setAbierto(false)} />}
    </>
  );
}

function Dialogo({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const permisos = useAuth();
  const panelRef = useRef<HTMLDivElement>(null);
  const listaId = useId();
  const [q, setQ] = useState('');
  const [indice, setIndice] = useState(0);
  const busqueda = useDeferredValue(q.trim());
  const { data, isFetching, isError } = useBuscar(busqueda);
  useCapaModal(true, panelRef, onClose, 'input');

  const opciones = useMemo<Opcion[]>(() => {
    const texto = normalizar(busqueda);
    const secciones = [...navGestion, ...navWeb]
      .flatMap((g) => g.items)
      .filter((i) => puedeVer(i.acceso, permisos) && (!texto || normalizar(i.label).includes(texto)))
      .map((i) => ({ id: `s${i.to}`, grupo: 'Secciones', label: i.label, to: i.to, icon: i.icon }));
    if (busqueda.length < 2 || !data) return secciones;
    return [
      ...data.proyectos.map((p) => ({ id: `p${p.id}`, grupo: 'Proyectos', label: p.nombre, detalle: p.cliente.nombre, to: `/proyectos/${p.id}`, icon: p.archivadoEn ? Archive : Building2 })),
      ...data.cotizaciones.map((c) => ({ id: `c${c.id}`, grupo: 'Cotizaciones', label: `${c.codigo} · ${c.objeto}`, detalle: ESTADO_COTIZACION[c.estado].label, to: `/cotizaciones/${c.id}`, icon: FileSignature })),
      ...data.oportunidades.map((o) => ({ id: `o${o.id}`, grupo: 'Oportunidades', label: o.nomenclatura ? `${o.nomenclatura} · ${o.objeto}` : o.objeto, detalle: ESTADO_OPORTUNIDAD[o.estado].label, to: `/oportunidades/${o.id}`, icon: Target })),
      ...data.clientes.map((c) => ({ id: `k${c.id}`, grupo: 'Clientes', label: c.nombre, detalle: c.documento ?? undefined, to: `/clientes?q=${encodeURIComponent(c.nombre)}`, icon: Briefcase })),
      ...secciones,
    ];
  }, [busqueda, data, permisos]);

  const actual = Math.min(indice, Math.max(0, opciones.length - 1));
  useEffect(() => {
    panelRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [actual]);

  const ir = (o: Opcion | undefined) => {
    if (!o) return;
    onClose();
    pedirSalida(() => navigate(o.to));
  };
  const alTeclear = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (opciones.length) setIndice((actual + (e.key === 'ArrowDown' ? 1 : -1) + opciones.length) % opciones.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      ir(opciones[actual]);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-center sm:p-4 sm:pt-[12vh]">
      <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} aria-hidden />
      <div ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Buscar en la intranet" className="relative flex h-full w-full flex-col bg-white shadow-xl focus:outline-none sm:h-auto sm:max-h-[70vh] sm:max-w-xl sm:self-start sm:rounded-lg">
        <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2">
          {isFetching ? <Loader2 className="size-5 shrink-0 animate-spin text-brand-600" aria-hidden /> : <Search className="size-5 shrink-0 text-slate-500" aria-hidden />}
          <input
            role="combobox"
            aria-expanded
            aria-controls={listaId}
            aria-activedescendant={opciones[actual] ? `${listaId}-${actual}` : undefined}
            aria-label={permisos.esAdmin ? 'Buscar proyectos, cotizaciones, clientes o secciones' : 'Buscar proyectos o secciones'}
            placeholder={permisos.esAdmin ? 'Proyecto, cotización, cliente o sección' : 'Proyecto o sección'}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setIndice(0);
            }}
            onKeyDown={alTeclear}
            className="h-11 min-w-0 flex-1 bg-transparent text-base text-slate-900 placeholder:text-slate-500 focus:outline-none sm:text-sm"
          />
          <IconButton label="Cerrar" onClick={onClose}>
            <X className="size-4" />
          </IconButton>
        </div>
        <ul id={listaId} role="listbox" aria-label="Resultados" className="flex-1 overflow-y-auto p-2">
          {opciones.map((o, i) => {
            const Icon = o.icon;
            return (
              <li key={o.id} role="presentation">
                {(i === 0 || opciones[i - 1].grupo !== o.grupo) && <p className="px-3 pb-1 pt-3 text-xs font-semibold text-slate-500">{o.grupo}</p>}
                <div
                  id={`${listaId}-${i}`}
                  role="option"
                  aria-selected={i === actual}
                  onClick={() => ir(o)}
                  onMouseMove={() => i !== actual && setIndice(i)}
                  className={clsx('flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm', i === actual ? 'bg-slate-100 text-slate-950' : 'text-slate-700')}
                >
                  <Icon className="size-4 shrink-0 text-slate-500" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{o.label}</span>
                    {o.detalle && <span className="block truncate text-xs text-slate-600">{o.detalle}</span>}
                  </span>
                  {i === actual && <CornerDownLeft className="hidden size-4 text-slate-500 sm:block" aria-hidden />}
                </div>
              </li>
            );
          })}
        </ul>
        {!opciones.length && !isFetching && (
          <p className="px-5 pb-8 text-center text-sm text-slate-600" role="status">
            {isError ? 'No se pudo buscar. Inténtalo de nuevo.' : `Nada coincide con «${busqueda}».`}
          </p>
        )}
      </div>
    </div>,
    document.body,
  );
}
