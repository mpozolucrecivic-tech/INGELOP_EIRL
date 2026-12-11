import { useCallback, useRef, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { mensajeError, obtenerArchivo } from './client';

export interface PeticionDescarga {
  /** Ruta del archivo protegido (la descargaUrl de la API, con o sin /api/v1, y sus parámetros) */
  url: string;
  /** «abrir» lo muestra en una pestaña nueva (PDF, imagen); «descargar» lo guarda con `nombre` */
  modo: 'abrir' | 'descargar';
  nombre?: string;
}

/**
 * Con responseType 'blob', el cuerpo de un error también llega como Blob: se lee como JSON
 * para mostrar el mensaje real de la API («Archivo no encontrado») y no uno genérico.
 */
async function mensajeDeDescarga(error: unknown) {
  if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
    try {
      error.response.data = JSON.parse(await error.response.data.text());
    } catch {
      error.response.data = undefined; // el cuerpo no era JSON
    }
  }
  return mensajeError(error, 'No se pudo descargar el archivo');
}

/**
 * Descarga o abre archivos protegidos con JWT. Avisa con un toast si falla, cierra la pestaña que
 * se había abierto en blanco e indica qué archivo está en curso para deshabilitar su botón.
 */
export function useDescarga() {
  const [enCurso, setEnCurso] = useState<ReadonlySet<string>>(() => new Set());
  // Evita una segunda petición del mismo archivo con un doble clic, antes de que se pinte el botón deshabilitado
  const activas = useRef(new Set<string>());

  const descargar = useCallback(async ({ url, modo, nombre }: PeticionDescarga) => {
    if (activas.current.has(url)) return;
    activas.current.add(url);
    setEnCurso(new Set(activas.current));
    let ventana: Window | null = null;
    try {
      // La pestaña se abre ya, dentro del clic: abierta después de la espera, el navegador la bloquearía
      ventana = modo === 'abrir' ? window.open('', '_blank') : null;
      const blobUrl = await obtenerArchivo(url);
      if (ventana?.closed) {
        URL.revokeObjectURL(blobUrl); // la cerró el usuario mientras esperaba
        return;
      }
      if (ventana) {
        ventana.location.href = blobUrl;
        // El blob pertenece a esta página: se libera cuando el visor de la otra pestaña ya lo cargó
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
        return;
      }
      // Descarga, o la pestaña fue bloqueada: se guarda el archivo en vez de salir de la intranet
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = nombre ?? '';
      a.click();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    } catch (error) {
      ventana?.close();
      toast.error(await mensajeDeDescarga(error));
    } finally {
      activas.current.delete(url);
      setEnCurso(new Set(activas.current));
    }
  }, []);

  const descargando = useCallback((url: string) => enCurso.has(url), [enCurso]);

  return { descargar, descargando };
}
