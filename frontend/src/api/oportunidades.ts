import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from './client';
import { useApiMutation } from './mutation';
import type { CategoriaRnp, Cotizacion, EstadoOportunidad, Oportunidad, OportunidadDetalle, OrigenOportunidad, RubroObra, TipoCliente, TipoServicio } from '@/types/api';

const RAIZ = ['oportunidades'] as const;
const INVALIDAR = [[...RAIZ], ['vencimientos']];

export interface OportunidadInput {
  origen: OrigenOportunidad;
  clienteId: number | null;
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
}

export const useOportunidades = (filtros: { estado?: EstadoOportunidad | 'ABIERTAS'; q?: string } = {}) =>
  useQuery({
    queryKey: [...RAIZ, 'lista', filtros],
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) => (await api.get<Oportunidad[]>('/oportunidades', { params: filtros, signal })).data,
  });

export const useOportunidad = (id: number) =>
  useQuery({
    queryKey: [...RAIZ, 'detalle', id],
    queryFn: async () => (await api.get<OportunidadDetalle>(`/oportunidades/${id}`)).data,
    enabled: Number.isInteger(id) && id > 0,
  });

export const useGuardarOportunidad = (id?: number) =>
  useApiMutation({
    fn: async (data: OportunidadInput) => (id ? await api.put<OportunidadDetalle>(`/oportunidades/${id}`, data) : await api.post<OportunidadDetalle>('/oportunidades', data)).data,
    invalidate: INVALIDAR,
    exito: id ? 'Oportunidad guardada' : 'Oportunidad registrada',
  });

export const useEstadoOportunidad = (id: number) =>
  useApiMutation({
    fn: async (data: { estado: 'EN_EVALUACION' } | { estado: 'DESCARTADA'; motivoDescarte: string }) => (await api.post<OportunidadDetalle>(`/oportunidades/${id}/estado`, data)).data,
    invalidate: INVALIDAR,
    exito: (o) => (o.estado === 'DESCARTADA' ? 'Oportunidad descartada' : 'Oportunidad en evaluación'),
  });

export const useCotizarOportunidad = (id: number) =>
  useApiMutation({
    fn: async (data: { tipoServicio: TipoServicio; rubro?: RubroObra; tipoCliente?: TipoCliente }) => (await api.post<Cotizacion>(`/oportunidades/${id}/cotizacion`, data)).data,
    invalidate: [...INVALIDAR, ['cotizaciones'], ['clientes']],
    exito: (c) => `Cotización ${c.codigo} creada con los datos de la oportunidad`,
  });

export const useEliminarOportunidad = () =>
  useApiMutation({
    fn: async (id: number) => {
      await api.delete(`/oportunidades/${id}`);
    },
    // Sin el detalle: la ficha sigue abierta hasta volver a la lista y pediría algo que ya no existe
    invalidate: [[...RAIZ, 'lista'], ['vencimientos']],
    exito: 'Oportunidad eliminada',
  });
