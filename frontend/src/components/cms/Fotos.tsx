import { useEffect, useRef, useState } from 'react';
import { ImageOff, ImagePlus, Upload, X } from 'lucide-react';
import { api } from '@/api/client';
import { useMediosCms, useSubirMedioCms, type MedioCms } from '@/api/cms';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Display';

/** Miniatura de una foto de la biblioteca (se pide con la sesión: no es pública) */
export function Miniatura({ medio, className = 'h-32' }: { medio: MedioCms; className?: string }) {
  const [src, setSrc] = useState('');
  const [fallo, setFallo] = useState(false);
  useEffect(() => {
    let activo = true;
    let url = '';
    api.get<Blob>(`/cms/medios/${medio.id}/miniatura`, { responseType: 'blob' }).then((r) => {
      if (!activo) return;
      url = URL.createObjectURL(r.data);
      setSrc(url);
    }).catch(() => { if (activo) setFallo(true); });
    return () => { activo = false; if (url) URL.revokeObjectURL(url); };
  }, [medio.id]);
  if (src) return <img src={src} alt={medio.textoAlternativo} className={`${className} w-full rounded-lg bg-slate-100 object-cover`} />;
  return (
    <div className={`${className} flex w-full items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-500`}>
      {fallo ? <ImageOff className="size-5" /> : 'Cargando…'}
    </div>
  );
}

/** Zona para subir fotos: se arrastran o se eligen con un clic. Devuelve las fotos subidas. */
export function SubirFotos({ onSubidas, compacto = false }: { onSubidas?: (m: MedioCms[]) => void; compacto?: boolean }) {
  const subir = useSubirMedioCms();
  const input = useRef<HTMLInputElement>(null);
  const [encima, setEncima] = useState(false);
  const enviar = async (lista: FileList | null) => {
    const archivos = [...(lista ?? [])].filter((f) => /\.(jpe?g|png|webp)$/i.test(f.name));
    const subidas: MedioCms[] = [];
    for (const archivo of archivos) {
      try { subidas.push(await subir.mutateAsync(archivo)); } catch { /* el aviso de error ya se mostró */ }
    }
    if (subidas.length) onSubidas?.(subidas);
  };
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setEncima(true); }}
      onDragLeave={() => setEncima(false)}
      onDrop={(e) => { e.preventDefault(); setEncima(false); void enviar(e.dataTransfer.files); }}
      className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed text-center transition-colors ${
        encima ? 'border-brand-500 bg-brand-50' : 'border-slate-300 bg-slate-50'
      } ${compacto ? 'gap-2 p-4' : 'gap-3 p-8'}`}
    >
      {subir.isPending ? (
        <Spinner label="Subiendo foto…" />
      ) : (
        <>
          <Upload className={compacto ? 'size-6 text-slate-400' : 'size-9 text-slate-400'} />
          <p className="text-sm text-slate-700">
            <b>Arrastra tus fotos aquí</b> o
          </p>
          <Button size={compacto ? 'sm' : 'md'} variant="secondary" icon={<ImagePlus className="size-4" />} onClick={() => input.current?.click()}>
            Elegir fotos de tu computadora
          </Button>
          <p className="text-xs text-slate-500">Fotos JPG, PNG o WEBP de hasta 5 MB.</p>
        </>
      )}
      <input ref={input} type="file" multiple accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={(e) => { void enviar(e.target.files); e.target.value = ''; }} />
    </div>
  );
}

/** Campo para elegir una foto: muestra la elegida y abre la galería para cambiarla */
export function ElegirFoto({ label, ayuda, value, onChange, porDefecto }: {
  label: string; ayuda?: string; value: number | null; onChange: (id: number | null) => void;
  /** Foto que se usa si no se elige otra (p. ej. la portada original de la plantilla) */
  porDefecto?: string;
}) {
  const medios = useMediosCms();
  const [abierto, setAbierto] = useState(false);
  const elegida = medios.data?.find((m) => m.id === value);
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-slate-700">{label}</p>
      {ayuda && <p className="mb-2 text-xs text-slate-500">{ayuda}</p>}
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setAbierto(true)} className="w-36 shrink-0 overflow-hidden rounded-lg ring-1 ring-slate-200 hover:ring-brand-500">
          {elegida ? (
            <Miniatura medio={elegida} className="h-24" />
          ) : porDefecto ? (
            <img src={porDefecto} alt="" className="h-24 w-full bg-slate-100 object-cover" />
          ) : (
            <div className="flex h-24 flex-col items-center justify-center gap-1 bg-slate-50 text-xs text-slate-500">
              <ImagePlus className="size-5" />
              Sin foto
            </div>
          )}
        </button>
        <div className="flex flex-col gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => setAbierto(true)}>{elegida || porDefecto ? 'Cambiar foto' : 'Poner una foto'}</Button>
          {elegida && <Button size="sm" variant="ghost" icon={<X className="size-4" />} onClick={() => onChange(null)}>{porDefecto ? 'Volver a la foto original' : 'Quitar foto'}</Button>}
        </div>
      </div>
      <Modal open={abierto} onClose={() => setAbierto(false)} title="Elige una foto" description="Haz clic en la foto que quieres usar. También puedes subir una nueva." size="lg">
        <div className="space-y-4">
          <SubirFotos compacto onSubidas={(m) => { onChange(m[0].id); setAbierto(false); }} />
          {medios.isLoading ? (
            <Spinner />
          ) : !medios.data?.length ? (
            <p className="text-sm text-slate-500">Todavía no hay fotos. Sube la primera aquí arriba.</p>
          ) : (
            <div className="grid max-h-96 grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3">
              {medios.data.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => { onChange(m.id); setAbierto(false); }}
                  className={`rounded-lg p-1 text-left ring-2 transition ${m.id === value ? 'ring-brand-600' : 'ring-transparent hover:ring-slate-300'}`}
                >
                  <Miniatura medio={m} className="h-28" />
                  <p className="mt-1 truncate text-xs text-slate-600">{m.textoAlternativo || m.nombre}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
