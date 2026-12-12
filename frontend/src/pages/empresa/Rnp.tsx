import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import clsx from 'clsx';
import { Pencil, Trash2 } from 'lucide-react';
import { useEliminarInscripcion, useGuardarInscripciones, useRnp } from '@/api/empresa';
import { Button, IconButton } from '@/components/ui/Button';
import { Card, CardHeader, ErrorState } from '@/components/ui/Display';
import { EstadoPlazo, textoDias, type NivelPlazo } from '@/components/ui/EstadoPlazo';
import { Input, Select } from '@/components/ui/Field';
import { CancelarModal, Modal, useConfirm } from '@/components/ui/Modal';
import { SkeletonBloque } from '@/components/ui/Skeleton';
import { aInputFecha, CATEGORIAS_RNP, formatFecha, formatSoles, RUBRO_OBRA } from '@/lib/format';
import type { EstadoRnp, InscripcionRnp } from '@/types/api';

const NIVEL: Record<Exclude<EstadoRnp, 'SIN_INSCRIPCION'>, NivelPlazo> = { SIN_FECHA: 'porvencer', VIGENTE: 'aldia', POR_VENCER: 'porvencer', VENCIDA: 'vencido' };

function EstadoInscripcion({ i }: { i: InscripcionRnp }) {
  if (i.estado === 'SIN_INSCRIPCION') return <span className="text-sm text-slate-600">No inscrita</span>;
  return (
    <div>
      <EstadoPlazo nivel={NIVEL[i.estado]}>{i.dias === null ? 'Falta la vigencia' : textoDias(i.dias)}</EstadoPlazo>
      {i.vigenteHasta && <p className="cifra mt-0.5 text-xs text-slate-600">{formatFecha(i.vigenteHasta)}</p>}
    </div>
  );
}

export function Rnp() {
  const { data, isLoading, error, refetch } = useRnp();
  const quitar = useEliminarInscripcion();
  const { confirm, dialog } = useConfirm();
  const [editar, setEditar] = useState<InscripcionRnp | null>(null);
  if (isLoading) return <SkeletonBloque lineas={5} />;
  if (error || !data) return <ErrorState error={error} onRetry={refetch} />;
  const sinFecha = data.filter((i) => i.estado === 'SIN_FECHA');

  return (
    <Card>
      <CardHeader title="Registro Nacional de Proveedores" subtitle="Consultor de obras, por especialidad. Las cotizaciones se revisan contra esta lista antes de enviarse." />
      {sinFecha.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-5 py-3">
          <p className="text-sm text-amber-900">
            Falta registrar hasta cuándo está vigente {sinFecha.length === 1 ? 'una especialidad' : `${sinFecha.length} especialidades`}. Sin esa fecha la intranet no puede avisarte antes de que venza.
          </p>
          <Button size="sm" variant="secondary" onClick={() => setEditar(sinFecha[0])}>
            Completar vigencia
          </Button>
        </div>
      )}
      <ul className="divide-y divide-slate-200">
        {data.map((i) => (
          <li key={i.rubro} className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3 sm:grid-cols-[2.75rem_minmax(0,1fr)_12rem_5.5rem] sm:px-5">
            <span
              className={clsx('cifra grid size-11 place-items-center rounded-md border text-xl font-semibold', i.categoria ? 'border-slate-900 text-slate-950' : 'border-dashed border-slate-400 text-slate-500')}
              aria-label={i.categoria ? `Categoría ${i.categoria}` : 'Sin categoría'}
            >
              {i.categoria ?? '–'}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900">{RUBRO_OBRA[i.rubro]}</p>
              <p className="mt-0.5 text-sm text-slate-600">
                {i.experiencias ? (
                  <>
                    {i.experiencias} {i.experiencias === 1 ? 'servicio acreditado' : 'servicios acreditados'} · <span className="cifra whitespace-nowrap">{formatSoles(i.montoExperiencia)}</span>
                  </>
                ) : (
                  'Sin experiencia registrada'
                )}
              </p>
            </div>
            <div className="col-start-2 sm:col-start-3">
              <EstadoInscripcion i={i} />
            </div>
            <div className="col-start-3 row-start-1 flex justify-end sm:col-start-4">
              <IconButton label={`${i.categoria ? 'Editar' : 'Registrar'} ${RUBRO_OBRA[i.rubro]}`} onClick={() => setEditar(i)}>
                <Pencil className="size-4" />
              </IconButton>
              {i.categoria && (
                <IconButton
                  label={`Quitar ${RUBRO_OBRA[i.rubro]}`}
                  className="hover:text-red-600"
                  onClick={() =>
                    confirm({
                      title: 'Quitar especialidad',
                      message: `¿Quitar ${RUBRO_OBRA[i.rubro]} del RNP? Para enviar una cotización de esta especialidad habrá que indicar un motivo.`,
                      confirmText: 'Quitar',
                      onConfirm: () => quitar.mutateAsync(i.rubro),
                    })
                  }
                >
                  <Trash2 className="size-4" />
                </IconButton>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="border-t border-slate-200 px-5 py-3 text-xs text-slate-600">Categorías de menor a mayor: A, B, C y D. Por confirmar con la normativa vigente y con la constancia del RNP.</p>
      {editar && <InscripcionModal inscripcion={editar} otras={data.filter((i) => i.categoria && i.rubro !== editar.rubro)} onClose={() => setEditar(null)} />}
      {dialog}
    </Card>
  );
}

const schema = z.object({ categoria: z.enum(CATEGORIAS_RNP, { errorMap: () => ({ message: 'Elige la categoría' }) }), vigenteHasta: z.string(), todas: z.boolean() });
type FormData = z.infer<typeof schema>;

function InscripcionModal({ inscripcion: i, otras, onClose }: { inscripcion: InscripcionRnp; otras: InscripcionRnp[]; onClose: () => void }) {
  const guardar = useGuardarInscripciones();
  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors, dirtyFields },
  } = useForm<FormData>({ resolver: zodResolver(schema), mode: 'onTouched', defaultValues: { categoria: i.categoria ?? undefined, vigenteHasta: aInputFecha(i.vigenteHasta), todas: false } });
  const fecha = watch('vigenteHasta');

  const onSubmit = async ({ categoria, vigenteHasta, todas }: FormData) => {
    const vigencia = vigenteHasta || null;
    await guardar.mutateAsync([{ rubro: i.rubro, categoria, vigenteHasta: vigencia }, ...(todas && vigencia ? otras.map((o) => ({ rubro: o.rubro, categoria: o.categoria!, vigenteHasta: vigencia })) : [])]);
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={RUBRO_OBRA[i.rubro]}
      description="Como figura en la constancia del RNP."
      cambiosSinGuardar={Object.keys(dirtyFields).length > 0}
      footer={
        <>
          <CancelarModal disabled={guardar.isPending} />
          <Button type="submit" form="rnp-form" loading={guardar.isPending}>
            Guardar
          </Button>
        </>
      }
    >
      <form id="rnp-form" noValidate onSubmit={handleSubmit((d) => onSubmit(d).catch(() => undefined))} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select label="Categoría" error={errors.categoria?.message} {...register('categoria')}>
          <option value="">Selecciona…</option>
          {CATEGORIAS_RNP.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <Input label="Vigente hasta" type="date" hint="Déjalo vacío si aún no lo sabes" error={errors.vigenteHasta?.message} {...register('vigenteHasta')} />
        {otras.length > 0 && (
          <Controller
            control={control}
            name="todas"
            render={({ field }) => (
              <label className="flex items-center gap-2 text-sm text-slate-800 sm:col-span-2">
                <input type="checkbox" className="size-4 accent-brand-600" checked={field.value && !!fecha} disabled={!fecha} onChange={(e) => field.onChange(e.target.checked)} />
                Usar esta fecha también en las otras {otras.length} especialidades
              </label>
            )}
          />
        )}
      </form>
    </Modal>
  );
}
