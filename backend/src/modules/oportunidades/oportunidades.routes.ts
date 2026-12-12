import { Router, type Request, type Response } from 'express';
import { Rol } from '../../generated/prisma/client';
import { requireRole } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { idParamSchema } from '../../utils/schemas';
import { crearDesdeOportunidad } from '../cotizaciones/cotizaciones.service';
import * as service from './oportunidades.service';
import {
  actualizarOportunidadSchema,
  cambiarEstadoOportunidadSchema,
  cotizarOportunidadSchema,
  crearOportunidadSchema,
  listarOportunidadesQuery,
  type ListarOportunidadesQuery,
} from './oportunidades.schema';

// Comercial: solo la jefatura, igual que las cotizaciones (decisión 10)
const router = Router();
const admin = requireRole(Rol.ADMIN);
const id = (req: Request) => Number(req.params.id);

router.get('/oportunidades', admin, validate({ query: listarOportunidadesQuery }), async (req: Request, res: Response) => {
  res.json(await service.listar(req.query as unknown as ListarOportunidadesQuery));
});
router.post('/oportunidades', admin, validate({ body: crearOportunidadSchema }), async (req: Request, res: Response) => {
  res.status(201).json(await service.crear(req.body));
});
router.get('/oportunidades/:id', admin, validate({ params: idParamSchema }), async (req: Request, res: Response) => {
  res.json(await service.obtener(id(req)));
});
router.put('/oportunidades/:id', admin, validate({ params: idParamSchema, body: actualizarOportunidadSchema }), async (req: Request, res: Response) => {
  res.json(await service.actualizar(id(req), req.body));
});
router.delete('/oportunidades/:id', admin, validate({ params: idParamSchema }), async (req: Request, res: Response) => {
  await service.eliminar(id(req));
  res.status(204).end();
});
router.post('/oportunidades/:id/estado', admin, validate({ params: idParamSchema, body: cambiarEstadoOportunidadSchema }), async (req: Request, res: Response) => {
  res.json(await service.cambiarEstado(id(req), req.body));
});
// «Cotizar»: crea la cotización con los datos de la oportunidad
router.post('/oportunidades/:id/cotizacion', admin, validate({ params: idParamSchema, body: cotizarOportunidadSchema }), async (req: Request, res: Response) => {
  res.status(201).json(await crearDesdeOportunidad(req.usuario.id, id(req), req.body));
});

export default router;
