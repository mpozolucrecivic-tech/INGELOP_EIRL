import { RubroObra } from '../generated/prisma/client';

/** Nombre corto de cada especialidad del RNP, para avisos y listas */
export const NOMBRE_RUBRO: Record<RubroObra, string> = {
  EDIFICACIONES: 'Edificaciones y obras urbanas',
  SANEAMIENTO: 'Saneamiento',
  VIALES: 'Obras viales',
  ELECTROMECANICAS: 'Electromecánicas y energéticas',
  REPRESAS_IRRIGACIONES: 'Represas e irrigaciones',
};
