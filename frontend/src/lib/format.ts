import type { CategoriaGasto, Rol, Especialidad, EstadoActividad, EstadoProyecto, EstadoRevision, RubroObra, TipoCliente, TipoEvidencia, TipoMensaje, EstadoMensaje, TipoServicio, TipoEtapa, EstadoEtapa, CategoriaDocumento, EstadoCobro, TipoGarantia, EstadoGarantia, EstadoObservacion, TipoCorrespondencia, EstadoAmpliacion, EstadoCotizacion, EstadoOportunidad, OrigenOportunidad, MotivoPerdida, TipoCobro, TipoPartida, EstadoEntidad, TipoVencimiento } from '@/types/api';

const soles = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', minimumFractionDigits: 2 });
const solesCorto = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', notation: 'compact', maximumFractionDigits: 1 });
const numero = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 });

export const formatSoles = (n: number) => soles.format(n);
export const formatSolesCorto = (n: number) => solesCorto.format(n);
export const formatNumero = (n: number) => numero.format(n);
export const formatPorcentaje = (n: number) => `${numero.format(n)}%`;

// Las fechas de obra se guardan como medianoche UTC: se formatean en UTC para no restar un día en Perú (UTC-5)
const fecha = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
const fechaHora = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' });
const mesAnio = new Intl.DateTimeFormat('es-PE', { month: 'short', year: '2-digit', timeZone: 'UTC' });

export const formatFecha = (iso: string) => fecha.format(new Date(iso));
export const formatFechaHora = (iso: string) => fechaHora.format(new Date(iso));
/** "2026-09" -> "sept 26" */
export const formatMes = (yyyymm: string) => mesAnio.format(new Date(`${yyyymm}-01T00:00:00Z`));

/** ISO -> "YYYY-MM-DD" para <input type="date"> */
export const aInputFecha = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : '');
export const hoyInput = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const ESTADO_PROYECTO: Record<EstadoProyecto, { label: string; color: 'slate' | 'amber' | 'green' }> = {
  PLANIFICADA: { label: 'Por iniciar', color: 'slate' },
  EN_EJECUCION: { label: 'En desarrollo', color: 'amber' },
  FINALIZADA: { label: 'Finalizado', color: 'green' },
};

/** Nombres de los roles en pantalla (en la API siguen siendo ADMIN y USUARIO) */
export const ROL: Record<Rol, { label: string; descripcion: string }> = {
  ADMIN: { label: 'Jefatura', descripcion: 've y gestiona todo' },
  USUARIO: { label: 'Arquitecto o ingeniero', descripcion: 've solo los proyectos asignados, sube planos y documentos' },
};

export const ESTADO_ACTIVIDAD: Record<EstadoActividad, { label: string; dot: string }> = {
  BACKLOG: { label: 'Pendiente', dot: 'bg-slate-400' },
  POR_HACER: { label: 'Por hacer', dot: 'bg-sky-500' },
  EN_PROCESO: { label: 'En proceso', dot: 'bg-amber-500' },
  EN_REVISION: { label: 'En revisión', dot: 'bg-violet-500' },
  COMPLETADA: { label: 'Terminada', dot: 'bg-emerald-500' },
};
export const ORDEN_ESTADOS: EstadoActividad[] = ['BACKLOG', 'POR_HACER', 'EN_PROCESO', 'EN_REVISION', 'COMPLETADA'];

// Categorías de gastos propios de la consultora (los valores internos se conservan)
export const CATEGORIA_GASTO: Record<CategoriaGasto, string> = {
  MATERIALES: 'Impresiones y útiles',
  TRANSPORTE: 'Transporte y viáticos',
  EQUIPOS: 'Equipos y software',
  OTROS: 'Estudios, trámites y otros',
  ALQUILER: 'Alquiler',
  SERVICIOS_BASICOS: 'Luz, agua, internet y teléfono',
  SUELDOS: 'Sueldos y honorarios',
  SOFTWARE: 'Software y licencias',
  IMPUESTOS: 'Impuestos y trámites',
  UTILES_OFICINA: 'Útiles y oficina',
};

/** En los gastos de la empresa, OTROS no son «estudios ni trámites» de una obra */
export const CATEGORIA_GASTO_EMPRESA: Record<CategoriaGasto, string> = { ...CATEGORIA_GASTO, OTROS: 'Otros' };
export const etiquetasCategoria = (empresa: boolean) => (empresa ? CATEGORIA_GASTO_EMPRESA : CATEGORIA_GASTO);

/** Las de un proyecto y las de la empresa (Otros sirve para ambos); igual que en la API */
export const CATEGORIAS_PROYECTO: CategoriaGasto[] = ['MATERIALES', 'TRANSPORTE', 'EQUIPOS', 'OTROS'];
export const CATEGORIAS_EMPRESA: CategoriaGasto[] = ['ALQUILER', 'SERVICIOS_BASICOS', 'SUELDOS', 'SOFTWARE', 'IMPUESTOS', 'UTILES_OFICINA', 'OTROS'];

export const TIPO_SERVICIO: Record<TipoServicio, string> = {
  ESTUDIO_PREINVERSION: 'Estudio de preinversión',
  EXPEDIENTE_TECNICO: 'Expediente técnico',
  DISENO_ARQUITECTONICO: 'Diseño arquitectónico',
  DISENO_ESTRUCTURAL: 'Diseño estructural',
  SUPERVISION: 'Supervisión de obra',
  LIQUIDACION_OBRA: 'Liquidación de obra',
  CONSULTORIA: 'Consultoría',
  OTRO: 'Otro servicio',
};

/** Especialidades de consultoría de obras del RNP (OSCE) */
export const RUBRO_OBRA: Record<RubroObra, string> = {
  EDIFICACIONES: 'Edificaciones y obras urbanas',
  SANEAMIENTO: 'Saneamiento',
  VIALES: 'Obras viales',
  ELECTROMECANICAS: 'Electromecánicas y energéticas',
  REPRESAS_IRRIGACIONES: 'Represas e irrigaciones',
};

/** De menor a mayor [por confirmar con la normativa vigente] */
export const CATEGORIAS_RNP = ['A', 'B', 'C', 'D'] as const;

export const TIPO_CLIENTE: Record<TipoCliente, string> = {
  MUNICIPALIDAD: 'Municipalidad',
  GOBIERNO_REGIONAL: 'Gobierno regional',
  EMPRESA_PRIVADA: 'Empresa privada',
  PERSONA: 'Persona natural',
};

export const TIPO_MENSAJE: Record<TipoMensaje, { label: string; color: 'slate' | 'blue' }> = {
  CONTACTO: { label: 'Cotización o contacto', color: 'slate' },
  CONSULTA_TECNICA: { label: 'Consulta técnica', color: 'blue' },
};

export const ESTADO_MENSAJE: Record<EstadoMensaje, { label: string; color: 'amber' | 'green' | 'slate' }> = {
  NUEVO: { label: 'Por atender', color: 'amber' },
  RESPONDIDO: { label: 'Respondido', color: 'green' },
  ARCHIVADO: { label: 'Archivado', color: 'slate' },
};

/** Íconos que la web sabe dibujar (web/includes/api.php → ICONOS_SERVICIO) */
export const ICONOS_WEB: Record<string, string> = {
  lupa: 'Lupa',
  carpeta: 'Carpeta',
  compas: 'Compás',
  casco: 'Casco',
  check: 'Check',
  chat: 'Conversación',
  edificio: 'Edificio',
  agua: 'Agua',
  via: 'Vía',
  rayo: 'Rayo',
  represa: 'Represa',
  escudo: 'Escudo',
  regla: 'Regla',
  usuario: 'Usuario',
};

/** Especialidades con su prefijo habitual de lámina */
export const ESPECIALIDAD: Record<Especialidad, { label: string; prefijo: string }> = {
  ARQUITECTURA: { label: 'Arquitectura', prefijo: 'A' },
  ESTRUCTURAS: { label: 'Estructuras', prefijo: 'E' },
  INSTALACIONES_SANITARIAS: { label: 'Inst. sanitarias', prefijo: 'IS' },
  INSTALACIONES_ELECTRICAS: { label: 'Inst. eléctricas', prefijo: 'IE' },
  INSTALACIONES_MECANICAS: { label: 'Inst. mecánicas', prefijo: 'IM' },
  SANEAMIENTO: { label: 'Redes de agua y alcantarillado', prefijo: 'RS' },
  VIALIDAD: { label: 'Vialidad y pavimentos', prefijo: 'V' },
  TOPOGRAFIA: { label: 'Topografía', prefijo: 'T' },
  OTROS: { label: 'Otros', prefijo: 'O' },
};

export const ESTADO_REVISION: Record<EstadoRevision, { label: string; color: 'slate' | 'blue' | 'amber' | 'green' | 'red' }> = {
  BORRADOR: { label: 'Borrador', color: 'slate' },
  EN_REVISION: { label: 'En revisión', color: 'blue' },
  // «Revisión interna»: la devolución de la jefatura no se confunde con una observación de la entidad
  OBSERVADO: { label: 'Revisión interna: observada', color: 'red' },
  APROBADO: { label: 'Aprobado', color: 'green' },
};
/** En entregables, "borrador" significa que aún se está elaborando */
export const ESTADO_ENTREGABLE: Record<EstadoRevision, string> = {
  BORRADOR: 'En elaboración',
  EN_REVISION: 'En revisión',
  OBSERVADO: 'Revisión interna: observada',
  APROBADO: 'Aprobado',
};
export const ORDEN_REVISION: EstadoRevision[] = ['BORRADOR', 'EN_REVISION', 'OBSERVADO', 'APROBADO'];

/** 1 -> A, 2 -> B … (rótulo de revisión de planos) */
export function revisionLetra(n: number): string {
  let s = '';
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export const formatBytes = (b: number) =>
  b < 1024 ? `${b} B` : b < 1024 ** 2 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1024 ** 2).toFixed(1)} MB`;

export const TIPO_EVIDENCIA: Record<TipoEvidencia, string> = {
  FOTO: 'Foto',
  INFORME: 'Informe',
  DOCUMENTO: 'Documento',
  OBSERVACION: 'Observación',
};

/** Paleta para gráficos (colores distinguibles, orden fijo por categoría) */
export const COLORES_CATEGORIA: Record<CategoriaGasto, string> = {
  MATERIALES: '#d97706',
  TRANSPORTE: '#0d9488',
  EQUIPOS: '#7c3aed',
  OTROS: '#64748b',
  ALQUILER: '#b45309',
  SERVICIOS_BASICOS: '#0284c7',
  SUELDOS: '#4f46e5',
  SOFTWARE: '#9333ea',
  IMPUESTOS: '#dc2626',
  UTILES_OFICINA: '#16a34a',
};

/** Acciones de la auditoría en lenguaje claro (las claves son las que guarda la API) */
export const ACCION_AUDITORIA: Record<string, { label: string; color: 'slate' | 'blue' | 'amber' | 'green' | 'red' | 'violet' }> = {
  LOGIN_OK: { label: 'Inicio de sesión', color: 'green' },
  LOGIN_FALLIDO: { label: 'Inicio de sesión fallido', color: 'amber' },
  LOGIN_BLOQUEADO: { label: 'Inicio de sesión bloqueado', color: 'red' },
  SESION_RECHAZADA: { label: 'Sesión rechazada', color: 'red' },
  TOKEN_ALTERADO: { label: 'Sesión alterada', color: 'red' },
  ACCESO_DENEGADO: { label: 'Acceso denegado', color: 'red' },
  CAMBIO_PERMISOS: { label: 'Cambio de permisos', color: 'violet' },
  CREAR: { label: 'Crear', color: 'blue' },
  EDITAR: { label: 'Editar', color: 'blue' },
  ELIMINAR: { label: 'Eliminar', color: 'amber' },
  SUBIR: { label: 'Subir archivo', color: 'blue' },
  DESCARGAR: { label: 'Descargar archivo', color: 'slate' },
  PUBLICAR: { label: 'Publicar en la web', color: 'green' },
  RETIRAR: { label: 'Retirar de la web', color: 'amber' },
  RESTAURAR: { label: 'Restaurar versión', color: 'blue' },
  VISTA_PREVIA: { label: 'Vista previa', color: 'slate' },
  CONTACTO_BLOQUEADO: { label: 'Formulario bloqueado (spam)', color: 'amber' },
  CONSULTA_AUDITORIA: { label: 'Consulta de auditoría', color: 'slate' },
  PURGA_AUDITORIA: { label: 'Limpieza de registros antiguos', color: 'violet' },
  ENVIAR_REVISION: { label: 'Enviar a revisión', color: 'blue' },
  APROBAR: { label: 'Aprobar', color: 'green' },
  OBSERVAR: { label: 'Observar', color: 'amber' },
  IMPORTAR: { label: 'Importar Excel', color: 'blue' },
  VERIFICAR: { label: 'Revisar importación', color: 'slate' },
  DESHACER_IMPORTACION: { label: 'Deshacer importación', color: 'red' },
};

/** Etapas de un proyecto, en orden */
export const ORDEN_ETAPAS: TipoEtapa[] = ['PREINVERSION', 'EXPEDIENTE_TECNICO', 'SUPERVISION', 'LIQUIDACION'];
export const TIPO_ETAPA: Record<TipoEtapa, string> = {
  PREINVERSION: 'Preinversión',
  EXPEDIENTE_TECNICO: 'Expediente técnico',
  SUPERVISION: 'Supervisión',
  LIQUIDACION: 'Liquidación',
};
export const ESTADO_ETAPA: Record<EstadoEtapa, { label: string; color: 'slate' | 'blue' | 'amber' | 'green' }> = {
  EN_ELABORACION: { label: 'En elaboración', color: 'slate' },
  EN_REVISION: { label: 'En revisión', color: 'blue' },
  OBSERVADO: { label: 'Revisión interna: observada', color: 'amber' },
  APROBADO: { label: 'Aprobado', color: 'green' },
};
export const CATEGORIA_DOCUMENTO: Record<CategoriaDocumento, string> = {
  MEMORIA: 'Memoria descriptiva',
  PLANOS: 'Planos',
  METRADOS: 'Metrados',
  PRESUPUESTO: 'Presupuesto',
  CRONOGRAMA: 'Cronograma',
  INFORME: 'Informe',
};
/** Formatos que acepta la API (se verifica también el contenido real del archivo) */
export const FORMATOS_DOCUMENTO = '.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp,.dwg,.dxf,.zip';

export const ESTADO_COBRO: Record<EstadoCobro, { label: string; color: 'slate' | 'blue' | 'green' | 'red' }> = {
  PROGRAMADO: { label: 'Programado', color: 'slate' },
  FACTURADO: { label: 'Facturado', color: 'blue' },
  COBRADO: { label: 'Cobrado', color: 'green' },
  ANULADO: { label: 'Anulado', color: 'red' },
};

export const TIPO_GARANTIA: Record<TipoGarantia, string> = {
  FIEL_CUMPLIMIENTO: 'Fiel cumplimiento',
  ADELANTO: 'Adelanto',
  OTRA: 'Otra',
};

export const ESTADO_GARANTIA: Record<EstadoGarantia, { label: string; color: 'green' | 'slate' | 'blue' | 'red' }> = {
  VIGENTE: { label: 'Vigente', color: 'green' },
  RENOVADA: { label: 'Renovada', color: 'slate' },
  DEVUELTA: { label: 'Devuelta', color: 'blue' },
  EJECUTADA: { label: 'Ejecutada', color: 'red' },
};

export const ESTADO_OBSERVACION: Record<EstadoObservacion, { label: string; color: 'amber' | 'blue' | 'green' | 'slate' }> = {
  PENDIENTE: { label: 'Pendiente', color: 'amber' },
  EN_PROCESO: { label: 'En proceso', color: 'blue' },
  LEVANTADA: { label: 'Levantada', color: 'green' },
  NO_PROCEDE: { label: 'No procede', color: 'slate' },
};

export const TIPO_CORRESPONDENCIA: Record<TipoCorrespondencia, { label: string; color: 'violet' | 'blue' }> = {
  ENVIADA: { label: 'Enviada', color: 'violet' },
  RECIBIDA: { label: 'Recibida', color: 'blue' },
};

export const ESTADO_AMPLIACION: Record<EstadoAmpliacion, { label: string; color: 'amber' | 'green' | 'red' }> = {
  SOLICITADA: { label: 'Solicitada', color: 'amber' },
  APROBADA: { label: 'Aprobada', color: 'green' },
  DENEGADA: { label: 'Denegada', color: 'red' },
};

export const ESTADO_COTIZACION: Record<EstadoCotizacion, { label: string; color: 'slate' | 'blue' | 'violet' | 'green' | 'red' | 'amber' }> = {
  BORRADOR: { label: 'Borrador', color: 'slate' },
  ENVIADA: { label: 'Enviada', color: 'blue' },
  EN_EVALUACION: { label: 'En evaluación', color: 'violet' },
  GANADA: { label: 'Ganada', color: 'green' },
  PERDIDA: { label: 'Perdida', color: 'red' },
  DESIERTA: { label: 'Desierta', color: 'slate' },
  VENCIDA: { label: 'Vencida', color: 'amber' },
};

export const ESTADO_OPORTUNIDAD: Record<EstadoOportunidad, { label: string; color: 'slate' | 'blue' | 'violet' | 'green' }> = {
  NUEVA: { label: 'Nueva', color: 'blue' },
  EN_EVALUACION: { label: 'En evaluación', color: 'violet' },
  COTIZADA: { label: 'Cotizada', color: 'green' },
  DESCARTADA: { label: 'Descartada', color: 'slate' },
};

export const ORIGEN_OPORTUNIDAD: Record<OrigenOportunidad, string> = {
  CONVOCATORIA: 'Convocatoria pública',
  DIRECTO: 'Contacto directo',
  WEB: 'Página web',
};

export const MOTIVO_PERDIDA: Record<MotivoPerdida, string> = {
  PRECIO: 'Precio',
  PUNTAJE_TECNICO: 'Puntaje técnico',
  NO_ADMITIDA: 'No fue admitida',
  CLIENTE_DESISTIO: 'El cliente desistió',
  OTRO: 'Otro motivo',
};

export const TIPO_PARTIDA: Record<TipoPartida, string> = {
  ENTREGABLE: 'Por entregable',
  ESPECIALIDAD: 'Por especialidad',
  OTRO: 'Otro',
};

export const ESTADO_ENTIDAD: Record<EstadoEntidad, { label: string; color: 'blue' | 'amber' | 'green' }> = {
  PRESENTADO: { label: 'Presentado a la entidad', color: 'blue' },
  OBSERVADO: { label: 'Observado por la entidad', color: 'amber' },
  CONFORME: { label: 'Con conformidad', color: 'green' },
};

export const TIPO_VENCIMIENTO: Record<TipoVencimiento, { label: string; uno: string }> = {
  entregables: { label: 'Entregables', uno: 'Entregable' },
  etapas: { label: 'Etapas', uno: 'Etapa' },
  observaciones: { label: 'Observaciones de la entidad', uno: 'Observación' },
  fianzas: { label: 'Cartas fianza', uno: 'Carta fianza' },
  cobros: { label: 'Cobros', uno: 'Cobro' },
  plazos: { label: 'Plazos de contrato', uno: 'Plazo de contrato' },
  oportunidades: { label: 'Oportunidades', uno: 'Oportunidad' },
  cotizaciones: { label: 'Validez de cotizaciones', uno: 'Cotización' },
  empresa: { label: 'RNP y documentos de la empresa', uno: 'Empresa' },
};

export const TIPO_COBRO: Record<TipoCobro, string> = {
  ADELANTO: 'Adelanto',
  ENTREGABLE: 'Conformidad de entregable',
  VALORIZACION: 'Valorización',
  OTRO: 'Otro',
};
