import type { BloqueCms, DisenoWeb, DocumentoCms, FondoBloqueCms, PaginaCms, PaletaWeb, PlantillaCms, TarjetaCms, TemaWeb } from '@/api/cms';

/** Dirección pública de la web PHP */
export const WEB_URL = (import.meta.env.VITE_WEB_URL as string | undefined)?.replace(/\/$/, '') || 'http://localhost:8080';

/** Las cinco páginas que trae la web, con un nombre que entiende cualquiera */
export const PAGINAS_FIJAS: Record<string, { nombre: string; donde: string }> = {
  inicio: { nombre: 'Inicio', donde: 'La primera página que ven los visitantes.' },
  nosotros: { nombre: 'Nosotros', donde: 'Quiénes son, su historia y su forma de trabajar.' },
  servicios: { nombre: 'Servicios', donde: 'Lo que ofrece la empresa.' },
  proyectos: { nombre: 'Proyectos', donde: 'Las obras y estudios ya realizados.' },
  contacto: { nombre: 'Contacto', donde: 'El formulario para que los clientes escriban.' },
};
export const ORDEN_PAGINAS = Object.keys(PAGINAS_FIJAS);

/**
 * Páginas que están en el menú que ven los visitantes: el de «Diseño, colores y menú» publicado,
 * o el menú original de la web si nunca se publicó (igual que includes/header.php).
 */
export function slugsDelMenu(docs: DocumentoCms[]): Set<string> {
  const publicado = docs.find((d) => d.borrador.tipo === 'configuracion')?.publicado;
  return new Set(publicado?.tipo === 'configuracion' ? publicado.menu.map((m) => m.slug) : ORDEN_PAGINAS);
}

/** Dirección para mostrar, sin «http://» ni «https://» */
export const direccionLegible = (url: string) => url.replace(/^https?:\/\//, '');

/** Una página de la web: original (sobre su plantilla) o creada con bloques */
export const esPagina = (d: DocumentoCms): d is DocumentoCms & { borrador: PaginaCms | PlantillaCms } => d.borrador.tipo !== 'configuracion';

/** Nombre corto de un documento: "Inicio", "Logo y menú" o el título de una página nueva */
export function nombreDocumento(d: DocumentoCms): string {
  if (d.borrador.tipo === 'configuracion') return 'Diseño, colores y menú';
  return PAGINAS_FIJAS[d.borrador.slug]?.nombre ?? d.borrador.titulo;
}

/** Dirección pública de una página (igual que cms_url en el PHP) */
export function enlacePagina(slug: string): string {
  if (slug === 'inicio') return 'index.php';
  if (ORDEN_PAGINAS.includes(slug)) return `${slug}.php`;
  return `pagina.php?slug=${slug}`;
}

export type EstadoPagina = 'original' | 'sin-publicar' | 'pendiente' | 'publicada';

/** En qué situación está una página, explicada sin palabras técnicas */
export function estadoDocumento(d: DocumentoCms): EstadoPagina {
  if (!d.publicado) return d.version === 0 ? 'original' : 'sin-publicar';
  return JSON.stringify(d.borrador) === JSON.stringify(d.publicado) ? 'publicada' : 'pendiente';
}

export const ESTADOS: Record<EstadoPagina, { texto: string; color: 'green' | 'amber' | 'slate'; ayuda: string }> = {
  publicada: { texto: 'Publicada', color: 'green', ayuda: 'Los visitantes ven esta versión.' },
  pendiente: { texto: 'Cambios sin publicar', color: 'amber', ayuda: 'Guardaste cambios que todavía no se ven en la web.' },
  'sin-publicar': { texto: 'Sin publicar', color: 'amber', ayuda: 'Está guardada, pero todavía no se ve en la web.' },
  original: { texto: 'Sin cambios', color: 'slate', ayuda: 'Todavía no se cambió nada aquí: la web muestra la versión original.' },
};

/** Tipos de bloque que se pueden poner en una página */
export const TIPOS_BLOQUE: Record<BloqueCms['tipo'], { nombre: string; descripcion: string }> = {
  portada: { nombre: 'Portada con foto', descripcion: 'Un encabezado grande con foto de fondo (o color de la marca), título, texto y botón.' },
  texto: { nombre: 'Texto con foto', descripcion: 'Un título, uno o más párrafos y, si quieres, una foto y un botón.' },
  tarjetas: { nombre: 'Cuadrícula de tarjetas', descripcion: 'Varias tarjetas ordenadas en columnas, con título, texto, viñetas, ícono o foto.' },
  cta: { nombre: 'Llamado a la acción', descripcion: 'Un recuadro destacado (o franja con foto) para invitar a escribir o cotizar.' },
  galeria: { nombre: 'Galería de fotos', descripcion: 'Una rejilla con varias fotos y un pie de foto opcional debajo de cada una.' },
  preguntas: { nombre: 'Preguntas frecuentes', descripcion: 'Preguntas que se abren al hacer clic para mostrar la respuesta.' },
  servicios: { nombre: 'Lista de servicios', descripcion: 'Muestra sola los servicios de la empresa. Tú solo escribes el título.' },
  portafolio: { nombre: 'Proyectos realizados', descripcion: 'Muestra solos los proyectos del portafolio, con su foto.' },
  credibilidad: { nombre: 'Empresa y RNP', descripcion: 'Razón social, RUC y especialidades con su categoría. Se llena solo desde «RNP y experiencia».' },
  contacto: { nombre: 'Formulario de contacto', descripcion: 'Para que los clientes escriban. Solo va en la página Contacto.' },
};

/** Opciones de color de fondo para un bloque */
export const FONDOS_BLOQUE: { valor: FondoBloqueCms; nombre: string }[] = [
  { valor: 'blanco', nombre: 'Blanco' },
  { valor: 'suave', nombre: 'Suave' },
  { valor: 'marca', nombre: 'Color de la marca' },
];

/** Íconos disponibles en web/includes/iconos.php, con nombres fáciles de entender */
export const ICONOS_WEB: { valor: string; nombre: string }[] = [
  { valor: 'edificio', nombre: 'Edificio' },
  { valor: 'agua', nombre: 'Agua y saneamiento' },
  { valor: 'via', nombre: 'Vías y carreteras' },
  { valor: 'rayo', nombre: 'Electricidad y energía' },
  { valor: 'represa', nombre: 'Represa y riego' },
  { valor: 'lupa', nombre: 'Lupa (estudios)' },
  { valor: 'carpeta', nombre: 'Carpeta (expedientes)' },
  { valor: 'compas', nombre: 'Compás (diseño)' },
  { valor: 'casco', nombre: 'Casco de obra' },
  { valor: 'check', nombre: 'Visto bueno' },
  { valor: 'chat', nombre: 'Conversación' },
  { valor: 'telefono', nombre: 'Teléfono' },
  { valor: 'correo', nombre: 'Correo' },
  { valor: 'mapa', nombre: 'Ubicación' },
  { valor: 'reloj', nombre: 'Reloj (plazos)' },
  { valor: 'escudo', nombre: 'Escudo (respaldo)' },
  { valor: 'flecha', nombre: 'Flecha' },
  { valor: 'whatsapp', nombre: 'WhatsApp' },
  { valor: 'usuario', nombre: 'Persona / equipo' },
  { valor: 'regla', nombre: 'Regla (medidas)' },
];

/** Cómo se puede ver cada tipo de bloque (web/temas/base/partes/<tipo>-<variante>.php). El contacto no tiene variantes. */
export const VARIANTES_BLOQUE: Partial<Record<BloqueCms['tipo'], { valor: string; nombre: string }[]>> = {
  texto: [
    { valor: 'foto-derecha', nombre: 'Foto a la derecha' },
    { valor: 'foto-izquierda', nombre: 'Foto a la izquierda' },
    { valor: 'foto-fondo', nombre: 'Foto de fondo' },
    { valor: 'centrado', nombre: 'Centrado' },
  ],
  servicios: [
    { valor: 'cuadricula', nombre: 'Cuadrícula' },
    { valor: 'lista', nombre: 'Lista numerada' },
    { valor: 'carrusel', nombre: 'Carrusel' },
  ],
  portafolio: [
    { valor: 'mosaico', nombre: 'Mosaico' },
    { valor: 'carrusel', nombre: 'Carrusel' },
    { valor: 'lista', nombre: 'Lista' },
  ],
};

export const tarjetaNueva = (parcial: Partial<TarjetaCms> = {}): TarjetaCms => ({
  id: crypto.randomUUID(),
  titulo: '',
  texto: '',
  items: [],
  icono: '',
  medioId: null,
  ...parcial,
});

export const bloqueNuevo = (tipo: BloqueCms['tipo']): BloqueCms => {
  const base: BloqueCms = {
    id: crypto.randomUUID(),
    tipo,
    visible: true,
    titulo: '',
    texto: '',
    medioId: null,
    botonTexto: '',
    botonUrl: '',
    tarjetas: [],
    fondo: 'blanco',
  };
  if (tipo === 'tarjetas') {
    return {
      ...base,
      tarjetas: [
        tarjetaNueva({ titulo: 'Primera tarjeta', texto: 'Escribe aquí una breve explicación.', icono: 'edificio' }),
        tarjetaNueva({ titulo: 'Segunda tarjeta', texto: 'Destaca otro punto importante de tu trabajo.', icono: 'casco' }),
        tarjetaNueva({ titulo: 'Tercera tarjeta', texto: 'Añade detalles o viñetas si hace falta.', icono: 'check' }),
      ],
    };
  }
  if (tipo === 'preguntas') {
    return {
      ...base,
      tarjetas: [
        tarjetaNueva({ titulo: '¿En qué zonas trabajan?', texto: 'Atendemos proyectos en Chiclayo, Lambayeque y todo el norte del país.' }),
        tarjetaNueva({ titulo: '¿Cómo solicito una cotización?', texto: 'Escríbenos desde la página de contacto indicándonos el tipo de proyecto y su ubicación.' }),
        tarjetaNueva({ titulo: '¿Trabajan con entidades públicas y clientes privados?', texto: 'Sí, contamos con registro RNP vigente para obras públicas y también atendemos proyectos privados.' }),
      ],
    };
  }
  if (tipo === 'cta') {
    return { ...base, botonTexto: 'Contáctanos', botonUrl: 'contacto.php' };
  }
  return base;
};

/** Convierte "Preguntas frecuentes" en "preguntas-frecuentes" (la dirección de la página) */
export function aDireccion(nombre: string): string {
  return nombre
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');
}

export const ACCIONES_HISTORIAL: Record<string, string> = {
  GUARDAR: 'Guardó cambios',
  PUBLICAR: 'Publicó en la web',
  RETIRAR: 'Quitó de la web',
  RESTAURAR: 'Recuperó una versión anterior',
};

/** Lista de respaldo de los temas de la web, por si web/temas.php no responde (la fuente de verdad son los tema.json) */
export const DISENOS: TemaWeb[] = [
  { valor: 'fotografico', nombre: 'Constructora', descripcion: 'Portadas con foto grande a todo lo ancho. Es el tema actual.', paleta: 'verde', estilo: 'Fotográfico' },
  { valor: 'obra', nombre: 'Obra', descripcion: 'Barra con teléfono y WhatsApp, portada a pantalla completa con cifras grandes, servicios numerados, proyectos en carrusel y pie oscuro.', paleta: 'grafito', estilo: 'Constructora' },
  { valor: 'corporativo-pro', nombre: 'Corporativo Pro', descripcion: 'Cabecera de dos niveles, portada con formulario de cotización, certificaciones, proyectos en mosaico y mapa al pie.', paleta: 'azul', estilo: 'Constructora' },
  { valor: 'portafolio', nombre: 'Portafolio', descripcion: 'Las obras son lo principal: portada con mosaico de proyectos, filtro por tipo de obra y ficha de cada proyecto con galería de fotos.', paleta: 'grafito', estilo: 'Constructora' },
  { valor: 'una-pagina', nombre: 'Una página', descripcion: 'Todo el contenido en una sola página con secciones ancladas, menú fijo que marca la sección que estás viendo y botón flotante de WhatsApp.', paleta: 'petroleo', estilo: 'Constructora' },
  { valor: 'institucional', nombre: 'Institucional', descripcion: 'Sobrio, para clientes del sector público: franja con RUC y registros, ficha de la empresa, experiencia en obras públicas y zona de descargas (brochure, certificados).', paleta: 'azul', estilo: 'Formal' },
  { valor: 'audaz', nombre: 'Audaz', descripcion: 'Bordes negros gruesos, sombras duras y bloques de color. Llamativo y moderno.', paleta: 'verde', estilo: 'Moderno' },
  { valor: 'startup', nombre: 'Startup', descripcion: 'Fondos degradados suaves, todo centrado y botones redondos. Fresco y tecnológico.', paleta: 'azul', estilo: 'Moderno' },
  { valor: 'dividido', nombre: 'Dividido', descripcion: 'Texto a un lado y la foto al otro, sobre fondo claro.', paleta: 'petroleo', estilo: 'Claro' },
  { valor: 'calido', nombre: 'Cálido', descripcion: 'Fondo crema, esquinas suaves y foto con forma de arco. Cercano y amable.', paleta: 'terracota', estilo: 'Claro' },
  { valor: 'editorial', nombre: 'Editorial', descripcion: 'Títulos enormes con letra clásica, centrados, como una revista.', paleta: 'grafito', estilo: 'Elegante' },
  { valor: 'minimalista', nombre: 'Minimalista', descripcion: 'Mucho blanco, títulos enormes y líneas finas. Sin fotos de fondo.', paleta: 'verde', estilo: 'Elegante' },
  { valor: 'oscuro', nombre: 'Oscuro moderno', descripcion: 'Toda la web en fondo oscuro, elegante y moderna.', paleta: 'verde', estilo: 'Oscuro' },
  { valor: 'corporativo', nombre: 'Corporativo clásico', descripcion: 'Barra con teléfono y correo, menú sólido, títulos clásicos y esquinas rectas.', paleta: 'azul', estilo: 'Formal' },
];

/** Dirección de una muestra de la web en una plantilla y paleta (solo cambia el aspecto, no publica nada) */
export const urlMuestra = (tema: DisenoWeb, paleta: PaletaWeb, pagina = 'index.php') =>
  `${WEB_URL}/${pagina}?muestra_tema=${tema}&muestra_paleta=${paleta}`;

/** Paletas de color (clases paleta-* de web/assets/css/temas.css): principal, clara y fondo oscuro */
export const PALETAS: { valor: PaletaWeb; nombre: string; colores: [string, string, string] }[] = [
  { valor: 'verde', nombre: 'Verde INGELOP', colores: ['#559f27', '#c8e6b1', '#172a17'] },
  { valor: 'azul', nombre: 'Azul ingeniería', colores: ['#2f6fe0', '#bfd5fe', '#13213d'] },
  { valor: 'petroleo', nombre: 'Azul petróleo', colores: ['#1b9a95', '#a2e9e2', '#0f2928'] },
  { valor: 'terracota', nombre: 'Terracota', colores: ['#c8602f', '#f4cab2', '#2b1a12'] },
  { valor: 'grafito', nombre: 'Grafito y dorado', colores: ['#a87a1c', '#f2dd98', '#1d2024'] },
  { valor: 'vino', nombre: 'Vino', colores: ['#c94566', '#f6ccd5', '#2c121b'] },
];
