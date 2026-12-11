import { useId, useRef } from 'react';
import { FileText, Paperclip, X } from 'lucide-react';
import { formatBytes } from '@/lib/format';
import { Button, IconButton } from './Button';

/** Un archivo dentro de un formulario: botón para elegirlo, nombre y tamaño del elegido, o el que ya está guardado */
export function CampoArchivo({ label, archivo, onChange, accept, guardado, error, hint }: { label: string; archivo: File | null; onChange: (f: File | null) => void; accept: string; guardado?: string | null; error?: string; hint?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const id = useId();
  const nombre = archivo?.name ?? guardado;
  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} className="mb-1.5 text-sm font-medium text-slate-700">
        {label}
      </p>
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="hidden"
        aria-label={label}
        onChange={(e) => {
          onChange(e.target.files?.[0] ?? null);
          e.target.value = ''; // permite volver a elegir el mismo archivo
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="secondary" icon={<Paperclip className="size-4" />} onClick={() => ref.current?.click()}>
          {nombre ? 'Reemplazar' : 'Elegir archivo'}
        </Button>
        {nombre && (
          <span className="flex min-w-0 items-center gap-1.5 text-sm text-slate-800">
            <FileText className="size-4 shrink-0 text-slate-500" aria-hidden />
            <span className="truncate">{nombre}</span>
            {archivo && <span className="cifra shrink-0 text-xs text-slate-600">{formatBytes(archivo.size)}</span>}
          </span>
        )}
        {archivo && (
          <IconButton label="Quitar el archivo elegido" onClick={() => onChange(null)}>
            <X className="size-4" />
          </IconButton>
        )}
      </div>
      {error ? (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1 text-xs text-slate-600">{hint}</p>
      )}
    </div>
  );
}
