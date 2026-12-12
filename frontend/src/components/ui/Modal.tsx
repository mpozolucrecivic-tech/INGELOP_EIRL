import { createContext, use, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { X } from 'lucide-react';
import { Button, IconButton } from './Button';
import { useCapaModal } from './useCapaModal';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /**
   * Hay cambios sin guardar (p. ej. formState.isDirty): cerrar con Escape, la X, el fondo o
   * <CancelarModal /> pide confirmación antes de descartarlos.
   */
  cambiosSinGuardar?: boolean;
}

const widths = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-3xl' };

/** Cierre del modal que lo contiene, ya con el aviso de cambios sin guardar */
const CierreModal = createContext<(() => void) | null>(null);

export function Modal({ open, onClose, title, description, children, footer, size = 'md', cambiosSinGuardar = false }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const { confirm, dialog } = useConfirm();

  const pedirCierre = () => {
    if (!cambiosSinGuardar) return onClose();
    confirm({
      title: 'Descartar cambios',
      message: 'Hay cambios sin guardar en este formulario. Si lo cierras, se perderán.',
      confirmText: 'Descartar cambios',
      onConfirm: onClose,
    });
  };

  // Si el modal se cierra (o deja de haber cambios) con el aviso abierto, el aviso no debe reaparecer después
  useEffect(() => {
    if (!open || !cambiosSinGuardar) confirm(null);
  }, [open, cambiosSinGuardar, confirm]);

  // Enfoca el primer campo del modal, solo al abrirlo
  useCapaModal(open, panelRef, pedirCierre, 'input, select, textarea, button:not([aria-label="Cerrar"])');

  if (!open) return null;

  return (
    <CierreModal value={pedirCierre}>
      {createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={pedirCierre} aria-hidden />
          <div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            className={clsx(
              'relative flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl',
              widths[size],
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
              <div>
                <h2 id={titleId} className="text-base font-semibold text-slate-900">
                  {title}
                </h2>
                {description && <p id={descriptionId} className="mt-0.5 text-sm text-slate-500">{description}</p>}
              </div>
              <IconButton label="Cerrar" onClick={pedirCierre}>
                <X className="size-4" />
              </IconButton>
            </div>
            <div className="overflow-y-auto px-5 py-4">{children}</div>
            {footer && <div className="flex justify-end gap-2 border-t border-slate-200 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>}
          </div>
        </div>,
        document.body,
      )}
      {cambiosSinGuardar && dialog}
    </CierreModal>
  );
}

/** «Cancelar» del pie de un Modal: lo cierra pasando por el aviso de cambios sin guardar */
export function CancelarModal({ disabled }: { disabled?: boolean }) {
  const cerrar = use(CierreModal);
  return (
    <Button variant="secondary" onClick={() => cerrar?.()} disabled={disabled}>
      Cancelar
    </Button>
  );
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  tone?: 'primary' | 'danger';
  onConfirm: () => Promise<unknown> | void;
}

/** Diálogo de confirmación para acciones destructivas */
export function useConfirm() {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const [loading, setLoading] = useState(false);

  const dialog = (
    <Modal
      open={!!opts}
      onClose={() => !loading && setOpts(null)}
      title={opts?.title ?? ''}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => setOpts(null)} disabled={loading}>
            Cancelar
          </Button>
          <Button
            variant={opts?.tone ?? 'danger'}
            loading={loading}
            onClick={async () => {
              if (!opts) return;
              setLoading(true);
              try {
                await opts.onConfirm();
                setOpts(null);
              } catch {
                /* el toast de error lo muestra la mutación */
              } finally {
                setLoading(false);
              }
            }}
          >
            {opts?.confirmText ?? 'Eliminar'}
          </Button>
        </>
      }
    >
      <p className="text-sm text-slate-600">{opts?.message}</p>
    </Modal>
  );

  return { confirm: setOpts, dialog, abierto: !!opts };
}
