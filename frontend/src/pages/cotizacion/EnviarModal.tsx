import { useState } from 'react';
import { CheckCircle2, CircleAlert } from 'lucide-react';
import { useEnviarCotizacion } from '@/api/cotizaciones';
import { Button } from '@/components/ui/Button';
import { CancelarModal, Modal } from '@/components/ui/Modal';
import { formatNumero, formatSoles } from '@/lib/format';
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
  const listo = requisitos.every((r) => r.ok);

  const confirmar = async () => {
    setOcupado(true);
    try {
      if (sinGuardar && !(await guardar())) return onClose(); // los errores quedan marcados en el formulario
      await enviar.mutateAsync();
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
      </ul>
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
