/** Áreas y secciones de un proyecto: las usan las pestañas y las migas, así siempre dicen lo mismo */
export interface Seccion {
  ruta: string;
  label: string;
  soloJefatura?: boolean;
}

export const SECCIONES_EXPEDIENTE: Seccion[] = [
  { ruta: 'expediente/etapas', label: 'Etapas y documentos' },
  { ruta: 'expediente/planos', label: 'Planos' },
  { ruta: 'expediente/entregables', label: 'Entregables' },
  { ruta: 'expediente/presupuestos', label: 'Presupuestos' },
  { ruta: 'expediente/fotos', label: 'Fotos y visitas' },
  { ruta: 'expediente/cronograma', label: 'Cronograma y tareas' },
];
export const SECCIONES_CONTRATO: Seccion[] = [
  { ruta: 'contrato/observaciones', label: 'Observaciones de la entidad' },
  { ruta: 'contrato/correspondencia', label: 'Correspondencia' },
  { ruta: 'contrato/plazo', label: 'Plazo y penalidades' },
];
// Las direcciones siguen siendo /recursos/* para no romper enlaces guardados ni avisos ya enviados
export const SECCIONES_DINERO: Seccion[] = [
  { ruta: 'recursos/cobros', label: 'Cobros y cartas fianza', soloJefatura: true },
  { ruta: 'recursos/gastos', label: 'Gastos', soloJefatura: true },
];

export const AREAS: { prefijo: string; label: string; secciones: Seccion[]; soloJefatura?: boolean }[] = [
  { prefijo: 'expediente', label: 'Expediente', secciones: SECCIONES_EXPEDIENTE },
  { prefijo: 'contrato', label: 'Contrato', secciones: SECCIONES_CONTRATO },
  { prefijo: 'recursos', label: 'Cobros y gastos', secciones: SECCIONES_DINERO, soloJefatura: true },
  { prefijo: 'ajustes', label: 'Ajustes', secciones: [], soloJefatura: true },
];
