import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEstadoOportunidad } from '@/api/oportunidades';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Field';
import { CancelarModal, Modal } from '@/components/ui/Modal';

const schema = z.object({ motivoDescarte: z.string().trim().min(3, 'Indica por qué se descarta').max(500, 'Máximo 500 caracteres') });
type FormData = z.infer<typeof schema>;

export function DescartarModal({ open, onClose, id }: { open: boolean; onClose: () => void; id: number }) {
  const cambiar = useEstadoOportunidad(id);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormData>({ resolver: zodResolver(schema), mode: 'onTouched' });
  useEffect(() => reset({ motivoDescarte: '' }), [open, reset]);
  const onSubmit = async (d: FormData) => {
    await cambiar.mutateAsync({ estado: 'DESCARTADA', ...d });
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Descartar oportunidad"
      description="Deja de aparecer en los avisos. Puedes retomarla cuando quieras."
      cambiosSinGuardar={isDirty}
      footer={
        <>
          <CancelarModal disabled={cambiar.isPending} />
          <Button type="submit" form="descartar-form" loading={cambiar.isPending}>
            Descartar
          </Button>
        </>
      }
    >
      <form id="descartar-form" noValidate onSubmit={handleSubmit((d) => onSubmit(d).catch(() => undefined))}>
        <Textarea label="¿Por qué no se postula?" rows={3} placeholder="Ej. El plazo es muy corto" error={errors.motivoDescarte?.message} {...register('motivoDescarte')} />
      </form>
    </Modal>
  );
}
