import { Link } from 'react-router';
import { useParametros } from '@/api/parametros';

/** Aviso junto a un porcentaje o plazo que la empresa todavía no confirmó en Ajustes › Parámetros */
export function PorConfirmar({ claves }: { claves: string[] }) {
  const { data } = useParametros();
  const pendientes = data?.filter((p) => claves.includes(p.clave) && !p.confirmado);
  if (!pendientes?.length) return null;
  return (
    <Link
      to="/ajustes"
      title={`Por confirmar con la empresa: ${pendientes.map((p) => p.descripcion).join(' · ')}`}
      className="inline-flex items-center rounded border border-dashed border-slate-400 px-1.5 py-0.5 text-xs font-medium text-slate-600 hover:border-slate-600 hover:text-slate-900 max-sm:min-h-11 max-sm:px-3"
    >
      por confirmar
    </Link>
  );
}
