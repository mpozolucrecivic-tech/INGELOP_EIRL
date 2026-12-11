import type { Request, Response } from 'express';
import * as sitios from './sitios.service';

export async function listar(_req: Request, res: Response) {
  res.json(await sitios.listar());
}

export async function crear(req: Request, res: Response) {
  res.status(201).json(await sitios.crear(req.body));
}

export async function actualizar(req: Request, res: Response) {
  res.json(await sitios.actualizar(Number(req.params.id), req.body));
}
