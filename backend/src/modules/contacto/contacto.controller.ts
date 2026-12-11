import type { Request, Response } from 'express';
import { storage } from '../../config/storage';
import * as contactoService from './contacto.service';
import type { ListarMensajesQuery } from './contacto.schema';
import { sitioDe } from '../sitios/sitios.middleware';

export async function crear(req: Request, res: Response) {
  await contactoService.crear(sitioDe(req), req.body, req.ip, req.file);
  res.status(201).json({ message: '¡Mensaje enviado! Gracias por escribirnos. Te responderemos a la brevedad.' });
}

export async function listar(req: Request, res: Response) {
  res.json(await contactoService.listar(req.query as ListarMensajesQuery));
}

export async function descargarAdjunto(req: Request, res: Response) {
  const { ruta, nombre } = await contactoService.archivoAdjunto(Number(req.params.id));
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(nombre)}`);
  await storage.enviar(res, ruta);
}

export async function marcarLeido(req: Request, res: Response) {
  res.json(await contactoService.marcarLeido(Number(req.params.id), req.body.leido));
}

export async function actualizar(req: Request, res: Response) {
  res.json(await contactoService.actualizar(Number(req.params.id), req.body));
}

export async function eliminar(req: Request, res: Response) {
  await contactoService.eliminar(Number(req.params.id));
  res.status(204).end();
}
