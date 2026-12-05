import { useEffect, useRef, useState } from 'react';
import type { DisenoWeb, PaletaWeb } from '@/api/cms';
import { urlMuestra } from '@/lib/cms';

const ANCHO = 1280;

/**
 * Miniatura REAL de la web con una plantilla: la página de inicio dibujada a 1280 px y reducida.
 * No se puede hacer clic dentro (es solo para mirar).
 */
export function MuestraTema({ tema, paleta, alto = 200, pagina, interactiva = false }: {
  tema: DisenoWeb; paleta: PaletaWeb; alto?: number; pagina?: string; interactiva?: boolean;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const [ancho, setAncho] = useState(0);
  const [lista, setLista] = useState(false);
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const obs = new ResizeObserver(([e]) => setAncho(e.contentRect.width));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  const escala = ancho ? ancho / ANCHO : 0.25;
  return (
    <div ref={caja} className="relative overflow-hidden bg-slate-100" style={{ height: alto }}>
      {!lista && <div className="absolute inset-0 animate-pulse bg-slate-200" />}
      {ancho > 0 && (
        <iframe
          src={urlMuestra(tema, paleta, pagina)}
          title={`Muestra de la plantilla ${tema}`}
          loading="lazy"
          tabIndex={interactiva ? 0 : -1}
          onLoad={() => setLista(true)}
          className={`absolute left-0 top-0 origin-top-left border-0 bg-white ${interactiva ? '' : 'pointer-events-none'}`}
          style={{ width: ANCHO, height: alto / escala, transform: `scale(${escala})` }}
        />
      )}
    </div>
  );
}
