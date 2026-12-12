import { Router } from 'express';
import { Rol } from '../../generated/prisma/client';
import { requireRole } from '../../middlewares/auth';
import { uploadFotoServicio } from '../../middlewares/upload';
import { validate } from '../../middlewares/validate';
import { idParamSchema } from '../../utils/schemas';
import * as controller from './servicios.controller';
import { sitioIntranet, sitioPublico } from '../sitios/sitios.middleware';
import { actualizarServicioSchema, crearServicioSchema } from './servicios.schema';

// ---------- Públicas (web informativa): se montan ANTES de verifyToken ----------
export const serviciosPublicRoutes = Router();

serviciosPublicRoutes.get('/servicios', sitioPublico, controller.listarActivos); // ?sitio=<slug>
serviciosPublicRoutes.get('/servicios/:id/foto', validate({ params: idParamSchema }), controller.verFoto);

// ---------- Intranet: solo ADMIN ----------
const router = Router();
const admin = requireRole(Rol.ADMIN);

// Todas trabajan sobre la web elegida en la intranet (cabecera X-Sitio).
// El rol se comprueba antes: un USUARIO recibe 403 aunque la web de X-Sitio no exista.
router.use('/servicios', admin, sitioIntranet);

router.get('/servicios/todos', admin, controller.listarTodos);
router.post('/servicios', admin, validate({ body: crearServicioSchema }), controller.crear);
router.put('/servicios/:id', admin, validate({ params: idParamSchema, body: actualizarServicioSchema }), controller.actualizar);
router.delete('/servicios/:id', admin, validate({ params: idParamSchema }), controller.desactivar);
// multipart/form-data con el archivo en el campo "archivo"
router.post('/servicios/:id/foto', admin, validate({ params: idParamSchema }), uploadFotoServicio, controller.cambiarFoto);
router.delete('/servicios/:id/foto', admin, validate({ params: idParamSchema }), controller.quitarFoto);

export default router;
