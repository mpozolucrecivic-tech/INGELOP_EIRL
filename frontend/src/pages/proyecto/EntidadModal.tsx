import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useRegistrarEntidad, type EntidadInput } from '@/api/consultoria';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { CancelarModal, Modal } from '@/components/ui/Modal';
import { aInputFecha, formatFecha, formatSoles, hoyInput } from '@/lib/format';
import { erroresDeCampo } from '@/api/client';
import type { Entregable } from '@/types/api';

export type PasoEntidad = 'PRESENTADO' | 'CONFORME';

/** Presentación a la entidad o su conformidad. La conformidad libera el cobro enlazado: se puede facturar enseguida. */
export function EntidadModal({ proyectoId, paso, onClose }: { proyectoId: number; paso: { entregable: Entregable; tipo: PasoEntidad } | null; onClose: () => void }) {
  const navigate = useNavigate();
  const registrar = useRegistrarEntidad(proyectoId);
  const [fecha, setFecha] = useState('');
  const [documento, setDocumento] = useState('');
  const e = paso?.entregable;
  const conforme = paso?.tipo === 'CONFORME';
  const porFacturar = conforme && e?.cobro?.estado === 'PROGRAMADO' ? e.cobro : null;

  useEffect(() => {
    if (!paso) return;
    setFecha(hoyInput());
    setDocumento('');
    registrar.reset();
    // Solo al abrir: `registrar` cambia en cada render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paso]);

  const guardar = async (facturar: boolean) => {
    const datos: EntidadInput = conforme ? { estado: 'CONFORME', fechaConformidad: fecha, documentoConformidad: documento.trim() || null } : { estado: 'PRESENTADO', fechaPresentacion: fecha };
    const r = await registrar.mutateAsync({ id: e!.id, datos });
    onClose();
    if (facturar && r.cobroPorFacturar) navigate(`/proyectos/${proyectoId}/recursos/cobros?cobro=${r.cobroPorFacturar}`);
  };
  const enviar = (facturar: boolean) => void guardar(facturar).catch(() => undefined);
  const errores = erroresDeCampo(registrar.error);

  return (
    <Modal
      open={!!paso}
      onClose={onClose}
      title={conforme ? 'Registrar la conformidad' : 'Registrar la presentación'}
      description={e?.nombre}
      cambiosSinGuardar={!!documento.trim()}
      footer={
        <>
          <CancelarModal disabled={registrar.isPending} />
          {porFacturar ? (
            <>
              <Button variant="secondary" disabled={!fecha || registrar.isPending} onClick={() => enviar(false)}>
                Solo guardar
              </Button>
              <Button type="submit" form="entidad-form" loading={registrar.isPending} disabled={!fecha}>
                Guardar y facturar
              </Button>
            </>
          ) : (
            <Button type="submit" form="entidad-form" loading={registrar.isPending} disabled={!fecha}>
              Guardar
            </Button>
          )}
        </>
      }
    >
      <form
        id="entidad-form"
        noValidate
        className="space-y-4"
        onSubmit={(ev) => {
          ev.preventDefault();
          enviar(!!porFacturar);
        }}
      >
        <Input
          label={conforme ? 'Fecha de la conformidad' : 'Fecha de presentación'}
          type="date"
          value={fecha}
          min={conforme ? aInputFecha(e?.fechaPresentacion) || undefined : undefined}
          max={conforme ? hoyInput() : undefined}
          onChange={(ev) => setFecha(ev.target.value)}
          error={errores.fechaConformidad ?? errores.fechaPresentacion}
          hint={conforme && e?.fechaPresentacion ? `Se presentó el ${formatFecha(e.fechaPresentacion)}` : undefined}
        />
        {conforme && <Input label="Documento de conformidad" placeholder="Ej. Informe N.° 045-2026-MDP/GDU" value={documento} onChange={(ev) => setDocumento(ev.target.value)} error={errores.documentoConformidad} hint="Opcional" />}
        {porFacturar && (
          <p className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
            Libera el cobro «{porFacturar.concepto}», <span className="cifra">{formatSoles(porFacturar.monto)}</span>.
          </p>
        )}
      </form>
    </Modal>
  );
}
