import { Link } from 'react-router';
import { GastoMensualChart } from '@/components/Charts';
import { Card, CardHeader } from '@/components/ui/Display';
import { formatMes, formatSoles } from '@/lib/format';

/** Lo que entró cada mes: una sola serie, con su tabla de datos para quien no puede usar el gráfico */
export function CobradoMensual({ data, className }: { data: { mes: string; monto: number }[]; className?: string }) {
  const total = data.reduce((s, m) => s + m.monto, 0);
  return (
    <Card className={className}>
      <CardHeader
        title="Cobrado por mes"
        subtitle={total > 0 ? `${formatSoles(total)} en los últimos ${data.length} meses` : `Sin cobros en los últimos ${data.length} meses`}
        action={
          <Link to="/cobros" className="inline-flex items-center text-sm font-semibold text-brand-700 hover:underline max-sm:min-h-11">
            Ver cobros
          </Link>
        }
      />
      {total > 0 ? (
        <div className="p-4">
          <GastoMensualChart data={data} serie="Cobrado" />
          <details className="mt-2 text-sm">
            <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-slate-700 hover:text-slate-900">Ver como tabla</summary>
            <dl className="grid max-w-sm grid-cols-[1fr_auto] gap-x-6 gap-y-1 pb-2 text-slate-700">
              {data.map((m) => (
                <div key={m.mes} className="contents">
                  <dt>{formatMes(m.mes)}</dt>
                  <dd className="cifra text-right">{formatSoles(m.monto)}</dd>
                </div>
              ))}
            </dl>
          </details>
        </div>
      ) : (
        <p className="px-5 py-8 text-center text-sm text-slate-600">Cuando registres un cobro como «Cobrado», aparecerá aquí en el mes del pago.</p>
      )}
    </Card>
  );
}
