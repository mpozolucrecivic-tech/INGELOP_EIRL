import { useState } from 'react';
import { Link } from 'react-router';
import { AlertTriangle, CheckCircle2, CircleAlert } from 'lucide-react';
import { useEnviarCotizacion } from '@/api/cotizaciones';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Field';
import { CancelarModal, Modal } from '@/components/ui/Modal';
import { formatNumero, formatSoles } from '@/lib/format';
import { textoRnp } from '@/lib/rnp';
import { useCalculo, useCotizacionActual } from './CotizacionProvider';

/**
 * Repasa lo que exige la API antes de enviar (§1.4) y guarda el borrador si hace falta.
 * La intranet no manda correos al cliente: registra que se envió y congela la versión.
 */
export function EnviarModal({ open, onClose, onEditarDatos }: { open: boolean; onClose: () => void; onEditarDatos: () => void }) {
  const { cotizacion: c, version, guardar, sinGuardar } = useCotizacionActual();
  const { totales, sumaHitos, parciales } = useCalculo();
  const enviar = useEnviarCotizacion(c.id);
  const [ocupado, setOcupado] = useState(false);
  const requisitos = [
    { ok: parciales.length > 0 && totales.total > 0, texto: parciales.length ? `Total de ${formatSoles(totales.total)} con IGV` : 'Agrega al menos una partida con honorario' },
    { ok: sumaHitos === 100, texto: sumaHitos === 100 ? 'La forma de pago suma 100 %' : `La forma de pago suma ${formatNumero(sumaHitos)} % y debe sumar 100 %` },
    { ok: c.plazoDias > 0, texto: c.plazoDias > 0 ? `Plazo de ${c.plazoDias} días` : 'Falta el plazo de ejecución' },
  ];
  const [motivo, setMotivo] = useState('');
  const rnp = textoRnp(c.rnp, c.rubro);
  const faltaMotivo = !!c.rnp.problema && motivo.trim().length < 10;
  const listo = requisitos.every((r) => r.ok) && !faltaMotivo;

  const confirmar = async () => {
    setOcupado(true);
    try {
      if (sinGuardar && !(await guardar())) return onClose(); // los errores quedan marcados en el formulario
      await enviar.mutateAsync(c.rnp.problema ? motivo.trim() : undefined);
      onClose();
    } catch {
      /* el aviso de error lo muestra la mutación */
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !ocupado && onClose()}
      title={`Enviar la versión ${version.numero} de ${c.codigo}`}
      footer={
        <>
          <CancelarModal disabled={ocupado} />
          <Button loading={ocupado} disabled={!listo} onClick={() => void confirmar()}>
            Marcar como enviada
          </Button>
        </>
      }
    >
      <ul className="space-y-2">
        {requisitos.map((r) => (
          <li key={r.texto} className="flex items-start gap-2 text-sm text-slate-800">
            {r.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-aldia" aria-hidden /> : <CircleAlert className="mt-0.5 size-4 shrink-0 text-vencido" aria-hidden />}
            <span>
              <span className="sr-only">{r.ok ? 'Listo: ' : 'Pendiente: '}</span>
              {r.texto}
            </span>
          </li>
        ))}
        <li className="flex items-start gap-2 text-sm text-slate-800">
          {rnp.nivel === 'aldia' ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-aldia" aria-hidden /> : rnp.nivel === 'porvencer' ? <AlertTriangle className="mt-0.5 size-4 shrink-0 text-porvencer" aria-hidden /> : <CircleAlert className="mt-0.5 size-4 shrink-0 text-vencido" aria-hidden />}
          <span>
            {rnp.texto}{' '}
            {rnp.nivel !== 'aldia' && (
              <Link to="/empresa/capacidad" className="inline-flex items-center font-medium text-brand-700 hover:underline max-sm:min-h-11">
                Ver RNP
              </Link>
            )}
          </span>
        </li>
      </ul>
      {c.rnp.problema && (
        <Textarea
          label="Motivo para enviarla de todos modos"
          wrapperClassName="mt-4"
          rows={2}
          maxLength={500}
          placeholder="Ej. Se postula en consorcio con una empresa que tiene la categoría"
          hint="Mínimo 10 caracteres. Queda en la cotización y en la auditoría."
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
        />
      )}
      {c.plazoDias <= 0 && (
        <Button
          variant="secondary"
          size="sm"
          className="mt-3"
          onClick={() => {
            onClose();
            onEditarDatos();
          }}
        >
          Indicar el plazo
        </Button>
      )}
      <p className="mt-4 text-sm text-slate-600">
        La intranet no manda el correo al cliente: aquí registras que ya se la enviaste. Desde hoy cuentan los {c.validezDias} días de validez, y la versión queda congelada. Para cambiarla, crea una versión nueva.
      </p>
    </Modal>
  );
}
