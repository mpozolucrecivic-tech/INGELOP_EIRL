import { useFieldArray, useFormContext } from 'react-hook-form';
import { ListPlus, Plus, Trash2 } from 'lucide-react';
import { Button, IconButton } from '@/components/ui/Button';
import { Badge, Card, CardHeader, EmptyState, Table, td, th } from '@/components/ui/Display';
import { Input, Select } from '@/components/ui/Field';
import { ESPECIALIDAD, formatNumero, formatSoles, TIPO_PARTIDA } from '@/lib/format';
import type { Especialidad, TipoPartida } from '@/types/api';
import { partidaVacia, useCalculo, useCotizacionActual, type VersionForm } from './CotizacionProvider';

const aNumero = (v: unknown) => (v === '' || v == null ? undefined : Number(v));
const aNumeroONulo = (v: unknown) => (v === '' || v == null ? null : Number(v));

export function Partidas() {
  const { editable } = useCotizacionActual();
  return editable ? <PartidasEditables /> : <PartidasLectura />;
}

function PartidasLectura() {
  const { version } = useCotizacionActual();
  return (
    <Card>
      <CardHeader title="Partidas de honorarios" />
      {version.partidas.length ? (
        <Table>
          <thead>
            <tr>
              <th className={th}>Descripción</th>
              <th className={th}>Día</th>
              <th className={`${th} text-right`}>Cantidad</th>
              <th className={`${th} text-right`}>Honorario</th>
              <th className={`${th} text-right`}>Parcial</th>
            </tr>
          </thead>
          <tbody>
            {version.partidas.map((p) => (
              <tr key={p.id}>
                <td className={td}>
                  <span className="font-medium text-slate-900">{p.descripcion}</span>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    {p.especialidad ? ESPECIALIDAD[p.especialidad].label : TIPO_PARTIDA[p.tipo]}
                    {p.esEntregable && <Badge>Entregable</Badge>}
                  </p>
                </td>
                <td className={`${td} cifra`}>{p.diasDesdeInicio ?? '—'}</td>
                <td className={`${td} cifra text-right`}>
                  {formatNumero(p.cantidad)} {p.unidad}
                </td>
                <td className={`${td} cifra text-right`}>{formatSoles(p.precioUnitario)}</td>
                <td className={`${td} cifra text-right font-medium`}>{formatSoles(p.parcial)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <p className="px-5 py-8 text-center text-sm text-slate-600">Esta versión no tiene partidas.</p>
      )}
    </Card>
  );
}

function PartidasEditables() {
  const { control } = useFormContext<VersionForm>();
  const { fields, append, remove } = useFieldArray({ control, name: 'partidas' });
  const agregar = () => append(partidaVacia(), { shouldFocus: true, focusName: `partidas.${fields.length}.descripcion` });

  return (
    <Card>
      <CardHeader
        title="Partidas de honorarios"
        subtitle="Las marcadas como entregable se crean solas en el proyecto al ganar la cotización."
        action={
          fields.length > 0 && (
            <Button size="sm" variant="secondary" icon={<Plus className="size-4" />} onClick={agregar}>
              Partida
            </Button>
          )
        }
      />
      {fields.length ? (
        <ol className="divide-y divide-slate-200">
          {fields.map((f, i) => (
            <FilaPartida key={f.id} indice={i} onQuitar={() => remove(i)} />
          ))}
        </ol>
      ) : (
        <EmptyState
          icon={<ListPlus className="size-6" />}
          title="Agrega lo que vas a cobrar"
          description="Una partida por entregable o por especialidad, con su honorario sin gastos generales, utilidad ni IGV."
          action={
            <Button icon={<Plus className="size-4" />} onClick={agregar}>
              Agregar partida
            </Button>
          }
        />
      )}
    </Card>
  );
}

function FilaPartida({ indice, onQuitar }: { indice: number; onQuitar: () => void }) {
  const {
    register,
    formState: { errors },
  } = useFormContext<VersionForm>();
  const { parciales } = useCalculo();
  const e = errors.partidas?.[indice];
  const n = `partidas.${indice}` as const;
  return (
    <li className="grid grid-cols-2 gap-3 px-4 py-4 sm:grid-cols-12 sm:px-5">
      <div className="col-span-2 flex items-start gap-3 sm:col-span-12">
        <Input label={`Partida ${indice + 1}`} wrapperClassName="min-w-0 flex-1" placeholder="Ej. Estudio de topografía" error={e?.descripcion?.message} {...register(`${n}.descripcion`)} />
        <IconButton label={`Quitar la partida ${indice + 1}`} onClick={onQuitar} className="mt-7">
          <Trash2 className="size-4" />
        </IconButton>
      </div>
      <Select label="Se cobra" wrapperClassName="sm:col-span-4" {...register(`${n}.tipo`)}>
        {(Object.keys(TIPO_PARTIDA) as TipoPartida[]).map((t) => (
          <option key={t} value={t}>
            {TIPO_PARTIDA[t]}
          </option>
        ))}
      </Select>
      <Select label="Especialidad" wrapperClassName="sm:col-span-4" {...register(`${n}.especialidad`)}>
        <option value="">Sin especialidad</option>
        {(Object.keys(ESPECIALIDAD) as Especialidad[]).map((k) => (
          <option key={k} value={k}>
            {ESPECIALIDAD[k].label}
          </option>
        ))}
      </Select>
      <label className="flex min-h-11 items-center gap-2 self-end text-sm text-slate-700 sm:col-span-2 sm:min-h-10">
        <input type="checkbox" className="size-4 accent-brand-600" {...register(`${n}.esEntregable`)} />
        Entregable
      </label>
      <Input label="Día límite" type="number" inputMode="numeric" min={0} wrapperClassName="sm:col-span-2" className="cifra text-right" title="Días desde el inicio del contrato" error={e?.diasDesdeInicio?.message} {...register(`${n}.diasDesdeInicio`, { setValueAs: aNumeroONulo })} />
      <Input label="Cantidad" type="number" inputMode="decimal" min={0} step="0.01" wrapperClassName="sm:col-span-2 sm:col-start-1" className="cifra text-right" error={e?.cantidad?.message} {...register(`${n}.cantidad`, { setValueAs: aNumero })} />
      <Input label="Unidad" wrapperClassName="sm:col-span-2" error={e?.unidad?.message} {...register(`${n}.unidad`)} />
      <Input label="Honorario unitario (S/)" type="number" inputMode="decimal" min={0} step="0.01" wrapperClassName="sm:col-span-4" className="cifra text-right" error={e?.precioUnitario?.message} {...register(`${n}.precioUnitario`, { setValueAs: aNumero })} />
      <div className="text-right sm:col-span-4">
        <span className="mb-1.5 block text-sm font-medium text-slate-700">Parcial</span>
        <output className="cifra flex h-11 items-center justify-end text-sm font-semibold text-slate-900 sm:h-10">{formatSoles(parciales[indice] ?? 0)}</output>
      </div>
    </li>
  );
}
