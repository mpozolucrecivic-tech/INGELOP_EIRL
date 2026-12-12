import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { useConfirm } from '@/components/ui/Modal';

/** Pantalla con cambios sin guardar: pregunta antes de seguir. Solo puede haber una a la vez. */
let guardia: ((seguir: () => void) => void) | null = null;

/** Para la navegación hecha por código (buscador, campana, selector de panel): respeta el aviso de cambios sin guardar */
export const pedirSalida = (seguir: () => void) => (guardia ? guardia(seguir) : seguir());

/**
 * Aviso de cambios sin guardar en una pantalla completa (los formularios en Modal ya tienen el suyo).
 * Cubre los enlaces internos, la navegación por código y cerrar o recargar la pestaña.
 * Devuelve el diálogo, que hay que pintar, y `forzar` para salir sin preguntar (p. ej. tras guardar).
 */
export function useAvisoSalida(sinGuardar: boolean) {
  const navigate = useNavigate();
  const { confirm, dialog } = useConfirm();
  const navegar = useRef(navigate);
  navegar.current = navigate;

  useEffect(() => {
    if (!sinGuardar) return;
    const preguntar = (seguir: () => void) =>
      confirm({
        title: 'Descartar cambios',
        message: 'Hay cambios sin guardar. Si sales de esta pantalla, se perderán.',
        confirmText: 'Descartar cambios',
        onConfirm: () => {
          guardia = null;
          seguir();
        },
      });
    guardia = preguntar;
    const alCerrar = (e: BeforeUnloadEvent) => e.preventDefault();
    const alPulsar = (e: MouseEvent) => {
      if (!guardia || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const enlace = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!enlace || enlace.target === '_blank' || enlace.origin !== window.location.origin || enlace.hasAttribute('download')) return;
      if (enlace.pathname === window.location.pathname) return;
      e.preventDefault();
      e.stopPropagation();
      preguntar(() => navegar.current(`${enlace.pathname}${enlace.search}${enlace.hash}`));
    };
    window.addEventListener('beforeunload', alCerrar);
    document.addEventListener('click', alPulsar, true);
    return () => {
      if (guardia === preguntar) guardia = null;
      window.removeEventListener('beforeunload', alCerrar);
      document.removeEventListener('click', alPulsar, true);
    };
  }, [sinGuardar, confirm]);

  return dialog;
}
