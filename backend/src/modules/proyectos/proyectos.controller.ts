import type { Request, Response } from 'express';
import { Rol } from '../../generated/prisma/client';
import * as proyectosService from './proyectos.service';
import * as avisos from '../notificaciones/notificaciones.eventos';
import type { ListarProyectosQuery } from './proyectos.schema';

/** El costo previsto sale de la cotización: el equipo técnico no lo ve */
function segunRol<T extends object>(req: Request, proyecto: T): T {
  return req.usuario.rol === Rol.ADMIN ? proyecto : { ...proyecto, costoPrevisto: undefined, cotizacion: undefined };
}

export async function listar(req: Request, res: Response) {
  const proyectos = await proyectosService.listar(req.usuario, req.query as unknown as ListarProyectosQuery);
  res.json(proyectos.map((p) => segunRol(req, p)));
}

export async function obtener(req: Request, res: Response) {
  res.json(segunRol(req, await proyectosService.obtener(Number(req.params.id))));
}

export async function crear(req: Request, res: Response) {
  res.status(201).json(await proyectosService.crear(req.body));
}

export async function actualizar(req: Request, res: Response) {
  res.json(await proyectosService.actualizar(Number(req.params.id), req.body));
}

export async function archivar(req: Request, res: Response) {
  res.json(await proyectosService.archivar(Number(req.params.id), true));
}

export async function desarchivar(req: Request, res: Response) {
  res.json(await proyectosService.archivar(Number(req.params.id), false));
}

export async function eliminar(req: Request, res: Response) {
  await proyectosService.eliminar(Number(req.params.id));
  res.status(204).end();
}

export async function listarUsuarios(req: Request, res: Response) {
  res.json(await proyectosService.listarUsuarios(Number(req.params.id)));
}

export async function asignarUsuario(req: Request, res: Response) {
  const usuarios = await proyectosService.asignarUsuario(Number(req.params.id), req.body.usuarioId);
  avisos.accesoAProyecto(Number(req.params.id), req.body.usuarioId, req.usuario.id);
  res.status(201).json(usuarios);
}

export async function desasignarUsuario(req: Request, res: Response) {
  await proyectosService.desasignarUsuario(Number(req.params.id), Number(req.params.usuarioId));
  res.status(204).end();
}
