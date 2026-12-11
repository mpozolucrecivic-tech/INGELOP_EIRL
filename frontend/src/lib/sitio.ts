import { useSyncExternalStore } from 'react';

/**
 * Web de «Mis webs» que se está editando en el panel «Página web». Se guarda en este navegador
 * y viaja en cada petición como cabecera X-Sitio (ver api/client.ts). null = la web principal.
 */
const CLAVE = 'ingelop.sitio';

function leer(): number | null {
  try {
    const v = Number(localStorage.getItem(CLAVE));
    return Number.isInteger(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

let actual = leer();
const oyentes = new Set<() => void>();

export const sitioElegido = {
  get: () => actual,
  set(id: number | null) {
    if (id === actual) return;
    actual = id;
    try {
      if (id === null) localStorage.removeItem(CLAVE);
      else localStorage.setItem(CLAVE, String(id));
    } catch {
      /* almacenamiento no disponible: dura hasta recargar */
    }
    oyentes.forEach((fn) => fn());
  },
  subscribe(fn: () => void) {
    oyentes.add(fn);
    return () => oyentes.delete(fn);
  },
};

export const useSitioElegido = () => useSyncExternalStore(sitioElegido.subscribe, sitioElegido.get);
