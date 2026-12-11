import { Router } from 'express';
import { Rol } from '../../generated/prisma/client';
import { requireRole } from '../../middlewares/auth';
import { uploadDocumentoEmpresa, uploadExperiencia } from '../../middlewares/upload';
import { validate } from '../../middlewares/validate';
import { idParamSchema } from '../../utils/schemas';
import * as controller from './empresa.controller';
import {
  actualizarDocumentoSchema,
  actualizarExperienciaSchema,
  crearDocumentoSchema,
  crearExperienciaSchema,
  inscripcionSchema,
  listarExperienciasQuery,
  rubroParam,
} from './empresa.schema';

// Capacidad para postular: RNP, experiencia acreditada y documentos de la empresa. Todo es solo de la jefatura.
const router = Router();
const admin = requireRole(Rol.ADMIN);
const conId = validate({ params: idParamSchema });

router.get('/rnp', admin, controller.listarRnp);
router.put('/rnp/:rubro', admin, validate({ params: rubroParam, body: inscripcionSchema }), controller.guardarInscripcion);
router.delete('/rnp/:rubro', admin, validate({ params: rubroParam }), controller.eliminarInscripcion);

router.get('/experiencias', admin, validate({ query: listarExperienciasQuery }), controller.listarExperiencias);
router.get('/experiencias/candidatos', admin, controller.candidatosExperiencia);
router.post('/experiencias', admin, uploadExperiencia, validate({ body: crearExperienciaSchema }), controller.crearExperiencia);
router.put('/experiencias/:id', admin, conId, uploadExperiencia, validate({ body: actualizarExperienciaSchema }), controller.actualizarExperiencia);
router.delete('/experiencias/:id', admin, conId, controller.eliminarExperiencia);
router.get('/experiencias/:id/archivo', admin, conId, controller.archivoExperiencia);

router.get('/documentos-empresa', admin, controller.listarDocumentos);
router.post('/documentos-empresa', admin, uploadDocumentoEmpresa, validate({ body: crearDocumentoSchema }), controller.crearDocumento);
router.put('/documentos-empresa/:id', admin, conId, uploadDocumentoEmpresa, validate({ body: actualizarDocumentoSchema }), controller.actualizarDocumento);
router.delete('/documentos-empresa/:id', admin, conId, controller.eliminarDocumento);
router.get('/documentos-empresa/:id/archivo', admin, conId, controller.archivoDocumento);

export default router;
