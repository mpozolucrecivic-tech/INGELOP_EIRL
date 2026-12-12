import type { Request, Response } from 'express';
import { storage } from '../../config/storage';
import * as service from './cotizaciones.service';
import type { ListarCotizacionesQuery } from './cotizaciones.schema';

const id = (req: Request) => Number(req.params.id);

export async function listar(req: Request, res: Response) {
  res.json(await service.listar(req.query as ListarCotizacionesQuery));
}

export async function resumen(_req: Request, res: Response) {
  res.json(await service.resumen());
}

export async function obtener(req: Request, res: Response) {
  res.json(await service.obtener(id(req)));
}

export async function crear(req: Request, res: Response) {
  res.status(201).json(await service.crear(req.usuario.id, req.body));
}

export async function crearDesdeMensaje(req: Request, res: Response) {
  res.status(201).json(await service.crearDesdeMensaje(req.usuario.id, id(req)));
}

export async function actualizar(req: Request, res: Response) {
  res.json(await service.actualizar(id(req), req.body));
}

export async function eliminar(req: Request, res: Response) {
  await service.eliminar(id(req));
  res.status(204).end();
}

export async function guardarVersion(req: Request, res: Response) {
  res.json(await service.guardarVersion(id(req), req.body));
}

export async function nuevaVersion(req: Request, res: Response) {
  res.status(201).json(await service.nuevaVersion(id(req), req.usuario.id));
}

export async function enviar(req: Request, res: Response) {
  const motivoRnp: string | undefined = req.body.motivoRnp;
  // La auditoría guarda solo nombres de campos: este motivo es la excepción, porque justifica saltarse la regla
  if (motivoRnp) res.locals.auditoria = { detalle: { motivoRnp } };
  res.json(await service.enviar(id(req), req.body));
}

export async function cambiarEstado(req: Request, res: Response) {
  res.json(await service.cambiarEstado(id(req), req.body));
}

export async function convertir(req: Request, res: Response) {
  res.status(201).json(await service.convertir(id(req), req.body));
}

export async function subirAdjunto(req: Request, res: Response) {
  res.status(201).json(await service.subirAdjunto(id(req), req.usuario.id, req.body.esTdr, req.file));
}

export function calcular(req: Request, res: Response) {
  res.locals.sinAuditoria = true; // vista previa al escribir: no cambia nada
  res.json(service.calcular(req.body));
}

export async function descargarAdjunto(req: Request, res: Response) {
  const { ruta, nombre } = await service.archivoAdjunto(id(req));
  const disposicion = req.query.ver === 'true' ? 'inline' : 'attachment';
  res.setHeader('Content-Disposition', `${disposicion}; filename*=UTF-8''${encodeURIComponent(nombre)}`);
  await storage.enviar(res, ruta);
}

export async function eliminarAdjunto(req: Request, res: Response) {
  await service.eliminarAdjunto(id(req));
  res.status(204).end();
}
