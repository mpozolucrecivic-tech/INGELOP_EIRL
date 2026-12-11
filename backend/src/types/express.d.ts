import type { Rol, Sitio } from '../generated/prisma/client';

export interface UsuarioAutenticado {
  id: number;
  rol: Rol;
  /** Nombre (lo carga verifyToken desde la BD; se usa en la auditoría) */
  nombre?: string;
}

declare global {
  namespace Express {
    interface Request {
      /** Payload del JWT. Siempre presente en rutas protegidas por verifyToken. */
      usuario: UsuarioAutenticado;
      /** Proyecto destino de un archivo cuando la ruta no lo trae en :id (ej. /planos/:id/versiones) */
      proyectoIdUpload?: number;
      /** Identificador único de la petición (auditoría y cabecera X-Request-Id) */
      idPeticion: string;
      /** Web con la que trabaja la petición (middlewares sitioIntranet / sitioPublico) */
      sitio?: Sitio;
    }
  }
}
