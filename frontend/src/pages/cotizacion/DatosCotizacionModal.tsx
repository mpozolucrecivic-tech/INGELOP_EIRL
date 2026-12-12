import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useClientes, useUsuarios } from '@/api/admin';
import { useActualizarCotizacion, useCrearCotizacion } from '@/api/cotizaciones';
import { useParametro } from '@/api/parametros';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Display';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { CancelarModal, Modal } from '@/components/ui/Modal';
import { useAuth } from '@/context/AuthContext';
import { CATEGORIAS_RNP, RUBRO_OBRA, TIPO_SERVICIO } from '@/lib/format';
import type { Cotizacion, RubroObra, TipoServicio } from '@/types/api';

const dias = (max: number) => z.number({ invalid_type_error: 'Indica los días', required_error: 'Indica los días' }).int('Días enteros').max(max, `Máximo ${max} días`);

const schema = z.object({
  clienteId: z.number({ invalid_type_error: 'Selecciona un cliente', required_error: 'Selecciona un cliente' }),
  objeto: z.string().trim().min(5, 'Describe el objeto (mínimo 5 caracteres)').max(300, 'Máximo 300 caracteres'),
  tipoServicio: z.enum(Object.keys(TIPO_SERVICIO) as [TipoServicio, ...TipoServicio[]]),
  rubro: z.enum(Object.keys(RUBRO_OBRA) as [RubroObra, ...RubroObra[]]),
  categoriaExigida: z.enum(['', ...CATEGORIAS_RNP]),
  ubicacion: z.string().trim().max(300),
  plazoDias: dias(3650).min(1, 'Mínimo 1 día'),
  validezDias: dias(365).min(1, 'Mínimo 1 día'),
  responsableId: z.number({ invalid_type_error: 'Selecciona un responsable', required_error: 'Selecciona un responsable' }),
});
type FormData = z.infer<typeof schema>;

const aNumero = (v: unknown) => (v === '' || v == null ? undefined : Number(v));

/** Datos generales: los mismos campos para crear y para editar */
export function DatosCotizacionModal({ open, onClose, cotizacion, onCreada }: { open: boolean; onClose: () => void; cotizacion?: Cotizacion; onCreada?: (c: Cotizacion) => void }) {
  const { usuario } = useAuth();
  const crear = useCrearCotizacion();
  const actualizar = useActualizarCotizacion(cotizacion?.id ?? 0);
  const clientesQ = useClientes({ activo: true }, open);
  const jefaturaQ = useUsuarios({ rol: 'ADMIN', activo: true }, open);
  const validez = useParametro('cotizacion_validez_dias')?.valor;
  const listos = clientesQ.isSuccess && jefaturaQ.isSuccess && validez !== undefined;
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormData>({ resolver: zodResolver(schema), mode: 'onTouched' });

  useEffect(() => {
    reset({
      clienteId: cotizacion?.clienteId,
      objeto: cotizacion?.objeto ?? '',
      tipoServicio: cotizacion?.tipoServicio ?? 'EXPEDIENTE_TECNICO',
      rubro: cotizacion?.rubro ?? 'EDIFICACIONES',
      categoriaExigida: cotizacion?.categoriaExigida ?? '',
      ubicacion: cotizacion?.ubicacion ?? '',
      plazoDias: cotizacion?.plazoDias || undefined, // 0 = sin definir
      validezDias: cotizacion?.validezDias ?? validez,
      responsableId: cotizacion?.responsableId ?? usuario?.id,
    });
    // Solo al abrir o cerrar: un refresco en segundo plano no debe borrar lo que se está escribiendo
  }, [open, cotizacion?.id, validez, usuario?.id, reset]);

  const onSubmit = async (data: FormData) => {
    const datos = { ...data, ubicacion: data.ubicacion || null, categoriaExigida: data.categoriaExigida || null };
    if (cotizacion) await actualizar.mutateAsync(datos);
    else onCreada?.(await crear.mutateAsync(datos));
    onClose();
  };
  const pendiente = crear.isPending || actualizar.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={cotizacion ? `Datos de ${cotizacion.codigo}` : 'Nueva cotización'}
      description={cotizacion ? undefined : 'El código se asigna solo. Las partidas y la forma de pago se cargan después.'}
      cambiosSinGuardar={isDirty}
      footer={
        <>
          <CancelarModal disabled={pendiente} />
          <Button type="submit" form="cotizacion-form" loading={pendiente}>
            {cotizacion ? 'Guardar datos' : 'Crear cotización'}
          </Button>
        </>
      }
    >
      {!listos ? (
        <Spinner />
      ) : (
        <form id="cotizacion-form" noValidate onSubmit={handleSubmit((d) => onSubmit(d).catch(() => undefined))} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Cliente"
            wrapperClassName="sm:col-span-2"
            error={errors.clienteId?.message}
            hint={clientesQ.data?.length ? undefined : 'Registra primero al cliente en Comercial › Clientes'}
            {...register('clienteId', { setValueAs: aNumero })}
          >
            <option value="">Selecciona…</option>
            {clientesQ.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </Select>
          <Textarea label="Objeto" rows={2} wrapperClassName="sm:col-span-2" placeholder="Ej. Expediente técnico: mejoramiento de la I.E. N.° 10125" error={errors.objeto?.message} {...register('objeto')} />
          <Select label="Tipo de servicio" error={errors.tipoServicio?.message} {...register('tipoServicio')}>
            {Object.entries(TIPO_SERVICIO).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          <Select label="Especialidad del RNP" error={errors.rubro?.message} {...register('rubro')}>
            {Object.entries(RUBRO_OBRA).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          <Select label="Categoría del RNP que piden las bases" hint="Solo si el procedimiento la exige" error={errors.categoriaExigida?.message} {...register('categoriaExigida')}>
            <option value="">No la exige</option>
            {CATEGORIAS_RNP.map((x) => (
              <option key={x} value={x}>
                {x} o superior
              </option>
            ))}
          </Select>
          <Input label="Ubicación" placeholder="Ej. Pimentel, Chiclayo" error={errors.ubicacion?.message} {...register('ubicacion')} />
          <Select label="Responsable" error={errors.responsableId?.message} {...register('responsableId', { setValueAs: aNumero })}>
            {jefaturaQ.data?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nombre}
              </option>
            ))}
          </Select>
          <Input label="Plazo de ejecución (días)" type="number" inputMode="numeric" min={1} error={errors.plazoDias?.message} {...register('plazoDias', { setValueAs: aNumero })} />
          <Input label="Validez de la oferta (días)" type="number" inputMode="numeric" min={1} hint="Se cuenta desde que la envías" error={errors.validezDias?.message} {...register('validezDias', { setValueAs: aNumero })} />
        </form>
      )}
    </Modal>
  );
}
