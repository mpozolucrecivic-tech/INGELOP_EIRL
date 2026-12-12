import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useResultadoCotizacion } from '@/api/cotizaciones';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { CancelarModal, Modal } from '@/components/ui/Modal';
import { hoyInput, MOTIVO_PERDIDA } from '@/lib/format';
import type { MotivoPerdida } from '@/types/api';
import { useCotizacionActual } from './CotizacionProvider';

const schema = z
  .object({
    estado: z.enum(['GANADA', 'PERDIDA', 'DESIERTA'], { invalid_type_error: 'Elige el resultado', required_error: 'Elige el resultado' }),
    fechaResultado: z.string().min(1, 'Indica la fecha'),
    motivoPerdida: z.string(),
    montoAdjudicado: z.number({ invalid_type_error: 'Solo números' }).positive('Mayor a 0').nullable(),
    detalleResultado: z.string().trim().max(1000, 'Máximo 1000 caracteres'),
  })
  .refine((d) => d.estado !== 'PERDIDA' || !!d.motivoPerdida, { path: ['motivoPerdida'], message: 'Indica por qué se perdió' });
type FormData = z.infer<typeof schema>;

const OPCIONES = [
  { valor: 'GANADA', label: 'Ganada', detalle: 'Se podrá crear el proyecto' },
  { valor: 'PERDIDA', label: 'Perdida', detalle: 'Se adjudicó a otro o no siguió' },
  { valor: 'DESIERTA', label: 'Desierta', detalle: 'El proceso terminó sin ganador' },
] as const;

export function ResultadoModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { cotizacion } = useCotizacionActual();
  const registrar = useResultadoCotizacion(cotizacion.id);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<FormData>({ resolver: zodResolver(schema), mode: 'onTouched' });
  const estado = watch('estado');

  useEffect(() => {
    reset({ estado: undefined, fechaResultado: hoyInput(), motivoPerdida: '', montoAdjudicado: null, detalleResultado: '' });
  }, [open, reset]);

  const onSubmit = async (d: FormData) => {
    const comun = { fechaResultado: d.fechaResultado, detalleResultado: d.detalleResultado || null };
    await registrar.mutateAsync(
      d.estado === 'GANADA'
        ? { estado: 'GANADA', ...comun, montoAdjudicado: d.montoAdjudicado }
        : d.estado === 'PERDIDA'
          ? { estado: 'PERDIDA', ...comun, motivoPerdida: d.motivoPerdida as MotivoPerdida }
          : { estado: 'DESIERTA', ...comun },
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Resultado de ${cotizacion.codigo}`}
      cambiosSinGuardar={isDirty}
      footer={
        <>
          <CancelarModal disabled={registrar.isPending} />
          <Button type="submit" form="resultado-form" loading={registrar.isPending}>
            Registrar resultado
          </Button>
        </>
      }
    >
      <form id="resultado-form" noValidate onSubmit={handleSubmit((d) => onSubmit(d).catch(() => undefined))} className="space-y-4">
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-slate-700">¿Cómo terminó?</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {OPCIONES.map((o) => (
              <label key={o.valor} className="flex min-h-11 cursor-pointer items-start gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500">
                <input type="radio" value={o.valor} className="mt-0.5 size-4 accent-brand-600" {...register('estado')} />
                <span>
                  <span className="block font-semibold text-slate-900">{o.label}</span>
                  <span className="block text-xs text-slate-600">{o.detalle}</span>
                </span>
              </label>
            ))}
          </div>
          {errors.estado && (
            <p className="mt-1 text-xs text-red-600" role="alert">
              {errors.estado.message}
            </p>
          )}
        </fieldset>
        {estado === 'PERDIDA' && (
          <Select label="Motivo" error={errors.motivoPerdida?.message} {...register('motivoPerdida')}>
            <option value="">Selecciona…</option>
            {Object.entries(MOTIVO_PERDIDA).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        )}
        {estado === 'GANADA' && (
          <Input
            label="Monto adjudicado (S/), si es distinto del cotizado"
            type="number"
            inputMode="decimal"
            step="0.01"
            min={0}
            className="cifra"
            error={errors.montoAdjudicado?.message}
            {...register('montoAdjudicado', { setValueAs: (v) => (v === '' || v == null ? null : Number(v)) })}
          />
        )}
        <Input label="Fecha del resultado" type="date" error={errors.fechaResultado?.message} {...register('fechaResultado')} />
        <Textarea label="Detalle (opcional)" rows={2} error={errors.detalleResultado?.message} {...register('detalleResultado')} />
      </form>
    </Modal>
  );
}
