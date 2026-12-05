import { Router, type NextFunction, type Request, type Response } from 'express';
import { conectar, publicarATodos } from './eventos.service';

const router = Router();

// Conexión de actualización al instante (requiere sesión: va después de verifyToken)
router.get('/eventos', (req, res) => {
  res.locals.sinAuditoria = true;
  conectar(req.usuario.id, res);
});

export default router;

// Rutas que cambian mucho y no le importan a las demás personas (vistas previas mientras se escribe, lectura de avisos)
const IGNORAR = /\/(vista-en-vivo|vista-previa|leida|leidas|todas|auth)(\/|$)/;

/**
 * Tras cada cambio que sale bien (POST/PUT/PATCH/DELETE), avisa a todas las pestañas conectadas
 * para que sus pantallas abiertas se refresquen solas.
 */
export function avisarCambios(req: Request, res: Response, next: NextFunction) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS' || IGNORAR.test(req.path)) return next();
  res.on('finish', () => {
    if (res.statusCode >= 400) return;
    const recurso = req.path.split('/').filter(Boolean)[0];
    // También a quien hizo el cambio: así se actualizan sus otras pestañas abiertas
    publicarATodos({ tipo: 'cambio', recurso });
  });
  next();
}
