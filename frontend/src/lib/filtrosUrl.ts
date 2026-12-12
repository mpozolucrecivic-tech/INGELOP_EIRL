import { useCallback } from 'react';
import { useSearchParams } from 'react-router';

/**
 * Filtros de una lista guardados en la URL (?estado=EN_EJECUCION&q=colegio): siguen ahí al volver
 * con «Atrás» y la vista filtrada se puede compartir con un enlace. Se escriben con replace para no
 * llenar el historial, y un filtro vacío ('') se quita de la URL.
 */
export function useFiltrosUrl<K extends string>(nombres: readonly K[]) {
  const [params, setParams] = useSearchParams();
  const filtros = Object.fromEntries(nombres.map((n) => [n, params.get(n) ?? ''])) as Record<K, string>;

  const cambiar = useCallback(
    (cambio: Partial<Record<K, string>>) =>
      setParams(
        (actual) => {
          const nuevos = new URLSearchParams(actual);
          for (const [nombre, valor] of Object.entries(cambio) as [K, string | undefined][]) {
            if (valor) nuevos.set(nombre, valor);
            else nuevos.delete(nombre);
          }
          return nuevos;
        },
        { replace: true },
      ),
    [setParams],
  );

  return [filtros, cambiar] as const;
}

/** El valor de la URL si es una de las opciones; si no (enlace antiguo o editado a mano), '' */
export const enLista = <T extends string>(valor: string, opciones: readonly T[]): T | '' =>
  (opciones as readonly string[]).includes(valor) ? (valor as T) : '';
