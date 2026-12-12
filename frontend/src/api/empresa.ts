import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from './client';
import { useApiMutation } from './mutation';
import type { CandidatoExperiencia, CategoriaRnp, DocumentoEmpresa, Especialidad, Experiencia, InscripcionRnp, RubroObra } from '@/types/api';

// RNP, experiencia y documentos cuelgan de ['empresa']
const RAIZ = ['empresa'];
const INVALIDAR = [RAIZ, ['vencimientos'], ['cotizaciones']];

/** Campos y archivo opcional en multipart. Vacío o null viaja como '' (la API lo entiende como «sin valor») */
function aFormData(datos: Record<string, string | number | null | undefined>, archivo?: File | null) {
  const form = new FormData();
  for (const [k, v] of Object.entries(datos)) if (v !== undefined) form.append(k, v === null ? '' : String(v));
  if (archivo) form.append('archivo', archivo);
  return form;
}

// ---------- RNP ----------

export const useRnp = () => useQuery({ queryKey: [...RAIZ, 'rnp'], queryFn: async () => (await api.get<InscripcionRnp[]>('/rnp')).data });

/** Guarda una o varias especialidades (la misma ficha del RNP suele vencer el mismo día para todas) */
export const useGuardarInscripciones = () =>
  useApiMutation({
    fn: async (lista: { rubro: RubroObra; categoria: CategoriaRnp; vigenteHasta: string | null }[]) => {
      for (const { rubro, ...datos } of lista) await api.put(`/rnp/${rubro}`, datos);
    },
    invalidate: INVALIDAR,
    exito: 'Inscripción guardada',
  });

export const useEliminarInscripcion = () =>
  useApiMutation({
    fn: async (rubro: RubroObra) => {
      await api.delete(`/rnp/${rubro}`);
    },
    invalidate: INVALIDAR,
    exito: 'Inscripción quitada',
  });

// ---------- Experiencia ----------

export interface ExperienciaInput {
  proyectoId: number | null;
  cliente: string;
  objeto: string;
  rubro: RubroObra;
  especialidad: Especialidad | null;
  monto: number;
  fechaConformidad: string;
  tipoDocumento: string;
}

export const useExperiencias = (filtros: { rubro?: RubroObra; q?: string }) =>
  useQuery({
    queryKey: [...RAIZ, 'experiencias', filtros],
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) => (await api.get<{ total: number; sinDocumento: number; experiencias: Experiencia[] }>('/experiencias', { params: filtros, signal })).data,
  });

export const useCandidatosExperiencia = () =>
  useQuery({ queryKey: [...RAIZ, 'candidatos'], queryFn: async () => (await api.get<CandidatoExperiencia[]>('/experiencias/candidatos')).data });

export const useGuardarExperiencia = () =>
  useApiMutation({
    fn: async ({ id, archivo, ...datos }: ExperienciaInput & { id?: number; archivo: File | null }) => {
      const form = aFormData({ ...datos }, archivo);
      return (id ? await api.put<Experiencia>(`/experiencias/${id}`, form) : await api.post<Experiencia>('/experiencias', form)).data;
    },
    invalidate: INVALIDAR,
    exito: 'Experiencia guardada',
  });

export const useEliminarExperiencia = () =>
  useApiMutation({
    fn: async (id: number) => {
      await api.delete(`/experiencias/${id}`);
    },
    invalidate: INVALIDAR,
    exito: 'Experiencia eliminada',
  });

// ---------- Documentos ----------

export const useDocumentosEmpresa = () =>
  useQuery({ queryKey: [...RAIZ, 'documentos'], queryFn: async () => (await api.get<DocumentoEmpresa[]>('/documentos-empresa')).data });

export const useGuardarDocumentoEmpresa = () =>
  useApiMutation({
    fn: async ({ id, archivo, ...datos }: { id?: number; tipo: string; nombre: string; venceEl: string | null; archivo: File | null }) => {
      const form = aFormData(datos, archivo);
      return (id ? await api.put<DocumentoEmpresa>(`/documentos-empresa/${id}`, form) : await api.post<DocumentoEmpresa>('/documentos-empresa', form)).data;
    },
    invalidate: INVALIDAR,
    exito: 'Documento guardado',
  });

export const useEliminarDocumentoEmpresa = () =>
  useApiMutation({
    fn: async (id: number) => {
      await api.delete(`/documentos-empresa/${id}`);
    },
    invalidate: INVALIDAR,
    exito: 'Documento eliminado',
  });
