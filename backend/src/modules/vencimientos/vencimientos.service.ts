import {
  EstadoCobro,
  EstadoCotizacion,
  EstadoEntidad,
  EstadoEtapa,
  EstadoGarantia,
  EstadoObservacion,
  EstadoProyecto,
  EstadoRevision,
  Prisma,
  Rol,
} from '../../generated/prisma/client';
import { prisma } from '../../config/prisma';
import type { UsuarioAutenticado } from '../../types/express';
import { filtroProyectosVisibles } from '../../utils/access';
import { toNumber } from '../../utils/helpers';
import { hoyEnLima } from '../notificaciones/notificaciones.service';
import { parametros } from '../parametros/parametros.service';
import { NOMBRE_RUBRO } from '../../utils/rubros';
import { SIN_PRESENTAR } from '../oportunidades/oportunidades.service';
import { RANGOS, TIPOS_VENCIMIENTO, type TipoVencimiento, type VencimientosQuery } from './vencimientos.schema';

const DIA_MS = 86_400_000;
const sumarDias = (d: Date, dias: number) => new Date(d.getTime() + dias * DIA_MS);

export interface Vencimiento {
  clave: string;
  tipo: TipoVencimiento;
  titulo: string;
  detalle: string | null;
  fecha: Date;
  dias: number; // negativo: ya venció
  nivel: 'VENCIDO' | 'POR_VENCER' | 'AL_DIA';
  proyecto: { id: number; nombre: string } | null;
  enlace: string;
  monto?: number;
}
type Base = Omit<Vencimiento, 'dias' | 'nivel' | 'tipo'>;

const deProyecto = { proyecto: { select: { id: true, nombre: true } } } as const;

/** Entregables que todavía deben trabajo propio: sin aprobar, o devueltos por la entidad */
export const ENTREGABLE_PENDIENTE: Prisma.EntregableWhereInput = { OR: [{ estado: { not: EstadoRevision.APROBADO } }, { estadoEntidad: EstadoEntidad.OBSERVADO }] };

/**
 * Todo lo que vence, en una sola lista. La jefatura ve toda la empresa; el equipo técnico, solo lo suyo:
 * sus entregables, sus etapas, sus observaciones (y las que aún no tienen responsable en sus proyectos)
 * y el plazo de los proyectos que dirige. Nunca cobros, cartas fianza, oportunidades, cotizaciones
 * ni lo que vence de la empresa (RNP y documentos).
 */
async function reunir(usuario: UsuarioAutenticado): Promise<Vencimiento[]> {
  const hoy = hoyEnLima();
  const p = await parametros('aviso_entregable_dias', 'aviso_observacion_dias', 'aviso_fianza_dias', 'aviso_plazo_proyecto_dias', 'aviso_cotizacion_dias', 'aviso_oportunidad_dias', 'factura_sin_cobrar_dias', 'aviso_rnp_dias', 'aviso_documento_dias');
  const esJefatura = usuario.rol === Rol.ADMIN;
  const activo: Prisma.ProyectoWhereInput = { archivadoEn: null, estado: { not: EstadoProyecto.FINALIZADA }, ...(esJefatura ? {} : filtroProyectosVisibles(usuario)) };
  const mio = esJefatura ? {} : { responsableId: usuario.id };

  const [entregables, etapas, observaciones, proyectos, cartas, cobros, cotizaciones, oportunidades, inscripciones, documentos] = await Promise.all([
    prisma.entregable.findMany({
      where: { ...ENTREGABLE_PENDIENTE, fechaLimite: { not: null }, proyecto: activo, ...mio },
      select: { id: true, nombre: true, fechaLimite: true, estadoEntidad: true, responsable: { select: { nombre: true } }, ...deProyecto },
    }),
    prisma.etapa.findMany({
      where: { estado: { not: EstadoEtapa.APROBADO }, fechaFin: { not: null }, proyecto: activo, ...(!esJefatura && { encargados: { some: { usuarioId: usuario.id } } }) },
      select: { id: true, tipo: true, fechaFin: true, ...deProyecto },
    }),
    prisma.observacionEntidad.findMany({
      where: {
        estado: { in: [EstadoObservacion.PENDIENTE, EstadoObservacion.EN_PROCESO] },
        fechaLimite: { not: null },
        proyecto: { archivadoEn: null, ...(esJefatura ? {} : filtroProyectosVisibles(usuario)) },
        ...(!esJefatura && { OR: [{ responsableId: usuario.id }, { responsableId: null }] }),
      },
      select: { id: true, numero: true, documento: true, fechaLimite: true, ...deProyecto },
    }),
    prisma.proyecto.findMany({ where: { ...activo, ...mio }, select: { id: true, nombre: true, fechaFin: true, cliente: { select: { nombre: true } } } }),
    esJefatura
      ? prisma.cartaFianza.findMany({
          where: { estado: EstadoGarantia.VIGENTE },
          select: { id: true, numero: true, tipo: true, entidadFinanciera: true, monto: true, fechaVencimiento: true, ...deProyecto },
        })
      : [],
    esJefatura
      ? prisma.cobro.findMany({
          where: { OR: [{ estado: EstadoCobro.PROGRAMADO, fechaProgramada: { not: null } }, { estado: EstadoCobro.FACTURADO, fechaEmision: { not: null } }] },
          select: { id: true, concepto: true, estado: true, comprobante: true, monto: true, fechaProgramada: true, fechaEmision: true, ...deProyecto },
        })
      : [],
    esJefatura
      ? prisma.cotizacion.findMany({
          where: { estado: { in: [EstadoCotizacion.ENVIADA, EstadoCotizacion.EN_EVALUACION] }, fechaEnvio: { not: null } },
          select: { id: true, codigo: true, objeto: true, fechaEnvio: true, validezDias: true },
        })
      : [],
    esJefatura
      ? prisma.oportunidad.findMany({
          where: { ...SIN_PRESENTAR, AND: { OR: [{ fechaPresentacion: { not: null } }, { fechaConsultas: { gte: hoy } }] } },
          select: { id: true, estado: true, objeto: true, entidad: true, fechaConsultas: true, fechaPresentacion: true, cliente: { select: { nombre: true } } },
        })
      : [],
    esJefatura ? prisma.inscripcionRnp.findMany({ where: { vigenteHasta: { not: null } } }) : [],
    esJefatura ? prisma.documentoEmpresa.findMany({ where: { venceEl: { not: null } }, select: { id: true, nombre: true, tipo: true, venceEl: true } }) : [],
  ]);

  const nivelar = (tipo: TipoVencimiento, aviso: number, lista: Base[]): Vencimiento[] =>
    lista.map((v) => {
      const dias = Math.round((v.fecha.getTime() - hoy.getTime()) / DIA_MS);
      return { ...v, tipo, dias, nivel: dias < 0 ? 'VENCIDO' : dias <= aviso ? 'POR_VENCER' : 'AL_DIA' };
    });

  return [
    ...nivelar('entregables', p.aviso_entregable_dias, entregables.map((e) => ({
      clave: `entregable-${e.id}`,
      titulo: e.nombre,
      detalle: e.estadoEntidad === EstadoEntidad.OBSERVADO ? 'Observado por la entidad' : (e.responsable?.nombre ?? 'Sin responsable'),
      fecha: e.fechaLimite!,
      proyecto: e.proyecto,
      enlace: `/proyectos/${e.proyecto.id}/expediente/entregables`,
    }))),
    ...nivelar('etapas', p.aviso_entregable_dias, etapas.map((e) => ({
      clave: `etapa-${e.id}`,
      titulo: e.tipo, // la intranet muestra su nombre
      detalle: null,
      fecha: e.fechaFin!,
      proyecto: e.proyecto,
      enlace: `/proyectos/${e.proyecto.id}/expediente/etapas`,
    }))),
    ...nivelar('observaciones', p.aviso_observacion_dias, observaciones.map((o) => ({
      clave: `observacion-${o.id}`,
      titulo: `Observación N.° ${o.numero}`,
      detalle: o.documento,
      fecha: o.fechaLimite!,
      proyecto: o.proyecto,
      enlace: `/proyectos/${o.proyecto.id}/contrato/observaciones`,
    }))),
    ...nivelar('plazos', p.aviso_plazo_proyecto_dias, proyectos.map((x) => ({
      clave: `plazo-${x.id}`,
      titulo: 'Fin del plazo del contrato',
      detalle: x.cliente.nombre,
      // fechaFin no es @db.Date: se compara por día
      fecha: new Date(x.fechaFin.toISOString().slice(0, 10)),
      proyecto: { id: x.id, nombre: x.nombre },
      enlace: `/proyectos/${x.id}/contrato/plazo`,
    }))),
    ...nivelar('fianzas', p.aviso_fianza_dias, cartas.map((c) => ({
      clave: `fianza-${c.id}`,
      titulo: `Carta fianza N.° ${c.numero}`,
      detalle: c.entidadFinanciera,
      fecha: c.fechaVencimiento,
      proyecto: c.proyecto,
      enlace: `/proyectos/${c.proyecto.id}/recursos/cobros`,
      monto: toNumber(c.monto),
    }))),
    // Programado: cuándo toca facturar. Facturado: cuándo se cumple el plazo habitual de pago (parámetro)
    ...nivelar('cobros', p.aviso_entregable_dias, cobros.map((c) => ({
      clave: `cobro-${c.id}`,
      titulo: c.estado === EstadoCobro.FACTURADO ? `Cobrar ${c.comprobante}` : `Facturar: ${c.concepto}`,
      detalle: c.estado === EstadoCobro.FACTURADO ? c.concepto : null,
      fecha: c.estado === EstadoCobro.FACTURADO ? sumarDias(c.fechaEmision!, p.factura_sin_cobrar_dias) : c.fechaProgramada!,
      proyecto: c.proyecto,
      enlace: `/proyectos/${c.proyecto.id}/recursos/cobros?cobro=${c.id}`,
      monto: toNumber(c.monto),
    }))),
    // Unas consultas que ya pasaron no son una deuda; una propuesta sin presentar, sí (o se descarta)
    ...nivelar('oportunidades', p.aviso_oportunidad_dias, oportunidades.flatMap((o) => {
      const comun = { detalle: [o.cliente?.nombre ?? o.entidad, o.objeto].filter(Boolean).join(' · '), proyecto: null, enlace: `/oportunidades/${o.id}` };
      return [
        ...(o.fechaConsultas && o.fechaConsultas >= hoy ? [{ ...comun, clave: `consultas-${o.id}`, titulo: 'Consultas a las bases', fecha: o.fechaConsultas }] : []),
        ...(o.fechaPresentacion ? [{ ...comun, clave: `presentacion-${o.id}`, titulo: 'Presentación de propuesta', fecha: o.fechaPresentacion }] : []),
      ];
    })),
    ...nivelar('cotizaciones', p.aviso_cotizacion_dias, cotizaciones.map((c) => ({
      clave: `cotizacion-${c.id}`,
      titulo: `Validez de ${c.codigo}`,
      detalle: c.objeto,
      fecha: sumarDias(c.fechaEnvio!, c.validezDias),
      proyecto: null,
      enlace: `/cotizaciones/${c.id}`,
    }))),
    ...nivelar('empresa', p.aviso_rnp_dias, inscripciones.map((i) => ({
      clave: `rnp-${i.rubro}`,
      titulo: `RNP: ${NOMBRE_RUBRO[i.rubro]}`,
      detalle: `Categoría ${i.categoria}`,
      fecha: i.vigenteHasta!,
      proyecto: null,
      enlace: '/empresa/capacidad',
    }))),
    ...nivelar('empresa', p.aviso_documento_dias, documentos.map((d) => ({
      clave: `documento-${d.id}`,
      titulo: d.nombre,
      detalle: d.tipo,
      fecha: d.venceEl!,
      proyecto: null,
      enlace: '/empresa/documentos',
    }))),
  ].sort((a, b) => a.dias - b.dias || a.clave.localeCompare(b.clave));
}

/** Último día (en días desde hoy) que incluye cada rango */
function limites(hoy: Date): Record<VencimientosQuery['rango'], number> {
  const diaSemana = hoy.getUTCDay(); // 0 = domingo
  const finMes = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() + 1, 0));
  return { vencidos: -1, semana: diaSemana === 0 ? 0 : 7 - diaSemana, mes: Math.round((finMes.getTime() - hoy.getTime()) / DIA_MS), '30dias': 30, todos: Infinity };
}

export async function listar(usuario: UsuarioAutenticado, { tipo, rango, proyectoId }: VencimientosQuery) {
  const todos = await reunir(usuario);
  const hasta = limites(hoyEnLima());
  // Cada contador respeta los otros dos filtros, para que el número coincida con lo que se verá al pulsarlo
  const base = todos.filter((v) => (!tipo || v.tipo === tipo) && (!proyectoId || v.proyecto?.id === proyectoId));
  const proyectos = new Map(todos.flatMap((v) => (v.proyecto ? [[v.proyecto.id, v.proyecto] as const] : [])));
  return {
    conteos: Object.fromEntries(RANGOS.map((r) => [r, base.filter((v) => v.dias <= hasta[r]).length])) as Record<VencimientosQuery['rango'], number>,
    tipos: TIPOS_VENCIMIENTO.filter((t) => usuario.rol === Rol.ADMIN || !['fianzas', 'cobros', 'oportunidades', 'cotizaciones', 'empresa'].includes(t)),
    proyectos: [...proyectos.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    vencimientos: base.filter((v) => v.dias <= hasta[rango]),
  };
}
