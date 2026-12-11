import type { NextFunction, Request, Response } from 'express';
import type { Sitio } from '../../generated/prisma/client';
import { porId, porSlug, principal } from './sitios.service';

/**
 * Intranet: la web que se está editando llega en la cabecera X-Sitio (su id), elegida en el selector.
 * Sin cabecera se trabaja con la principal, como antes de que hubiera varias webs.
 * Una web pausada se puede seguir editando.
 */
export async function sitioIntranet(req: Request, res: Response, next: NextFunction) {
  const valor = req.get('X-Sitio');
  if (!valor) {
    req.sitio = await principal();
    return next();
  }
  const id = /^\d{1,9}$/.test(valor) ? Number(valor) : 0;
  const sitio = id ? await porId(id) : null;
  if (!sitio) return res.status(404).json({ message: 'Esa web ya no existe. Elige otra en el selector de webs.' });
  req.sitio = sitio;
  next();
}

/**
 * Web pública: el PHP manda ?sitio=<slug> (su variable SITIO). Sin él, la principal.
 * Una web pausada o inexistente responde 404: la web PHP sigue mostrando su última copia guardada.
 */
export async function sitioPublico(req: Request, res: Response, next: NextFunction) {
  const valor = req.query.sitio;
  if (valor === undefined || valor === '') {
    req.sitio = await principal();
    return next();
  }
  const sitio = typeof valor === 'string' ? await porSlug(valor) : null;
  if (!sitio?.activo) return res.status(404).json({ message: 'Web no encontrada' });
  req.sitio = sitio;
  next();
}

/** Web de la petición (la deja sitioIntranet o sitioPublico) */
export function sitioDe(req: Request): Sitio {
  if (!req.sitio) throw new Error('Falta el middleware de sitio en esta ruta');
  return req.sitio;
}
