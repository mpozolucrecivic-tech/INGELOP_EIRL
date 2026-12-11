import { useEffect, useRef, type RefObject } from 'react';

const ENFOCABLES = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])';

/** Capas abiertas (modales, menú móvil); la última es la de arriba y es la única que atiende el teclado */
const pila: object[] = [];
/** overflow del body antes de abrir la primera capa: se restaura al cerrar la última, en cualquier orden */
let overflowPrevio = '';

/**
 * Comportamiento común de una capa que tapa la página (Modal y menú móvil): Escape la cierra, el foco
 * no sale de ella con Tab, el fondo no se desplaza y, al cerrarla, el foco vuelve a donde estaba.
 * Con capas anidadas (un aviso sobre un formulario) solo responde la de arriba.
 * `foco`: selector del elemento que recibe el foco al abrir (si no hay ninguno, el propio panel).
 */
export function useCapaModal(abierta: boolean, panelRef: RefObject<HTMLElement | null>, alCerrar: () => void, foco: string) {
  // alCerrar suele ser una función nueva en cada render: se guarda en una ref para que el efecto
  // de apertura NO se repita al escribir (si no, el foco saltaba al primer campo con cada letra)
  const alCerrarRef = useRef(alCerrar);
  alCerrarRef.current = alCerrar;

  useEffect(() => {
    if (!abierta) return;
    const capa = {};
    pila.push(capa);
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKey = (e: KeyboardEvent) => {
      if (pila.at(-1) !== capa) return;
      if (e.key === 'Escape') {
        alCerrarRef.current();
        return;
      }
      const panel = panelRef.current;
      if (e.key !== 'Tab' || !panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(ENFOCABLES)).filter((element) => !element.hasAttribute('hidden'));
      if (!focusable.length) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      // Foco en el propio panel (clic en un hueco) o fuera de él: Tab entra por el principio o por el final
      if (!focusable.includes(document.activeElement as HTMLElement)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    if (pila.length === 1) {
      overflowPrevio = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    const cuadro = requestAnimationFrame(() => {
      const panel = panelRef.current;
      (panel?.querySelector<HTMLElement>(foco) ?? panel)?.focus();
    });
    return () => {
      cancelAnimationFrame(cuadro);
      document.removeEventListener('keydown', onKey);
      const eraLaDeArriba = pila.at(-1) === capa;
      const indice = pila.indexOf(capa);
      if (indice !== -1) pila.splice(indice, 1);
      if (!pila.length) document.body.style.overflow = overflowPrevio;
      // Si se cierra una capa de abajo (la de arriba sigue abierta), no se le quita el foco a la de arriba
      if (eraLaDeArriba && previousFocus && document.contains(previousFocus)) previousFocus.focus();
    };
  }, [abierta, panelRef, foco]);
}
