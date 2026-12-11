import type { Request, Response } from 'express';
import { storage } from '../../config/storage';
import * as serviciosService from './servicios.service';
import { sitioDe } from '../sitios/sitios.middleware';

export async function listarActivos(req: Request, res: Response) {
  res.json(await serviciosService.listarActivos(sitioDe(req).id));
}

export async function listarTodos(req: Request, res: Response) {
  res.json(await serviciosService.listarTodos(sitioDe(req).id));
}

export async function crear(req: Request, res: Response) {
  res.status(201).json(await serviciosService.crear(sitioDe(req).id, req.body));
}

export async function actualizar(req: Request, res: Response) {
  res.json(await serviciosService.actualizar(sitioDe(req).id, Number(req.params.id), req.body));
}

export async function desactivar(req: Request, res: Response) {
  await serviciosService.desactivar(sitioDe(req).id, Number(req.params.id));
  res.status(204).end();
}

/** Foto pública (la usa la web en <img>); se puede cachear porque la URL cambia con ?v= */
export async function verFoto(req: Request, res: Response) {
  const ruta = await serviciosService.obtenerFoto(Number(req.params.id));
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  await storage.enviar(res, ruta);
}

export async function cambiarFoto(req: Request, res: Response) {
  res.json(await serviciosService.cambiarFoto(sitioDe(req).id, Number(req.params.id), req.file));
}

export async function quitarFoto(req: Request, res: Response) {
  res.json(await serviciosService.quitarFoto(sitioDe(req).id, Number(req.params.id)));
}
