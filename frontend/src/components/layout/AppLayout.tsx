import { Suspense, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import clsx from 'clsx';
import {
  Briefcase,
  Building2,
  CircleHelp,
  Contact,
  ExternalLink,
  FileText,
  FolderKanban,
  FolderOpen,
  Images,
  Inbox,
  KeyRound,
  Landmark,
  Globe,
  Globe2,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Palette,
  ShieldCheck,
  Wallet,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useMensajesSinLeer } from '@/api/admin';
import { useCambiarSitio, useSitioActual } from '@/api/sitios';
import { useTiempoReal } from '@/api/tiempoReal';
import { InstalarApp } from './InstalarApp';
import { Campana } from './Campana';
import { useAuth } from '@/context/AuthContext';
import { Spinner } from '@/components/ui/Display';
import { useCapaModal } from '@/components/ui/useCapaModal';
import { ROL } from '@/lib/format';
import { WEB_URL } from '@/lib/cms';

type Acceso = 'todos' | 'admin' | 'editor' | 'usuario';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  acceso: Acceso;
  end?: boolean;
  contador?: 'mensajes';
}

type NavGrupo = { titulo?: string; items: NavItem[] };
type Panel = 'gestion' | 'web';

const navGestion: NavGrupo[] = [
  { items: [{ to: '/', label: 'Inicio', icon: LayoutDashboard, acceso: 'todos', end: true }] },
  {
    titulo: 'Trabajo',
    items: [
      { to: '/proyectos', label: 'Proyectos', icon: Building2, acceso: 'todos' },
      { to: '/documentos', label: 'Expedientes', icon: FolderOpen, acceso: 'admin' },
      { to: '/mis-documentos', label: 'Mis documentos', icon: FileText, acceso: 'usuario' },
    ],
  },
  {
    titulo: 'Gestión',
    items: [
      { to: '/clientes', label: 'Clientes', icon: Briefcase, acceso: 'admin' },
      { to: '/cobranzas', label: 'Cobranzas', icon: Landmark, acceso: 'admin' },
      { to: '/gastos-empresa', label: 'Gastos de la empresa', icon: Wallet, acceso: 'admin' },
      { to: '/usuarios', label: 'Accesos', icon: KeyRound, acceso: 'admin' },
      { to: '/auditoria', label: 'Auditoría', icon: ShieldCheck, acceso: 'admin' },
    ],
  },
  { items: [{ to: '/ayuda', label: 'Ayuda', icon: CircleHelp, acceso: 'todos' }] },
];

const navWeb: NavGrupo[] = [
  { items: [{ to: '/webs', label: 'Mis webs', icon: Globe2, acceso: 'admin' }] },
  {
    titulo: 'Contenido',
    items: [
      { to: '/cms', label: 'Páginas', icon: FileText, acceso: 'editor', end: true },
      { to: '/cms/plantillas', label: 'Plantillas', icon: LayoutTemplate, acceso: 'editor' },
      { to: '/cms/configuracion', label: 'Diseño, colores y menú', icon: Palette, acceso: 'editor' },
      { to: '/biblioteca', label: 'Fotos', icon: Images, acceso: 'editor' },
    ],
  },
  {
    titulo: 'Datos de la web',
    items: [
      { to: '/servicios', label: 'Servicios', icon: Wrench, acceso: 'admin' },
      { to: '/proyectos-realizados', label: 'Proyectos realizados', icon: FolderKanban, acceso: 'admin' },
      { to: '/datos-empresa', label: 'Teléfono, correo y redes', icon: Contact, acceso: 'admin' },
    ],
  },
  {
    titulo: 'Clientes',
    items: [{ to: '/mensajes', label: 'Mensajes', icon: Inbox, acceso: 'admin', contador: 'mensajes' }],
  },
];

// Pantallas que pertenecen al panel de la página web (y sus subrutas)
const RUTAS_WEB = ['/webs', '/cms', '/biblioteca', '/servicios', '/proyectos-realizados', '/datos-empresa', '/mensajes'];
const esRutaWeb = (pathname: string) => RUTAS_WEB.some((r) => pathname === r || pathname.startsWith(`${r}/`));

/** Elige entre «Gestión» y «Página web». Solo lo ve quien puede editar la web. */
function SelectorPanel({ panel, onNavigate }: { panel: Panel; onNavigate?: () => void }) {
  const navigate = useNavigate();
  const opciones: { valor: Panel; label: string; icon: LucideIcon; to: string }[] = [
    { valor: 'gestion', label: 'Gestión', icon: Building2, to: '/' },
    { valor: 'web', label: 'Página web', icon: Globe, to: '/cms' },
  ];
  return (
    <div className="mx-1 mb-5 grid grid-cols-2 gap-1 rounded-lg bg-slate-900 p-1" role="group" aria-label="Elegir panel">
      {opciones.map(({ valor, label, icon: Icon, to }) => (
        <button
          key={valor}
          type="button"
          aria-pressed={panel === valor}
          onClick={() => { navigate(to); onNavigate?.(); }}
          className={clsx(
            'flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors max-sm:min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
            panel === valor ? 'bg-brand-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800 hover:text-white',
          )}
        >
          <Icon className="size-4 shrink-0" />
          {label}
        </button>
      ))}
    </div>
  );
}

/** Elige qué web se edita. Solo aparece cuando hay más de una en «Mis webs». */
function SelectorWeb() {
  const { sitio, sitios, hayVarias } = useSitioActual();
  const cambiar = useCambiarSitio();
  if (!hayVarias || !sitio) return null;
  return (
    <div className="mx-1 -mt-2 mb-5">
      <label htmlFor="selector-web" className="block px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
        Web que editas
      </label>
      <select
        id="selector-web"
        value={sitio.id}
        onChange={(e) => {
          const elegida = sitios.find((s) => s.id === Number(e.target.value));
          if (elegida) cambiar(elegida.principal ? null : elegida.id);
        }}
        className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
      >
        {sitios.map((s) => (
          <option key={s.id} value={s.id}>
            {s.nombre}
            {s.activo ? '' : ' (pausada)'}
          </option>
        ))}
      </select>
    </div>
  );
}

/** «Ver mi web»: la dirección de la web que se edita (una web nueva sin dirección todavía no tiene dónde verse) */
function VerMiWeb({ onNavigate }: { onNavigate?: () => void }) {
  const { sitio } = useSitioActual();
  const url = sitio ? sitio.urlPublica : WEB_URL;
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onNavigate}
      className="group flex items-center gap-3 rounded-md border-l-2 border-transparent px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-900 hover:text-white"
    >
      <ExternalLink className="size-[18px] shrink-0 text-slate-400 transition-colors group-hover:text-brand-400" />
      <span className="flex-1">Ver mi web</span>
    </a>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <img src="/logo.svg?v=2" alt="" className="size-10 shrink-0" />
      <div className="leading-tight">
        <p className="text-sm font-extrabold tracking-[0.12em] text-white">INGELOP</p>
        <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-400">Consultores y ejecutores</p>
      </div>
    </div>
  );
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { usuario, esAdmin, puedeEditarWeb, logout } = useAuth();
  const { data: sinLeer = 0 } = useMensajesSinLeer(esAdmin);
  const { pathname } = useLocation();
  const panel: Panel = puedeEditarWeb && esRutaWeb(pathname) ? 'web' : 'gestion';
  const visible = (acceso: Acceso) =>
    acceso === 'todos' || (acceso === 'admin' && esAdmin) || (acceso === 'editor' && puedeEditarWeb) || (acceso === 'usuario' && !esAdmin);
  const grupos = (panel === 'web' ? navWeb : navGestion).map((grupo) => ({ ...grupo, items: grupo.items.filter((item) => visible(item.acceso)) })).filter((grupo) => grupo.items.length);

  return (
    <div className="flex h-full flex-col border-r border-slate-800 bg-slate-950 px-3 py-4">
      <div className={clsx('px-2 pt-1', puedeEditarWeb ? 'pb-4' : 'pb-6')}>
        <Logo />
      </div>
      {puedeEditarWeb && <SelectorPanel panel={panel} onNavigate={onNavigate} />}
      {panel === 'web' && <SelectorWeb />}
      <nav className="flex-1 space-y-5 overflow-y-auto pb-4" aria-label="Navegación principal">
        {grupos.map((grupo, index) => (
          <div key={grupo.titulo ?? index} className="space-y-1">
            {grupo.titulo && <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{grupo.titulo}</p>}
            {grupo.items.map(({ to, label, icon: Icon, end, contador }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  clsx(
                    'group flex items-center gap-3 rounded-md border-l-2 px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'border-brand-400 bg-slate-800 text-white'
                      : 'border-transparent text-slate-300 hover:bg-slate-900 hover:text-white',
                  )
                }
              >
                <Icon className="size-[18px] shrink-0 text-slate-400 transition-colors group-hover:text-brand-400" />
                <span className="flex-1">{label}</span>
                {contador === 'mensajes' && sinLeer > 0 && (
                  <span className="min-w-5 rounded-md bg-brand-500 px-1.5 py-0.5 text-center text-[11px] font-bold text-slate-950" aria-label={`${sinLeer} sin leer`}>
                    {sinLeer}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
        ))}
        {panel === 'web' && <VerMiWeb onNavigate={onNavigate} />}
      </nav>
      <InstalarApp />
      <div className="border-t border-slate-800 pt-4">
        <div className="flex items-center gap-1 px-1">
          <NavLink
            to="/mi-cuenta"
            onClick={onNavigate}
            title="Mi cuenta: datos y contraseña"
            className={({ isActive }) =>
              clsx(
                'flex min-w-0 flex-1 items-center gap-3 rounded-md p-1 transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                isActive && 'bg-slate-800',
              )
            }
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-slate-800 text-sm font-bold text-brand-400">
              {usuario?.nombre.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{usuario?.nombre}</p>
              <p className="text-xs text-slate-400">{ROL[esAdmin ? 'ADMIN' : 'USUARIO'].label} · Mi cuenta</p>
            </div>
          </NavLink>
          <button
            onClick={logout}
            className="inline-flex size-11 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 sm:size-8"
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function nombreSeccion(pathname: string) {
  if (pathname === '/') return 'Inicio';
  if (pathname === '/mi-cuenta') return 'Mi cuenta';
  if (pathname.startsWith('/proyectos/')) return 'Detalle del proyecto';
  // La ruta del menú que coincide con más precisión (la más larga): /cms/plantillas antes que /cms
  const item = [...navGestion, ...navWeb]
    .flatMap((grupo) => grupo.items)
    .filter((nav) => nav.to !== '/' && (pathname === nav.to || pathname.startsWith(`${nav.to}/`)))
    .sort((a, b) => b.to.length - a.to.length)[0];
  return item?.label ?? 'Intranet';
}

export function AppLayout() {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const location = useLocation();
  const { puedeEditarWeb } = useAuth();
  const panelWeb = puedeEditarWeb && esRutaWeb(location.pathname);
  // Lo que cambian los demás y los avisos nuevos se ven al instante, sin recargar
  useTiempoReal(true);

  useEffect(() => setMenuAbierto(false), [location.pathname]);

  // Menú móvil como capa modal (igual que Modal): Escape lo cierra, el foco no sale de él y el fondo no se desplaza
  const menuRef = useRef<HTMLElement>(null);
  useCapaModal(menuAbierto, menuRef, () => setMenuAbierto(false), 'a[aria-current="page"]');
  // Si la ventana se ensancha hasta mostrar el menú fijo, se cierra (si no, el bloqueo del scroll seguiría activo)
  useEffect(() => {
    if (!menuAbierto) return;
    const escritorio = window.matchMedia('(min-width: 1024px)');
    const alCambiar = () => escritorio.matches && setMenuAbierto(false);
    escritorio.addEventListener('change', alCambiar);
    return () => escritorio.removeEventListener('change', alCambiar);
  }, [menuAbierto]);

  return (
    <div className="min-h-full bg-slate-100">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <Sidebar />
      </aside>

      {menuAbierto && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/70" onClick={() => setMenuAbierto(false)} aria-hidden />
          <aside ref={menuRef} tabIndex={-1} role="dialog" aria-modal="true" className="absolute inset-y-0 left-0 w-72 shadow-2xl focus:outline-none" aria-label="Menú móvil">
            <button
              onClick={() => setMenuAbierto(false)}
              className="absolute right-2 top-2.5 z-10 inline-flex size-11 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-white sm:right-3 sm:top-4 sm:size-8"
              aria-label="Cerrar menú"
            >
              <X className="size-5" />
            </button>
            <Sidebar onNavigate={() => setMenuAbierto(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:h-16 lg:px-8">
          <button
            onClick={() => setMenuAbierto(true)}
            className="-ml-2 inline-flex size-11 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 sm:ml-0 sm:size-8 lg:hidden"
            aria-label="Abrir menú"
          >
            <Menu className="size-5" />
          </button>
          <img src="/logo.svg?v=2" alt="" className="size-7 lg:hidden" />
          <span className="text-sm font-semibold text-slate-700">{nombreSeccion(location.pathname)}</span>
          <span className="ml-auto hidden text-xs font-medium uppercase tracking-wide text-slate-500 sm:block">
            {panelWeb ? 'Panel de la página web' : 'Gestión de proyectos y documentos'}
          </span>
          <div className="ml-auto sm:ml-2">
            <Campana />
          </div>
        </header>
        <main className="mx-auto max-w-[1480px] px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          <Suspense fallback={<Spinner />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
