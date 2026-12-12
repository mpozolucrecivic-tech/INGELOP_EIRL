import type { Request, Response } from 'express';
import type { RubroObra } from '../../generated/prisma/client';
import { storage } from '../../config/storage';
import * as service from './empresa.service';
import type { ListarExperienciasQuery } from './empresa.schema';

const id = (req: Request) => Number(req.params.id);
const rubro = (req: Request) => req.params.rubro as RubroObra;

async function enviarArchivo(req: Request, res: Response, { ruta, nombre }: { ruta: string; nombre: string }) {
  const disposicion = req.query.ver === 'true' ? 'inline' : 'attachment';
  res.setHeader('Content-Disposition', `${disposicion}; filename*=UTF-8''${encodeURIComponent(nombre)}`);
  await storage.enviar(res, ruta);
}

// RNP
export async function listarRnp(_req: Request, res: Response) {
  res.json(await service.listarRnp());
}
export async function guardarInscripcion(req: Request, res: Response) {
  res.locals.auditoriaRegistroId = rubro(req);
  res.json(await service.guardarInscripcion(rubro(req), req.body));
}
export async function eliminarInscripcion(req: Request, res: Response) {
  res.locals.auditoriaRegistroId = rubro(req);
  await service.eliminarInscripcion(rubro(req));
  res.status(204).end();
}

// Experiencia acreditada
export async function listarExperiencias(req: Request, res: Response) {
  res.json(await service.listarExperiencias(req.query as ListarExperienciasQuery));
}
export async function candidatosExperiencia(_req: Request, res: Response) {
  res.json(await service.candidatosExperiencia());
}
export async function crearExperiencia(req: Request, res: Response) {
  res.status(201).json(await service.crearExperiencia(req.body, req.file));
}
export async function actualizarExperiencia(req: Request, res: Response) {
  res.json(await service.actualizarExperiencia(id(req), req.body, req.file));
}
export async function eliminarExperiencia(req: Request, res: Response) {
  await service.eliminarExperiencia(id(req));
  res.status(204).end();
}
export async function archivoExperiencia(req: Request, res: Response) {
  await enviarArchivo(req, res, await service.archivoExperiencia(id(req)));
}

// Documentos de la empresa
export async function listarDocumentos(_req: Request, res: Response) {
  res.json(await service.listarDocumentos());
}
export async function crearDocumento(req: Request, res: Response) {
  res.status(201).json(await service.crearDocumento(req.body, req.file));
}
export async function actualizarDocumento(req: Request, res: Response) {
  res.json(await service.actualizarDocumento(id(req), req.body, req.file));
}
export async function eliminarDocumento(req: Request, res: Response) {
  await service.eliminarDocumento(id(req));
  res.status(204).end();
}
export async function archivoDocumento(req: Request, res: Response) {
  await enviarArchivo(req, res, await service.archivoDocumento(id(req)));
}
