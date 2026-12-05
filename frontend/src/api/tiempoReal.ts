import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { API_URL, tokenStorage } from './client';

/**
 * Actualización al instante: escucha los eventos del servidor (/eventos) y, cuando otra persona
 * cambia algo o llega un aviso, vuelve a pedir lo que se está mostrando. Se usa fetch (y no
 * EventSource) para poder enviar el token en la cabecera. Si se corta, se reconecta sola.
 */
export function useTiempoReal(activo: boolean) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!activo) return;
    const control = new AbortController();
    let espera = 1_000;
    let pendiente: number | undefined;
    // Varios cambios seguidos = un solo refresco
    const refrescar = () => {
      window.clearTimeout(pendiente);
      pendiente = window.setTimeout(() => void queryClient.invalidateQueries(), 300);
    };

    const escuchar = async () => {
      while (!control.signal.aborted) {
        try {
          const token = tokenStorage.get();
          const res = await fetch(`${API_URL}/eventos`, { headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: control.signal });
          if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
          espera = 1_000;
          refrescar(); // al (re)conectar, ponerse al día con lo que pasó mientras tanto
          const lector = res.body.pipeThrough(new TextDecoderStream()).getReader();
          let resto = '';
          for (;;) {
            const { value, done } = await lector.read();
            if (done) break;
            resto += value;
            const bloques = resto.split('\n\n');
            resto = bloques.pop() ?? '';
            if (bloques.some((b) => b.split('\n').some((l) => l.startsWith('data:')))) refrescar();
          }
        } catch {
          if (control.signal.aborted) return;
        }
        await new Promise((r) => setTimeout(r, espera));
        espera = Math.min(espera * 2, 30_000);
      }
    };
    void escuchar();
    return () => { control.abort(); window.clearTimeout(pendiente); };
  }, [activo, queryClient]);
}
