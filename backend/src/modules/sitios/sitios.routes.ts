import { Router } from 'express';
import { Rol } from '../../generated/prisma/client';
import { requireEditorWeb, requireRole } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { idParamSchema } from '../../utils/schemas';
import * as controller from './sitios.controller';
import { actualizarSitioSchema, crearSitioSchema } from './sitios.schema';

// «Mis webs»: quien edita la web ve la lista (para el selector); crear, renombrar o pausar, solo la jefatura.
// No hay borrado: una web con contenido se pausa.
const router = Router();
const admin = requireRole(Rol.ADMIN);

router.get('/sitios', requireEditorWeb, controller.listar);
router.post('/sitios', admin, validate({ body: crearSitioSchema }), controller.crear);
router.put('/sitios/:id', admin, validate({ params: idParamSchema, body: actualizarSitioSchema }), controller.actualizar);

export default router;
