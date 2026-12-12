import { useFormContext } from 'react-hook-form';
import { PorConfirmar } from '@/components/PorConfirmar';
import { Card, CardHeader } from '@/components/ui/Display';
import { formatNumero, formatSoles } from '@/lib/format';
import { useCalculo, useCotizacionActual, type VersionForm } from './CotizacionProvider';

const aNumero = (v: unknown) => (v === '' || v == null ? undefined : Number(v));

type CampoPct = 'gastosGeneralesPct' | 'utilidadPct' | 'igvPct';

/** El porcentaje se edita en el borrador y solo se lee en una versión enviada */
function Porcentaje({ campo, etiqueta }: { campo: CampoPct; etiqueta: string }) {
  const { version, editable } = useCotizacionActual();
  const {
    register,
    formState: { errors },
  } = useFormContext<VersionForm>();
  if (!editable) return <span className="cifra text-slate-700">{formatNumero(version[campo])} %</span>;
  return (
    <span className="inline-flex items-center gap-1">
      <input
        type="number"
        inputMode="decimal"
        min={0}
        max={100}
        step="0.01"
        aria-label={`${etiqueta} (%)`}
        aria-invalid={!!errors[campo]}
        title={errors[campo]?.message}
        className={`cifra h-8 w-16 rounded-md border bg-white px-2 text-right text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/40 max-sm:h-11 ${errors[campo] ? 'border-red-500' : 'border-slate-300'}`}
        {...register(campo, { setValueAs: aNumero })}
      />
      %
    </span>
  );
}

function Linea({ etiqueta, campo, monto }: { etiqueta: string; campo?: CampoPct; monto: number }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-sm">
      <dt className="flex items-center gap-2 text-slate-700">
        {etiqueta}
        {campo && <Porcentaje campo={campo} etiqueta={etiqueta} />}
      </dt>
      <dd className="cifra text-right text-slate-900">{formatSoles(monto)}</dd>
    </div>
  );
}

export function Resumen() {
  const { version } = useCotizacionActual();
  const { totales } = useCalculo();
  return (
    <Card>
      <CardHeader title={`Resumen de la versión ${version.numero}`} action={<PorConfirmar claves={['gastos_generales_pct', 'utilidad_pct', 'igv_pct']} />} />
      <dl className="px-5 py-3">
        <Linea etiqueta="Honorarios" monto={totales.costoDirecto} />
        <Linea etiqueta="Gastos generales" campo="gastosGeneralesPct" monto={totales.gastosGenerales} />
        <Linea etiqueta="Utilidad" campo="utilidadPct" monto={totales.utilidad} />
        <Linea etiqueta="Subtotal" monto={totales.subtotal} />
        <Linea etiqueta="IGV" campo="igvPct" monto={totales.igv} />
        <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-slate-300 pt-3">
          <dt className="font-semibold text-slate-900">Total</dt>
          <dd className="cifra text-xl font-semibold text-slate-950">{formatSoles(totales.total)}</dd>
        </div>
      </dl>
    </Card>
  );
}
