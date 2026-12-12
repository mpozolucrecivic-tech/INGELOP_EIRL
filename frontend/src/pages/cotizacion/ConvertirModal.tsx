import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useUsuarios } from '@/api/admin';
import { useConvertirCotizacion } from '@/api/cotizaciones';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Display';
import { Input, Select } from '@/components/ui/Field';
import { CancelarModal, Modal } from '@/components/ui/Modal';
import { formatFecha, formatNumero, formatSoles } from '@/lib/format';
import { useCotizacionActual } from './CotizacionProvider';

const schema = z.object({
  fechaInicio: z.string().min(1, 'Indica cuándo empieza'),
  responsableId: z.number({ invalid_type_error: 'Selecciona un responsable', required_error: 'Selecciona un responsable' }),
  numeroContrato: z.string().trim().max(100, 'Máximo 100 caracteres'),
  fechaContrato: z.string(),
  usarMontoAdjudicado: z.boolean(),
});
type FormData = z.infer<typeof schema>;

/** Muestra lo que se va a crear y pide solo lo que la cotización no tiene */
export function ConvertirModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { cotizacion: c } = useCotizacionActual();
  const v = c.vigente;
  const convertir = useConvertirCotizacion(c.id);
  const usuarios = useUsuarios({ activo: true }, open);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<FormData>({ resolver: zodResolver(schema), mode: 'onTouched' });

  useEffect(() => {
    reset({ fechaInicio: '', responsableId: c.responsableId, numeroContrato: '', fechaContrato: '', usarMontoAdjudicado: true });
  }, [open, c.responsableId, reset]);

  if (!v) return null;
  const inicio = watch('fechaInicio');
  const fin = inicio ? new Date(new Date(`${inicio}T00:00:00Z`).getTime() + c.plazoDias * 86_400_000).toISOString() : null;
  const entregables = v.partidas.filter((p) => p.esEntregable);

  const onSubmit = async (d: FormData) => {
    const proyecto = await convertir.mutateAsync({ ...d, numeroContrato: d.numeroContrato || null, fechaContrato: d.fechaContrato || null });
    onClose();
    navigate(`/proyectos/${proyecto.id}`);
  };

  const datos: [string, string, boolean?][] = [
    ['Cliente', c.cliente.nombre],
    ['Monto cotizado', formatSoles(v.totales.total), true],
    ['Plazo', `${c.plazoDias} días`],
    ['Entregables', entregables.length ? `${entregables.length}: ${entregables.map((p) => p.descripcion).join(', ')}` : 'Ninguno'],
    ['Cobros', `${v.hitos.length} programados (${v.hitos.map((h) => `${formatNumero(h.porcentaje)} %`).join(', ')})`],
    ['Costo previsto', `${formatSoles(v.totales.costoDirecto)}`, true],
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Crear el proyecto de ${c.codigo}`}
      description={`Con los datos de la versión ${v.numero}, la que ganó.`}
      cambiosSinGuardar={isDirty}
      footer={
        <>
          <CancelarModal disabled={convertir.isPending} />
          <Button type="submit" form="convertir-form" loading={convertir.isPending}>
            Crear proyecto
          </Button>
        </>
      }
    >
      <dl className="mb-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-md bg-slate-50 p-3 text-sm">
        {datos.map(([k, valor, cifra]) => (
          <div key={k} className="contents">
            <dt className="text-slate-600">{k}</dt>
            <dd className={cifra ? 'cifra text-slate-900' : 'text-slate-900'}>{valor}</dd>
          </div>
        ))}
      </dl>
      {usuarios.isLoading ? (
        <Spinner />
      ) : (
        <form id="convertir-form" noValidate onSubmit={handleSubmit((d) => onSubmit(d).catch(() => undefined))} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Fecha de inicio" type="date" error={errors.fechaInicio?.message} hint={fin ? `Termina el ${formatFecha(fin)}` : 'El fin se calcula con el plazo'} {...register('fechaInicio')} />
          <Select label="Responsable" error={errors.responsableId?.message} {...register('responsableId', { setValueAs: (x) => (x === '' || x == null ? undefined : Number(x)) })}>
            {usuarios.data?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nombre}
              </option>
            ))}
          </Select>
          <Input label="N.° de contrato" error={errors.numeroContrato?.message} {...register('numeroContrato')} />
          <Input label="Fecha del contrato" type="date" error={errors.fechaContrato?.message} {...register('fechaContrato')} />
          {c.montoAdjudicado !== null && (
            <label className="flex min-h-11 items-center gap-2 text-sm text-slate-800 sm:col-span-2">
              <input type="checkbox" className="size-4 accent-brand-600" {...register('usarMontoAdjudicado')} />
              <span>
                Usar el monto adjudicado, <span className="cifra">{formatSoles(c.montoAdjudicado)}</span>
              </span>
            </label>
          )}
        </form>
      )}
    </Modal>
  );
}
