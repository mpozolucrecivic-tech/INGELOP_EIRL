import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { FormProvider, useForm, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCalculoVersion, useGuardarBorrador, type CalculoVersion, type VersionInput } from '@/api/cotizaciones';
import { useAvisoSalida } from '@/lib/salida';
import type { Cotizacion, CotizacionVersion, Especialidad } from '@/types/api';

// ---------- Formulario de la versión en borrador (mismas reglas que la API) ----------

const numero = (mensaje: string) => z.number({ invalid_type_error: mensaje, required_error: mensaje });
const pct = numero('Indica el %').min(0, 'No puede ser negativo').max(100, 'Máximo 100');

const versionSchema = z.object({
  gastosGeneralesPct: pct,
  utilidadPct: pct,
  igvPct: pct,
  nota: z.string().trim().max(500, 'Máximo 500 caracteres'),
  partidas: z.array(
    z.object({
      clave: z.string(),
      tipo: z.enum(['ENTREGABLE', 'ESPECIALIDAD', 'OTRO']),
      descripcion: z.string().trim().min(2, 'Describe la partida').max(300, 'Máximo 300 caracteres'),
      especialidad: z.string(),
      esEntregable: z.boolean(),
      diasDesdeInicio: z.number({ invalid_type_error: 'Solo números' }).int('Días enteros').min(0, 'Mínimo 0').max(3650, 'Máximo 3650').nullable(),
      cantidad: numero('Indica la cantidad').positive('Mayor a 0'),
      unidad: z.string().trim().min(1, 'Indica la unidad').max(20, 'Máximo 20'),
      precioUnitario: numero('Indica el honorario').min(0, 'No puede ser negativo'),
    }),
  ),
  hitos: z.array(
    z.object({
      concepto: z.string().trim().min(2, 'Indica el concepto').max(200, 'Máximo 200 caracteres'),
      tipo: z.enum(['ADELANTO', 'ENTREGABLE', 'VALORIZACION', 'OTRO']),
      porcentaje: numero('Indica el %').gt(0, 'Mayor a 0').max(100, 'Máximo 100').refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, 'Máximo 2 decimales'),
      partidaClave: z.string(), // la partida se enlaza por su clave: borrar o reordenar no la descoloca
    }),
  ),
});
export type VersionForm = z.infer<typeof versionSchema>;

const nuevaClave = () => Math.random().toString(36).slice(2);
export const partidaVacia = (): VersionForm['partidas'][number] => ({
  clave: nuevaClave(),
  tipo: 'ENTREGABLE',
  descripcion: '',
  especialidad: '',
  esEntregable: true,
  diasDesdeInicio: null,
  cantidad: 1,
  unidad: 'glb',
  precioUnitario: undefined as unknown as number, // vacío hasta que se escriba
});

function aFormulario(v: CotizacionVersion): VersionForm {
  const claves = v.partidas.map((p) => `p${p.id}`);
  return {
    gastosGeneralesPct: v.gastosGeneralesPct,
    utilidadPct: v.utilidadPct,
    igvPct: v.igvPct,
    nota: v.nota ?? '',
    partidas: v.partidas.map((p, i) => ({
      clave: claves[i],
      tipo: p.tipo,
      descripcion: p.descripcion,
      especialidad: p.especialidad ?? '',
      esEntregable: p.esEntregable,
      diasDesdeInicio: p.diasDesdeInicio,
      cantidad: p.cantidad,
      unidad: p.unidad,
      precioUnitario: p.precioUnitario,
    })),
    hitos: v.hitos.map((h) => ({ concepto: h.concepto, tipo: h.tipo, porcentaje: h.porcentaje, partidaClave: h.partidaIndice !== null ? (claves[h.partidaIndice] ?? '') : '' })),
  };
}

function aVersion(d: VersionForm): VersionInput {
  const indice = new Map(d.partidas.map((p, i) => [p.clave, i]));
  return {
    ...d,
    nota: d.nota || null,
    partidas: d.partidas.map(({ clave: _clave, ...p }) => ({ ...p, especialidad: (p.especialidad || null) as Especialidad | null })),
    hitos: d.hitos.map(({ partidaClave, ...h }) => ({ ...h, partidaIndice: indice.get(partidaClave) ?? null })),
  };
}

// ---------- Contexto ----------

interface CotizacionContexto {
  cotizacion: Cotizacion;
  /** Versión en pantalla (la de borrador se edita; las enviadas solo se leen) */
  version: CotizacionVersion;
  editable: boolean;
  verVersion: (id: number) => void;
  sinGuardar: boolean;
  guardando: boolean;
  /** Guarda el borrador. Devuelve false si el formulario tiene errores o la API lo rechaza. */
  guardar: () => Promise<boolean>;
}

const Contexto = createContext<CotizacionContexto | null>(null);
const Calculo = createContext<CalculoVersion | null>(null);

export function useCotizacionActual() {
  const c = use(Contexto);
  if (!c) throw new Error('useCotizacionActual se usa dentro de <CotizacionProvider>');
  return c;
}

/** Totales y montos de la versión en pantalla, siempre calculados por la API */
export function useCalculo() {
  const c = use(Calculo);
  if (!c) throw new Error('useCalculo se usa dentro de <CotizacionProvider>');
  return c;
}

const deVersion = (v: CotizacionVersion): CalculoVersion => ({
  parciales: v.partidas.map((p) => p.parcial),
  totales: v.totales,
  montosHitos: v.hitos.map((h) => h.monto),
  sumaHitos: v.sumaHitos,
});

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** Pide los totales a la API 250 ms después de la última tecla; mientras tanto se ven los anteriores */
function CalculoEnVivo({ version, children }: { version: CotizacionVersion; children: ReactNode }) {
  const { control } = useFormContext<VersionForm>();
  const [gastosGeneralesPct, utilidadPct, igvPct, partidas, hitos] = useWatch({ control, name: ['gastosGeneralesPct', 'utilidadPct', 'igvPct', 'partidas', 'hitos'] });
  const actual = JSON.stringify({
    gastosGeneralesPct: num(gastosGeneralesPct),
    utilidadPct: num(utilidadPct),
    igvPct: num(igvPct),
    partidas: partidas.map((p) => ({ cantidad: num(p.cantidad), precioUnitario: num(p.precioUnitario) })),
    hitos: hitos.map((h) => ({ porcentaje: num(h.porcentaje) })),
  });
  const [pedido, setPedido] = useState(actual);
  useEffect(() => {
    const espera = window.setTimeout(() => setPedido(actual), 250);
    return () => window.clearTimeout(espera);
  }, [actual]);
  const datos = useMemo(() => JSON.parse(pedido), [pedido]);
  const { data } = useCalculoVersion(datos, true);
  const guardado = useMemo(() => deVersion(version), [version]);
  return <Calculo value={data ?? guardado}>{children}</Calculo>;
}

export function CotizacionProvider({ cotizacion, children }: { cotizacion: Cotizacion; children: ReactNode }) {
  const [elegida, setElegida] = useState<number | null>(null);
  const version = cotizacion.versiones.find((v) => v.id === elegida) ?? cotizacion.borrador ?? cotizacion.versiones[0];
  const final = ['GANADA', 'PERDIDA', 'DESIERTA'].includes(cotizacion.estado);
  const editable = !version.enviada && !final;
  const { mutateAsync, isPending } = useGuardarBorrador(cotizacion.id);

  const form = useForm<VersionForm>({ resolver: zodResolver(versionSchema), mode: 'onTouched', defaultValues: aFormulario(version) });
  const { reset, handleSubmit } = form;
  const sinGuardar = editable && form.formState.isDirty;
  // Solo al cambiar de versión: un refresco en segundo plano no debe borrar lo que se está escribiendo
  useEffect(() => reset(aFormulario(version)), [version.id, reset]);

  const guardar = useCallback(
    () =>
      new Promise<boolean>((resolver) => {
        void handleSubmit(
          async (datos) => {
            try {
              await mutateAsync(aVersion(datos));
              reset(datos); // lo guardado pasa a ser el punto de partida
              resolver(true);
            } catch {
              resolver(false); // el aviso de error lo muestra la mutación
            }
          },
          () => resolver(false),
        )();
      }),
    [handleSubmit, mutateAsync, reset],
  );

  const aviso = useAvisoSalida(sinGuardar);
  const valor = useMemo<CotizacionContexto>(
    () => ({ cotizacion, version, editable, verVersion: setElegida, sinGuardar, guardando: isPending, guardar }),
    [cotizacion, version, editable, sinGuardar, isPending, guardar],
  );
  const leido = useMemo(() => deVersion(version), [version]);

  return (
    <Contexto value={valor}>
      <FormProvider {...form}>{editable ? <CalculoEnVivo version={version}>{children}</CalculoEnVivo> : <Calculo value={leido}>{children}</Calculo>}</FormProvider>
      {aviso}
    </Contexto>
  );
}
