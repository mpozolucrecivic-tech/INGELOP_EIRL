import { useQuery } from '@tanstack/react-query';
import { api } from './client';
import type { RangoVencimiento, RespuestaVencimientos, TipoVencimiento } from '@/types/api';

export const useVencimientos = (filtros: { rango: RangoVencimiento; tipo?: TipoVencimiento; proyectoId?: number }) =>
  useQuery({
    queryKey: ['vencimientos', filtros],
    placeholderData: (anterior) => anterior, // al cambiar de filtro se sigue viendo la lista anterior
    queryFn: async () => (await api.get<RespuestaVencimientos>('/vencimientos', { params: filtros })).data,
  });
