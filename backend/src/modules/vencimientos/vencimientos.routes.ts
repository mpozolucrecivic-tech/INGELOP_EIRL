import { Router, type Request, type Response } from 'express';
import { validate } from '../../middlewares/validate';
import { vencimientosQuery, type VencimientosQuery } from './vencimientos.schema';
import * as vencimientosService from './vencimientos.service';

// Jefatura: todo. Equipo técnico: solo lo suyo (el servicio filtra por persona).
const router = Router();

router.get('/vencimientos', validate({ query: vencimientosQuery }), async (req: Request, res: Response) => {
  res.json(await vencimientosService.listar(req.usuario, req.query as unknown as VencimientosQuery));
});

export default router;
