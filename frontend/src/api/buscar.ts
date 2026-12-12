import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from './client';
import type { ResultadoBusqueda } from '@/types/api';

/** Búsqueda global (⌘K): la API solo devuelve lo que cada persona puede abrir */
export const useBuscar = (q: string) =>
  useQuery({
    queryKey: ['buscar', q],
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) => (await api.get<ResultadoBusqueda>('/buscar', { params: { q }, signal })).data,
    enabled: q.length >= 2,
  });
