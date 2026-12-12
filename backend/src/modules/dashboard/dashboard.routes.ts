import { Router } from 'express';
import { Rol } from '../../generated/prisma/client';
import { requireRole } from '../../middlewares/auth';
import { requireProjectAccess } from '../../middlewares/projectAccess';
import { validate } from '../../middlewares/validate';
import { idParamSchema } from '../../utils/schemas';
import * as controller from './dashboard.controller';
import { dashboardGeneralQuery } from './dashboard.schema';

const router = Router();

router.get('/proyectos/:id/dashboard', validate({ params: idParamSchema }), requireProjectAccess(), controller.proyecto);
// Costo previsto frente a gasto: sale de la cotización, solo jefatura
router.get('/proyectos/:id/rentabilidad', requireRole(Rol.ADMIN), validate({ params: idParamSchema }), requireProjectAccess(), controller.rentabilidad);
router.get('/dashboard/general', requireRole(Rol.ADMIN), validate({ query: dashboardGeneralQuery }), controller.general);

export default router;
