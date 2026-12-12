import { useQuery } from '@tanstack/react-query';
import { api } from './client';
import { useApiMutation } from './mutation';
import type { ParametroNegocio } from '@/types/api';

export const useParametros = () =>
  useQuery({
    queryKey: ['parametros'],
    staleTime: 5 * 60_000,
    queryFn: async () => (await api.get<ParametroNegocio[]>('/parametros')).data,
  });

/** Un parámetro por su clave (undefined mientras carga) */
export const useParametro = (clave: string) => useParametros().data?.find((p) => p.clave === clave);

export const useActualizarParametro = () =>
  useApiMutation({
    fn: async ({ clave, ...data }: { clave: string; valor?: number; confirmado?: boolean; fuente?: string | null }) =>
      (await api.put<ParametroNegocio>(`/parametros/${clave}`, data)).data,
    // Los días de aviso y los porcentajes cambian lo que calculan otras pantallas
    invalidate: [['parametros'], ['cobros'], ['contrato'], ['vencimientos'], ['dashboard'], ['proyectos']],
    exito: 'Parámetro guardado',
  });
