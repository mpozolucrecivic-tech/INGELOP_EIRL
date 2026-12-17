import type { ContenidoCms, PAGINAS_PLANTILLA } from './cms.schema';

const plantilla = (slug: (typeof PAGINAS_PLANTILLA)[number], titulo: string, descripcion: string): ContenidoCms =>
  ({ tipo: 'plantilla', slug, titulo, descripcion, imagenSocialId: null, campos: {}, camposHtml: {}, fotos: {}, listas: {}, orden: [], ocultas: [], bloques: [] });
export const predeterminados: Record<string, ContenidoCms> = {
  configuracion: {
    tipo: 'configuracion', nombre: 'INGELOP', subtitulo: 'Consultores y Ejecutores',
    descripcion: 'Consultora chiclayana de arquitectura e ingeniería: estudios de preinversión, expedientes técnicos, diseño y supervisión de obras públicas y privadas.',
    logoId: null,
    diseno: 'fotografico',
    paleta: 'verde',
    menu: ['inicio', 'nosotros', 'servicios', 'proyectos', 'contacto'].map((slug) => ({ slug, etiqueta: slug.charAt(0).toUpperCase() + slug.slice(1) })),
  },
  // Las 5 páginas originales se editan sobre su plantilla PHP: sin cambios, se ven como siempre
  ...Object.fromEntries(([
    ['inicio', 'Ingeniería y arquitectura para obras que transforman Lambayeque', 'Consultoría en ingeniería y arquitectura en Chiclayo.'],
    ['nosotros', 'Nosotros', 'INGELOP es una consultora de arquitectura e ingeniería con sede en Chiclayo, habilitada en el RNP del OSCE como consultor de obras.'],
    ['servicios', 'Servicios', 'Estudios de preinversión, expedientes técnicos, diseño arquitectónico y de ingeniería, supervisión y liquidación de obras en Chiclayo y Lambayeque.'],
    ['proyectos', 'Proyectos', 'Proyectos de edificaciones, saneamiento, vías, obras electromecánicas e irrigaciones desarrollados por INGELOP en Lambayeque.'],
    ['contacto', 'Contacto', 'Solicita una cotización de expedientes técnicos, diseño o supervisión de obras. Oficina en Chiclayo.'],
  ] as const).map(([slug, titulo, descripcion]) => [`pagina.${slug}`, plantilla(slug, titulo, descripcion)])),
};
