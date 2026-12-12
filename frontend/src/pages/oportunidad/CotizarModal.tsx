import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCotizarOportunidad } from '@/api/oportunidades';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Field';
import { CancelarModal, Modal } from '@/components/ui/Modal';
import { RUBRO_OBRA, TIPO_CLIENTE, TIPO_SERVICIO } from '@/lib/format';
import type { Oportunidad, RubroObra, TipoCliente, TipoServicio } from '@/types/api';

const schema = z.object({
  tipoServicio: z.string().min(1, 'Selecciona el servicio'),
  rubro: z.string().min(1, 'Selecciona la especialidad'),
  tipoCliente: z.string().min(1, 'Selecciona el tipo de cliente'),
});
type FormData = z.infer<typeof schema>;

/** Solo pide lo que la oportunidad todavía no tiene; lo demás pasa solo a la cotización */
export function CotizarModal({ open, onClose, oportunidad: o }: { open: boolean; onClose: () => void; oportunidad: Oportunidad }) {
  const navigate = useNavigate();
  const cotizar = useCotizarOportunidad(o.id);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema), mode: 'onTouched' });

  useEffect(() => {
    // Con cliente registrado el tipo ya se conoce: se llena con el suyo y no se pregunta
    reset({ tipoServicio: 'EXPEDIENTE_TECNICO', rubro: o.rubro ?? '', tipoCliente: o.cliente?.tipo ?? '' });
  }, [open, o.rubro, o.cliente?.tipo, reset]);

  const onSubmit = async (d: FormData) => {
    const c = await cotizar.mutateAsync({ tipoServicio: d.tipoServicio as TipoServicio, rubro: d.rubro as RubroObra, tipoCliente: d.tipoCliente as TipoCliente });
    navigate(`/cotizaciones/${c.id}`);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cotizar esta oportunidad"
      description={o.cliente ? `La cotización se crea para ${o.cliente.nombre}.` : `«${o.entidad}» se registra como cliente, si aún no lo está.`}
      footer={
        <>
          <CancelarModal disabled={cotizar.isPending} />
          <Button type="submit" form="cotizar-form" loading={cotizar.isPending}>
            Crear cotización
          </Button>
        </>
      }
    >
      <form id="cotizar-form" noValidate onSubmit={handleSubmit((d) => onSubmit(d).catch(() => undefined))} className="space-y-4">
        <Select label="Tipo de servicio" error={errors.tipoServicio?.message} {...register('tipoServicio')}>
          {Object.entries(TIPO_SERVICIO).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
        {!o.rubro && (
          <Select label="Especialidad del RNP" error={errors.rubro?.message} {...register('rubro')}>
            <option value="">Selecciona…</option>
            {Object.entries(RUBRO_OBRA).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        )}
        {!o.cliente && (
          <Select label="Tipo de cliente" error={errors.tipoCliente?.message} {...register('tipoCliente')}>
            <option value="">Selecciona…</option>
            {Object.entries(TIPO_CLIENTE).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        )}
      </form>
    </Modal>
  );
}
