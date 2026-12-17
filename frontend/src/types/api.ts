// Tipos de las respuestas de la API (/api/v1). Decimales llegan como number; fechas como string ISO.

export type Rol = 'ADMIN' | 'USUARIO';
export type EstadoProyecto = 'PLANIFICADA' | 'EN_EJECUCION' | 'FINALIZADA';
export type EstadoActividad = 'BACKLOG' | 'POR_HACER' | 'EN_PROCESO' | 'EN_REVISION' | 'COMPLETADA';
export type TipoMovimiento = 'ENTRADA' | 'SALIDA';
export type CategoriaGasto =
  | 'MATERIALES'
  | 'TRANSPORTE'
  | 'EQUIPOS'
  | 'OTROS'
  | 'ALQUILER'
  | 'SERVICIOS_BASICOS'
  | 'SUELDOS'
  | 'SOFTWARE'
  | 'IMPUESTOS'
  | 'UTILES_OFICINA';
export type TipoEvidencia = 'FOTO' | 'INFORME' | 'DOCUMENTO' | 'OBSERVACION';
export type TipoCliente = 'MUNICIPALIDAD' | 'GOBIERNO_REGIONAL' | 'EMPRESA_PRIVADA' | 'PERSONA';
export type TipoServicio =
  | 'ESTUDIO_PREINVERSION'
  | 'EXPEDIENTE_TECNICO'
  | 'DISENO_ARQUITECTONICO'
  | 'DISENO_ESTRUCTURAL'
  | 'SUPERVISION'
  | 'LIQUIDACION_OBRA'
  | 'CONSULTORIA'
  | 'OTRO';
export type RubroObra = 'EDIFICACIONES' | 'SANEAMIENTO' | 'VIALES' | 'ELECTROMECANICAS' | 'REPRESAS_IRRIGACIONES';
export type Especialidad =
  | 'ARQUITECTURA'
  | 'ESTRUCTURAS'
  | 'INSTALACIONES_SANITARIAS'
  | 'INSTALACIONES_ELECTRICAS'
  | 'INSTALACIONES_MECANICAS'
  | 'SANEAMIENTO'
  | 'VIALIDAD'
  | 'TOPOGRAFIA'
  | 'OTROS';
export type EstadoRevision = 'BORRADOR' | 'EN_REVISION' | 'OBSERVADO' | 'APROBADO';

export interface UsuarioRef {
  id: number;
  nombre: string;
}

export interface Usuario {
  puedeEditarWeb: boolean;
  id: number;
  nombre: string;
  email: string;
  rol: Rol;
  activo: boolean;
  creadoEn: string;
  proyectosAsignados?: { proyecto: { id: number; nombre: string } }[];
}

export interface LoginResponse {
  token: string;
  usuario: Pick<Usuario, 'id' | 'nombre' | 'email' | 'rol' | 'puedeEditarWeb'>;
}

export interface Cliente {
  id: number;
  tipo: TipoCliente;
  nombre: string;
  documento: string | null;
  contacto: string | null;
  telefono: string | null;
  email: string | null;
  direccion: string | null;
  activo: boolean;
  creadoEn: string;
  _count?: { proyectos: number };
}

export interface Proyecto {
  id: number;
  nombre: string;
  clienteId: number;
  cliente: Pick<Cliente, 'id' | 'nombre' | 'tipo'>;
  tipoServicio: TipoServicio;
  rubro: RubroObra;
  ubicacion: string;
  fechaInicio: string;
  fechaFin: string;
  montoContrato: number;
  numeroContrato: string | null;
  fechaContrato: string | null;
  /** Costo directo de la cotización ganada (solo lo recibe la jefatura) */
  costoPrevisto?: number | null;
  estado: EstadoProyecto;
  responsableId: number;
  /** Fecha en que se archivó; null = activo */
  archivadoEn: string | null;
  creadoEn: string;
  responsable: { id: number; nombre: string; email: string };
  _count?: Partial<Record<'sprints' | 'gastos' | 'evidencias' | 'asignaciones' | 'usuarios' | 'planos' | 'presupuestos' | 'entregables', number>>;
}

export interface ProyectoDetalle extends Proyecto {
  cotizacion?: { id: number; codigo: string } | null;
  usuarios: Pick<Usuario, 'id' | 'nombre' | 'email' | 'rol'>[];
}

export interface Sprint {
  id: number;
  proyectoId: number;
  numero: number;
  fechaInicio: string;
  fechaFin: string;
  objetivo: string;
  vigente: boolean;
  totalActividades: number;
  actividadesPorEstado: Record<EstadoActividad, number>;
  avance: number;
}

export interface Actividad {
  id: number;
  sprintId: number;
  nombre: string;
  responsableId: number;
  estado: EstadoActividad;
  avance: number;
  responsable: UsuarioRef;
  _count: { evidencias: number };
}

export interface Material {
  id: number;
  proyectoId: number;
  nombre: string;
  unidad: string;
  stockActual: number;
  stockMinimo: number;
  enAlerta: boolean;
  faltante: number;
}

export interface Movimiento {
  id: number;
  materialId: number;
  tipo: TipoMovimiento;
  cantidad: number;
  fecha: string;
  observacion: string | null;
  usuario: UsuarioRef;
}

export interface Gasto {
  id: number;
  /** null = gasto de la empresa */
  proyectoId: number | null;
  categoria: CategoriaGasto;
  descripcion: string;
  monto: number;
  fecha: string;
  importacionId: number | null;
}

export interface ResumenGastosEmpresa {
  cantidadGastos: number;
  total: number;
  porCategoria: { categoria: CategoriaGasto; monto: number; porcentaje: number }[];
  porMes: { mes: string; monto: number }[];
}

export interface ImportacionGasto {
  id: number;
  proyectoId: number | null;
  nombreArchivo: string;
  cantidad: number;
  total: number;
  creadoEn: string;
  deshechaEn: string | null;
  gastosVigentes: number;
  usuario: UsuarioRef | null;
}

export interface ResumenGastos {
  montoContrato: number;
  totalGastado: number;
  saldo: number;
  porcentajeEjecutado: number;
  sobrepresupuesto: boolean;
  cantidadGastos: number;
  porCategoria: { categoria: CategoriaGasto; monto: number; porcentaje: number }[];
  porMes: { mes: string; monto: number }[];
}

export interface Evidencia {
  id: number;
  proyectoId: number;
  actividadId: number | null;
  tipo: TipoEvidencia;
  titulo: string;
  descripcion: string | null;
  archivoUrl: string | null;
  descargaUrl: string | null;
  fecha: string;
  usuario: UsuarioRef;
  actividad: UsuarioRef | null;
}

export interface PlanoVersion {
  id: number;
  revision: number;
  nombreArchivo: string;
  tamano: number;
  comentario: string | null;
  fecha: string;
  usuario: UsuarioRef;
  descargaUrl: string;
}

export interface Plano {
  id: number;
  proyectoId: number;
  codigo: string;
  titulo: string;
  especialidad: Especialidad;
  estado: EstadoRevision;
  observacion: string | null;
  responsableId: number | null;
  responsable: UsuarioRef | null;
  creadoEn: string;
  actualizadoEn: string;
  ultimaVersion: PlanoVersion | null;
  totalVersiones: number;
}

export interface PlanoDetalle extends Omit<Plano, 'ultimaVersion' | 'totalVersiones'> {
  versiones: PlanoVersion[];
}

export interface Partida {
  id?: number;
  item: string;
  descripcion: string;
  esTitulo: boolean;
  unidad: string | null;
  metrado: number | null;
  precioUnitario: number | null;
  parcial?: number;
}

export interface TotalesPresupuesto {
  costoDirecto: number;
  gastosGenerales: number;
  utilidad: number;
  subtotal: number;
  igv: number;
  total: number;
  cantidadPartidas: number;
}

export interface Presupuesto {
  id: number;
  proyectoId: number;
  nombre: string;
  version: number;
  fecha: string;
  estado: EstadoRevision;
  gastosGeneralesPct: number;
  utilidadPct: number;
  igvPct: number;
  observaciones: string | null;
  creadoEn: string;
  actualizadoEn: string;
  totales: TotalesPresupuesto;
}

export interface PresupuestoDetalle extends Presupuesto {
  partidas: Partida[];
}

export interface Entregable {
  id: number;
  proyectoId: number;
  orden: number;
  nombre: string;
  descripcion: string | null;
  estado: EstadoRevision;
  fechaLimite: string | null;
  fechaEntrega: string | null;
  responsableId: number | null;
  responsable: UsuarioRef | null;
  vencido: boolean;
  especialidad: Especialidad | null;
  /** Ante la entidad; null = todavía no se presenta */
  estadoEntidad: EstadoEntidad | null;
  fechaPresentacion: string | null;
  fechaConformidad: string | null;
  documentoConformidad: string | null;
  /** Solo lo recibe la jefatura */
  cobro?: { id: number; concepto: string; monto: number; estado: EstadoCobro } | null;
}

export type EstadoEntidad = 'PRESENTADO' | 'OBSERVADO' | 'CONFORME';

export interface IndicadoresTiempo {
  diasTotales: number;
  diasTranscurridos: number;
  diasRestantes: number;
  porcentajeTiempo: number;
  vencido: boolean;
}

export interface DashboardProyecto {
  proyecto: Pick<Proyecto, 'id' | 'nombre' | 'tipoServicio' | 'ubicacion' | 'estado' | 'fechaInicio' | 'fechaFin'> & {
    cliente: UsuarioRef;
    responsable: UsuarioRef;
  };
  tiempo: IndicadoresTiempo;
  avance: {
    avanceGeneral: number;
    totalActividades: number;
    actividadesPorEstado: Record<EstadoActividad, number>;
    totalSprints: number;
    sprintVigente: Pick<Sprint, 'id' | 'numero' | 'objetivo' | 'fechaInicio' | 'fechaFin'> | null;
  };
  planos: {
    total: number;
    porEstado: Record<EstadoRevision, number>;
    porcentajeAprobados: number;
    porEspecialidad: { especialidad: Especialidad; total: number; aprobados: number }[];
  };
  entregables: {
    total: number;
    aprobados: number;
    porcentaje: number;
    vencidos: number;
    proximos: Pick<Entregable, 'id' | 'nombre' | 'estado' | 'fechaLimite' | 'vencido' | 'responsable'>[];
  };
  presupuestos: { id: number; nombre: string; version: number; estado: EstadoRevision; total: number }[];
  finanzas: ResumenGastos;
  evidencias: {
    total: number;
    porTipo: Record<TipoEvidencia, number>;
    ultimas: Pick<Evidencia, 'id' | 'tipo' | 'titulo' | 'fecha' | 'usuario'>[];
  };
}

export type NivelCosto = 'AL_DIA' | 'AVISO' | 'EXCEDIDO';
export interface UmbralesCosto {
  avisoPct: number;
  limitePct: number;
}
/** Costo previsto frente a gasto real. Sin costo previsto, todo lo que depende de él es null */
export interface Rentabilidad {
  costoPrevisto: number | null;
  gastado: number;
  margen: number;
  margenPrevisto: number | null;
  desviacion: number | null;
  porcentajeCosto: number | null;
  nivel: NivelCosto | null;
}
export interface RentabilidadProyecto extends Rentabilidad {
  montoContrato: number;
  cotizacion: { id: number; codigo: string } | null;
  umbrales: UmbralesCosto;
}

export interface DashboardGeneral {
  umbralesCosto: UmbralesCosto;
  cobranzas: { cobrado: number; porCobrar: number; fianzasPorVencer: number; avisoFianzaDias: number; porMes: { mes: string; monto: number }[] };
  proyectos: {
    total: number;
    porEstado: Record<EstadoProyecto, number>;
    porTipoServicio: Record<TipoServicio, number>;
    porRubro: Record<RubroObra, number>;
  };
  finanzas: {
    montoContratado: number;
    gastoTotal: number;
    margen: number;
    porcentajeEjecutado: number;
    porCategoria: { categoria: CategoriaGasto; monto: number; porcentaje: number }[];
    gastoEmpresa: number;
    porCategoriaEmpresa: { categoria: CategoriaGasto; monto: number; porcentaje: number }[];
    porMes: { mes: string; obras: number; empresa: number }[];
  };
  planosPorRevisar: {
    id: number;
    codigo: string;
    titulo: string;
    especialidad: Especialidad;
    actualizadoEn: string;
    proyecto: UsuarioRef;
  }[];
  entregablesVencidos: { id: number; nombre: string; fechaLimite: string; proyecto: UsuarioRef }[];
  clientesActivos: number;
  usuariosActivos: number;
  resumenProyectos: (Pick<Proyecto, 'id' | 'nombre' | 'tipoServicio' | 'rubro' | 'estado' | 'montoContrato' | 'fechaInicio' | 'fechaFin'> & {
    cliente: UsuarioRef;
    porcentajeEjecutado: number;
    sobrepresupuesto: boolean;
    avance: number;
    planos: { total: number; aprobados: number };
    entregables: { total: number; aprobados: number };
    planosPorRevisar: number;
    tiempo: IndicadoresTiempo;
  } & Rentabilidad)[];
}

export interface ApiErrorBody {
  message: string;
  errors?: { campo: string; mensaje: string }[];
  details?: Record<string, unknown>;
}

// ---------- Web pública ----------

export interface Servicio {
  id: number;
  nombre: string;
  descripcion: string;
  slug: string | null;
  icono: string | null;
  items: string[];
  /** Relativa a la URL base de la API (ej. "/servicios/3/foto?v=…"); null si no tiene foto */
  fotoUrl: string | null;
  orden: number;
  activo: boolean;
  creadoEn: string;
  actualizadoEn: string;
}

export type TipoMensaje = 'CONTACTO' | 'CONSULTA_TECNICA';
export type EstadoMensaje = 'NUEVO' | 'RESPONDIDO' | 'ARCHIVADO';

export interface MensajeContacto {
  id: number;
  nombre: string;
  correo: string;
  telefono: string | null;
  tipo: TipoMensaje;
  entidad: string | null;
  servicioSlug: string | null;
  servicioNombre: string | null;
  tipoCliente: TipoCliente | null;
  ubicacion: string | null;
  plazoDeseado: string | null;
  adjuntoNombre: string | null;
  adjuntoTamano: number | null;
  adjuntoUrl: string | null;
  cotizacion: { id: number; codigo: string; estado: EstadoCotizacion } | null;
  mensaje: string;
  leido: boolean;
  estado: EstadoMensaje;
  nota: string | null;
  respondidoEn: string | null;
  fecha: string;
  /** Web desde la que llegó (una sola bandeja para todas) */
  sitioId: number;
  sitio: { id: number; nombre: string };
}

export type ClaveSitio = 'telefono' | 'whatsapp' | 'email' | 'direccion' | 'distrito' | 'horario' | 'facebook' | 'linkedin';

export interface DatoSitio {
  clave: ClaveSitio;
  valor: string;
  publicado: boolean;
  actualizadoEn: string | null;
}

/** Proyecto realizado que muestra la web (portafolio) */
export interface ProyectoWeb {
  id: number;
  titulo: string;
  cliente: string | null;
  ubicacion: string | null;
  anio: number | null;
  servicio: string | null;
  /** Especialidad: la web filtra los proyectos por ella */
  rubro: RubroObra | null;
  /** Viñetas (una por línea) que se muestran como lista en la web */
  detalle: string | null;
  /** Servicio acreditado (experiencia) del que salió */
  experienciaId: number | null;
  /** Relativa a la URL base de la API; null si no tiene foto */
  fotoUrl: string | null;
  orden: number;
  activo: boolean;
}

// ---------- Auditoría ----------

export interface RegistroAuditoria {
  id: number;
  fecha: string;
  accion: string;
  modulo: string;
  registroId: string | null;
  resultado: 'EXITO' | 'FALLO';
  codigoHttp: number | null;
  usuarioId: number | null;
  usuarioNombre: string | null;
  correo: string | null;
  ip: string | null;
  cadenaIp: string | null;
  navegador: string | null;
  metodo: string | null;
  ruta: string | null;
  idPeticion: string | null;
  detalle: Record<string, unknown> | null;
}

export interface PaginaAuditoria {
  total: number;
  pagina: number;
  porPagina: number;
  registros: RegistroAuditoria[];
}

export interface AlertasAuditoria {
  loginsFallidos: number;
  bloqueos: number;
  accesosDenegados: number;
  tokensAlterados: number;
  ipsSospechosas: { ip: string | null; eventos: number }[];
  accesosNuevos: Pick<RegistroAuditoria, 'id' | 'fecha' | 'usuarioId' | 'usuarioNombre' | 'ip' | 'navegador' | 'detalle'>[];
}

export interface UltimoAcceso {
  usuarioId: number;
  fecha: string;
  ip: string | null;
}

// ---------- Etapas y gestión documental ----------

export type TipoEtapa = 'PREINVERSION' | 'EXPEDIENTE_TECNICO' | 'SUPERVISION' | 'LIQUIDACION';
export type EstadoEtapa = 'EN_ELABORACION' | 'EN_REVISION' | 'OBSERVADO' | 'APROBADO';
export type CategoriaDocumento = 'MEMORIA' | 'PLANOS' | 'METRADOS' | 'PRESUPUESTO' | 'CRONOGRAMA' | 'INFORME';

export interface Etapa {
  id: number;
  proyectoId: number;
  tipo: TipoEtapa;
  estado: EstadoEtapa;
  fechaInicio: string;
  fechaFin: string | null;
  fechaAprobacion: string | null;
  observacion: string | null;
  observadoEn: string | null;
  observadoPor: { id: number; nombre: string } | null;
  /** Equipo de la etapa: quienes trabajan en ella */
  encargados: { id: number; nombre: string }[];
}

export interface Documento {
  id: number;
  proyectoId: number;
  etapaId: number;
  categoria: CategoriaDocumento;
  nombreArchivo: string;
  tamano: number;
  tipoArchivo: string;
  descripcion: string | null;
  fecha: string;
  usuario: { id: number; nombre: string };
  etapa: { id: number; tipo: TipoEtapa; estado: EstadoEtapa };
  proyecto: { id: number; nombre: string };
  /** Ruta protegida con JWT (/api/v1/documentos/:id/archivo) */
  descargaUrl: string;
}

export interface PaginaDocumentos {
  total: number;
  pagina: number;
  porPagina: number;
  documentos: Documento[];
}

// ---------- Cobros y cartas fianza ----------

export type EstadoCobro = 'PROGRAMADO' | 'FACTURADO' | 'COBRADO' | 'ANULADO';
export type TipoGarantia = 'FIEL_CUMPLIMIENTO' | 'ADELANTO' | 'OTRA';
export type EstadoGarantia = 'VIGENTE' | 'RENOVADA' | 'DEVUELTA' | 'EJECUTADA';

interface ProyectoResumido {
  id: number;
  nombre: string;
  cliente: { nombre: string };
}

export interface Cobro {
  id: number;
  proyectoId: number;
  concepto: string;
  monto: number;
  detraccion: number;
  penalidad: number;
  /** Parte del adelanto que se descuenta en este pago */
  amortizacion: number;
  tipo: TipoCobro;
  entregable: { id: number; nombre: string; estado: EstadoRevision; estadoEntidad: EstadoEntidad | null; fechaConformidad: string | null } | null;
  cartaAdelanto: { id: number; numero: string } | null;
  /** Lo que llega a la cuenta: monto - detracción - penalidad - amortización */
  neto: number;
  fechaProgramada: string | null;
  comprobante: string | null;
  fechaEmision: string | null;
  fechaCobro: string | null;
  estado: EstadoCobro;
  observacion: string | null;
  /** Solo si está facturado y sin cobrar */
  diasPorCobrar: number | null;
  proyecto?: ProyectoResumido;
}

export interface ResumenCobros {
  montoContrato: number;
  programado: number;
  facturado: number;
  cobrado: number;
  porCobrar: number;
  porFacturar: number;
  sinProgramar: number;
  netoRecibido: number;
  detracciones: number;
  penalidades: number;
  porcentajeCobrado: number;
  adelantos: number;
  amortizado: number;
  saldoAdelanto: number;
}

/** Lo que calcula la API mientras se llena un cobro */
export interface CalculoCobro {
  detraccionPct: number;
  sugerido: { detraccion: number; amortizacion: number; motivo: 'SIN_ADELANTO' | 'YA_INCLUIDO' | 'PROPORCIONAL' };
  adelanto: number;
  saldoAdelanto: number;
  neto: number;
}

export interface SugerenciaCarta {
  tipo: TipoGarantia;
  monto: number | null;
  porcentaje: number | null;
  cobroAdelantoId: number | null;
}

// ---------- Vencimientos ----------

export type TipoVencimiento = 'entregables' | 'etapas' | 'observaciones' | 'fianzas' | 'cobros' | 'plazos' | 'oportunidades' | 'cotizaciones' | 'empresa';
export type RangoVencimiento = 'semana' | 'mes' | '30dias' | 'vencidos' | 'todos';

export interface Vencimiento {
  clave: string;
  tipo: TipoVencimiento;
  titulo: string;
  detalle: string | null;
  fecha: string;
  /** Negativo: ya venció */
  dias: number;
  nivel: 'VENCIDO' | 'POR_VENCER' | 'AL_DIA';
  proyecto: { id: number; nombre: string } | null;
  enlace: string;
  monto?: number;
}

export interface RespuestaVencimientos {
  conteos: Record<RangoVencimiento, number>;
  tipos: TipoVencimiento[];
  proyectos: { id: number; nombre: string }[];
  vencimientos: Vencimiento[];
}

export type FactorPenalidad = 'corto' | 'largo' | 'obras';

export interface Penalidad {
  monto: number;
  plazoDias: number;
  diasAtraso: number;
  factor: number;
  factores: Record<FactorPenalidad, number>;
  umbralDias: number;
  topePct: number;
  automatico: FactorPenalidad;
  F: number;
  diaria: number;
  calculada: number;
  tope: number;
  total: number;
  superaTope: boolean;
}

export interface ResumenCobranzas {
  porCobrar: number;
  /** Días (parámetro) tras los que una factura sin pagar se considera atrasada */
  diasSinCobrar: number;
  facturasAtrasadas: number;
  programadoSinFacturar: number;
  cobradoAnio: number;
  netoRecibidoAnio: number;
  detraccionesAnio: number;
}

export interface CartaFianza {
  id: number;
  proyectoId: number;
  tipo: TipoGarantia;
  numero: string;
  entidadFinanciera: string;
  monto: number;
  fechaEmision: string;
  fechaVencimiento: string;
  estado: EstadoGarantia;
  observacion: string | null;
  renovadaDe: { id: number; numero: string } | null;
  renovadaPor: { id: number; numero: string } | null;
  cobroAdelanto: { id: number; concepto: string; monto: number } | null;
  /** Solo las vigentes; negativo = vencida */
  diasParaVencer: number | null;
  proyecto?: ProyectoResumido;
}

// ---------- Contrato: observaciones, correspondencia y plazo ----------

export type EstadoObservacion = 'PENDIENTE' | 'EN_PROCESO' | 'LEVANTADA' | 'NO_PROCEDE';
export type TipoCorrespondencia = 'ENVIADA' | 'RECIBIDA';
export type EstadoAmpliacion = 'SOLICITADA' | 'APROBADA' | 'DENEGADA';

export interface ObservacionEntidad {
  id: number;
  proyectoId: number;
  numero: number;
  documento: string;
  fechaRecepcion: string;
  fechaLimite: string | null;
  descripcion: string;
  estado: EstadoObservacion;
  respuesta: string | null;
  fechaRespuesta: string | null;
  responsable: { id: number; nombre: string } | null;
  etapa: { id: number; tipo: TipoEtapa } | null;
  entregable: { id: number; nombre: string; estadoEntidad: EstadoEntidad | null } | null;
  correspondencia: { id: number; numero: string } | null;
  /** Solo las abiertas con plazo; negativo = vencida */
  diasParaVencer: number | null;
}

export interface ResumenObservaciones {
  total: number;
  abiertas: number;
  vencidas: number;
  levantadas: number;
}

export interface Correspondencia {
  id: number;
  proyectoId: number;
  tipo: TipoCorrespondencia;
  numero: string;
  fecha: string;
  asunto: string;
  entidad: string;
  referencia: string | null;
  respondeA: { id: number; numero: string } | null;
  respuestas: { id: number; numero: string }[];
  nombreArchivo: string | null;
  tamano: number | null;
  tieneArchivo: boolean;
  descargaUrl: string | null;
  usuario: { id: number; nombre: string };
  creadoEn: string;
}

export interface AmpliacionPlazo {
  id: number;
  numero: number;
  motivo: string;
  diasSolicitados: number;
  fechaSolicitud: string;
  estado: EstadoAmpliacion;
  diasAprobados: number | null;
  fechaResolucion: string | null;
  documentoResolucion: string | null;
}

export interface PlazoProyecto {
  fechaInicio: string;
  fechaFinOriginal: string;
  fechaFin: string;
  diasAmpliados: number;
  plazoOriginalDias: number;
  plazoVigenteDias: number;
  diasRestantes: number;
}

// ---------- Comercial: cotizaciones ----------

export type EstadoCotizacion = 'BORRADOR' | 'ENVIADA' | 'EN_EVALUACION' | 'GANADA' | 'PERDIDA' | 'DESIERTA' | 'VENCIDA';
export type MotivoPerdida = 'PRECIO' | 'PUNTAJE_TECNICO' | 'NO_ADMITIDA' | 'CLIENTE_DESISTIO' | 'OTRO';
export type TipoPartida = 'ENTREGABLE' | 'ESPECIALIDAD' | 'OTRO';
export type TipoCobro = 'ADELANTO' | 'ENTREGABLE' | 'VALORIZACION' | 'OTRO';

export interface TotalesCotizacion {
  costoDirecto: number;
  gastosGenerales: number;
  utilidad: number;
  subtotal: number;
  igv: number;
  total: number;
}

export interface PartidaHonorario {
  id: number;
  tipo: TipoPartida;
  descripcion: string;
  especialidad: Especialidad | null;
  esEntregable: boolean;
  diasDesdeInicio: number | null;
  cantidad: number;
  unidad: string;
  precioUnitario: number;
  parcial: number;
}

export interface HitoPago {
  id: number;
  concepto: string;
  tipo: TipoCobro;
  porcentaje: number;
  partidaIndice: number | null;
  monto: number;
}

export interface CotizacionVersion {
  id: number;
  numero: number;
  gastosGeneralesPct: number;
  utilidadPct: number;
  igvPct: number;
  nota: string | null;
  enviada: boolean;
  enviadaEn: string | null;
  creadoEn: string;
  creadoPor: UsuarioRef;
  partidas: PartidaHonorario[];
  hitos: HitoPago[];
  sumaHitos: number;
  totales: TotalesCotizacion;
}

interface CotizacionBase {
  id: number;
  codigo: string;
  clienteId: number;
  objeto: string;
  tipoServicio: TipoServicio;
  rubro: RubroObra;
  ubicacion: string | null;
  plazoDias: number;
  validezDias: number;
  estado: EstadoCotizacion;
  fechaEnvio: string | null;
  fechaResultado: string | null;
  motivoPerdida: MotivoPerdida | null;
  detalleResultado: string | null;
  montoAdjudicado: number | null;
  responsableId: number;
  responsable: UsuarioRef;
  proyecto: { id: number; nombre: string } | null;
  venceEl: string | null;
  diasParaVencer: number | null;
  creadoEn: string;
  actualizadoEn: string;
}

export interface CotizacionFila extends CotizacionBase {
  cliente: Pick<Cliente, 'id' | 'nombre' | 'tipo'>;
  version: number | null;
  total: number;
}

export interface AdjuntoCotizacion {
  id: number;
  esTdr: boolean;
  nombreArchivo: string;
  tamano: number;
  tipoArchivo: string;
  creadoEn: string;
  usuario: UsuarioRef;
  descargaUrl: string;
}

export interface Cotizacion extends CotizacionBase {
  cliente: Pick<Cliente, 'id' | 'nombre' | 'tipo' | 'documento' | 'contacto'>;
  mensaje: { id: number; nombre: string; fecha: string } | null;
  oportunidad: { id: number; objeto: string; nomenclatura: string | null; fechaPresentacion: string | null } | null;
  adjuntos: AdjuntoCotizacion[];
  versiones: CotizacionVersion[];
  borrador: CotizacionVersion | null;
  vigente: CotizacionVersion | null;
  /** Categoría del RNP que piden las bases */
  categoriaExigida: CategoriaRnp | null;
  /** Por qué se envió aunque el RNP no alcanzaba */
  motivoRnp: string | null;
  rnp: VerificacionRnp;
}

// ---------- Oportunidades ----------

export type OrigenOportunidad = 'WEB' | 'CONVOCATORIA' | 'DIRECTO';
export type EstadoOportunidad = 'NUEVA' | 'EN_EVALUACION' | 'DESCARTADA' | 'COTIZADA';

export interface Oportunidad {
  id: number;
  origen: OrigenOportunidad;
  estado: EstadoOportunidad;
  clienteId: number | null;
  cliente: Pick<Cliente, 'id' | 'nombre' | 'tipo'> | null;
  /** Nombre, mientras no sea cliente */
  entidad: string | null;
  objeto: string;
  tipoProcedimiento: string | null;
  nomenclatura: string | null;
  valorReferencial: number | null;
  rubro: RubroObra | null;
  categoriaExigida: CategoriaRnp | null;
  fechaConsultas: string | null;
  fechaPresentacion: string | null;
  fechaBuenaPro: string | null;
  motivoDescarte: string | null;
  cotizacion: { id: number; codigo: string; estado: EstadoCotizacion } | null;
  /** null si la propuesta ya salió, se descartó o no tiene fecha */
  diasParaPresentar: number | null;
}
export interface OportunidadDetalle extends Oportunidad {
  /** null si aún no tiene especialidad */
  rnp: VerificacionRnp | null;
}

export interface ResumenComercial {
  anio: number;
  porEstado: Record<EstadoCotizacion, { cantidad: number; monto: number }>;
  cotizado: number;
  ganado: number;
  tasaExito: number | null;
  resueltas: number;
}

export interface ParametroNegocio {
  clave: string;
  valor: number;
  unidad: string;
  descripcion: string;
  fuente: string | null;
  confirmado: boolean;
  actualizadoEn: string;
}

export interface ResultadoBusqueda {
  proyectos: { id: number; nombre: string; archivadoEn: string | null; cliente: { nombre: string } }[];
  clientes: { id: number; nombre: string; documento: string | null }[];
  cotizaciones: { id: number; codigo: string; objeto: string; estado: EstadoCotizacion }[];
  oportunidades: { id: number; objeto: string; nomenclatura: string | null; estado: EstadoOportunidad }[];
}

// ---------- Capacidad para postular ----------

export type CategoriaRnp = 'A' | 'B' | 'C' | 'D';
export type EstadoRnp = 'SIN_INSCRIPCION' | 'SIN_FECHA' | 'VIGENTE' | 'POR_VENCER' | 'VENCIDA';

export interface VerificacionRnp {
  estado: EstadoRnp;
  dias: number | null;
  categoria: CategoriaRnp | null;
  vigenteHasta: string | null;
  categoriaExigida: CategoriaRnp | null;
  /** Con un problema, enviar exige un motivo */
  problema: 'SIN_INSCRIPCION' | 'VENCIDA' | 'CATEGORIA_MENOR' | null;
}

export interface InscripcionRnp {
  rubro: RubroObra;
  categoria: CategoriaRnp | null;
  vigenteHasta: string | null;
  estado: EstadoRnp;
  dias: number | null;
  experiencias: number;
  montoExperiencia: number;
}

export interface Experiencia {
  id: number;
  proyectoId: number | null;
  proyecto: { id: number; nombre: string } | null;
  cliente: string;
  objeto: string;
  rubro: RubroObra;
  especialidad: Especialidad | null;
  monto: number;
  fechaConformidad: string;
  tipoDocumento: string;
  nombreArchivo: string | null;
  tamano: number | null;
  descargaUrl: string | null;
}

/** Proyecto terminado que todavía no se registró como experiencia */
export interface CandidatoExperiencia {
  proyectoId: number;
  objeto: string;
  cliente: string;
  rubro: RubroObra;
  monto: number;
  fechaConformidad: string | null;
}

export interface DocumentoEmpresa {
  id: number;
  tipo: string;
  nombre: string;
  venceEl: string | null;
  nombreArchivo: string;
  tamano: number;
  actualizadoEn: string;
  dias: number | null;
  nivel: 'VENCIDO' | 'POR_VENCER' | 'AL_DIA' | null;
  descargaUrl: string;
}
