import { useRef, type ChangeEvent } from 'react';
import { FileText, Loader2, Paperclip, Trash2 } from 'lucide-react';
import { useEliminarAdjuntoCotizacion, useSubirAdjuntoCotizacion } from '@/api/cotizaciones';
import { useDescarga } from '@/api/descarga';
import { Button, IconButton } from '@/components/ui/Button';
import { Badge, Card, CardHeader } from '@/components/ui/Display';
import { useConfirm } from '@/components/ui/Modal';
import { formatBytes, FORMATOS_DOCUMENTO } from '@/lib/format';
import { useCotizacionActual } from './CotizacionProvider';

/** Términos de referencia del cliente y anexos del procedimiento */
export function Adjuntos() {
  const { cotizacion } = useCotizacionActual();
  const subir = useSubirAdjuntoCotizacion(cotizacion.id);
  const quitar = useEliminarAdjuntoCotizacion();
  const { descargar, descargando } = useDescarga();
  const { confirm, dialog } = useConfirm();
  const tdrRef = useRef<HTMLInputElement>(null);
  const anexoRef = useRef<HTMLInputElement>(null);
  const elegir = (esTdr: boolean) => (e: ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (archivo) subir.mutate({ archivo, esTdr });
  };
  const hayTdr = cotizacion.adjuntos.some((a) => a.esTdr);

  return (
    <Card>
      <CardHeader title="Términos de referencia y anexos" />
      {cotizacion.adjuntos.length > 0 && (
        <ul className="divide-y divide-slate-200">
          {cotizacion.adjuntos.map((a) => (
            <li key={a.id} className="flex items-center gap-2 px-5 py-2">
              <button
                type="button"
                disabled={descargando(a.descargaUrl)}
                onClick={() => void descargar({ url: a.descargaUrl, modo: 'descargar', nombre: a.nombreArchivo })}
                className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                {descargando(a.descargaUrl) ? <Loader2 className="size-4 shrink-0 animate-spin text-slate-500" /> : <FileText className="size-4 shrink-0 text-slate-500" />}
                <span className="min-w-0">
                  <span className="block truncate font-medium text-slate-900 hover:underline">{a.nombreArchivo}</span>
                  <span className="cifra block text-xs text-slate-600">{formatBytes(a.tamano)}</span>
                </span>
              </button>
              {a.esTdr && <Badge>TDR</Badge>}
              <IconButton
                label={`Quitar ${a.nombreArchivo}`}
                onClick={() => confirm({ title: 'Quitar archivo', message: `¿Quitar «${a.nombreArchivo}» de la cotización?`, confirmText: 'Quitar', onConfirm: () => quitar.mutateAsync(a.id) })}
              >
                <Trash2 className="size-4" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2 px-5 py-4">
        <input ref={tdrRef} type="file" accept={FORMATOS_DOCUMENTO} className="hidden" onChange={elegir(true)} aria-label="Elegir términos de referencia" />
        <input ref={anexoRef} type="file" accept={FORMATOS_DOCUMENTO} className="hidden" onChange={elegir(false)} aria-label="Elegir anexo" />
        {!hayTdr && (
          <Button size="sm" variant="secondary" icon={<Paperclip className="size-4" />} loading={subir.isPending} onClick={() => tdrRef.current?.click()}>
            Adjuntar TDR
          </Button>
        )}
        <Button size="sm" variant="secondary" icon={<Paperclip className="size-4" />} loading={subir.isPending} onClick={() => anexoRef.current?.click()}>
          Adjuntar anexo
        </Button>
      </div>
      {dialog}
    </Card>
  );
}
