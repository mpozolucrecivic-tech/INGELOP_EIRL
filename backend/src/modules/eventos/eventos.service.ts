import type { Response } from 'express';

/**
 * Actualización al instante (Server-Sent Events): cada pestaña abierta de la intranet mantiene una
 * conexión. Los eventos NO llevan datos: solo dicen «algo cambió» o «tienes un aviso nuevo», y cada
 * pantalla vuelve a pedir lo suyo con sus propios permisos. Vive en memoria: con varias instancias de
 * la API haría falta un canal compartido (p. ej. Redis); el despliegue actual usa una sola.
 */
type Evento = {
  tipo: 'cambio' | 'notificacion';
  recurso?: string;
  /** Lo que cambió de verdad: en /proyectos/3/cobros es «cobros» (recurso sigue siendo «proyectos») */
  entidad?: string;
  proyectoId?: number;
};

const conexiones = new Map<number, Set<Response>>();

export function conectar(usuarioId: number, res: Response) {
  res.set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  res.write('retry: 5000\n: conectado\n\n');
  const propias = conexiones.get(usuarioId) ?? new Set<Response>();
  propias.add(res);
  conexiones.set(usuarioId, propias);
  // Latido: mantiene viva la conexión a través de proxies que cortan las inactivas
  const latido = setInterval(() => res.write(': latido\n\n'), 25_000);
  res.on('close', () => {
    clearInterval(latido);
    propias.delete(res);
    if (!propias.size) conexiones.delete(usuarioId);
  });
}

function enviar(res: Response, e: Evento) {
  try { res.write(`data: ${JSON.stringify(e)}\n\n`); } catch { /* la conexión ya se cerró */ }
}

/** A personas concretas (p. ej. quienes recibieron un aviso) */
export function publicarA(usuarioIds: Iterable<number>, e: Evento) {
  for (const id of usuarioIds) for (const res of conexiones.get(id) ?? []) enviar(res, e);
}

/** A todas las personas conectadas, menos quien hizo el cambio (su pantalla ya se actualizó) */
export function publicarATodos(e: Evento, exceptoUsuarioId?: number) {
  for (const [id, propias] of conexiones) if (id !== exceptoUsuarioId) for (const res of propias) enviar(res, e);
}

export const conectados = () => conexiones.size;
