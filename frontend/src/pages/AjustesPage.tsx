import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useActualizarParametro, useParametros } from '@/api/parametros';
import { TextoAyuda } from '@/components/Common';
import { Button } from '@/components/ui/Button';
import { Badge, Card, CardHeader, ErrorState, PageHeader } from '@/components/ui/Display';
import { SkeletonBloque } from '@/components/ui/Skeleton';
import { formatFecha } from '@/lib/format';
import type { ParametroNegocio } from '@/types/api';

const GRUPOS: { titulo: string; descripcion: string; incluye: (clave: string) => boolean }[] = [
  { titulo: 'Cotizaciones e impuestos', descripcion: 'Se copian en cada versión nueva; las que ya existen no cambian.', incluye: (c) => /^(igv|gastos_generales|utilidad|detraccion|cotizacion_)/.test(c) },
  { titulo: 'Contrato', descripcion: 'Cartas fianza, adelanto y penalidad por mora.', incluye: (c) => /^(penalidad_|fianza_|amortizacion_)/.test(c) },
  { titulo: 'Costo de los proyectos', descripcion: 'Cuándo un proyecto se marca en ámbar o en rojo frente a su costo previsto.', incluye: (c) => /^costo_/.test(c) },
  { titulo: 'Avisos', descripcion: 'Con cuántos días de anticipación avisa la campana y cuándo algo se marca «por vencer».', incluye: () => true },
];

export default function AjustesPage() {
  const { data, isLoading, error, refetch } = useParametros();
  const pendientes = data?.filter((p) => !p.confirmado).length ?? 0;
  const usados = new Set<string>();

  return (
    <>
      <PageHeader title="Ajustes" subtitle="Porcentajes, plazos y avisos con los que calcula la intranet." />
      {pendientes > 0 && (
        <TextoAyuda>
          {pendientes} {pendientes === 1 ? 'valor está' : 'valores están'} por confirmar: son los que la intranet ya usaba. Revísalos con tu contador o con la norma vigente y márcalos como confirmados.
        </TextoAyuda>
      )}
      {isLoading ? (
        <div className="space-y-5">
          <SkeletonBloque lineas={5} />
          <SkeletonBloque lineas={5} />
        </div>
      ) : error || !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <div className="space-y-6">
          {GRUPOS.map((g) => {
            const filas = data.filter((p) => !usados.has(p.clave) && g.incluye(p.clave));
            filas.forEach((p) => usados.add(p.clave));
            if (!filas.length) return null;
            return (
              <Card key={g.titulo}>
                <CardHeader title={g.titulo} subtitle={g.descripcion} />
                <ul className="divide-y divide-slate-200">
                  {filas.map((p) => (
                    <FilaParametro key={`${p.clave}-${p.valor}-${p.fuente}`} p={p} />
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}

const control = 'h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/40 max-sm:h-11';

function FilaParametro({ p }: { p: ParametroNegocio }) {
  const actualizar = useActualizarParametro();
  const [valor, setValor] = useState(String(p.valor));
  const [fuente, setFuente] = useState(p.fuente ?? '');
  const soloModo = p.unidad === 'modo'; // hoy existe un único modo: se muestra, no se edita
  const cambio = valor !== String(p.valor) || fuente.trim() !== (p.fuente ?? '');
  const valido = valor.trim() !== '' && Number.isFinite(Number(valor)) && Number(valor) >= 0;

  return (
    <li>
      <form
        className="grid gap-x-4 gap-y-2 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,1.4fr)_9rem_minmax(0,1fr)_auto] lg:items-center"
        onSubmit={(e) => {
          e.preventDefault();
          if (cambio && valido) actualizar.mutate({ clave: p.clave, valor: Number(valor), fuente: fuente.trim() || null });
        }}
      >
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900">{p.descripcion}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            {p.confirmado ? (
              <span className="inline-flex items-center gap-1 text-aldia-texto">
                <CheckCircle2 className="size-3.5" aria-hidden /> Confirmado el {formatFecha(p.actualizadoEn)}
              </span>
            ) : (
              <Badge>por confirmar</Badge>
            )}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <span className="sr-only">{p.descripcion}</span>
          {soloModo ? (
            <span>Proporcional</span>
          ) : (
            <>
              <input className={`${control} cifra w-24 text-right`} type="number" min={0} step="any" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} aria-invalid={!valido} />
              {p.unidad === 'factor' ? '' : p.unidad}
            </>
          )}
        </label>
        <input className={`${control} w-full`} aria-label={`Fuente de: ${p.descripcion}`} placeholder="Norma o acuerdo de donde sale" maxLength={300} value={fuente} onChange={(e) => setFuente(e.target.value)} />
        <div className="flex justify-end gap-2 lg:w-32">
          {cambio ? (
            <Button type="submit" size="sm" disabled={!valido} loading={actualizar.isPending}>
              Guardar
            </Button>
          ) : (
            <Button size="sm" variant="secondary" loading={actualizar.isPending} onClick={() => actualizar.mutate({ clave: p.clave, confirmado: !p.confirmado })}>
              {p.confirmado ? 'Quitar marca' : 'Confirmar'}
            </Button>
          )}
        </div>
      </form>
    </li>
  );
}
