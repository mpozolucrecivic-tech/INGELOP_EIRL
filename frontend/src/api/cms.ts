import { useQuery } from '@tanstack/react-query';
import { api } from './client';
import { useApiMutation } from './mutation';
import { DISENOS, PALETAS, WEB_URL } from '@/lib/cms';

export interface TarjetaCms {
  id: string;
  titulo: string;
  texto: string;
  tituloHtml?: string;
  textoHtml?: string;
  items: string[];
  icono: string;
  medioId: number | null;
}
export type FondoBloqueCms = 'blanco' | 'suave' | 'marca';
export interface BloqueCms {
  id: string;
  tipo: 'texto' | 'servicios' | 'portafolio' | 'credibilidad' | 'contacto' | 'portada' | 'tarjetas' | 'cta' | 'galeria' | 'preguntas';
  visible: boolean;
  titulo: string; texto: string; tituloHtml?: string; textoHtml?: string; medioId: number | null; botonTexto: string; botonUrl: string;
  /** Cómo se ve (p. ej. "foto-derecha"). Sin variante, la que fija la plantilla de la web */
  variante?: string;
  /** Tarjetas, fotos o preguntas (pueden faltar en documentos guardados antes) */
  tarjetas?: TarjetaCms[];
  fondo?: FondoBloqueCms;
}
export interface PaginaCms {
  tipo: 'pagina'; slug: string; titulo: string; descripcion: string; imagenSocialId: number | null; bloques: BloqueCms[];
}
/** Página original de la web editada sobre su plantilla: solo se guardan los textos y fotos cambiados */
export interface PlantillaCms {
  tipo: 'plantilla'; slug: string; titulo: string; descripcion: string; imagenSocialId: number | null;
  campos: Record<string, string>; camposHtml?: Record<string, string>; fotos: Record<string, number>;
  listas?: Record<string, TarjetaCms[]>;
  /** Orden de las partes de la página y las que no se muestran */
  orden?: string[]; ocultas?: string[];
  bloques?: BloqueCms[];
}
export interface ConfiguracionCms {
  tipo: 'configuracion'; nombre: string; subtitulo: string; descripcion: string; logoId: number | null;
  /** Opcionales: los documentos guardados antes de existir esta opción no los traen */
  diseno?: DisenoWeb; paleta?: PaletaWeb;
  menu: { etiqueta: string; slug: string }[];
}
/** Slug de un tema de la web: carpeta web/temas/<slug>/ (la lista viva sale de web/temas.php) */
export type DisenoWeb = string;
export type PaletaWeb = 'verde' | 'azul' | 'petroleo' | 'terracota' | 'grafito' | 'vino';
export type ContenidoCms = PaginaCms | PlantillaCms | ConfiguracionCms;
export interface DocumentoCms {
  clave: string; borrador: ContenidoCms; publicado: ContenidoCms | null; version: number;
  publicadoEn: string | null; actualizadoEn: string | null;
}
export interface MedioCms { id: number; nombre: string; textoAlternativo: string; tamano: number; url: string }
export interface RevisionCms { id: number; accion: string; autorNombre: string; fecha: string }
/** Tema de la web tal como lo describe su web/temas/<slug>/tema.json */
export interface TemaWeb { valor: DisenoWeb; nombre: string; descripcion: string; paleta: PaletaWeb; estilo: string; captura?: string }
/** Temas instalados en la web (web/temas.php). Si la web no responde, usa la lista de respaldo DISENOS. */
export const useTemasWeb = () => {
  const q = useQuery({
    queryKey: ['temas-web'],
    staleTime: 5 * 60_000,
    retry: 1,
    queryFn: async (): Promise<TemaWeb[]> => {
      const r = await fetch(`${WEB_URL}/temas.php`);
      if (!r.ok) throw new Error(`temas.php respondió ${r.status}`);
      const lista = (await r.json()) as { slug: string; nombre: string; descripcion: string; paleta: string | null; estilo: string | null; captura: string | null }[];
      return lista.map((t) => ({
        valor: t.slug, nombre: t.nombre, descripcion: t.descripcion,
        paleta: (PALETAS.some((p) => p.valor === t.paleta) ? t.paleta : 'verde') as PaletaWeb,
        estilo: t.estilo || 'Otros',
        captura: t.captura ? `${WEB_URL}/${t.captura}` : undefined,
      }));
    },
  });
  return { ...q, temas: q.data?.length ? q.data : DISENOS };
};
export const useDocumentosCms = () => useQuery({ queryKey: ['cms'], queryFn: async () => (await api.get<DocumentoCms[]>('/cms/documentos')).data });
export const useMediosCms = () => useQuery({ queryKey: ['cms-medios'], queryFn: async () => (await api.get<MedioCms[]>('/cms/medios')).data });
export const useHistorialCms = (clave: string) => useQuery({ queryKey: ['cms-historial', clave], queryFn: async () => (await api.get<RevisionCms[]>(`/cms/documentos/${clave}/historial`)).data, enabled: !!clave });
export const useGuardarCms = () => useApiMutation({
  fn: async ({ clave, ...body }: { clave: string; version: number; contenido: ContenidoCms }) => (await api.put<DocumentoCms>(`/cms/documentos/${clave}`, body)).data,
  invalidate: [['cms'], ['cms-historial']],
});
export const useAccionCms = () => useApiMutation({
  fn: async ({ clave, accion, ...body }: { clave: string; version: number; accion: 'publicar' | 'retirar' | 'restaurar'; revisionId?: number }) =>
    (await api.post<DocumentoCms>(`/cms/documentos/${clave}/${accion}`, body)).data,
  invalidate: [['cms'], ['cms-historial']],
});
export const useVistaPreviaCms = () => useApiMutation({
  fn: async ({ clave, version }: { clave: string; version: number }) => (await api.post<{ url: string; minutos: number }>(`/cms/documentos/${clave}/vista-previa`, { version })).data,
});
export const useSubirMedioCms = () => useApiMutation({
  fn: async (archivo: File) => { const form = new FormData(); form.append('archivo', archivo); return (await api.post<MedioCms>('/cms/medios', form)).data; },
  invalidate: [['cms-medios']], exito: 'Foto subida',
});
export const useEditarMedioCms = () => useApiMutation({
  fn: async ({ id, textoAlternativo }: { id: number; textoAlternativo: string }) => (await api.put(`/cms/medios/${id}`, { textoAlternativo })).data,
  invalidate: [['cms-medios']], exito: 'Descripción guardada',
});
