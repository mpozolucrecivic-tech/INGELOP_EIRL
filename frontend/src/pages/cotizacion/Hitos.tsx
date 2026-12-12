import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import { Button, IconButton } from '@/components/ui/Button';
import { Card, CardHeader, Table, td, th } from '@/components/ui/Display';
import { EstadoPlazo } from '@/components/ui/EstadoPlazo';
import { Input, Select } from '@/components/ui/Field';
import { formatNumero, formatSoles, TIPO_COBRO } from '@/lib/format';
import type { TipoCobro } from '@/types/api';
import { useCalculo, useCotizacionActual, type VersionForm } from './CotizacionProvider';

const aNumero = (v: unknown) => (v === '' || v == null ? undefined : Number(v));

export function Hitos() {
  const { editable } = useCotizacionActual();
  return editable ? <HitosEditables /> : <HitosLectura />;
}

function HitosLectura() {
  const { version } = useCotizacionActual();
  return (
    <Card>
      <CardHeader title="Forma de pago" />
      {version.hitos.length ? (
        <Table>
          <thead>
            <tr>
              <th className={th}>Hito</th>
              <th className={th}>Tipo</th>
              <th className={`${th} text-right`}>Porcentaje</th>
              <th className={`${th} text-right`}>Monto con IGV</th>
            </tr>
          </thead>
          <tbody>
            {version.hitos.map((h) => (
              <tr key={h.id}>
                <td className={`${td} font-medium text-slate-900`}>{h.concepto}</td>
                <td className={td}>{TIPO_COBRO[h.tipo]}</td>
                <td className={`${td} cifra text-right`}>{formatNumero(h.porcentaje)} %</td>
                <td className={`${td} cifra text-right`}>{formatSoles(h.monto)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <p className="px-5 py-8 text-center text-sm text-slate-600">Esta versión no tiene forma de pago.</p>
      )}
    </Card>
  );
}

function HitosEditables() {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<VersionForm>();
  const { fields, append, remove } = useFieldArray({ control, name: 'hitos' });
  const partidas = useWatch({ control, name: 'partidas' });
  const { montosHitos, sumaHitos } = useCalculo();
  const falta = Math.round((100 - sumaHitos) * 100) / 100;
  const agregar = () =>
    append(
      { concepto: fields.length ? '' : 'Adelanto', tipo: fields.length ? 'ENTREGABLE' : 'ADELANTO', porcentaje: undefined as unknown as number, partidaClave: '' },
      { shouldFocus: true, focusName: `hitos.${fields.length}.${fields.length ? 'concepto' : 'porcentaje'}` },
    );

  return (
    <Card>
      <CardHeader
        title="Forma de pago"
        subtitle="Cada hito será un cobro programado del proyecto. Deben sumar 100 %."
        action={
          <Button size="sm" variant="secondary" icon={<Plus className="size-4" />} onClick={agregar}>
            Hito
          </Button>
        }
      />
      {fields.length > 0 && (
        <ol className="divide-y divide-slate-200">
          {fields.map((f, i) => {
            const e = errors.hitos?.[i];
            return (
              <li key={f.id} className="grid grid-cols-2 gap-3 px-4 py-4 sm:grid-cols-12 sm:px-5" aria-label={`Hito ${i + 1}`}>
                <Input label="Concepto" wrapperClassName="col-span-2 sm:col-span-7" placeholder="Ej. Conformidad del primer entregable" error={e?.concepto?.message} {...register(`hitos.${i}.concepto`)} />
                <Select label="Tipo" wrapperClassName="col-span-2 sm:col-span-5" {...register(`hitos.${i}.tipo`)}>
                  {/* Las valorizaciones de supervisión están pendientes de definir con la empresa */}
                  {(Object.keys(TIPO_COBRO) as TipoCobro[])
                    .filter((t) => t !== 'VALORIZACION' || f.tipo === 'VALORIZACION')
                    .map((t) => (
                      <option key={t} value={t}>
                        {TIPO_COBRO[t]}
                      </option>
                    ))}
                </Select>
                <Select label="Se paga con la conformidad de" wrapperClassName="col-span-2 sm:col-span-5" {...register(`hitos.${i}.partidaClave`)}>
                  <option value="">Sin partida enlazada</option>
                  {partidas.map((p, j) => (
                    <option key={p.clave} value={p.clave}>
                      {j + 1}. {p.descripcion || 'Sin descripción'}
                    </option>
                  ))}
                </Select>
                <Input label="Porcentaje" type="number" inputMode="decimal" min={0} max={100} step="0.01" wrapperClassName="sm:col-span-2" className="cifra text-right" error={e?.porcentaje?.message} {...register(`hitos.${i}.porcentaje`, { setValueAs: aNumero })} />
                <div className="text-right sm:col-span-4">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">Monto</span>
                  <output className="cifra flex h-11 items-center justify-end text-sm font-semibold text-slate-900 sm:h-10">{formatSoles(montosHitos[i] ?? 0)}</output>
                </div>
                <div className="col-span-2 flex justify-end sm:col-span-1 sm:self-end">
                  <IconButton label={`Quitar el hito ${i + 1}`} onClick={() => remove(i)} className="sm:mb-1">
                    <Trash2 className="size-4" />
                  </IconButton>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 sm:px-5" aria-live="polite">
        <span className="text-sm text-slate-700">
          Suma <span className="cifra font-semibold text-slate-900">{formatNumero(sumaHitos)} %</span>
        </span>
        {falta === 0 ? (
          <EstadoPlazo nivel="aldia">Completa</EstadoPlazo>
        ) : (
          <EstadoPlazo nivel="porvencer">{falta > 0 ? `Falta ${formatNumero(falta)} %` : `Sobra ${formatNumero(-falta)} %`}</EstadoPlazo>
        )}
      </div>
    </Card>
  );
}
