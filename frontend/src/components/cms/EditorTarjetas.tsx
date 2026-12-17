import { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from 'lucide-react';
import type { TarjetaCms } from '@/api/cms';
import { ElegirFoto } from '@/components/cms/Fotos';
import { Button, IconButton } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { useConfirm } from '@/components/ui/Modal';
import { ICONOS_WEB, tarjetaNueva } from '@/lib/cms';

export type ModoTarjetas = 'tarjetas' | 'galeria' | 'preguntas';

const TEXTOS_MODO: Record<ModoTarjetas, {
  elemento: string;
  vacio: string;
  sinTitulo: string;
  anadir: string;
  borrarTitulo: string;
  borrarBoton: string;
}> = {
  tarjetas: {
    elemento: 'Tarjeta',
    vacio: 'Todavía no hay tarjetas. Añade la primera abajo.',
    sinTitulo: 'Sin título',
    anadir: 'Añadir una tarjeta',
    borrarTitulo: 'Borrar esta tarjeta',
    borrarBoton: 'Borrar tarjeta',
  },
  galeria: {
    elemento: 'Foto',
    vacio: 'Todavía no hay fotos en la galería. Añade la primera abajo.',
    sinTitulo: 'Sin pie de foto',
    anadir: 'Añadir una foto',
    borrarTitulo: 'Borrar esta foto',
    borrarBoton: 'Borrar foto',
  },
  preguntas: {
    elemento: 'Pregunta',
    vacio: 'Todavía no hay preguntas. Añade la primera abajo.',
    sinTitulo: 'Sin pregunta',
    anadir: 'Añadir una pregunta',
    borrarTitulo: 'Borrar esta pregunta',
    borrarBoton: 'Borrar pregunta',
  },
};

const MAX_TARJETAS = 40;

/**
 * Editor reutilizable de listas de tarjetas (usado en listas de plantillas como «Tipos de proyecto»
 * y en los bloques Cuadrícula de tarjetas, Galería de fotos y Preguntas frecuentes).
 */
export function EditorTarjetas({
  tarjetas,
  onChange,
  modo = 'tarjetas',
  etiqueta,
  cambiado,
  onRestaurar,
}: {
  tarjetas: TarjetaCms[];
  onChange: (tarjetas: TarjetaCms[]) => void;
  modo?: ModoTarjetas;
  etiqueta?: string;
  cambiado?: boolean;
  onRestaurar?: () => void;
}) {
  const [abierta, setAbierta] = useState<string | null>(null);
  const { confirm, dialog } = useConfirm();
  const textos = TEXTOS_MODO[modo];

  const actualizar = (i: number, p: Partial<TarjetaCms>) =>
    onChange(tarjetas.map((t, j) => (j === i ? { ...t, ...p } : t)));

  const mover = (i: number, delta: number) => {
    const copia = [...tarjetas];
    [copia[i], copia[i + delta]] = [copia[i + delta], copia[i]];
    onChange(copia);
  };

  const anadir = () => {
    if (tarjetas.length >= MAX_TARJETAS) return;
    const nueva = tarjetaNueva();
    onChange([...tarjetas, nueva]);
    setAbierta(nueva.id);
  };

  const pedirBorrado = (i: number, t: TarjetaCms) => {
    confirm({
      title: textos.borrarTitulo,
      message: `Se quitará «${t.titulo || `${textos.elemento} ${i + 1}`}» de la lista.`,
      confirmText: textos.borrarBoton,
      onConfirm: () => {
        onChange(tarjetas.filter((_, j) => j !== i));
        if (abierta === t.id) setAbierta(null);
      },
    });
  };

  return (
    <div className="space-y-2.5">
      {etiqueta && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-slate-700">{etiqueta}</p>
          {cambiado && onRestaurar && (
            <button
              type="button"
              className="text-xs font-medium text-slate-500 hover:text-brand-700 hover:underline"
              onClick={onRestaurar}
            >
              Volver a las tarjetas originales
            </button>
          )}
        </div>
      )}

      {tarjetas.length === 0 && (
        <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
          {textos.vacio}
        </p>
      )}

      <div className="space-y-2">
        {tarjetas.map((t, i) => {
          const estaAbierta = abierta === t.id;
          return (
            <div key={t.id} className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50/70">
              <div className="flex items-center gap-1.5 px-3 py-2">
                <button
                  type="button"
                  onClick={() => setAbierta(estaAbierta ? null : t.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">
                    {t.titulo || <i className="font-normal text-slate-500">{textos.sinTitulo}</i>}
                  </span>
                  <ChevronDown className={`size-4 shrink-0 text-slate-400 transition-transform ${estaAbierta ? 'rotate-180' : ''}`} />
                </button>
                <div className="flex shrink-0">
                  <IconButton label={`Subir ${textos.elemento.toLowerCase()}`} disabled={i === 0} onClick={() => mover(i, -1)}>
                    <ArrowUp className="size-3.5" />
                  </IconButton>
                  <IconButton label={`Bajar ${textos.elemento.toLowerCase()}`} disabled={i === tarjetas.length - 1} onClick={() => mover(i, 1)}>
                    <ArrowDown className="size-3.5" />
                  </IconButton>
                  <IconButton label={`Borrar ${textos.elemento.toLowerCase()}`} className="hover:text-red-600" onClick={() => pedirBorrado(i, t)}>
                    <Trash2 className="size-3.5" />
                  </IconButton>
                </div>
              </div>

              {estaAbierta && (
                <div className="space-y-3 border-t border-slate-200 bg-white p-3">
                  {modo === 'galeria' && (
                    <>
                      <ElegirFoto label="Foto" value={t.medioId} onChange={(medioId) => actualizar(i, { medioId })} />
                      <Input
                        label="Pie de foto (opcional)"
                        maxLength={200}
                        value={t.titulo}
                        placeholder="Ej.: Avance de obra en Chiclayo"
                        onChange={(e) => actualizar(i, { titulo: e.target.value })}
                      />
                    </>
                  )}

                  {modo === 'preguntas' && (
                    <>
                      <Input
                        label="Pregunta"
                        maxLength={200}
                        value={t.titulo}
                        placeholder="Ej.: ¿Cuánto tiempo toma un expediente?"
                        onChange={(e) => actualizar(i, { titulo: e.target.value })}
                      />
                      <Textarea
                        label="Respuesta"
                        rows={3}
                        maxLength={3000}
                        value={t.texto}
                        onChange={(e) => actualizar(i, { texto: e.target.value })}
                      />
                    </>
                  )}

                  {modo === 'tarjetas' && (
                    <>
                      <Input
                        label="Título"
                        maxLength={200}
                        value={t.titulo}
                        onChange={(e) => actualizar(i, { titulo: e.target.value })}
                        hint="Lo que pongas *entre asteriscos* sale en color."
                      />
                      <Select
                        label="Ícono (opcional)"
                        value={t.icono}
                        onChange={(e) => actualizar(i, { icono: e.target.value })}
                      >
                        <option value="">Sin ícono</option>
                        {ICONOS_WEB.map((ic) => (
                          <option key={ic.valor} value={ic.valor}>{ic.nombre}</option>
                        ))}
                      </Select>
                      <Textarea
                        label="Texto (opcional)"
                        rows={2}
                        maxLength={3000}
                        value={t.texto}
                        onChange={(e) => actualizar(i, { texto: e.target.value })}
                      />
                      <Textarea
                        label="Viñetas (opcional, una por línea)"
                        rows={3}
                        value={t.items.join('\n')}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const lineas = raw === '' ? [] : raw.split('\n').slice(0, 20).map((s) => s.slice(0, 200));
                          actualizar(i, { items: lineas });
                        }}
                        onBlur={() => {
                          const limpias = t.items.map((x) => x.trim()).filter(Boolean);
                          if (limpias.length !== t.items.length || limpias.some((x, k) => x !== t.items[k])) {
                            actualizar(i, { items: limpias });
                          }
                        }}
                        hint="Escribe cada elemento en un renglón aparte (máximo 20)."
                      />
                      <ElegirFoto label="Foto (opcional)" value={t.medioId} onChange={(medioId) => actualizar(i, { medioId })} />
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Button size="sm" variant="secondary" className="w-full" icon={<Plus className="size-4" />} disabled={tarjetas.length >= MAX_TARJETAS} onClick={anadir}>
        {textos.anadir}
      </Button>
      {tarjetas.length >= MAX_TARJETAS && (
        <p className="text-xs text-slate-500">Llegaste al límite de {MAX_TARJETAS} elementos.</p>
      )}
      {dialog}
    </div>
  );
}
