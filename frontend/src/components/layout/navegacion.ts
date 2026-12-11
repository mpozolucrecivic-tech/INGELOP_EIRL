import {
  Award,
  Briefcase,
  CalendarClock,
  Building2,
  CircleHelp,
  Contact,
  FileCheck2,
  FileSignature,
  FileText,
  FolderKanban,
  FolderOpen,
  Globe2,
  Images,
  Inbox,
  KeyRound,
  Landmark,
  LayoutDashboard,
  LayoutTemplate,
  Palette,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

export type Acceso = 'todos' | 'admin' | 'editor' | 'usuario';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  acceso: Acceso;
  end?: boolean;
  contador?: 'mensajes';
}

export type NavGrupo = { titulo?: string; items: NavItem[] };

/** Menú de gestión, en el orden en que avanza un trabajo: de la solicitud al cobro */
export const navGestion: NavGrupo[] = [
  { items: [{ to: '/', label: 'Inicio', icon: LayoutDashboard, acceso: 'todos', end: true }] },
  {
    titulo: 'Comercial',
    items: [
      { to: '/mensajes', label: 'Mensajes', icon: Inbox, acceso: 'admin', contador: 'mensajes' },
      { to: '/oportunidades', label: 'Oportunidades', icon: Target, acceso: 'admin' },
      { to: '/cotizaciones', label: 'Cotizaciones', icon: FileSignature, acceso: 'admin' },
      { to: '/clientes', label: 'Clientes', icon: Briefcase, acceso: 'admin' },
    ],
  },
  {
    titulo: 'Proyectos',
    items: [
      { to: '/proyectos', label: 'Proyectos', icon: Building2, acceso: 'todos' },
      { to: '/documentos', label: 'Expedientes', icon: FolderOpen, acceso: 'admin' },
      { to: '/mis-documentos', label: 'Mis documentos', icon: FileText, acceso: 'usuario' },
    ],
  },
  {
    titulo: 'Contrato y cobros',
    items: [
      { to: '/vencimientos', label: 'Vencimientos', icon: CalendarClock, acceso: 'todos' },
      { to: '/cobros', label: 'Cobros', icon: Landmark, acceso: 'admin' },
      { to: '/gastos-empresa', label: 'Gastos de la empresa', icon: Wallet, acceso: 'admin' },
    ],
  },
  {
    titulo: 'Empresa',
    items: [
      { to: '/empresa/capacidad', label: 'RNP y experiencia', icon: Award, acceso: 'admin' },
      { to: '/empresa/documentos', label: 'Documentos de la empresa', icon: FileCheck2, acceso: 'admin' },
      { to: '/usuarios', label: 'Usuarios', icon: KeyRound, acceso: 'admin' },
      { to: '/ajustes', label: 'Ajustes', icon: SlidersHorizontal, acceso: 'admin' },
      { to: '/auditoria', label: 'Auditoría', icon: ShieldCheck, acceso: 'admin' },
    ],
  },
  { items: [{ to: '/ayuda', label: 'Ayuda', icon: CircleHelp, acceso: 'todos' }] },
];

export const navWeb: NavGrupo[] = [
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
];

// Pantallas que pertenecen al panel de la página web (y sus subrutas)
const RUTAS_WEB = ['/webs', '/cms', '/biblioteca', '/servicios', '/proyectos-realizados', '/datos-empresa'];
export const esRutaWeb = (pathname: string) => RUTAS_WEB.some((r) => pathname === r || pathname.startsWith(`${r}/`));

export const puedeVer = (acceso: Acceso, { esAdmin, puedeEditarWeb }: { esAdmin: boolean; puedeEditarWeb: boolean }) =>
  acceso === 'todos' || (acceso === 'admin' && esAdmin) || (acceso === 'editor' && puedeEditarWeb) || (acceso === 'usuario' && !esAdmin);

/** La entrada del menú que coincide con más precisión (la ruta más larga): /cms/plantillas antes que /cms */
export function seccionDe(pathname: string): NavItem | undefined {
  return [...navGestion, ...navWeb]
    .flatMap((grupo) => grupo.items)
    .filter((nav) => (nav.to === '/' ? pathname === '/' : pathname === nav.to || pathname.startsWith(`${nav.to}/`)))
    .sort((a, b) => b.to.length - a.to.length)[0];
}
