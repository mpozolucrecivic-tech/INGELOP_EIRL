import type { Request, Response } from 'express';
import * as service from './parametros.service';

export async function listar(_req: Request, res: Response) {
  res.json(await service.listar());
}

export async function actualizar(req: Request, res: Response) {
  res.json(await service.actualizar(String(req.params.clave), req.body));
}
