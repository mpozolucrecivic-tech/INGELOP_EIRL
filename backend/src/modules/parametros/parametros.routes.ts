import { Router } from 'express';
import { Rol } from '../../generated/prisma/client';
import { requireRole } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import * as controller from './parametros.controller';
import { actualizarParametroSchema, claveParamSchema } from './parametros.schema';

// Consulta: todo el equipo (los días de aviso afectan sus plazos). Cambios: solo la jefatura.
const router = Router();

router.get('/parametros', controller.listar);
router.put('/parametros/:clave', requireRole(Rol.ADMIN), validate({ params: claveParamSchema, body: actualizarParametroSchema }), controller.actualizar);

export default router;
