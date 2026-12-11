import { EstadoCobro, EstadoEntidad, EstadoGarantia, EstadoObservacion, EstadoProyecto, EstadoRevision, Rol } from '../../generated/prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import type { ListarNotificacionesQuery } from './notificaciones.schema';
import { publicarA } from '../eventos/eventos.service';
import { marcarVencidas } from '../cotizaciones/cotizaciones.service';
import { parametro, parametros } from '../parametros/parametros.service';
import { SIN_PRESENTAR } from '../oportunidades/oportunidades.service';
import { NOMBRE_RUBRO } from '../../utils/rubros';

export interface NuevaNotificacion {
  tipo: string;
  titulo: string;
  mensaje?: string | null;
  enlace?: string | null;
  /** Para recordatorios automáticos: con la misma clave no se repite (se le agrega el destinatario) */
  clave?: string;
}

const RETENCION_DIAS = 90;
// Los días de aviso (entregables, fianzas, cobros, observaciones, cotizaciones) están en ParametroNegocio
const MANTENIMIENTO_CADA_MS = 60 * 60_000;

/**
 * Crea la notificación para cada destinatario activo (sin repetir y sin avisarle a quien hizo la acción).
 * Devuelve cuántas se crearon.
 */
export async function notificar(destinatarios: Iterable<number | null | undefined>, n: NuevaNotificacion, actorId?: number) {
  const ids = [...new Set([...destinatarios].filter((id): id is number => typeof id === 'number' && id !== actorId))];
  if (!ids.length) return 0;
  const activos = await prisma.usuario.findMany({ where: { id: { in: ids }, activo: true }, select: { id: true } });
  const { count } = await prisma.notificacion.createMany({
    data: activos.map((u) => ({ usuarioId: u.id, tipo: n.tipo, titulo: n.titulo, mensaje: n.mensaje, enlace: n.enlace, clave: n.clave ? `${n.clave}:u${u.id}` : null })),
    skipDuplicates: true,
  });
  // La campana de cada destinatario se actualiza al instante
  if (count) publicarA(activos.map((u) => u.id), { tipo: 'notificacion' });
  return count;
}

interface Aviso {
  destinatarios: Iterable<number | null | undefined>;
  n: NuevaNotificacion;
}

/**
 * Como notificar(), pero para muchos avisos a la vez (recordatorios): una sola consulta de usuarios
 * activos y una sola inserción. Conserva la clave de deduplicación por destinatario y avisa a la
 * campana solo de quien recibió algo nuevo.
 */
async function notificarLote(avisos: Aviso[]) {
  const porAviso = avisos.map(({ destinatarios, n }) => ({
    n,
    ids: [...new Set([...destinatarios].filter((id): id is number => typeof id === 'number'))],
  }));
  const todos = [...new Set(porAviso.flatMap((a) => a.ids))];
  if (!todos.length) return 0;
  const activos = new Set((await prisma.usuario.findMany({ where: { id: { in: todos }, activo: true }, select: { id: true } })).map((u) => u.id));
  const data = porAviso.flatMap(({ n, ids }) =>
    ids
      .filter((id) => activos.has(id))
      .map((id) => ({ usuarioId: id, tipo: n.tipo, titulo: n.titulo, mensaje: n.mensaje, enlace: n.enlace, clave: n.clave ? `${n.clave}:u${id}` : null })),
  );
  if (!data.length) return 0;
  // createManyAndReturn = createMany + RETURNING: sabemos a quién se le creó algo de verdad
  const creadas = await prisma.notificacion.createManyAndReturn({ data, skipDuplicates: true, select: { usuarioId: true } });
  if (creadas.length) publicarA([...new Set(creadas.map((c) => c.usuarioId))], { tipo: 'notificacion' });
  return creadas.length;
}

/** Los avisos nunca deben hacer fallar la acción que los origina */
export function enSegundoPlano(fn: () => Promise<unknown>, contexto: string) {
  fn().catch((e: unknown) => console.error(`[NOTIFICACIONES] No se pudo notificar (${contexto}):`, e instanceof Error ? e.message : e));
}

export async function jefaturas() {
  return (await prisma.usuario.findMany({ where: { rol: Rol.ADMIN, activo: true }, select: { id: true } })).map((u) => u.id);
}

/** Responsable del proyecto y usuarios con acceso */
export async function equipoProyecto(proyectoId: number) {
  const p = await prisma.proyecto.findUnique({ where: { id: proyectoId }, select: { responsableId: true, usuarios: { select: { usuarioId: true } } } });
  return p ? [p.responsableId, ...p.usuarios.map((u) => u.usuarioId)] : [];
}

// ---------- Bandeja de cada usuario ----------

/** Los recordatorios se generan sin hacer esperar a la campana: si crean algo, publicarA la refresca */
function mantenimientoEnSegundoPlano() {
  enSegundoPlano(() => mantenimiento(), 'mantenimiento');
}

export async function listar(usuarioId: number, { soloNoLeidas, limite }: ListarNotificacionesQuery) {
  mantenimientoEnSegundoPlano();
  const [notificaciones, noLeidas] = await Promise.all([
    prisma.notificacion.findMany({
      where: { usuarioId, ...(soloNoLeidas && { leidaEn: null }) },
      orderBy: { id: 'desc' },
      take: limite,
      select: { id: true, tipo: true, titulo: true, mensaje: true, enlace: true, leidaEn: true, creadoEn: true },
    }),
    prisma.notificacion.count({ where: { usuarioId, leidaEn: null } }),
  ]);
  return { noLeidas, notificaciones };
}

export async function contador(usuarioId: number) {
  mantenimientoEnSegundoPlano();
  return { noLeidas: await prisma.notificacion.count({ where: { usuarioId, leidaEn: null } }) };
}

/** Solo las propias: la de otro usuario responde 404, igual que una inexistente */
export async function marcarLeida(usuarioId: number, id: number) {
  const n = await prisma.notificacion.findFirst({ where: { id, usuarioId }, select: { leidaEn: true } });
  if (!n) throw AppError.notFound('Notificación no encontrada');
  if (!n.leidaEn) await prisma.notificacion.update({ where: { id }, data: { leidaEn: new Date() } });
}

export async function marcarTodas(usuarioId: number) {
  const { count } = await prisma.notificacion.updateMany({ where: { usuarioId, leidaEn: null }, data: { leidaEn: new Date() } });
  return { marcadas: count };
}

// ---------- Recordatorios y limpieza ----------

let ultimoMantenimiento = 0;
let enCurso: Promise<void> | null = null;

/**
 * Como mucho una vez por hora (se dispara al consultar la campana): crea los recordatorios de
 * entregables y borra las notificaciones antiguas. Sin tareas programadas aparte.
 */
export function mantenimiento(forzar = false): Promise<void> {
  if (!forzar && Date.now() - ultimoMantenimiento < MANTENIMIENTO_CADA_MS) return Promise.resolve();
  enCurso ??= (async () => {
    // Cada paso va por su cuenta: si uno falla, los demás avisos salen igual y se reintenta en la siguiente hora
    const limpiar = () => prisma.notificacion.deleteMany({ where: { creadoEn: { lt: new Date(Date.now() - RETENCION_DIAS * 86_400_000) } } });
    const pasos = [recordarEntregables, recordarCartasFianza, recordarCobros, recordarObservaciones, recordarCotizaciones, recordarConformidades, recordarPlazos, recordarEmpresa, recordarOportunidades, limpiar];
    for (const paso of pasos) {
      try {
        await paso();
      } catch (e) {
        console.error(`[NOTIFICACIONES] Falló ${paso.name}:`, e instanceof Error ? e.message : e);
      }
    }
    ultimoMantenimiento = Date.now();
    enCurso = null;
  })();
  return enCurso;
}

/** Fecha de hoy en Perú como Date UTC a medianoche (igual que las columnas @db.Date) */
export function hoyEnLima(ahora = new Date()) {
  return new Date(`${new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(ahora)}T00:00:00.000Z`);
}

const fechaCorta = (d: Date) => d.toISOString().slice(0, 10).split('-').reverse().join('/');

/** Entregables pendientes que vencen pronto o ya vencieron: al responsable, o a la jefatura si no tiene */
async function recordarEntregables() {
  const hoy = hoyEnLima();
  const limite = new Date(hoy.getTime() + (await parametro('aviso_entregable_dias')) * 86_400_000);
  const entregables = await prisma.entregable.findMany({
    where: {
      // Sin aprobar, o aprobado y devuelto por la entidad antes de su fecha límite (pasada esa fecha manda el
      // plazo de la observación, que tiene sus propios avisos)
      OR: [{ estado: { not: EstadoRevision.APROBADO } }, { estadoEntidad: EstadoEntidad.OBSERVADO, fechaLimite: { gte: hoy } }],
      fechaLimite: { not: null, lte: limite },
      proyecto: { estado: { not: EstadoProyecto.FINALIZADA }, archivadoEn: null },
    },
    select: { id: true, nombre: true, fechaLimite: true, responsableId: true, proyecto: { select: { id: true, nombre: true } } },
  });
  if (!entregables.length) return;
  const jefes = await jefaturas();
  await notificarLote(
    entregables.map((e) => {
      const fecha = e.fechaLimite!;
      const vencido = fecha < hoy;
      const iso = fecha.toISOString().slice(0, 10);
      return {
        destinatarios: e.responsableId ? [e.responsableId] : jefes,
        n: {
          tipo: vencido ? 'ENTREGABLE_VENCIDO' : 'ENTREGABLE_POR_VENCER',
          titulo: vencido ? `Entregable vencido: ${e.nombre}` : `Entregable por vencer: ${e.nombre}`,
          mensaje: `${e.proyecto.nombre} · ${vencido ? 'venció' : 'vence'} el ${fechaCorta(fecha)}`,
          enlace: `/proyectos/${e.proyecto.id}/expediente/entregables`,
          // Un aviso "por vencer" y otro "vencido" por cada fecha límite (si la cambian, se vuelve a avisar)
          clave: `entregable:${e.id}:${vencido ? 'vencido' : 'vence'}:${iso}`,
        },
      };
    }),
  );
}

/** Cartas fianza vigentes que vencen pronto o ya vencieron (sin renovar ni devolver): a la jefatura */
async function recordarCartasFianza() {
  const hoy = hoyEnLima();
  const cartas = await prisma.cartaFianza.findMany({
    where: { estado: EstadoGarantia.VIGENTE, fechaVencimiento: { lte: new Date(hoy.getTime() + (await parametro('aviso_fianza_dias')) * 86_400_000) } },
    select: { id: true, numero: true, entidadFinanciera: true, fechaVencimiento: true, proyecto: { select: { id: true, nombre: true } } },
  });
  if (!cartas.length) return;
  const jefes = await jefaturas();
  await notificarLote(
    cartas.map((c) => {
      const vencida = c.fechaVencimiento < hoy;
      return {
        destinatarios: jefes,
        n: {
          tipo: vencida ? 'FIANZA_VENCIDA' : 'FIANZA_POR_VENCER',
          titulo: `Carta fianza ${vencida ? 'vencida' : 'por vencer'}: N.° ${c.numero}`,
          mensaje: `${c.proyecto.nombre} · ${c.entidadFinanciera} · ${vencida ? 'venció' : 'vence'} el ${fechaCorta(c.fechaVencimiento)}`,
          enlace: `/vencimientos?tipo=fianzas`,
          clave: `fianza:${c.id}:${vencida ? 'vencida' : 'vence'}:${c.fechaVencimiento.toISOString().slice(0, 10)}`,
        },
      };
    }),
  );
}

/** Facturas emitidas hace más de N días (parámetro) sin cobrar, y cobros programados cuya fecha pasó sin facturar */
async function recordarCobros() {
  const hoy = hoyEnLima();
  const diasSinCobrar = await parametro('factura_sin_cobrar_dias');
  const cobros = await prisma.cobro.findMany({
    where: {
      OR: [
        { estado: EstadoCobro.FACTURADO, fechaEmision: { lte: new Date(hoy.getTime() - diasSinCobrar * 86_400_000) } },
        { estado: EstadoCobro.PROGRAMADO, fechaProgramada: { lt: hoy } },
      ],
    },
    select: { id: true, concepto: true, estado: true, comprobante: true, fechaEmision: true, fechaProgramada: true, proyecto: { select: { id: true, nombre: true } } },
  });
  if (!cobros.length) return;
  const jefes = await jefaturas();
  await notificarLote(
    cobros.map((c) => {
      const facturado = c.estado === EstadoCobro.FACTURADO;
      const fecha = (facturado ? c.fechaEmision : c.fechaProgramada)!;
      return {
        destinatarios: jefes,
        n: {
          tipo: facturado ? 'COBRO_ATRASADO' : 'COBRO_SIN_FACTURAR',
          titulo: facturado ? `Factura ${c.comprobante} sin cobrar hace más de ${diasSinCobrar} días` : `Cobro programado sin facturar: ${c.concepto}`,
          mensaje: `${c.proyecto.nombre} · ${facturado ? 'emitida' : 'programado para'} el ${fechaCorta(fecha)}`,
          enlace: `/proyectos/${c.proyecto.id}/recursos/cobros`,
          clave: `cobro:${c.id}:${facturado ? 'atrasado' : 'sin-facturar'}:${fecha.toISOString().slice(0, 10)}`,
        },
      };
    }),
  );
}

/** Observaciones de la entidad sin levantar que vencen pronto o ya vencieron: responsable (o equipo) y jefatura */
async function recordarObservaciones() {
  const hoy = hoyEnLima();
  const observaciones = await prisma.observacionEntidad.findMany({
    where: {
      estado: { in: [EstadoObservacion.PENDIENTE, EstadoObservacion.EN_PROCESO] },
      fechaLimite: { not: null, lte: new Date(hoy.getTime() + (await parametro('aviso_observacion_dias')) * 86_400_000) },
      proyecto: { archivadoEn: null },
    },
    select: { id: true, numero: true, fechaLimite: true, responsableId: true, proyecto: { select: { id: true, nombre: true } } },
  });
  if (!observaciones.length) return;
  const jefes = await jefaturas();
  // Equipo (responsable y usuarios con acceso) de los proyectos cuyas observaciones no tienen responsable, en una consulta
  const sinResponsable = [...new Set(observaciones.filter((o) => !o.responsableId).map((o) => o.proyecto.id))];
  const equipos = new Map(
    sinResponsable.length
      ? (
          await prisma.proyecto.findMany({
            where: { id: { in: sinResponsable } },
            select: { id: true, responsableId: true, usuarios: { select: { usuarioId: true } } },
          })
        ).map((p) => [p.id, [p.responsableId, ...p.usuarios.map((u) => u.usuarioId)]])
      : [],
  );
  await notificarLote(
    observaciones.map((o) => {
      const fecha = o.fechaLimite!;
      const vencida = fecha < hoy;
      return {
        destinatarios: [...(o.responsableId ? [o.responsableId] : (equipos.get(o.proyecto.id) ?? [])), ...jefes],
        n: {
          tipo: vencida ? 'OBSERVACION_VENCIDA' : 'OBSERVACION_POR_VENCER',
          titulo: `Observación N.° ${o.numero} ${vencida ? 'con plazo vencido' : 'por vencer'}`,
          mensaje: `${o.proyecto.nombre} · ${vencida ? 'venció' : 'vence'} el ${fechaCorta(fecha)}`,
          enlace: `/vencimientos?tipo=observaciones`,
          clave: `observacion:${o.id}:${vencida ? 'vencida' : 'vence'}:${fecha.toISOString().slice(0, 10)}`,
        },
      };
    }),
  );
}

/** Cotizaciones enviadas cuya validez termina pronto o ya pasó (estas quedan como VENCIDA): al responsable */
async function recordarCotizaciones() {
  const dias = await parametro('aviso_cotizacion_dias');
  const hoy = hoyEnLima();
  const { vencidas, porVencer } = await marcarVencidas();
  const jefes = vencidas.length ? await jefaturas() : [];
  const avisos = [...vencidas.map((c) => ({ c, vencida: true })), ...porVencer.map((c) => ({ c, vencida: false }))].flatMap(({ c, vencida }) => {
    const vence = new Date(c.fechaEnvio!.getTime() + c.validezDias * 86_400_000);
    if (!vencida && vence.getTime() > hoy.getTime() + dias * 86_400_000) return [];
    return [
      {
        destinatarios: vencida ? [c.responsableId, ...jefes] : [c.responsableId],
        n: {
          tipo: vencida ? 'COTIZACION_VENCIDA' : 'COTIZACION_POR_VENCER',
          titulo: `Cotización ${vencida ? 'vencida' : 'por vencer'}: ${c.codigo}`,
          mensaje: `${c.objeto} · ${vencida ? 'venció' : 'vence'} el ${fechaCorta(vence)}`,
          enlace: `/cotizaciones/${c.id}`,
          clave: `cotizacion:${c.id}:${vencida ? 'vencida' : 'vence'}:${vence.toISOString().slice(0, 10)}`,
        },
      },
    ];
  });
  await notificarLote(avisos);
}

/** Entregables con la conformidad de la entidad cuyo cobro sigue sin facturar: a la jefatura */
async function recordarConformidades() {
  const cobros = await prisma.cobro.findMany({
    where: { estado: EstadoCobro.PROGRAMADO, entregable: { estadoEntidad: EstadoEntidad.CONFORME }, proyecto: { archivadoEn: null } },
    select: { id: true, concepto: true, entregable: { select: { nombre: true, fechaConformidad: true } }, proyecto: { select: { id: true, nombre: true } } },
  });
  if (!cobros.length) return;
  const jefes = await jefaturas();
  await notificarLote(
    cobros.map((c) => ({
      destinatarios: jefes,
      n: {
        tipo: 'ENTREGABLE_CONFORME_SIN_FACTURAR',
        titulo: `Ya puedes facturar: ${c.concepto}`,
        mensaje: `${c.proyecto.nombre} · ${c.entregable!.nombre} tiene la conformidad${c.entregable!.fechaConformidad ? ` del ${fechaCorta(c.entregable!.fechaConformidad)}` : ''}`,
        enlace: `/proyectos/${c.proyecto.id}/recursos/cobros?cobro=${c.id}`,
        clave: `conforme:${c.id}:${c.entregable!.fechaConformidad?.toISOString().slice(0, 10) ?? 'sin-fecha'}`,
      },
    })),
  );
}

/** Proyectos cuyo plazo termina pronto y aún tienen entregables sin conformidad: responsable y jefatura */
async function recordarPlazos() {
  const hoy = hoyEnLima();
  const dias = await parametro('aviso_plazo_proyecto_dias');
  const proyectos = await prisma.proyecto.findMany({
    where: {
      archivadoEn: null,
      estado: { not: EstadoProyecto.FINALIZADA },
      fechaFin: { gte: hoy, lt: new Date(hoy.getTime() + (dias + 1) * 86_400_000) },
      entregables: { some: { OR: [{ estadoEntidad: null }, { estadoEntidad: { not: EstadoEntidad.CONFORME } }] } },
    },
    select: {
      id: true,
      nombre: true,
      fechaFin: true,
      responsableId: true,
      _count: { select: { entregables: { where: { OR: [{ estadoEntidad: null }, { estadoEntidad: { not: EstadoEntidad.CONFORME } }] } } } },
    },
  });
  if (!proyectos.length) return;
  const jefes = await jefaturas();
  await notificarLote(
    proyectos.map((p) => ({
      destinatarios: [p.responsableId, ...jefes],
      n: {
        tipo: 'PLAZO_PROYECTO_POR_VENCER',
        titulo: `El plazo termina el ${fechaCorta(p.fechaFin)}: ${p.nombre}`,
        mensaje: `${p._count.entregables} ${p._count.entregables === 1 ? 'entregable' : 'entregables'} sin conformidad de la entidad`,
        enlace: `/proyectos/${p.id}/contrato/plazo`,
        clave: `plazo:${p.id}:vence:${p.fechaFin.toISOString().slice(0, 10)}`,
      },
    })),
  );
}

/** Inscripciones del RNP y documentos de la empresa que vencen pronto o ya vencieron: a la jefatura */
async function recordarEmpresa() {
  const hoy = hoyEnLima();
  const p = await parametros('aviso_rnp_dias', 'aviso_documento_dias');
  const hasta = (dias: number) => new Date(hoy.getTime() + dias * 86_400_000);
  const [inscripciones, documentos] = await Promise.all([
    prisma.inscripcionRnp.findMany({ where: { vigenteHasta: { not: null, lte: hasta(p.aviso_rnp_dias) } } }),
    prisma.documentoEmpresa.findMany({ where: { venceEl: { not: null, lte: hasta(p.aviso_documento_dias) } }, select: { id: true, nombre: true, tipo: true, venceEl: true } }),
  ]);
  if (!inscripciones.length && !documentos.length) return;
  const jefes = await jefaturas();
  const aviso = (a: { base: string; clave: string; titulo: string; mensaje: string; enlace: string; fecha: Date }) => {
    const vencido = a.fecha < hoy;
    return {
      destinatarios: jefes,
      n: {
        tipo: `${a.base}_${vencido ? 'VENCIDO' : 'POR_VENCER'}`,
        titulo: `${a.titulo} ${vencido ? 'venció' : 'por vencer'}`,
        mensaje: `${a.mensaje} · ${vencido ? 'venció' : 'vence'} el ${fechaCorta(a.fecha)}`,
        enlace: a.enlace,
        clave: `${a.clave}:${vencido ? 'vencido' : 'vence'}:${a.fecha.toISOString().slice(0, 10)}`,
      },
    };
  };
  await notificarLote([
    ...inscripciones.map((i) =>
      aviso({ base: 'RNP', clave: `rnp:${i.rubro}`, titulo: 'Inscripción del RNP', mensaje: `${NOMBRE_RUBRO[i.rubro]}, categoría ${i.categoria}`, enlace: '/empresa/capacidad', fecha: i.vigenteHasta! }),
    ),
    ...documentos.map((d) =>
      aviso({ base: 'DOCUMENTO_EMPRESA', clave: `documento-empresa:${d.id}`, titulo: d.nombre, mensaje: d.tipo, enlace: '/empresa/documentos', fecha: d.venceEl! }),
    ),
  ]);
}

/** Consultas y presentación de propuestas que están por cumplirse, mientras la propuesta no haya salido: a la jefatura */
async function recordarOportunidades() {
  const hoy = hoyEnLima();
  const pronto = { gte: hoy, lte: new Date(hoy.getTime() + (await parametro('aviso_oportunidad_dias')) * 86_400_000) };
  const oportunidades = await prisma.oportunidad.findMany({
    where: { ...SIN_PRESENTAR, AND: { OR: [{ fechaConsultas: pronto }, { fechaPresentacion: pronto }] } },
    select: { id: true, objeto: true, entidad: true, fechaConsultas: true, fechaPresentacion: true, cliente: { select: { nombre: true } } },
  });
  if (!oportunidades.length) return;
  const jefes = await jefaturas();
  await notificarLote(
    oportunidades.flatMap((o) =>
      (
        [
          ['consultas', 'Consultas a las bases', o.fechaConsultas],
          ['presentacion', 'Presentación de propuesta', o.fechaPresentacion],
        ] as const
      ).flatMap(([clave, titulo, fecha]) =>
        fecha && fecha >= pronto.gte && fecha <= pronto.lte
          ? [
              {
                destinatarios: jefes,
                n: {
                  tipo: 'OPORTUNIDAD_PLAZO',
                  titulo: `${titulo}: ${fechaCorta(fecha)}`,
                  mensaje: [o.cliente?.nombre ?? o.entidad, o.objeto].filter(Boolean).join(' · '),
                  enlace: `/oportunidades/${o.id}`,
                  clave: `oportunidad:${o.id}:${clave}:${fecha.toISOString().slice(0, 10)}`,
                },
              },
            ]
          : [],
      ),
    ),
  );
}
