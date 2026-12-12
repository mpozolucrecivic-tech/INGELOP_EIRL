import { Link } from 'react-router';
import { CalendarCheck2 } from 'lucide-react';
import { useVencimientos } from '@/api/vencimientos';
import { Card, CardHeader, EmptyState, ErrorState } from '@/components/ui/Display';
import { SkeletonBloque } from '@/components/ui/Skeleton';
import { ListaVencimientos } from './ListaVencimientos';

const MAXIMO = 7;

/** Inicio: lo vencido y lo que vence hasta el domingo */
export function VencimientosInicio() {
  const { data, isLoading, error, refetch } = useVencimientos({ rango: 'semana' });
  if (isLoading) return <SkeletonBloque lineas={5} />;
  if (error || !data) return <ErrorState error={error} onRetry={refetch} />;
  const { vencidos, semana } = data.conteos;
  return (
    <Card>
      <CardHeader
        title="Vencimientos de la semana"
        subtitle={semana ? [vencidos && `${vencidos} ya ${vencidos === 1 ? 'venció' : 'vencieron'}`, semana - vencidos > 0 && `${semana - vencidos} hasta el domingo`].filter(Boolean).join(' · ') : 'Nada vence hasta el domingo'}
        action={
          <Link to="/vencimientos" className="inline-flex items-center text-sm font-semibold text-brand-700 hover:underline max-sm:min-h-11">
            Ver todos
          </Link>
        }
      />
      {semana ? (
        <>
          <ListaVencimientos items={data.vencimientos.slice(0, MAXIMO)} />
          {semana > MAXIMO && (
            <Link to="/vencimientos?rango=semana" className="flex min-h-11 items-center justify-center border-t border-slate-200 px-5 text-sm font-semibold text-brand-700 hover:underline">
              Ver {semana - MAXIMO} más
            </Link>
          )}
        </>
      ) : (
        <EmptyState icon={<CalendarCheck2 className="size-6" />} title="Semana sin vencimientos" description="Mira los próximos 30 días en «Ver todos»." />
      )}
    </Card>
  );
}
