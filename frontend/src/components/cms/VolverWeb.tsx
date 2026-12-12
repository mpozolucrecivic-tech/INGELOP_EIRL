import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';

/** Enlace de regreso a «Mi página web» para las pantallas que se abren desde allí */
export function VolverWeb() {
  return (
    <Link to="/cms" className="mb-3 inline-flex min-h-11 items-center gap-1.5 sm:min-h-0 text-sm font-medium text-slate-600 hover:text-brand-700">
      <ArrowLeft className="size-4" />
      Mi página web
    </Link>
  );
}
