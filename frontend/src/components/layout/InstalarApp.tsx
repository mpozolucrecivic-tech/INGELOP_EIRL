import { useEffect, useState } from 'react';
import { Download, Share, SquarePlus } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

/** Evento del navegador para instalar la app (Chrome, Edge, Android) */
interface EventoInstalar extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const yaInstalada = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const esIPhone = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

/**
 * Botón «Instalar la app»: en Android y en computadoras abre el instalador del navegador;
 * en iPhone/iPad (Safari no tiene ese instalador) muestra cómo agregarla al inicio.
 * No aparece si la intranet ya se abrió como app.
 */
export function InstalarApp() {
  const [evento, setEvento] = useState<EventoInstalar | null>(null);
  const [instalada, setInstalada] = useState(yaInstalada);
  const [pasosIPhone, setPasosIPhone] = useState(false);

  useEffect(() => {
    const guardar = (e: Event) => { e.preventDefault(); setEvento(e as EventoInstalar); };
    const listo = () => { setInstalada(true); setEvento(null); };
    window.addEventListener('beforeinstallprompt', guardar);
    window.addEventListener('appinstalled', listo);
    return () => { window.removeEventListener('beforeinstallprompt', guardar); window.removeEventListener('appinstalled', listo); };
  }, []);

  if (instalada || (!evento && !esIPhone())) return null;

  const instalar = async () => {
    if (!evento) { setPasosIPhone(true); return; }
    await evento.prompt();
    if ((await evento.userChoice).outcome === 'accepted') setInstalada(true);
    setEvento(null);
  };

  return (
    <>
      <button
        type="button"
        onClick={instalar}
        className="mb-3 flex w-full items-center gap-3 rounded-lg border border-brand-700/60 bg-brand-900/30 px-3 py-2.5 text-left text-sm font-semibold text-brand-200 transition hover:bg-brand-900/60 hover:text-white"
      >
        <Download className="size-4 shrink-0" />
        <span>
          Instalar la app
          <span className="block text-xs font-normal text-slate-400">Ícono en tu celular o escritorio</span>
        </span>
      </button>
      <Modal open={pasosIPhone} onClose={() => setPasosIPhone(false)} title="Instalar en iPhone o iPad" size="sm"
        footer={<Button onClick={() => setPasosIPhone(false)}>Entendido</Button>}>
        <ol className="space-y-3 text-sm text-slate-700">
          <li className="flex items-center gap-3"><span className="flex size-7 items-center justify-center rounded-full bg-slate-100 font-bold">1</span>Abre la intranet en <b>Safari</b>.</li>
          <li className="flex items-center gap-3"><span className="flex size-7 items-center justify-center rounded-full bg-slate-100 font-bold">2</span>Toca <Share className="size-4" /> <b>Compartir</b> (abajo o arriba).</li>
          <li className="flex items-center gap-3"><span className="flex size-7 items-center justify-center rounded-full bg-slate-100 font-bold">3</span>Elige <SquarePlus className="size-4" /> <b>Agregar a inicio</b>.</li>
        </ol>
        <p className="mt-4 text-xs text-slate-500">Aparecerá el ícono de INGELOP en tu pantalla de inicio y se abrirá como una app.</p>
      </Modal>
    </>
  );
}
