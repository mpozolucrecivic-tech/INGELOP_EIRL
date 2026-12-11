import type { Request, Response } from 'express';
import * as sitioService from './sitio.service';
import { sitioDe } from '../sitios/sitios.middleware';

export async function contenidoWeb(req: Request, res: Response) {
  res.json(await sitioService.contenidoWeb(sitioDe(req)));
}

export async function listar(req: Request, res: Response) {
  res.json(await sitioService.listar(sitioDe(req).id));
}

export async function guardar(req: Request, res: Response) {
  res.json(await sitioService.guardar(sitioDe(req).id, req.body));
}
