import type { CorsOptions } from 'cors';
import { env } from './env';
import { origenesActivos } from '../modules/sitios/sitios.service';

export const corsOptions: CorsOptions = {
  origin(origin, callback) {
    // Permite herramientas sin origin (curl, Postman, archivos .http) y los orígenes configurados
    if (!origin || env.CORS_ORIGINS.includes('*') || env.CORS_ORIGINS.includes(origin)) {
      return callback(null, true);
    }
    // Y la dirección de cada web activa de «Mis webs» (su formulario de contacto envía desde el navegador)
    origenesActivos()
      .then((origenes) => callback(null, origenes.includes(origin)))
      .catch(() => callback(null, false));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  // X-Sitio: web que se está editando en la intranet
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Sitio'],
  exposedHeaders: ['Content-Disposition'],
};
