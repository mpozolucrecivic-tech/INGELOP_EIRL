import { useEffect, useRef, type ReactNode } from 'react';
import clsx from 'clsx';
import { Link } from 'react-router';
import { AlertTriangle, ArrowLeft, Loader2 } from 'lucide-react';
import { esNoEncontrado, mensajeError } from '@/api/client';

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx('rounded-lg border border-slate-200 bg-white', className)}>{children}</div>;
}

export function CardHeader({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
      <div className="min-w-0">
        <h3 className="font-semibold text-slate-900">{title}</h3>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

const badgeColors = {
  slate: 'bg-slate-100 text-slate-700 ring-slate-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  blue: 'bg-sky-50 text-sky-700 ring-sky-200',
  violet: 'bg-violet-50 text-violet-700 ring-violet-200',
};
export type BadgeColor = keyof typeof badgeColors;

export function Badge({ children, color = 'slate', className }: { children: ReactNode; color?: BadgeColor; className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset', badgeColors[color], className)}>
      {children}
    </span>
  );
}

export function Spinner({ label = 'Cargando…', className }: { label?: string; className?: string }) {
  return (
    <div className={clsx('flex items-center justify-center gap-2 py-12 text-sm text-slate-500', className)} role="status">
      <Loader2 className="size-5 animate-spin text-brand-600" />
      {label}
    </div>
  );
}

/**
 * Error al cargar. Si lo pedido no existe (404), reintentar no sirve: se ofrece `volverA` en su lugar.
 */
export function ErrorState({ error, onRetry, volverA }: { error: unknown; onRetry?: () => void; volverA?: { to: string; label: string } }) {
  const noExiste = esNoEncontrado(error);
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center">
      <AlertTriangle className="size-6 text-red-500" />
      <p className="text-sm font-medium text-red-800">{mensajeError(error, 'No se pudo cargar la información')}</p>
      {noExiste && volverA ? (
        <Link to={volverA.to} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-red-700 underline underline-offset-2">
          <ArrowLeft className="size-4" />
          {volverA.label}
        </Link>
      ) : (
        onRetry && !noExiste && (
          <button onClick={onRetry} className="min-h-11 text-sm font-semibold text-red-700 underline underline-offset-2">
            Reintentar
          </button>
        )
      )}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      {icon && <div className="mb-1 rounded-full bg-slate-100 p-3 text-slate-400">{icon}</div>}
      <p className="font-medium text-slate-700">{title}</p>
      {description && <p className="max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ProgressBar({ value, color = 'brand', className }: { value: number; color?: 'brand' | 'green' | 'red' | 'blue'; className?: string }) {
  const colors = { brand: 'bg-brand-500', green: 'bg-emerald-500', red: 'bg-red-500', blue: 'bg-sky-500' };
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={clsx('h-2 w-full overflow-hidden rounded-full bg-slate-100', className)} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
      <div className={clsx('h-full rounded-full transition-all', colors[color])} style={{ width: `${v}%` }} />
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'default',
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: 'default' | 'warning' | 'danger' | 'success';
}) {
  const tones = {
    default: 'bg-slate-100 text-slate-600',
    warning: 'bg-amber-100 text-amber-700',
    danger: 'bg-red-100 text-red-600',
    success: 'bg-emerald-100 text-emerald-700',
  };
  return (
    // El borde de color aparece solo cuando la cifra pide atención
    <Card className={clsx('p-4', tone === 'warning' && 'border-l-[3px] border-l-porvencer', tone === 'danger' && 'border-l-[3px] border-l-vencido')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-slate-600">{label}</p>
          <p className="cifra mt-1 truncate text-xl font-semibold text-slate-900 2xl:text-2xl">{value}</p>
        </div>
        {icon && <div className={clsx('rounded-lg p-2', tones[tone])}>{icon}</div>}
      </div>
      {hint && <div className="mt-2 text-xs text-slate-500">{hint}</div>}
    </Card>
  );
}

export function PageHeader({ title, subtitle, actions, children }: { title: string; subtitle?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6">
      {children}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">{title}</h1>
          {subtitle && <div className="mt-1 text-sm text-slate-600">{subtitle}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

/**
 * Tabla: en computadora es una tabla normal; en el celular cada fila se muestra como una tarjeta
 * con el nombre de la columna al lado de cada dato (los nombres se copian de la cabecera).
 */
export function Table({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLTableElement>(null);
  useEffect(() => {
    const tabla = ref.current;
    if (!tabla) return;
    const rotular = () => {
      const titulos = [...tabla.querySelectorAll('thead th')].map((th) => th.textContent?.trim() ?? '');
      tabla.querySelectorAll('tbody tr').forEach((tr) => {
        [...tr.children].forEach((celda, i) => {
          const el = celda as HTMLElement;
          const titulo = (el as HTMLTableCellElement).colSpan > 1 ? '' : titulos[i] ?? '';
          if (el.dataset.titulo !== titulo) el.dataset.titulo = titulo;
        });
      });
    };
    rotular();
    const obs = new MutationObserver(rotular);
    obs.observe(tabla, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, []);
  return (
    <div className="overflow-x-auto">
      <table ref={ref} className={clsx('tabla-movil w-full min-w-[600px] text-left text-sm', className)}>{children}</table>
    </div>
  );
}
export const th = 'px-4 py-2.5 text-xs font-semibold text-slate-600 bg-slate-50 border-b border-slate-200';
export const td = 'px-4 py-3 border-b border-slate-100 align-middle';
