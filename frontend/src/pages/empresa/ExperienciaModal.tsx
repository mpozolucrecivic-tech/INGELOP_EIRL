import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { erroresDeCampo } from '@/api/client';
import { useGuardarExperiencia } from '@/api/empresa';
import { Button } from '@/components/ui/Button';
import { CampoArchivo } from '@/components/ui/CampoArchivo';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { CancelarModal, Modal } from '@/components/ui/Modal';
import { aInputFecha, ESPECIALIDAD, FORMATOS_DOCUMENTO, hoyInput, RUBRO_OBRA } from '@/lib/format';
import type { CandidatoExperiencia, Especialidad, Experiencia, RubroObra } from '@/types/api';

const schema = z.object({
  objeto: z.string().trim().min(5, 'Describe el servicio (mínimo 5 caracteres)').max(500),
  cliente: z.string().trim().min(2, 'Indica el cliente').max(200),
  rubro: z.enum(Object.keys(RUBRO_OBRA) as [RubroObra, ...RubroObra[]], { errorMap: () => ({ message: 'Selecciona la especialidad' }) }),
  especialidad: z.string(),
  monto: z.number({ required_error: 'Indica el monto', invalid_type_error: 'Indica el monto' }).positive('Debe ser mayor a 0').refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, 'Máximo 2 decimales'),
  fechaConformidad: z.string().min(1, 'Indica la fecha').refine((f) => !f || f <= hoyInput(), 'No puede ser futura'),
  tipoDocumento: z.string().trim().min(2, 'Indica el documento').max(80),
});
type FormData = z.infer<typeof schema>;
const DOCUMENTOS = ['Conformidad', 'Constancia', 'Contrato y conformidad', 'Comprobantes de pago'];

export function ExperienciaModal({ experiencia: e, candidato, onClose }: { experiencia?: Experiencia; candidato?: CandidatoExperiencia; onClose: () => void }) {
  const guardar = useGuardarExperiencia();
  const [archivo, setArchivo] = useState<File | null>(null);
  const base = e ?? candidato;
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, dirtyFields },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      objeto: base?.objeto ?? '',
      cliente: base?.cliente ?? '',
      rubro: base?.rubro ?? 'EDIFICACIONES',
      especialidad: e?.especialidad ?? '',
      monto: base?.monto,
      fechaConformidad: aInputFecha(base?.fechaConformidad),
      tipoDocumento: e?.tipoDocumento ?? 'Conformidad',
    },
  });

  const onSubmit = async (d: FormData) => {
    try {
      await guardar.mutateAsync({ id: e?.id, ...d, especialidad: (d.especialidad || null) as Especialidad | null, proyectoId: e ? e.proyectoId : (candidato?.proyectoId ?? null), archivo });
      onClose();
    } catch (error) {
      for (const [campo, message] of Object.entries(erroresDeCampo(error))) if (campo in schema.shape) setError(campo as keyof FormData, { message });
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={e ? 'Editar experiencia' : 'Registrar experiencia'}
      description={candidato ? 'Los datos vienen del proyecto. Revisa la fecha y adjunta la conformidad.' : undefined}
      cambiosSinGuardar={Object.keys(dirtyFields).length > 0 || !!archivo}
      footer={
        <>
          <CancelarModal disabled={guardar.isPending} />
          <Button type="submit" form="experiencia-form" loading={guardar.isPending}>
            Guardar
          </Button>
        </>
      }
    >
      <form id="experiencia-form" noValidate onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Textarea label="Servicio" rows={2} wrapperClassName="sm:col-span-2" placeholder="Ej. Expediente técnico: mejoramiento de la I.E. N.° 10125" error={errors.objeto?.message} {...register('objeto')} />
        <Input label="Cliente" wrapperClassName="sm:col-span-2" error={errors.cliente?.message} {...register('cliente')} />
        <Select label="Especialidad del RNP" error={errors.rubro?.message} {...register('rubro')}>
          {Object.entries(RUBRO_OBRA).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
        <Select label="Especialidad técnica" hint="Opcional" error={errors.especialidad?.message} {...register('especialidad')}>
          <option value="">Todas o varias</option>
          {Object.entries(ESPECIALIDAD).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </Select>
        <Input label="Monto (S/)" type="number" inputMode="decimal" step="0.01" min={0} className="cifra" error={errors.monto?.message} {...register('monto', { setValueAs: (v) => (v === '' || v == null ? undefined : Number(v)) })} />
        <Input label="Fecha de la conformidad" type="date" max={hoyInput()} error={errors.fechaConformidad?.message} {...register('fechaConformidad')} />
        <Input label="Documento que la acredita" list="documentos-experiencia" wrapperClassName="sm:col-span-2" error={errors.tipoDocumento?.message} {...register('tipoDocumento')} />
        <datalist id="documentos-experiencia">
          {DOCUMENTOS.map((d) => (
            <option key={d} value={d} />
          ))}
        </datalist>
        <div className="sm:col-span-2">
          <CampoArchivo label="Archivo" archivo={archivo} onChange={setArchivo} accept={FORMATOS_DOCUMENTO} guardado={e?.nombreArchivo} hint={e?.nombreArchivo ? 'Uno nuevo reemplaza al actual.' : 'Puedes adjuntarlo después.'} />
        </div>
      </form>
    </Modal>
  );
}
