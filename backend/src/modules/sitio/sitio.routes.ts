import { Router } from 'express';
import { Rol } from '../../generated/prisma/client';
import { requireRole } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import * as controller from './sitio.controller';
import { guardarSitioSchema } from './sitio.schema';
import { sitioIntranet, sitioPublico } from '../sitios/sitios.middleware';

// ---------- Pública (la lee el PHP de la web): se monta ANTES de verifyToken ----------
export const sitioPublicRoutes = Router();

// ?sitio=<slug> elige la web (variable SITIO del PHP); sin él, la principal
sitioPublicRoutes.get('/web', sitioPublico, controller.contenidoWeb);

// ---------- Intranet: solo ADMIN ----------
const router = Router();
const admin = requireRole(Rol.ADMIN);

router.get('/sitio', admin, sitioIntranet, controller.listar);
router.put('/sitio', admin, sitioIntranet, validate({ body: guardarSitioSchema }), controller.guardar);

export default router;
