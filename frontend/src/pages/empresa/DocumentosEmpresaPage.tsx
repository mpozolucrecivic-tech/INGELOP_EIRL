import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FileCheck2, FileDown, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useDescarga } from '@/api/descarga';
import { useDocumentosEmpresa, useEliminarDocumentoEmpresa, useGuardarDocumentoEmpresa } from '@/api/empresa';
import { Button, IconButton } from '@/components/ui/Button';
import { CampoArchivo } from '@/components/ui/CampoArchivo';
import { Card, EmptyState, ErrorState, PageHeader } from '@/components/ui/Display';
import { EstadoPlazo, textoDias } from '@/components/ui/EstadoPlazo';
import { Input } from '@/components/ui/Field';
import { CancelarModal, Modal, useConfirm } from '@/components/ui/Modal';
import { SkeletonBloque } from '@/components/ui/Skeleton';
import { aInputFecha, formatBytes, formatFecha, FORMATOS_DOCUMENTO } from '@/lib/format';
import type { DocumentoEmpresa } from '@/types/api';

const NIVEL = { VENCIDO: 'vencido', POR_VENCER: 'porvencer', AL_DIA: 'aldia' } as const;

export default function DocumentosEmpresaPage() {
  const { data, isLoading, error, refetch } = useDocumentosEmpresa();
  const eliminar = useEliminarDocumentoEmpresa();
  const { descargar, descargando } = useDescarga();
  const { confirm, dialog } = useConfirm();
  const [modal, setModal] = useState<{ documento?: DocumentoEmpresa } | null>(null);
  const agregar = (
    <Button icon={<Plus className="size-4" />} onClick={() => setModal({})}>
      Documento
    </Button>
  );

  return (
    <>
      <PageHeader title="Documentos de la empresa" subtitle="Ficha RUC, vigencia de poder, constancias: lo que piden las propuestas, con aviso antes de que venza." actions={data?.length ? agregar : undefined} />
      {isLoading ? (
        <SkeletonBloque lineas={5} />
      ) : error || !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <Card className="overflow-hidden">
          {data.length === 0 ? (
            <EmptyState icon={<FileCheck2 className="size-6" />} title="Aún no hay documentos" description="Sube los que siempre te piden al postular. Si vencen, la campana te avisa con tiempo." action={agregar} />
          ) : (
            <ul className="divide-y divide-slate-200">
              {data.map((d) => (
                <li key={d.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:px-5">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{d.nombre}</p>
                    <p className="mt-0.5 truncate text-sm text-slate-600">
                      {d.tipo} · {d.nombreArchivo} <span className="cifra text-xs">{formatBytes(d.tamano)}</span>
                    </p>
                  </div>
                  <div className="col-start-1 sm:col-start-2">
                    {d.nivel && d.venceEl ? (
                      <>
                        <EstadoPlazo nivel={NIVEL[d.nivel]}>{textoDias(d.dias!)}</EstadoPlazo>
                        <p className="cifra text-xs text-slate-600">{formatFecha(d.venceEl)}</p>
                      </>
                    ) : (
                      <span className="text-sm text-slate-600">No vence</span>
                    )}
                  </div>
                  <div className="col-start-2 row-span-2 row-start-1 flex max-sm:flex-col sm:col-start-3 sm:row-span-1">
                    <IconButton label={`Descargar ${d.nombre}`} disabled={descargando(d.descargaUrl)} onClick={() => void descargar({ url: d.descargaUrl, modo: 'descargar', nombre: d.nombreArchivo })}>
                      {descargando(d.descargaUrl) ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />}
                    </IconButton>
                    <IconButton label={`Editar o renovar ${d.nombre}`} onClick={() => setModal({ documento: d })}>
                      <Pencil className="size-4" />
                    </IconButton>
                    <IconButton label={`Eliminar ${d.nombre}`} className="hover:text-red-600" onClick={() => confirm({ title: 'Eliminar documento', message: `¿Eliminar «${d.nombre}» y su archivo? No se puede deshacer.`, onConfirm: () => eliminar.mutateAsync(d.id) })}>
                      <Trash2 className="size-4" />
                    </IconButton>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
      {modal && <DocumentoModal documento={modal.documento} onClose={() => setModal(null)} />}
      {dialog}
    </>
  );
}

const schema = z.object({ tipo: z.string().trim().min(2, 'Indica el tipo').max(80), nombre: z.string().trim().min(2, 'Indica el nombre').max(200), venceEl: z.string() });
type FormData = z.infer<typeof schema>;
// Los que ya nombra la propuesta de negocio; se puede escribir otro
const TIPOS = ['Ficha RUC', 'Vigencia de poder', 'Constancia del RNP'];

function DocumentoModal({ documento: d, onClose }: { documento?: DocumentoEmpresa; onClose: () => void }) {
  const guardar = useGuardarDocumentoEmpresa();
  const [archivo, setArchivo] = useState<File | null>(null);
  const [faltaArchivo, setFaltaArchivo] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, dirtyFields },
  } = useForm<FormData>({ resolver: zodResolver(schema), mode: 'onTouched', defaultValues: { tipo: d?.tipo ?? '', nombre: d?.nombre ?? '', venceEl: aInputFecha(d?.venceEl) } });
  const exigirArchivo = () => {
    const falta = !d && !archivo;
    setFaltaArchivo(falta);
    return !falta;
  };

  const onSubmit = async (f: FormData) => {
    if (!exigirArchivo()) return;
    await guardar.mutateAsync({ id: d?.id, ...f, venceEl: f.venceEl || null, archivo });
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={d ? `Editar «${d.nombre}»` : 'Subir documento'}
      description={d ? 'Para renovarlo, sube el archivo nuevo y cambia la fecha.' : undefined}
      cambiosSinGuardar={Object.keys(dirtyFields).length > 0 || !!archivo}
      footer={
        <>
          <CancelarModal disabled={guardar.isPending} />
          <Button type="submit" form="documento-form" loading={guardar.isPending}>
            Guardar
          </Button>
        </>
      }
    >
      <form id="documento-form" noValidate onSubmit={handleSubmit((f) => onSubmit(f).catch(() => undefined), exigirArchivo)} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input label="Tipo" list="tipos-documento" placeholder="Ej. Vigencia de poder" error={errors.tipo?.message} {...register('tipo')} />
        <datalist id="tipos-documento">
          {TIPOS.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        <Input label="Vence el" type="date" hint="Vacío si no vence" error={errors.venceEl?.message} {...register('venceEl')} />
        <Input label="Nombre" wrapperClassName="sm:col-span-2" placeholder="Ej. Vigencia de poder del gerente" error={errors.nombre?.message} {...register('nombre')} />
        <div className="sm:col-span-2">
          <CampoArchivo
            label="Archivo"
            archivo={archivo}
            onChange={(f) => {
              setArchivo(f);
              if (f) setFaltaArchivo(false);
            }}
            accept={FORMATOS_DOCUMENTO}
            guardado={d?.nombreArchivo}
            error={faltaArchivo ? 'Adjunta el documento' : undefined}
          />
        </div>
      </form>
    </Modal>
  );
}
