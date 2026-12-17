import { RubroObra } from '../../generated/prisma/client';

/**
 * Los 5 proyectos realizados iniciales por especialidad (mismos datos que tipos_de_obra() en la web PHP).
 * Se cargan en cada web nueva y, por migración, en las webs existentes que aún no tenían ninguno.
 */
export const PROYECTOS_WEB_INICIALES: readonly { titulo: string; rubro: RubroObra; detalle: string }[] = [
  {
    titulo: 'Edificaciones',
    rubro: RubroObra.EDIFICACIONES,
    detalle: [
      'Instituciones educativas',
      'Establecimientos de salud',
      'Locales municipales y comunales',
      'Viviendas y edificios multifamiliares',
    ].join('\n'),
  },
  {
    titulo: 'Saneamiento',
    rubro: RubroObra.SANEAMIENTO,
    detalle: [
      'Agua potable',
      'Alcantarillado sanitario',
      'Plantas de tratamiento',
      'Drenaje pluvial',
    ].join('\n'),
  },
  {
    titulo: 'Vías',
    rubro: RubroObra.VIALES,
    detalle: [
      'Pistas y veredas',
      'Pavimentos',
      'Caminos vecinales',
      'Señalización',
    ].join('\n'),
  },
  {
    titulo: 'Electromecánicas',
    rubro: RubroObra.ELECTROMECANICAS,
    detalle: [
      'Redes de distribución',
      'Alumbrado público',
      'Subsistemas de utilización',
    ].join('\n'),
  },
  {
    titulo: 'Riego',
    rubro: RubroObra.REPRESAS_IRRIGACIONES,
    detalle: [
      'Canales',
      'Bocatomas',
      'Reservorios',
      'Defensas ribereñas',
    ].join('\n'),
  },
];
