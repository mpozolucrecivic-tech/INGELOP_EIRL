import { useCallback, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import { useApiMutation } from './mutation';
import { sitioElegido, useSitioElegido } from '@/lib/sitio';
import { WEB_URL } from '@/lib/cms';

/** Una web de «Mis webs» */
export interface Sitio {
  id: number;
  /** Identificador: es la variable SITIO de esa copia de la web PHP. No cambia. */
  slug: string;
  nombre: string;
  /** Dirección propia (https://obras.ingelop.pe) o null si todavía no tiene */
  url: string | null;
  activo: boolean;
  /** La primera web (INGELOP): no se puede pausar */
  principal: boolean;
  /** Dirección donde se ve: la propia o, en la principal, la de siempre; '' si aún no tiene */
  urlPublica: string;
  resumen: { servicios: number; proyectos: number; publicados: number; mensajesNuevos: number };
  creadoEn: string;
}

export type SitioInput = { slug: string; nombre: string; url: string | null };

// Datos que pertenecen a una web: se vuelven a pedir al cambiar de web en el selector
const DATOS_POR_WEB = [['cms'], ['cms-historial'], ['servicios'], ['portafolio'], ['sitio']];

export const useSitios = (enabled = true) =>
  useQuery({ queryKey: ['sitios'], queryFn: async () => (await api.get<Sitio[]>('/sitios')).data, enabled, staleTime: 60_000 });

/**
 * Web que se está editando y la dirección donde se ve. Si la guardada ya no existe, vuelve a la principal.
 */
export function useSitioActual(enabled = true) {
  const elegido = useSitioElegido();
  const { data: sitios = [], isLoading } = useSitios(enabled);
  const principal = sitios.find((s) => s.principal);
  const sitio = sitios.find((s) => s.id === elegido) ?? principal;
  const cambiar = useCambiarSitio();
  useEffect(() => {
    if (elegido !== null && sitios.length && !sitios.some((s) => s.id === elegido)) cambiar(null);
  }, [elegido, sitios, cambiar]);
  // Sin dirección propia, la vista previa se abre en la web principal (lleva su propio contenido)
  const webUrl = sitio?.urlPublica || WEB_URL;
  return { sitio, sitios, principal, webUrl, isLoading, hayVarias: sitios.length > 1 };
}

/** Origen (esquema://host) de la web que se edita: el editor solo acepta mensajes de su vista en vivo */
export function useOrigenWeb() {
  return new URL(useSitioActual().webUrl).origin;
}

/** Cambia la web que se edita y vuelve a pedir lo que es de cada web */
export function useCambiarSitio() {
  const queryClient = useQueryClient();
  return useCallback(
    (id: number | null) => {
      sitioElegido.set(id);
      DATOS_POR_WEB.forEach((queryKey) => queryClient.resetQueries({ queryKey }));
    },
    [queryClient],
  );
}

export const useCrearSitio = () =>
  useApiMutation({
    fn: async (data: SitioInput) => (await api.post<Sitio>('/sitios', data)).data,
    invalidate: [['sitios']],
    exito: (s) => `Web «${s.nombre}» creada`,
  });

export const useEditarSitio = () =>
  useApiMutation({
    fn: async ({ id, ...data }: Partial<Omit<SitioInput, 'slug'>> & { id: number; activo?: boolean }) => (await api.put<Sitio>(`/sitios/${id}`, data)).data,
    invalidate: [['sitios']],
    exito: 'Cambios guardados',
  });
