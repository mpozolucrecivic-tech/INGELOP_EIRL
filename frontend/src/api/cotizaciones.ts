import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from './client';
import { useApiMutation } from './mutation';
import type { CategoriaRnp,
  Cotizacion,
  CotizacionFila,
  Especialidad,
  EstadoCotizacion,
  MotivoPerdida,
  ResumenComercial,
  RubroObra,
  TipoCobro,
  TipoPartida,
  TipoServicio,
  TotalesCotizacion,
} from '@/types/api';

// Todo cuelga de ['cotizaciones']: la lista, el detalle y el embudo se refrescan juntos
const RAIZ = ['cotizaciones'] as const;
// El estado de la oportunidad y su aviso de presentación dependen de su cotización
const INVALIDAR = [[...RAIZ], ['oportunidades'], ['vencimientos']];

export interface CotizacionInput {
  clienteId: number;
  objeto: string;
  tipoServicio: TipoServicio;
  rubro: RubroObra;
  ubicacion: string | null;
  plazoDias: number;
  validezDias?: number;
  responsableId?: number;
  categoriaExigida?: CategoriaRnp | null;
}

export interface VersionInput {
  gastosGeneralesPct: number;
  utilidadPct: number;
  igvPct: number;
  nota: string | null;
  partidas: {
    tipo: TipoPartida;
    descripcion: string;
    especialidad: Especialidad | null;
    esEntregable: boolean;
    diasDesdeInicio: number | null;
    cantidad: number;
    unidad: string;
    precioUnitario: number;
  }[];
  hitos: { concepto: string; tipo: TipoCobro; porcentaje: number; partidaIndice: number | null }[];
}

export type ResultadoInput =
  | { estado: 'EN_EVALUACION' }
  | { estado: 'GANADA'; fechaResultado?: string; detalleResultado?: string | null; montoAdjudicado?: number | null }
  | { estado: 'PERDIDA'; fechaResultado?: string; detalleResultado?: string | null; motivoPerdida: MotivoPerdida }
  | { estado: 'DESIERTA'; fechaResultado?: string; detalleResultado?: string | null };

export interface ConvertirInput {
  fechaInicio: string;
  responsableId: number;
  numeroContrato: string | null;
  fechaContrato: string | null;
  usarMontoAdjudicado: boolean;
}

export interface CalculoVersion {
  parciales: number[];
  totales: TotalesCotizacion;
  montosHitos: number[];
  sumaHitos: number;
}

export const useCotizaciones = (filtros: { estado?: EstadoCotizacion | 'ABIERTAS'; q?: string; clienteId?: number } = {}) =>
  useQuery({
    queryKey: [...RAIZ, 'lista', filtros],
    placeholderData: keepPreviousData,
    queryFn: async () => (await api.get<CotizacionFila[]>('/cotizaciones', { params: filtros })).data,
  });

export const useCotizacion = (id: number) =>
  useQuery({
    queryKey: [...RAIZ, 'detalle', id],
    queryFn: async () => (await api.get<Cotizacion>(`/cotizaciones/${id}`)).data,
    enabled: Number.isInteger(id) && id > 0,
  });

export const useResumenComercial = (enabled = true) =>
  useQuery({
    queryKey: [...RAIZ, 'resumen'],
    queryFn: async () => (await api.get<ResumenComercial>('/cotizaciones/resumen')).data,
    enabled,
  });

/** Totales, parciales y montos de los hitos calculados por la API mientras se edita (no guarda nada) */
export const useCalculoVersion = (datos: Pick<VersionInput, 'gastosGeneralesPct' | 'utilidadPct' | 'igvPct'> & { partidas: { cantidad: number; precioUnitario: number }[]; hitos: { porcentaje: number }[] }, enabled: boolean) =>
  useQuery({
    queryKey: ['cotizacion-calculo', datos],
    placeholderData: keepPreviousData,
    staleTime: Infinity,
    gcTime: 60_000,
    queryFn: async ({ signal }) => (await api.post<CalculoVersion>('/cotizaciones/calcular', datos, { signal })).data,
    enabled,
  });

export const useCrearCotizacion = () =>
  useApiMutation({
    fn: async (data: CotizacionInput) => (await api.post<Cotizacion>('/cotizaciones', data)).data,
    invalidate: INVALIDAR,
    exito: (c) => `Cotización ${c.codigo} creada`,
  });

export const useCotizarMensaje = () =>
  useApiMutation({
    fn: async (mensajeId: number) => (await api.post<Cotizacion>(`/mensajes/${mensajeId}/cotizacion`)).data,
    invalidate: [...INVALIDAR, ['mensajes'], ['clientes']],
    exito: (c) => `Cotización ${c.codigo} creada con los datos del mensaje`,
  });

export const useActualizarCotizacion = (id: number) =>
  useApiMutation({
    fn: async (data: Partial<CotizacionInput>) => (await api.put<Cotizacion>(`/cotizaciones/${id}`, data)).data,
    invalidate: INVALIDAR,
    exito: 'Datos de la cotización guardados',
  });

export const useGuardarBorrador = (id: number) =>
  useApiMutation({
    fn: async (data: VersionInput) => (await api.put<Cotizacion>(`/cotizaciones/${id}/borrador`, data)).data,
    invalidate: INVALIDAR,
  });

export const useNuevaVersion = (id: number) =>
  useApiMutation({
    fn: async () => (await api.post<Cotizacion>(`/cotizaciones/${id}/versiones`)).data,
    invalidate: INVALIDAR,
    exito: (c) => `Versión ${c.borrador?.numero ?? ''} lista para editar`,
  });

export const useEnviarCotizacion = (id: number) =>
  useApiMutation({
    fn: async (motivoRnp?: string) => (await api.post<Cotizacion>(`/cotizaciones/${id}/enviar`, { motivoRnp })).data,
    invalidate: INVALIDAR,
    exito: 'Cotización marcada como enviada: la versión queda congelada',
  });

export const useResultadoCotizacion = (id: number) =>
  useApiMutation({
    fn: async (data: ResultadoInput) => (await api.post<Cotizacion>(`/cotizaciones/${id}/estado`, data)).data,
    invalidate: INVALIDAR,
    exito: 'Resultado registrado',
  });

export const useConvertirCotizacion = (id: number) =>
  useApiMutation({
    fn: async (data: ConvertirInput) => (await api.post<{ id: number; nombre: string; entregables: number; cobros: number }>(`/cotizaciones/${id}/convertir`, data)).data,
    invalidate: [...INVALIDAR, ['proyectos'], ['dashboard'], ['cobros']],
    exito: (p) => `Proyecto creado con ${p.entregables} ${p.entregables === 1 ? 'entregable' : 'entregables'} y ${p.cobros} ${p.cobros === 1 ? 'cobro' : 'cobros'}`,
  });

export const useEliminarCotizacion = () =>
  useApiMutation({
    fn: async (id: number) => {
      await api.delete(`/cotizaciones/${id}`);
    },
    invalidate: [...INVALIDAR, ['mensajes']],
    exito: 'Cotización eliminada',
  });

export const useSubirAdjuntoCotizacion = (id: number) =>
  useApiMutation({
    fn: async ({ archivo, esTdr }: { archivo: File; esTdr: boolean }) => {
      const form = new FormData();
      form.append('archivo', archivo);
      form.append('esTdr', String(esTdr));
      return (await api.post(`/cotizaciones/${id}/adjuntos`, form)).data;
    },
    invalidate: INVALIDAR,
    exito: 'Archivo adjuntado',
  });

export const useEliminarAdjuntoCotizacion = () =>
  useApiMutation({
    fn: async (adjuntoId: number) => {
      await api.delete(`/adjuntos-cotizacion/${adjuntoId}`);
    },
    invalidate: INVALIDAR,
    exito: 'Archivo quitado',
  });
