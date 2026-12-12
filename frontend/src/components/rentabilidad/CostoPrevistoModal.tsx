import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useActualizarProyecto } from '@/api/proyectos';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { CancelarModal, Modal } from '@/components/ui/Modal';
import { formatSoles } from '@/lib/format';

export const costoPrevisto = z
  .number({ invalid_type_error: 'Ingresa un monto' })
  .positive('Debe ser mayor a 0')
  .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, 'Máximo 2 decimales')
  .optional();
const schema = z.object({ costoPrevisto });
type FormData = z.infer<typeof schema>;

/** Un solo dato: lo que se espera gastar en el proyecto */
export function CostoPrevistoModal({ proyecto, onClose }: { proyecto: { id: number; nombre: string; montoContrato: number; costoPrevisto: number | null }; onClose: () => void }) {
  const actualizar = useActualizarProyecto(proyecto.id);
  const {
    register,
    handleSubmit,
    formState: { errors, dirtyFields },
  } = useForm<FormData>({ resolver: zodResolver(schema), mode: 'onTouched', defaultValues: { costoPrevisto: proyecto.costoPrevisto ?? undefined } });

  return (
    <Modal
      open
      onClose={onClose}
      title="Costo previsto"
      description={proyecto.nombre}
      cambiosSinGuardar={Object.keys(dirtyFields).length > 0}
      footer={
        <>
          <CancelarModal disabled={actualizar.isPending} />
          <Button type="submit" form="costo-previsto-form" loading={actualizar.isPending}>
            Guardar
          </Button>
        </>
      }
    >
      <form
        id="costo-previsto-form"
        noValidate
        onSubmit={handleSubmit((d) =>
          actualizar
            .mutateAsync({ costoPrevisto: d.costoPrevisto ?? null })
            .then(onClose)
            .catch(() => undefined),
        )}
      >
        <Input
          label="Lo que se espera gastar (S/)"
          type="number"
          step="0.01"
          min="0"
          inputMode="decimal"
          hint={`El contrato es de ${formatSoles(proyecto.montoContrato)}. Déjalo vacío si aún no lo sabes.`}
          error={errors.costoPrevisto?.message}
          {...register('costoPrevisto', { setValueAs: (v) => (v === '' || v == null ? undefined : Number(v)) })}
        />
      </form>
    </Modal>
  );
}
