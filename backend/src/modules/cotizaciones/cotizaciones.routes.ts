import { Router } from 'express';
import { Rol } from '../../generated/prisma/client';
import { requireRole } from '../../middlewares/auth';
import { uploadAdjuntoCotizacion } from '../../middlewares/upload';
import { validate } from '../../middlewares/validate';
import { idParamSchema } from '../../utils/schemas';
import * as controller from './cotizaciones.controller';
import {
  actualizarCotizacionSchema,
  adjuntoBodySchema,
  calcularSchema,
  cambiarEstadoSchema,
  convertirSchema,
  crearCotizacionSchema,
  enviarSchema,
  guardarVersionSchema,
  listarCotizacionesQuery,
} from './cotizaciones.schema';

// Comercial: todo el módulo es solo de la jefatura (decisión 10: el equipo técnico no ve cotizaciones)
const router = Router();
const admin = requireRole(Rol.ADMIN);
const conId = validate({ params: idParamSchema });

router.get('/cotizaciones', admin, validate({ query: listarCotizacionesQuery }), controller.listar);
router.get('/cotizaciones/resumen', admin, controller.resumen);
router.post('/cotizaciones', admin, validate({ body: crearCotizacionSchema }), controller.crear);
router.post('/cotizaciones/calcular', admin, validate({ body: calcularSchema }), controller.calcular);
router.get('/cotizaciones/:id', admin, conId, controller.obtener);
router.put('/cotizaciones/:id', admin, validate({ params: idParamSchema, body: actualizarCotizacionSchema }), controller.actualizar);
router.delete('/cotizaciones/:id', admin, conId, controller.eliminar);

// Versión en borrador (se guarda completa), versión nueva, envío y resultado
router.put('/cotizaciones/:id/borrador', admin, validate({ params: idParamSchema, body: guardarVersionSchema }), controller.guardarVersion);
router.post('/cotizaciones/:id/versiones', admin, conId, controller.nuevaVersion);
router.post('/cotizaciones/:id/enviar', admin, validate({ params: idParamSchema, body: enviarSchema }), controller.enviar);
router.post('/cotizaciones/:id/estado', admin, validate({ params: idParamSchema, body: cambiarEstadoSchema }), controller.cambiarEstado);
router.post('/cotizaciones/:id/convertir', admin, validate({ params: idParamSchema, body: convertirSchema }), controller.convertir);

// Desde un mensaje de la web
router.post('/mensajes/:id/cotizacion', admin, conId, controller.crearDesdeMensaje);

// TDR y anexos
router.post('/cotizaciones/:id/adjuntos', admin, conId, uploadAdjuntoCotizacion, validate({ body: adjuntoBodySchema }), controller.subirAdjunto);
router.get('/adjuntos-cotizacion/:id/archivo', admin, conId, controller.descargarAdjunto);
router.delete('/adjuntos-cotizacion/:id', admin, conId, controller.eliminarAdjunto);

export default router;
