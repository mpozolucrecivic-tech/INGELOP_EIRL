import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useClientes } from '@/api/admin';
import { useGuardarOportunidad } from '@/api/oportunidades';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Display';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { CancelarModal, Modal } from '@/components/ui/Modal';
import { CATEGORIAS_RNP, ORIGEN_OPORTUNIDAD, RUBRO_OBRA } from '@/lib/format';
import type { CategoriaRnp, Oportunidad, OrigenOportunidad, RubroObra } from '@/types/api';

const schema = z
  .object({
    origen: z.enum(Object.keys(ORIGEN_OPORTUNIDAD) as [OrigenOportunidad, ...OrigenOportunidad[]]),
    clienteId: z.string(),
    entidad: z.string().trim().max(200, 'Máximo 200 caracteres'),
    objeto: z.string().trim().min(5, 'Describe el objeto (mínimo 5 caracteres)').max(300, 'Máximo 300 caracteres'),
    tipoProcedimiento: z.string().trim().max(120, 'Máximo 120 caracteres'),
    nomenclatura: z.string().trim().max(120, 'Máximo 120 caracteres'),
    valorReferencial: z.number({ invalid_type_error: 'Solo números' }).positive('Mayor a 0').nullable(),
    rubro: z.string(),
    categoriaExigida: z.string(),
    fechaConsultas: z.string(),
    fechaPresentacion: z.string(),
    fechaBuenaPro: z.string(),
  })
  .refine((d) => d.clienteId || d.entidad, { path: ['entidad'], message: 'Escribe el nombre de la entidad o empresa' })
  // Fechas AAAA-MM-DD: se comparan como texto
  .refine((d) => !d.fechaConsultas || !d.fechaPresentacion || d.fechaConsultas <= d.fechaPresentacion, { path: ['fechaPresentacion'], message: 'No puede ser antes de las consultas' })
  .refine((d) => !d.fechaBuenaPro || (d.fechaPresentacion || d.fechaConsultas || d.fechaBuenaPro) <= d.fechaBuenaPro, { path: ['fechaBuenaPro'], message: 'No puede ser antes de la presentación' });
type FormData = z.infer<typeof schema>;

const dia = (f: string | null | undefined) => f?.slice(0, 10) ?? '';

/** Los mismos campos para registrar y para editar */
export function OportunidadModal({ open, onClose, oportunidad: o, onCreada }: { open: boolean; onClose: () => void; oportunidad?: Oportunidad; onCreada?: (o: Oportunidad) => void }) {
  const guardar = useGuardarOportunidad(o?.id);
  const clientesQ = useClientes({ activo: true }, open);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, dirtyFields },
  } = useForm<FormData>({ resolver: zodResolver(schema), mode: 'onTouched' });
  const clienteId = watch('clienteId');
  const cotizacion = o?.cotizacion; // esos datos ya se copiaron a la cotización
  const esConvocatoria = watch('origen') === 'CONVOCATORIA';

  useEffect(() => {
    reset({
      origen: o?.origen ?? 'CONVOCATORIA',
      clienteId: o?.clienteId ? String(o.clienteId) : '',
      entidad: o?.entidad ?? '',
      objeto: o?.objeto ?? '',
      tipoProcedimiento: o?.tipoProcedimiento ?? '',
      nomenclatura: o?.nomenclatura ?? '',
      valorReferencial: o?.valorReferencial ?? null,
      rubro: o?.rubro ?? '',
      categoriaExigida: o?.categoriaExigida ?? '',
      fechaConsultas: dia(o?.fechaConsultas),
      fechaPresentacion: dia(o?.fechaPresentacion),
      fechaBuenaPro: dia(o?.fechaBuenaPro),
    });
    // Solo al abrir o cerrar: un refresco en segundo plano no debe borrar lo que se está escribiendo
  }, [open, o?.id, reset]);

  const onSubmit = async (d: FormData) => {
    const guardada = await guardar.mutateAsync({
      ...d,
      clienteId: d.clienteId ? Number(d.clienteId) : null,
      entidad: d.clienteId ? null : d.entidad,
      tipoProcedimiento: d.tipoProcedimiento || null,
      nomenclatura: d.nomenclatura || null,
      rubro: (d.rubro as RubroObra) || null,
      categoriaExigida: (d.categoriaExigida as CategoriaRnp) || null,
      fechaConsultas: d.fechaConsultas || null,
      fechaPresentacion: d.fechaPresentacion || null,
      fechaBuenaPro: d.fechaBuenaPro || null,
    });
    onClose();
    if (!o) onCreada?.(guardada);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={o ? 'Editar oportunidad' : 'Nueva oportunidad'}
      cambiosSinGuardar={Object.keys(dirtyFields).length > 0}
      footer={
        <>
          <CancelarModal disabled={guardar.isPending} />
          <Button type="submit" form="oportunidad-form" loading={guardar.isPending}>
            {o ? 'Guardar cambios' : 'Registrar oportunidad'}
          </Button>
        </>
      }
    >
      {!clientesQ.isSuccess ? (
        <Spinner />
      ) : (
        <form id="oportunidad-form" noValidate onSubmit={handleSubmit((d) => onSubmit(d).catch(() => undefined))} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select label="¿De dónde salió?" error={errors.origen?.message} {...register('origen')}>
            {Object.entries(ORIGEN_OPORTUNIDAD).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          {!cotizacion && (
            <>
              <Select label="Cliente" error={errors.clienteId?.message} {...register('clienteId')}>
                <option value="">Aún no es cliente</option>
                {clientesQ.data.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </Select>
              {!clienteId && <Input label="Entidad o empresa" wrapperClassName="sm:col-span-2" hint="Se registra como cliente cuando cotices" error={errors.entidad?.message} {...register('entidad')} />}
            </>
          )}
          <Textarea label="Objeto" rows={2} wrapperClassName="sm:col-span-2" placeholder="Ej. Elaboración del expediente técnico de la I.E. N.° 10125" error={errors.objeto?.message} {...register('objeto')} />
          {esConvocatoria && (
            <>
              <Input label="Código del proceso" hint="Como figura en las bases" error={errors.nomenclatura?.message} {...register('nomenclatura')} />
              <Input label="Tipo de procedimiento" hint="Como figura en las bases" error={errors.tipoProcedimiento?.message} {...register('tipoProcedimiento')} />
            </>
          )}
          {cotizacion ? (
            <p className="text-sm text-slate-700 sm:col-span-2">El cliente, la especialidad del RNP y la categoría ya están en {cotizacion.codigo}: cámbialos en la cotización.</p>
          ) : (
            <>
              <Select label="Especialidad del RNP" error={errors.rubro?.message} {...register('rubro')}>
                <option value="">Sin definir</option>
                {Object.entries(RUBRO_OBRA).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
              <Select label="Categoría que piden las bases" error={errors.categoriaExigida?.message} {...register('categoriaExigida')}>
                <option value="">No la exige</option>
                {CATEGORIAS_RNP.map((x) => (
                  <option key={x} value={x}>
                    {x} o superior
                  </option>
                ))}
              </Select>
            </>
          )}
          <Input
            label="Valor referencial (S/)"
            type="number"
            inputMode="decimal"
            step="0.01"
            min={0}
            className="cifra"
            error={errors.valorReferencial?.message}
            {...register('valorReferencial', { setValueAs: (v) => (v === '' || v == null ? null : Number(v)) })}
          />
          <Input label="Consultas hasta" type="date" error={errors.fechaConsultas?.message} {...register('fechaConsultas')} />
          <Input label="Presentación de propuesta" type="date" error={errors.fechaPresentacion?.message} {...register('fechaPresentacion')} />
          <Input label="Buena pro" type="date" error={errors.fechaBuenaPro?.message} {...register('fechaBuenaPro')} />
        </form>
      )}
    </Modal>
  );
}
