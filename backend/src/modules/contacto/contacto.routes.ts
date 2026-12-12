import { Router } from 'express';
import { Rol } from '../../generated/prisma/client';
import { requireRole } from '../../middlewares/auth';
import { limiteContacto } from '../../middlewares/rateLimit';
import { uploadTdrMensaje } from '../../middlewares/upload';
import { validate } from '../../middlewares/validate';
import { idParamSchema } from '../../utils/schemas';
import * as controller from './contacto.controller';
import { sitioPublico } from '../sitios/sitios.middleware';
import { actualizarMensajeSchema, crearMensajeSchema, listarMensajesQuery, marcarLeidoSchema } from './contacto.schema';

// ---------- Pública (formulario de la web): se monta ANTES de verifyToken ----------
export const contactoPublicRoutes = Router();

// ?sitio=<slug>: web desde la que se envía (sin él, la principal)
contactoPublicRoutes.post('/contacto', limiteContacto, sitioPublico, uploadTdrMensaje, validate({ body: crearMensajeSchema }), controller.crear);

// ---------- Intranet: solo ADMIN ----------
const router = Router();
const admin = requireRole(Rol.ADMIN);

router.get('/contacto', admin, validate({ query: listarMensajesQuery }), controller.listar);
router.get('/contacto/:id/adjunto', admin, validate({ params: idParamSchema }), controller.descargarAdjunto);
router.patch('/contacto/:id/leido', admin, validate({ params: idParamSchema, body: marcarLeidoSchema }), controller.marcarLeido);
router.patch('/contacto/:id', admin, validate({ params: idParamSchema, body: actualizarMensajeSchema }), controller.actualizar);
router.delete('/contacto/:id', admin, validate({ params: idParamSchema }), controller.eliminar);

export default router;
