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
const IGNORAR = /\/(vista-en-vivo|vista-previa|leida|leidas|todas|auth|calcular)(\/|$)/;

// Segmentos de /proyectos/:id/<entidad> que identifican lo que cambió (el resto son acciones sobre el proyecto)
const ENTIDADES_PROYECTO = new Set(['etapas', 'planos', 'entregables', 'presupuestos', 'evidencias', 'gastos', 'cobros', 'cartas-fianza', 'observaciones', 'correspondencia', 'ampliaciones', 'sprints', 'materiales']);

/**
 * Tras cada cambio que sale bien (POST/PUT/PATCH/DELETE), avisa a todas las pestañas conectadas
 * para que sus pantallas abiertas se refresquen solas.
 */
export function avisarCambios(req: Request, res: Response, next: NextFunction) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS' || IGNORAR.test(req.path)) return next();
  res.on('finish', () => {
    if (res.statusCode >= 400) return;
    const partes = req.path.split('/').filter(Boolean);
    const recurso = partes[0];
    const proyectoId = recurso === 'proyectos' && /^\d+$/.test(partes[1] ?? '') ? Number(partes[1]) : undefined;
    // /proyectos/3/cobros -> cobros · /mensajes/5/cotizacion -> cotizaciones · /cobros/8 -> cobros
    const entidad = recurso === 'mensajes' ? 'cotizaciones' : proyectoId && ENTIDADES_PROYECTO.has(partes[2]) ? partes[2] : recurso;
    // También a quien hizo el cambio: así se actualizan sus otras pestañas abiertas
    publicarATodos({ tipo: 'cambio', recurso, entidad, proyectoId });
  });
  next();
}
