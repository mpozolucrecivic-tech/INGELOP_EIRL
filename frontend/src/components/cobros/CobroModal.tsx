import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { erroresDeCampo } from '@/api/client';
import { useActualizarCobro, useCalcularCobro, useCrearCobro } from '@/api/cobros';
import { useEntregables } from '@/api/consultoria';
import { PorConfirmar } from '@/components/PorConfirmar';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { CancelarModal, Modal } from '@/components/ui/Modal';
import { aInputFecha, ESTADO_COBRO, ESTADO_ENTIDAD, formatFecha, formatNumero, formatSoles, hoyInput, TIPO_COBRO } from '@/lib/format';
import { useEnPausa } from '@/lib/useEnPausa';
import type { Cobro, EstadoCobro, TipoCobro } from '@/types/api';

const dosDecimales = (n: number) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;
const importe = z.number({ required_error: 'Ingresa un monto', invalid_type_error: 'Ingresa un monto' }).nonnegative('No puede ser negativo').refine(dosDecimales, 'Máximo 2 decimales');

const schema = z
  .object({
    concepto: z.string().trim().min(3, 'Mínimo 3 caracteres').max(200),
    tipo: z.enum(['ADELANTO', 'ENTREGABLE', 'VALORIZACION', 'OTRO']),
    entregableId: z.string(),
    monto: importe.refine((n) => n > 0, 'Debe ser mayor a 0'),
    detraccion: importe,
    penalidad: importe,
    amortizacion: importe,
    estado: z.enum(['PROGRAMADO', 'FACTURADO', 'COBRADO', 'ANULADO']),
    fechaProgramada: z.string(),
    comprobante: z.string().trim().max(30),
    fechaEmision: z.string(),
    fechaCobro: z.string(),
    observacion: z.string().max(1000),
  })
  .superRefine((d, ctx) => {
    if (d.detraccion + d.penalidad + d.amortizacion > d.monto) ctx.addIssue({ code: 'custom', path: ['detraccion'], message: 'Los descuentos superan el monto' });
    if (d.estado === 'FACTURADO' || d.estado === 'COBRADO') {
      if (!d.comprobante) ctx.addIssue({ code: 'custom', path: ['comprobante'], message: 'Indica el comprobante' });
      if (!d.fechaEmision) ctx.addIssue({ code: 'custom', path: ['fechaEmision'], message: 'Indica la fecha de emisión' });
    }
    if (d.estado === 'COBRADO' && !d.fechaCobro) ctx.addIssue({ code: 'custom', path: ['fechaCobro'], message: 'Indica cuándo se recibió el pago' });
  });
type FormData = z.infer<typeof schema>;

const numero = { setValueAs: (v: unknown) => (v === '' || v == null ? 0 : Number(v)) };
// Las valorizaciones de supervisión están pendientes de definir con la empresa: solo se muestra si un cobro ya la usa
const TIPOS = (actual?: TipoCobro) => (Object.keys(TIPO_COBRO) as TipoCobro[]).filter((t) => t !== 'VALORIZACION' || actual === 'VALORIZACION');

export interface EstadoCobroModal {
  cobro?: Cobro;
  /** Abre el cobro listo para facturar: fecha de hoy, detracción y amortización ya calculadas; falta el comprobante */
  facturar?: boolean;
}

export function CobroModal({ proyectoId, state, onClose }: { proyectoId: number; state: EstadoCobroModal | null; onClose: () => void }) {
  const cobro = state?.cobro;
  const facturar = !!state?.facturar;
  const crear = useCrearCobro(proyectoId);
  const actualizar = useActualizarCobro();
  const { data: entregables } = useEntregables(proyectoId, !!state && !facturar);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors, dirtyFields },
  } = useForm<FormData>({ resolver: zodResolver(schema), mode: 'onTouched' });

  useEffect(() => {
    if (!state) return;
    reset({
      concepto: cobro?.concepto ?? '',
      tipo: cobro?.tipo ?? 'ENTREGABLE',
      entregableId: cobro?.entregable ? String(cobro.entregable.id) : '',
      monto: cobro?.monto ?? (undefined as unknown as number),
      detraccion: cobro?.detraccion ?? 0,
      penalidad: cobro?.penalidad ?? 0,
      amortizacion: cobro?.amortizacion ?? 0,
      estado: facturar ? 'FACTURADO' : (cobro?.estado ?? 'PROGRAMADO'),
      fechaProgramada: aInputFecha(cobro?.fechaProgramada),
      comprobante: cobro?.comprobante ?? '',
      fechaEmision: aInputFecha(cobro?.fechaEmision) || (facturar ? hoyInput() : ''),
      fechaCobro: aInputFecha(cobro?.fechaCobro),
      observacion: cobro?.observacion ?? '',
    });
  }, [state, cobro, facturar, reset]);

  const [tipo, estado, monto, detraccion, penalidad, amortizacion] = watch(['tipo', 'estado', 'monto', 'detraccion', 'penalidad', 'amortizacion']);
  const n = (v: unknown) => Math.max(0, Math.round((Number(v) || 0) * 100) / 100);
  const datos = useEnPausa({ ...(cobro && { cobroId: cobro.id }), tipo: tipo ?? 'ENTREGABLE', monto: n(monto), detraccion: n(detraccion), penalidad: n(penalidad), amortizacion: n(amortizacion) });
  const { data: calculo, isPlaceholderData: calculando } = useCalcularCobro(proyectoId, datos, !!state && proyectoId > 0);
  const conComprobante = estado === 'FACTURADO' || estado === 'COBRADO';
  const amortizable = tipo !== 'ADELANTO' && !!calculo && (calculo.saldoAdelanto > 0 || n(amortizacion) > 0);

  // Al facturar se aplican solas las sugerencias de la API, una vez por apertura; quedan editables
  const aplicado = useRef<EstadoCobroModal | null>(null);
  useEffect(() => {
    if (!state || !facturar || !cobro || !calculo || calculando || aplicado.current === state || datos.cobroId !== cobro.id || datos.monto !== cobro.monto) return;
    aplicado.current = state;
    if (!cobro.detraccion) setValue('detraccion', calculo.sugerido.detraccion);
    if (!cobro.amortizacion) setValue('amortizacion', calculo.sugerido.amortizacion);
  }, [state, facturar, calculo, calculando, cobro, datos, setValue]);

  const onSubmit = async (f: FormData) => {
    const data = {
      ...f,
      entregableId: f.tipo !== 'ADELANTO' && f.entregableId ? Number(f.entregableId) : null,
      amortizacion: f.tipo === 'ADELANTO' ? 0 : f.amortizacion,
      fechaProgramada: f.fechaProgramada || null,
      comprobante: f.comprobante || null,
      fechaEmision: f.fechaEmision || null,
      fechaCobro: f.estado === 'COBRADO' ? f.fechaCobro || null : null,
      observacion: f.observacion.trim() || null,
    };
    try {
      if (cobro) await actualizar.mutateAsync({ id: cobro.id, ...data });
      else await crear.mutateAsync(data);
      onClose();
    } catch (e) {
      // El aviso general ya lo muestra la mutación; aquí se marca el campo
      for (const [campo, mensaje] of Object.entries(erroresDeCampo(e))) if (campo in schema.innerType().shape) setError(campo as keyof FormData, { message: mensaje });
    }
  };

  const conformidad = cobro?.entregable;
  const sugerencia = 'mt-1 inline-flex items-center text-left text-xs font-medium text-brand-700 hover:underline max-sm:min-h-11';

  return (
    <Modal
      open={!!state}
      onClose={onClose}
      size="lg"
      cambiosSinGuardar={Object.keys(dirtyFields).length > 0}
      title={facturar ? `Facturar: ${cobro?.concepto}` : cobro ? 'Editar cobro' : 'Registrar cobro'}
      description={
        facturar
          ? conformidad
            ? `${conformidad.nombre} · ${conformidad.estadoEntidad ? ESTADO_ENTIDAD[conformidad.estadoEntidad].label : 'todavía no se presentó a la entidad'}${conformidad.fechaConformidad ? ` del ${formatFecha(conformidad.fechaConformidad)}` : ''}`
            : undefined
          : 'Cada pago pactado con el cliente: adelanto, por entregable u otro.'
      }
      footer={
        <>
          <CancelarModal disabled={crear.isPending || actualizar.isPending} />
          <Button type="submit" form="cobro-form" loading={crear.isPending || actualizar.isPending}>
            {facturar ? 'Registrar factura' : 'Guardar'}
          </Button>
        </>
      }
    >
      <form id="cobro-form" onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
        {!facturar && (
          <>
            <Input label="Concepto" wrapperClassName="sm:col-span-2" placeholder="Ej. Primer entregable – 30 %" error={errors.concepto?.message} {...register('concepto')} />
            <Select label="Tipo" error={errors.tipo?.message} {...register('tipo')}>
              {TIPOS(cobro?.tipo).map((t) => (
                <option key={t} value={t}>
                  {TIPO_COBRO[t]}
                </option>
              ))}
            </Select>
            {tipo === 'ADELANTO' ? (
              <div className="hidden sm:block" />
            ) : (
              <Select label="Entregable que lo libera" hint="Al tener su conformidad, te avisamos para facturar" error={errors.entregableId?.message} {...register('entregableId')}>
                <option value="">Ninguno</option>
                {entregables
                  ?.filter((e) => !e.cobro || e.cobro.id === cobro?.id)
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nombre}
                    </option>
                  ))}
              </Select>
            )}
            <Select label="Estado" error={errors.estado?.message} {...register('estado')}>
              {(Object.keys(ESTADO_COBRO) as EstadoCobro[]).map((e) => (
                <option key={e} value={e}>
                  {ESTADO_COBRO[e].label}
                </option>
              ))}
            </Select>
            <Input label="Fecha programada" type="date" hint="Cuándo se espera facturar" error={errors.fechaProgramada?.message} {...register('fechaProgramada')} />
          </>
        )}
        <Input label="Comprobante" placeholder="E001-123" autoFocus={facturar} hint={conComprobante ? undefined : 'Al facturar'} error={errors.comprobante?.message} {...register('comprobante')} />
        <Input label="Fecha de emisión" type="date" error={errors.fechaEmision?.message} {...register('fechaEmision')} />
        {estado === 'COBRADO' && <Input label="Fecha de pago" type="date" error={errors.fechaCobro?.message} {...register('fechaCobro')} />}
        <Input label="Monto del comprobante (S/, con IGV)" type="number" step="0.01" min={0} className="cifra" error={errors.monto?.message} {...register('monto', { setValueAs: (v) => (v === '' || v == null ? undefined : Number(v)) })} />
        <div>
          <Input label="Detracción (S/)" type="number" step="0.01" min={0} className="cifra" error={errors.detraccion?.message} {...register('detraccion', numero)} />
          {calculo && n(monto) > 0 && (
            <span className="flex flex-wrap items-center gap-2">
              {calculo.sugerido.detraccion === n(detraccion) ? (
                <span className="mt-1 text-xs text-slate-600">{formatNumero(calculo.detraccionPct)} % del comprobante, sin decimales</span>
              ) : (
                <button type="button" className={sugerencia} onClick={() => setValue('detraccion', calculo.sugerido.detraccion, { shouldValidate: true, shouldDirty: true })}>
                  Usar {formatNumero(calculo.detraccionPct)} %: {formatSoles(calculo.sugerido.detraccion)}
                </button>
              )}
              <PorConfirmar claves={['detraccion_pct']} />
            </span>
          )}
        </div>
        {amortizable && (
          <div className="sm:col-span-2 sm:pr-[calc(50%+0.5rem)]">
            <Input label="Amortización del adelanto (S/)" type="number" step="0.01" min={0} className="cifra" error={errors.amortizacion?.message} {...register('amortizacion', numero)} />
            <p className="mt-1 text-xs text-slate-600">Falta amortizar {formatSoles(calculo.saldoAdelanto)}.</p>
          </div>
        )}
        {amortizable &&
          (calculo.sugerido.motivo === 'YA_INCLUIDO' && n(amortizacion) === 0 ? (
            <p className="-mt-2 text-xs text-slate-600 sm:col-span-2">Los cobros ya suman el contrato con el adelanto incluido: no hace falta descontarlo otra vez.</p>
          ) : (
            calculo.sugerido.amortizacion !== n(amortizacion) && (
              <button type="button" className={`${sugerencia} -mt-2 sm:col-span-2`} onClick={() => setValue('amortizacion', calculo.sugerido.amortizacion, { shouldValidate: true, shouldDirty: true })}>
                Usar la parte proporcional: {formatSoles(calculo.sugerido.amortizacion)}
              </button>
            )
          ))}
        {(!facturar || n(penalidad) > 0) && (
          <Input label="Penalidad descontada (S/)" type="number" step="0.01" min={0} className="cifra" hint="Si la entidad descontó mora u otra penalidad" error={errors.penalidad?.message} {...register('penalidad', numero)} />
        )}
        <p className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700 sm:col-span-2" aria-live="polite">
          Llega a la cuenta de la empresa: <b className={`cifra ${(calculo?.neto ?? 0) < 0 ? 'text-vencido' : 'text-slate-900'}`}>{calculo ? formatSoles(calculo.neto) : '…'}</b>
          <span className="text-slate-600"> (la detracción se deposita en la cuenta del Banco de la Nación)</span>
        </p>
        {!facturar && <Textarea label="Observación" wrapperClassName="sm:col-span-2" rows={2} error={errors.observacion?.message} {...register('observacion')} />}
      </form>
    </Modal>
  );
}
