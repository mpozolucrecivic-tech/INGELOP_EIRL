import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowDown, ArrowUp, EyeOff, ImageOff, Images, Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
  useActualizarProyectoWeb,
  useCrearProyectoWeb,
  useOcultarProyectoWeb,
  usePortafolio,
  useServicios,
  useQuitarFotoProyectoWeb,
  useSubirFotoProyectoWeb,
} from '@/api/admin';
import { API_URL } from '@/api/client';
import { useExperiencias } from '@/api/empresa';
import { TextoAyuda } from '@/components/Common';
import { Button, IconButton } from '@/components/ui/Button';
import { Badge, Card, EmptyState, ErrorState, PageHeader, Spinner, Table, td, th } from '@/components/ui/Display';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { Modal, useConfirm } from '@/components/ui/Modal';
import { RUBRO_OBRA } from '@/lib/format';
import type { ProyectoWeb, RubroObra } from '@/types/api';
import { VolverWeb } from '@/components/cms/VolverWeb';

/** Mismos formatos y tamaño que valida la API (MAX_FOTO_MB) */
const FORMATOS_FOTO = '.jpg,.jpeg,.png,.webp';
const MAX_FOTO_MB = 5;

const fotoSrc = (p: ProyectoWeb) => (p.fotoUrl ? `${API_URL}${p.fotoUrl}` : null);

export default function PortafolioPage() {
  const { data: proyectos, isLoading, error, refetch } = usePortafolio();
  const [modal, setModal] = useState<{ proyecto?: ProyectoWeb } | null>(null);
  const actualizar = useActualizarProyectoWeb();
  const ocultar = useOcultarProyectoWeb();
  const [moviendo, setMoviendo] = useState(false);
  const { confirm, dialog } = useConfirm();

  // Intercambia el orden con el vecino (la web los muestra en este orden)
  const mover = async (i: number, delta: -1 | 1) => {
    if (!proyectos) return;
    const a = proyectos[i];
    const b = proyectos[i + delta];
    if (!b) return;
    setMoviendo(true);
    try {
      const ordenA = a.orden === b.orden ? b.orden + delta : b.orden;
      await actualizar.mutateAsync({ id: a.id, orden: Math.max(0, ordenA) });
      await actualizar.mutateAsync({ id: b.id, orden: a.orden });
    } finally {
      setMoviendo(false);
    }
  };

  return (
    <>
      <VolverWeb />
      <PageHeader
        title="Proyectos realizados"
        subtitle="Los trabajos que la web muestra en la página Proyectos, en este mismo orden."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setModal({})}>
            Nuevo proyecto realizado
          </Button>
        }
      />
      <TextoAyuda>
        Es el portafolio público: no tiene relación con los proyectos de trabajo de la intranet. Los proyectos visibles se muestran en la página
        Proyectos de la web, debajo de los tipos de proyecto.
      </TextoAyuda>

      <Card>
        {isLoading ? (
          <Spinner />
        ) : error ? (
          <div className="p-5">
            <ErrorState error={error} onRetry={refetch} />
          </div>
        ) : !proyectos?.length ? (
          <EmptyState icon={<Images className="size-6" />} title="Aún no hay proyectos realizados" description="Agrega los trabajos terminados que la empresa quiera mostrar en la web." />
        ) : (
          <Table>
            <thead>
              <tr>
                <th className={`${th} w-20 text-center`}>Orden</th>
                <th className={th}>Foto</th>
                <th className={th}>Proyecto</th>
                <th className={th}>Estado</th>
                <th className={th} />
              </tr>
            </thead>
            <tbody>
              {proyectos.map((p, i) => (
                <tr key={p.id} className={p.activo ? 'hover:bg-slate-50' : 'text-slate-500'}>
                  <td className={`${td} text-center`}>
                    <div className="flex items-center justify-center gap-0.5">
                      <IconButton label="Subir" onClick={() => mover(i, -1)} disabled={i === 0 || moviendo}>
                        <ArrowUp className="size-4" />
                      </IconButton>
                      <IconButton label="Bajar" onClick={() => mover(i, 1)} disabled={i === proyectos.length - 1 || moviendo}>
                        <ArrowDown className="size-4" />
                      </IconButton>
                    </div>
                  </td>
                  <td className={td}>
                    {fotoSrc(p) ? <img src={fotoSrc(p)!} alt="" className="h-12 w-20 rounded object-cover" /> : <span className="text-xs text-slate-500">Sin foto</span>}
                  </td>
                  <td className={td}>
                    <span className="font-medium text-slate-900">{p.titulo}</span>
                    <p className="text-xs text-slate-500">{[p.rubro && RUBRO_OBRA[p.rubro], p.servicio, p.cliente, p.ubicacion, p.anio].filter(Boolean).join(' · ') || '—'}</p>
                    {p.detalle && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                        {p.detalle
                          .split(/\r?\n/)
                          .map((l) => l.trim())
                          .filter(Boolean)
                          .slice(0, 4)
                          .join(' · ')}
                      </p>
                    )}
                  </td>
                  <td className={td}>{p.activo ? <Badge color="green">Visible</Badge> : <Badge color="red">Oculto</Badge>}</td>
                  <td className={td}>
                    <div className="flex justify-end">
                      <IconButton label="Editar proyecto realizado" onClick={() => setModal({ proyecto: p })}>
                        <Pencil className="size-4" />
                      </IconButton>
                      {p.activo ? (
                        <IconButton
                          label="Ocultar de la web"
                          className="hover:text-red-600"
                          onClick={() =>
                            confirm({
                              title: 'Ocultar proyecto realizado',
                              message: `"${p.titulo}" dejará de mostrarse en la web. No se borra: puedes volver a mostrarlo cuando quieras.`,
                              confirmText: 'Ocultar',
                              onConfirm: () => ocultar.mutateAsync(p.id),
                            })
                          }
                        >
                          <EyeOff className="size-4" />
                        </IconButton>
                      ) : (
                        <Button size="sm" variant="secondary" onClick={() => actualizar.mutate({ id: p.id, activo: true })}>
                          Mostrar
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <ProyectoWebModal state={modal} onClose={() => setModal(null)} />
      {dialog}
    </>
  );
}

const RUBROS = Object.keys(RUBRO_OBRA) as RubroObra[];
const anioActual = new Date().getFullYear();
const schema = z.object({
  titulo: z.string().trim().min(3, 'Mínimo 3 caracteres').max(200),
  cliente: z.string().trim().max(150),
  ubicacion: z.string().trim().max(120),
  servicio: z.string().trim().max(120),
  rubro: z.string(),
  detalle: z.string().trim().max(2000),
  experienciaId: z.string(),
  anio: z
    .string()
    .trim()
    .refine((v) => v === '' || (/^\d{4}$/.test(v) && +v >= 2000 && +v <= anioActual + 1), `Año entre 2000 y ${anioActual + 1}`),
});
type FormData = z.infer<typeof schema>;

function ProyectoWebModal({ state, onClose }: { state: { proyecto?: ProyectoWeb } | null; onClose: () => void }) {
  const proyecto = state?.proyecto;
  const crear = useCrearProyectoWeb();
  const actualizar = useActualizarProyectoWeb();
  const subirFoto = useSubirFotoProyectoWeb();
  const quitarFoto = useQuitarFotoProyectoWeb();
  const { data: servicios } = useServicios();
  const { data: acreditados } = useExperiencias({});
  const { data: publicados } = usePortafolio();
  const inputRef = useRef<HTMLInputElement>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { errors, dirtyFields },
  } = useForm<FormData>({ resolver: zodResolver(schema), mode: 'onTouched' });

  useEffect(() => {
    if (!state) return;
    reset({
      titulo: proyecto?.titulo ?? '',
      cliente: proyecto?.cliente ?? '',
      ubicacion: proyecto?.ubicacion ?? '',
      servicio: proyecto?.servicio ?? '',
      rubro: proyecto?.rubro ?? '',
      detalle: proyecto?.detalle ?? '',
      experienciaId: proyecto?.experienciaId ? String(proyecto.experienciaId) : '',
      anio: proyecto?.anio ? String(proyecto.anio) : '',
    });
    setArchivo(null);
  }, [state, proyecto, reset]);

  useEffect(() => {
    if (!archivo) return setPreview(null);
    const url = URL.createObjectURL(archivo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [archivo]);

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!/\.(jpe?g|png|webp)$/i.test(f.name)) return void toast.error('Formato no permitido. Use JPG, PNG o WEBP');
    if (f.size > MAX_FOTO_MB * 1024 * 1024) return void toast.error(`La foto supera el máximo de ${MAX_FOTO_MB} MB`);
    setArchivo(f);
  };

  // Un servicio acreditado solo puede estar una vez en la web
  const usadas = new Set(publicados?.filter((p) => p.id !== proyecto?.id).map((p) => p.experienciaId));
  const experiencias = acreditados?.experiencias.filter((x) => !usadas.has(x.id)) ?? [];

  // Al elegirlo se llenan los datos que estén vacíos; lo ya escrito no se toca
  const usarExperiencia = (id: string) => {
    const x = experiencias.find((e) => String(e.id) === id);
    if (!x) return;
    const datos = { titulo: x.objeto.slice(0, 200), cliente: x.cliente.slice(0, 150), rubro: x.rubro, anio: +x.fechaConformidad.slice(0, 4) >= 2000 ? x.fechaConformidad.slice(0, 4) : '' };
    for (const [campo, valor] of Object.entries(datos) as [keyof typeof datos, string][])
      if (valor && !getValues(campo)) setValue(campo, valor, { shouldDirty: true, shouldValidate: true });
  };
  const elegirExperiencia = register('experienciaId', { onChange: (e: ChangeEvent<HTMLSelectElement>) => usarExperiencia(e.target.value) });

  const onSubmit = async (data: FormData) => {
    const payload = {
      titulo: data.titulo,
      cliente: data.cliente || null,
      ubicacion: data.ubicacion || null,
      servicio: data.servicio || null,
      rubro: (data.rubro as RubroObra) || null,
      detalle: data.detalle || null,
      experienciaId: data.experienciaId ? Number(data.experienciaId) : null,
      anio: data.anio ? Number(data.anio) : null,
    };
    const guardado = proyecto ? await actualizar.mutateAsync({ id: proyecto.id, ...payload }) : await crear.mutateAsync(payload);
    if (archivo) await subirFoto.mutateAsync({ id: guardado.id, archivo });
    onClose();
  };

  const fotoActual = proyecto ? fotoSrc(proyecto) : null;

  return (
    <Modal
      open={!!state}
      onClose={onClose}
      size="lg"
      cambiosSinGuardar={Object.keys(dirtyFields).length > 0 || !!archivo}
      title={proyecto ? 'Editar proyecto realizado' : 'Nuevo proyecto realizado'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="proyecto-web-form" loading={crear.isPending || actualizar.isPending || subirFoto.isPending}>
            Guardar
          </Button>
        </>
      }
    >
      <form id="proyecto-web-form" onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
        {(experiencias.length > 0 || proyecto?.experienciaId) && (
          <Select label="Servicio acreditado (opcional)" wrapperClassName="sm:col-span-2" hint="Al elegirlo se llenan los datos vacíos. El monto no se publica." {...elegirExperiencia}>
            <option value="">Ninguno</option>
            {experiencias.map((x) => <option key={x.id} value={x.id}>{x.objeto} · {x.cliente}</option>)}
          </Select>
        )}
        <Input label="Título" wrapperClassName="sm:col-span-2" placeholder="Ej. Mejoramiento de la I.E. N° 10125" error={errors.titulo?.message} {...register('titulo')} />
        <Input label="Cliente" placeholder="Ej. Municipalidad Distrital de La Victoria" error={errors.cliente?.message} {...register('cliente')} />
        <Select label="Especialidad" hint="Los visitantes filtran los proyectos por ella." error={errors.rubro?.message} {...register('rubro')}>
          <option value="">Sin especificar</option>
          {RUBROS.map((r) => <option key={r} value={r}>{RUBRO_OBRA[r]}</option>)}
        </Select>
        <Input label="Servicio realizado" placeholder="Ej. Expedientes técnicos" list="servicios-web" hint="Elige uno de la lista para que salga también en la página de ese servicio." error={errors.servicio?.message} {...register('servicio')} />
        <datalist id="servicios-web">{servicios?.map((s) => <option key={s.slug} value={s.nombre} />)}</datalist>
        <Input label="Ubicación" placeholder="Ej. La Victoria, Chiclayo" error={errors.ubicacion?.message} {...register('ubicacion')} />
        <Input label="Año" inputMode="numeric" maxLength={4} placeholder={String(anioActual)} error={errors.anio?.message} {...register('anio')} />
        <Textarea
          label="Qué incluye (opcional)"
          wrapperClassName="sm:col-span-2"
          rows={4}
          maxLength={2000}
          placeholder={'Instituciones educativas\nEstablecimientos de salud'}
          hint="Una línea por cada punto. Se muestran como lista en la web."
          error={errors.detalle?.message}
          {...register('detalle')}
        />

        <div className="sm:col-span-2">
          <p className="mb-1.5 text-sm font-medium text-slate-700">
            Foto <span className="font-normal text-slate-500">(opcional · JPG, PNG o WEBP · máx. {MAX_FOTO_MB} MB)</span>
          </p>
          <input ref={inputRef} type="file" accept={FORMATOS_FOTO} onChange={onFile} className="hidden" />
          <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-2">
            {preview || fotoActual ? (
              <img src={preview ?? fotoActual!} alt="" className="h-16 w-28 rounded object-cover" />
            ) : (
              <div className="flex h-16 w-28 items-center justify-center rounded bg-slate-100 text-xs text-slate-600">Sin foto</div>
            )}
            <div className="flex flex-1 flex-wrap gap-2">
              <Button type="button" size="sm" variant="secondary" onClick={() => inputRef.current?.click()}>
                {preview || fotoActual ? 'Cambiar foto' : 'Elegir foto'}
              </Button>
              {archivo && (
                <Button type="button" size="sm" variant="ghost" onClick={() => setArchivo(null)}>
                  Descartar
                </Button>
              )}
              {proyecto && fotoActual && !archivo && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  icon={<ImageOff className="size-4" />}
                  loading={quitarFoto.isPending}
                  onClick={async () => {
                    await quitarFoto.mutateAsync(proyecto.id);
                    onClose();
                  }}
                >
                  Quitar foto
                </Button>
              )}
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
