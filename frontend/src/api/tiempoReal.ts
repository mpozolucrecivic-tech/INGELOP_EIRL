import { useEffect } from 'react';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { API_URL, tokenStorage } from './client';

interface Evento {
  tipo: 'cambio' | 'notificacion';
  entidad?: string;
  proyectoId?: number;
}

const PROYECTOS: QueryKey[] = [['proyectos'], ['dashboard']];
const CONTRATO: QueryKey[] = [['contrato'], ['vencimientos'], ...PROYECTOS];
const DINERO: QueryKey[] = [['cobros'], ['cartas-fianza'], ['vencimientos'], ...PROYECTOS];
const EXPEDIENTE: QueryKey[] = [['etapas'], ['documentos'], ...PROYECTOS];

/**
 * Qué consultas refrescar cuando cambia cada entidad (el primer elemento de sus queryKey). Solo se vuelven a
 * pedir las que están en pantalla. Una entidad que no está en la lista refresca todo, como antes.
 */
const CLAVES: Record<string, QueryKey[]> = {
  oportunidades: [['oportunidades'], ['cotizaciones'], ['clientes'], ['vencimientos']],
  cotizaciones: [['cotizaciones'], ['oportunidades'], ['vencimientos'], ['mensajes'], ['clientes'], ...PROYECTOS],
  'adjuntos-cotizacion': [['cotizaciones']],
  contacto: [['mensajes']],
  clientes: [['clientes'], ['cotizaciones'], ...PROYECTOS],
  rnp: [['empresa'], ['cotizaciones'], ['vencimientos']],
  experiencias: [['empresa'], ['portafolio']],
  'documentos-empresa': [['empresa'], ['vencimientos']],
  parametros: [['empresa'], ['cotizaciones'], ['parametros'], ['contrato'], ['cobros'], ['vencimientos'], ...PROYECTOS],
  proyectos: [...DINERO, ['empresa'], ['contrato'], ['etapas'], ['documentos'], ['cotizaciones']],
  cobros: DINERO,
  'cartas-fianza': DINERO,
  observaciones: CONTRATO,
  correspondencia: [['correspondencia'], ...CONTRATO],
  ampliaciones: CONTRATO,
  entregables: [['empresa'], ['cobros'], ['contrato'], ['vencimientos'], ...PROYECTOS],
  etapas: EXPEDIENTE,
  documentos: EXPEDIENTE,
  planos: [['planos'], ...PROYECTOS],
  presupuestos: [['presupuestos'], ...PROYECTOS],
  evidencias: PROYECTOS,
  gastos: [['gastos-empresa'], ['importaciones-gasto'], ...PROYECTOS],
  sprints: [['sprints'], ...PROYECTOS],
  actividades: [['sprints'], ...PROYECTOS],
  materiales: [['materiales'], ...PROYECTOS],
  notificaciones: [['notificaciones']],
  servicios: [['servicios']],
  portafolio: [['portafolio']],
  sitio: [['sitio']],
};

function leerEvento(linea: string): Evento | null {
  try {
    return JSON.parse(linea.slice(5)) as Evento;
  } catch {
    return null;
  }
}

/** Consultas a refrescar por un lote de eventos; null = todas */
function clavesDe(eventos: Evento[]): QueryKey[] | null {
  const claves = new Map<string, QueryKey>();
  for (const e of eventos) {
    const lista = e.tipo === 'notificacion' ? [['notificaciones']] : CLAVES[e.entidad ?? ''];
    if (!lista) return null;
    for (const k of lista) claves.set(JSON.stringify(k), k);
  }
  return [...claves.values()];
}

/**
 * Actualización al instante: escucha los eventos del servidor (/eventos) y, cuando otra persona
 * cambia algo o llega un aviso, vuelve a pedir lo que se está mostrando y depende de ese cambio. Se usa fetch (y no
 * EventSource) para poder enviar el token en la cabecera. Si se corta, se reconecta sola.
 */
export function useTiempoReal(activo: boolean) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!activo) return;
    const control = new AbortController();
    let espera = 1_000;
    let pendiente: number | undefined;
    // Varios cambios seguidos = un solo refresco con la unión de lo que tocan
    let acumulado: Evento[] = [];
    let todo = false;
    const refrescar = (eventos: Evento[] | null) => {
      if (eventos) acumulado.push(...eventos);
      else todo = true;
      window.clearTimeout(pendiente);
      pendiente = window.setTimeout(() => {
        const claves = todo ? null : clavesDe(acumulado);
        acumulado = [];
        todo = false;
        if (claves) claves.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }));
        else void queryClient.invalidateQueries();
      }, 300);
    };

    const escuchar = async () => {
      while (!control.signal.aborted) {
        try {
          const token = tokenStorage.get();
          const res = await fetch(`${API_URL}/eventos`, { headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: control.signal });
          if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
          espera = 1_000;
          refrescar(null); // al (re)conectar, ponerse al día con lo que pasó mientras tanto
          const lector = res.body.pipeThrough(new TextDecoderStream()).getReader();
          let resto = '';
          for (;;) {
            const { value, done } = await lector.read();
            if (done) break;
            resto += value;
            const bloques = resto.split('\n\n');
            resto = bloques.pop() ?? '';
            const eventos = bloques.flatMap((b) => b.split('\n').filter((l) => l.startsWith('data:'))).map(leerEvento);
            if (eventos.length) refrescar(eventos.every((e) => e !== null) ? eventos : null);
          }
        } catch {
          if (control.signal.aborted) return;
        }
        await new Promise((r) => setTimeout(r, espera));
        espera = Math.min(espera * 2, 30_000);
      }
    };
    void escuchar();
    return () => { control.abort(); window.clearTimeout(pendiente); };
  }, [activo, queryClient]);
}
