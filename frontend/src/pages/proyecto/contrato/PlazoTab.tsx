import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CalendarClock, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { erroresDeCampo } from '@/api/client';
import { useCrearAmpliacion, useEliminarAmpliacion, usePenalidad, usePlazo, useResolverAmpliacion } from '@/api/contrato';
import { useParametro } from '@/api/parametros';
import { TextoAyuda } from '@/components/Common';
import { PorConfirmar } from '@/components/PorConfirmar';
import { Button, IconButton } from '@/components/ui/Button';
import { Badge, Card, CardHeader, EmptyState, ErrorState, StatCard, Table, td, th } from '@/components/ui/Display';
import { EstadoPlazo } from '@/components/ui/EstadoPlazo';
import { SkeletonBloque, SkeletonCifras } from '@/components/ui/Skeleton';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { Modal, useConfirm } from '@/components/ui/Modal';
import { useAuth } from '@/context/AuthContext';
import { ESTADO_AMPLIACION, formatFecha, formatNumero, formatSoles, hoyInput } from '@/lib/format';
import { useEnPausa } from '@/lib/useEnPausa';
import type { AmpliacionPlazo, FactorPenalidad } from '@/types/api';

export default function PlazoTab({ proyectoId }: { proyectoId: number }) {
  const { esAdmin } = useAuth();
  const { data, isLoading, error, refetch } = usePlazo(proyectoId);
  const eliminar = useEliminarAmpliacion(proyectoId);
  const { confirm, dialog } = useConfirm();
  const [solicitando, setSolicitando] = useState(false);
  const [resolviendo, setResolviendo] = useState<AmpliacionPlazo | null>(null);

  const aviso = useParametro('aviso_plazo_proyecto_dias')?.valor ?? 0;

  if (isLoading)
    return (
      <div className="space-y-6">
        <SkeletonCifras cantidad={3} />
        <SkeletonBloque />
      </div>
    );
  if (error || !data) return <ErrorState error={error} onRetry={refetch} />;
  const p = data.plazo;

  return (
    <div className="space-y-6">
      <TextoAyuda>
        El plazo del contrato y sus ampliaciones. Al <b>aprobar</b> una ampliación, la fecha de término del proyecto se corre los días aprobados; si se elimina, vuelve atrás.
      </TextoAyuda>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Plazo original" value={`${formatNumero(p.plazoOriginalDias)} días`} hint={`${formatFecha(p.fechaInicio)} → ${formatFecha(p.fechaFinOriginal)}`} />
        <StatCard
          label="Plazo vigente"
          value={`${formatNumero(p.plazoVigenteDias)} días`}
          hint={p.diasAmpliados ? `+${p.diasAmpliados} días ampliados · termina el ${formatFecha(p.fechaFin)}` : `Termina el ${formatFecha(p.fechaFin)}`}
        />
        <StatCard
          label={p.diasRestantes < 0 ? 'Días de atraso' : 'Días restantes'}
          value={formatNumero(Math.abs(p.diasRestantes))}
          tone={p.diasRestantes < 0 ? 'danger' : p.diasRestantes <= aviso ? 'warning' : 'default'}
          hint={p.diasRestantes < 0 ? 'Pasó la fecha de término vigente' : 'Hasta la fecha de término vigente'}
        />
      </div>

      <Card>
        <CardHeader
          title="Ampliaciones de plazo"
          action={
            esAdmin && (
              <Button size="sm" icon={<Plus className="size-4" />} onClick={() => setSolicitando(true)}>
                Solicitud
              </Button>
            )
          }
        />
        {!data.ampliaciones.length ? (
          <EmptyState icon={<CalendarClock className="size-6" />} title="Sin ampliaciones" description="Registra cada solicitud de ampliación de plazo y su resolución." />
        ) : (
          <Table>
            <thead>
              <tr>
                <th className={th}>N.°</th>
                <th className={th}>Motivo</th>
                <th className={th}>Solicitud</th>
                <th className={th}>Resolución</th>
                <th className={th} />
              </tr>
            </thead>
            <tbody>
              {data.ampliaciones.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className={`${td} font-semibold`}>{a.numero}</td>
                  <td className={`${td} max-w-md`}>
                    <p className="line-clamp-2 text-slate-800">{a.motivo}</p>
                  </td>
                  <td className={`${td} whitespace-nowrap`}>
                    <p>{a.diasSolicitados} días</p>
                    <p className="text-xs text-slate-500">{formatFecha(a.fechaSolicitud)}</p>
                  </td>
                  <td className={td}>
                    <Badge color={ESTADO_AMPLIACION[a.estado].color}>{ESTADO_AMPLIACION[a.estado].label}</Badge>
                    {a.estado === 'APROBADA' && <p className="mt-1 text-xs font-medium text-emerald-700">{a.diasAprobados} días aprobados</p>}
                    {a.fechaResolucion && (
                      <p className="text-xs text-slate-500">
                        {formatFecha(a.fechaResolucion)}
                        {a.documentoResolucion && ` · ${a.documentoResolucion}`}
                      </p>
                    )}
                  </td>
                  <td className={td}>
                    {esAdmin && (
                      <div className="flex justify-end gap-1">
                        {a.estado === 'SOLICITADA' && (
                          <Button size="sm" variant="secondary" icon={<CheckCircle2 className="size-4" />} onClick={() => setResolviendo(a)}>
                            Resolver
                          </Button>
                        )}
                        <IconButton
                          label="Eliminar"
                          className="hover:text-red-600"
                          onClick={() =>
                            confirm({
                              title: 'Eliminar ampliación',
                              message:
                                a.estado === 'APROBADA'
                                  ? `¿Eliminar la ampliación N.° ${a.numero}? La fecha de término del proyecto volverá ${a.diasAprobados} días atrás.`
                                  : `¿Eliminar la ampliación N.° ${a.numero}?`,
                              onConfirm: () => eliminar.mutateAsync(a.id),
                            })
                          }
                        >
                          <Trash2 className="size-4" />
                        </IconButton>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {esAdmin && <CalculadoraPenalidad proyectoId={proyectoId} />}

      {esAdmin && (
        <>
          <SolicitudModal proyectoId={proyectoId} open={solicitando} onClose={() => setSolicitando(false)} />
          <ResolverModal proyectoId={proyectoId} ampliacion={resolviendo} onClose={() => setResolviendo(null)} />
        </>
      )}
      {dialog}
    </div>
  );
}

/** Estimación de la penalidad por mora: la calcula la API con los parámetros del negocio (Ajustes) y los datos del contrato */
function CalculadoraPenalidad({ proyectoId }: { proyectoId: number }) {
  // Vacío = el valor del contrato, que la API devuelve y se muestra como sugerencia
  const [datos, setDatos] = useState<{ monto: string; plazoDias: string; diasAtraso: string; factor: FactorPenalidad | '' }>({ monto: '', plazoDias: '', diasAtraso: '', factor: '' });
  const { data: p, error } = usePenalidad(proyectoId, useEnPausa(datos));
  const cambiar = (campo: keyof typeof datos) => (e: { target: { value: string } }) => setDatos((d) => ({ ...d, [campo]: e.target.value }));
  const errores = erroresDeCampo(error);

  return (
    <Card>
      <CardHeader
        title="Penalidad por mora"
        subtitle="Cuánto podría descontar la entidad por los días de atraso."
        action={<PorConfirmar claves={['penalidad_factor', 'penalidad_f_corto', 'penalidad_f_largo', 'penalidad_f_obras', 'penalidad_umbral_dias', 'penalidad_tope_pct']} />}
      />
      <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-2">
        <div className="grid grid-cols-2 gap-4">
          <Input label="Monto del contrato o ítem (S/)" type="number" min={0} step="0.01" className="cifra" placeholder={p ? String(p.monto) : ''} value={datos.monto} onChange={cambiar('monto')} error={errores.monto} wrapperClassName="col-span-2" hint="Vacío: el monto del contrato" />
          <Input label="Plazo (días)" type="number" min={1} className="cifra" placeholder={p ? String(p.plazoDias) : ''} value={datos.plazoDias} onChange={cambiar('plazoDias')} error={errores.plazoDias} />
          <Input label="Días de atraso" type="number" min={0} className="cifra" placeholder={p ? String(p.diasAtraso) : ''} value={datos.diasAtraso} onChange={cambiar('diasAtraso')} error={errores.diasAtraso} />
          {p && (
            <Select label="Factor F" value={datos.factor} onChange={cambiar('factor')} wrapperClassName="col-span-2" hint="Confírmalo con las bases y el contrato">
              <option value="">Automático según el plazo ({p.factores[p.automatico].toFixed(2)})</option>
              <option value="corto">{p.factores.corto.toFixed(2)} · plazos de hasta {p.umbralDias} días</option>
              <option value="largo">{p.factores.largo.toFixed(2)} · plazos mayores a {p.umbralDias} días (consultorías, bienes y servicios)</option>
              <option value="obras">{p.factores.obras.toFixed(2)} · plazos mayores a {p.umbralDias} días (obras)</option>
            </Select>
          )}
        </div>
        {p ? (
          <div className="space-y-3 rounded-lg bg-slate-50 p-4 text-sm" aria-live="polite">
            <dl className="grid grid-cols-[1fr_auto] gap-y-2 text-slate-700">
              <dt>Penalidad diaria</dt>
              <dd className="cifra text-right">{formatSoles(p.diaria)}</dd>
              <dt>Por {formatNumero(p.diasAtraso)} {p.diasAtraso === 1 ? 'día' : 'días'}</dt>
              <dd className="cifra text-right">{formatSoles(p.calculada)}</dd>
              <dt>Tope ({formatNumero(p.topePct)} % del monto)</dt>
              <dd className="cifra text-right">{formatSoles(p.tope)}</dd>
              <dt className="border-t border-slate-200 pt-2 font-semibold text-slate-900">Penalidad aplicable</dt>
              <dd className={`cifra border-t border-slate-200 pt-2 text-right font-semibold ${p.total > 0 ? 'text-vencido' : 'text-slate-900'}`}>{formatSoles(p.total)}</dd>
            </dl>
            {p.superaTope && <EstadoPlazo nivel="porvencer">Se alcanzó el tope de penalidad</EstadoPlazo>}
            <p className="text-xs text-slate-600">
              Fórmula: {formatNumero(p.factor)} × monto ÷ (F × plazo). Por confirmar con la normativa vigente (Ley 32069 y su reglamento). Es una estimación: el monto final lo determina la entidad.
            </p>
          </div>
        ) : (
          <SkeletonBloque lineas={4} />
        )}
      </div>
    </Card>
  );
}

const schemaSolicitud = z.object({
  motivo: z.string().trim().min(5, 'Explica el motivo').max(2000),
  diasSolicitados: z.number({ invalid_type_error: 'Indica los días' }).int('Solo días enteros').min(1, 'Al menos 1 día'),
  fechaSolicitud: z.string().min(1, 'Requerido'),
});
type FormSolicitud = z.infer<typeof schemaSolicitud>;

function SolicitudModal({ proyectoId, open, onClose }: { proyectoId: number; open: boolean; onClose: () => void }) {
  const crear = useCrearAmpliacion(proyectoId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormSolicitud>({ resolver: zodResolver(schemaSolicitud) });
  useEffect(() => {
    if (open) reset({ motivo: '', diasSolicitados: undefined as unknown as number, fechaSolicitud: hoyInput() });
  }, [open, reset]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Solicitud de ampliación de plazo"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="solicitud-form" loading={crear.isPending}>
            Registrar
          </Button>
        </>
      }
    >
      <form id="solicitud-form" onSubmit={handleSubmit(async (f) => { await crear.mutateAsync(f); onClose(); })} className="grid grid-cols-2 gap-4" noValidate>
        <Textarea label="Motivo" wrapperClassName="col-span-2" rows={3} placeholder="Ej. La entidad demoró 20 días en entregar el estudio de suelos" error={errors.motivo?.message} {...register('motivo')} />
        <Input label="Días solicitados" type="number" min={1} error={errors.diasSolicitados?.message} {...register('diasSolicitados', { valueAsNumber: true })} />
        <Input label="Fecha de solicitud" type="date" error={errors.fechaSolicitud?.message} {...register('fechaSolicitud')} />
      </form>
    </Modal>
  );
}

const schemaResolver = z
  .object({
    estado: z.enum(['APROBADA', 'DENEGADA']),
    diasAprobados: z.number().int().min(1, 'Al menos 1 día').optional(),
    fechaResolucion: z.string().min(1, 'Requerido'),
    documentoResolucion: z.string().max(200),
  })
  .refine((d) => d.estado === 'DENEGADA' || (d.diasAprobados ?? 0) >= 1, { message: 'Indica los días aprobados', path: ['diasAprobados'] });
type FormResolver = z.infer<typeof schemaResolver>;

function ResolverModal({ proyectoId, ampliacion, onClose }: { proyectoId: number; ampliacion: AmpliacionPlazo | null; onClose: () => void }) {
  const resolver = useResolverAmpliacion(proyectoId);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormResolver>({ resolver: zodResolver(schemaResolver) });
  useEffect(() => {
    if (ampliacion) reset({ estado: 'APROBADA', diasAprobados: ampliacion.diasSolicitados, fechaResolucion: hoyInput(), documentoResolucion: '' });
  }, [ampliacion, reset]);
  const estado = watch('estado');

  const onSubmit = async (f: FormResolver) => {
    await resolver.mutateAsync({
      id: ampliacion!.id,
      estado: f.estado,
      ...(f.estado === 'APROBADA' && { diasAprobados: f.diasAprobados }),
      fechaResolucion: f.fechaResolucion,
      documentoResolucion: f.documentoResolucion.trim() || null,
    });
    onClose();
  };

  return (
    <Modal
      open={!!ampliacion}
      onClose={onClose}
      title={ampliacion ? `Resolver la ampliación N.° ${ampliacion.numero}` : ''}
      description={ampliacion ? `Se solicitaron ${ampliacion.diasSolicitados} días.` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="resolver-form" loading={resolver.isPending}>
            Guardar resolución
          </Button>
        </>
      }
    >
      <form id="resolver-form" onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-4" noValidate>
        <Select label="Resultado" error={errors.estado?.message} {...register('estado')}>
          <option value="APROBADA">Aprobada</option>
          <option value="DENEGADA">Denegada</option>
        </Select>
        {estado === 'APROBADA' ? (
          <Input
            label="Días aprobados"
            type="number"
            min={1}
            hint="Se suman a la fecha de término"
            error={errors.diasAprobados?.message}
            {...register('diasAprobados', { setValueAs: (v) => (v === '' || v == null ? undefined : Number(v)) })}
          />
        ) : (
          <div />
        )}
        <Input label="Fecha de resolución" type="date" error={errors.fechaResolucion?.message} {...register('fechaResolucion')} />
        <Input label="Documento" placeholder="Ej. Resolución N.° 045-2026" error={errors.documentoResolucion?.message} {...register('documentoResolucion')} />
      </form>
    </Modal>
  );
}
