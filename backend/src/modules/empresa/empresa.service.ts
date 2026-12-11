import { EstadoEntidad, EstadoProyecto, Prisma, RubroObra } from '../../generated/prisma/client';
import { ZodError } from 'zod';
import { prisma } from '../../config/prisma';
import { storage, toStorageKey } from '../../config/storage';
import { AppError } from '../../utils/AppError';
import { verificarFirmaArchivo } from '../../utils/firmaArchivo';
import { round2, toNumber } from '../../utils/helpers';
import { hoyEnLima } from '../notificaciones/notificaciones.service';
import { parametro } from '../parametros/parametros.service';
import {
  CATEGORIAS_RNP,
  type ActualizarDocumentoInput,
  type ActualizarExperienciaInput,
  type CategoriaRnp,
  type CrearDocumentoInput,
  type CrearExperienciaInput,
  type InscripcionInput,
  type ListarExperienciasQuery,
} from './empresa.schema';

const DIA_MS = 86_400_000;
/** Mismo formato 422 que el middleware validate, para que el formulario lo muestre en el campo */
const invalido = (campo: string, message: string) => new ZodError([{ code: 'custom', path: ['body', campo], message }]);
const diasHasta = (fecha: Date, hoy: Date) => Math.round((fecha.getTime() - hoy.getTime()) / DIA_MS);

// ---------- RNP ----------

/** SIN_FECHA: inscrita, pero la empresa aún no completó hasta cuándo. No bloquea: la intranet avisa de que falta. */
export type EstadoRnp = 'SIN_INSCRIPCION' | 'SIN_FECHA' | 'VIGENTE' | 'POR_VENCER' | 'VENCIDA';

function estadoRnp(i: { vigenteHasta: Date | null } | null, hoy: Date, aviso: number): { estado: EstadoRnp; dias: number | null } {
  if (!i) return { estado: 'SIN_INSCRIPCION', dias: null };
  if (!i.vigenteHasta) return { estado: 'SIN_FECHA', dias: null };
  const dias = diasHasta(i.vigenteHasta, hoy);
  return { estado: dias < 0 ? 'VENCIDA' : dias <= aviso ? 'POR_VENCER' : 'VIGENTE', dias };
}

/** Las cinco especialidades, inscritas o no, con su estado y la experiencia que las respalda */
export async function listarRnp() {
  const hoy = hoyEnLima();
  const [filas, aviso, experiencia] = await Promise.all([
    prisma.inscripcionRnp.findMany(),
    parametro('aviso_rnp_dias'),
    prisma.experienciaAcreditada.groupBy({ by: ['rubro'], _count: true, _sum: { monto: true } }),
  ]);
  return Object.values(RubroObra).map((rubro) => {
    const i = filas.find((f) => f.rubro === rubro) ?? null;
    const e = experiencia.find((x) => x.rubro === rubro);
    return {
      rubro,
      categoria: i?.categoria ?? null,
      vigenteHasta: i?.vigenteHasta ?? null,
      ...estadoRnp(i, hoy, aviso),
      experiencias: e?._count ?? 0,
      montoExperiencia: toNumber(e?._sum.monto ?? 0),
    };
  });
}

/** Para la web pública: especialidad y categoría de lo que sigue vigente (o sin fecha registrada). Nunca la fecha. */
export async function rnpPublico() {
  const filas = await prisma.inscripcionRnp.findMany({
    where: { OR: [{ vigenteHasta: null }, { vigenteHasta: { gte: hoyEnLima() } }] },
    select: { rubro: true, categoria: true },
  });
  const orden = Object.values(RubroObra);
  return filas.sort((a, b) => orden.indexOf(a.rubro) - orden.indexOf(b.rubro));
}

export async function guardarInscripcion(rubro: RubroObra, { categoria, vigenteHasta }: InscripcionInput) {
  await prisma.inscripcionRnp.upsert({
    where: { rubro },
    create: { rubro, categoria, vigenteHasta: vigenteHasta ?? null },
    update: { categoria, ...(vigenteHasta !== undefined && { vigenteHasta }) },
  });
  return (await listarRnp()).find((r) => r.rubro === rubro)!;
}

export async function eliminarInscripcion(rubro: RubroObra) {
  await prisma.inscripcionRnp.delete({ where: { rubro } }); // inexistente -> P2025 -> 404
}

/**
 * ¿El RNP alcanza para esta cotización? Se bloquea si la especialidad no está inscrita, si la inscripción
 * venció o si su categoría es menor a la que piden las bases. Sin fecha de vigencia solo se advierte.
 */
export async function verificarRnp(rubro: RubroObra, categoriaExigida: string | null) {
  const i = await prisma.inscripcionRnp.findUnique({ where: { rubro } });
  const { estado, dias } = estadoRnp(i, hoyEnLima(), await parametro('aviso_rnp_dias'));
  const nivel = (c: string) => CATEGORIAS_RNP.indexOf(c as CategoriaRnp);
  const insuficiente = !!i && !!categoriaExigida && nivel(i.categoria) < nivel(categoriaExigida);
  const problema =
    estado === 'SIN_INSCRIPCION' ? 'SIN_INSCRIPCION' : estado === 'VENCIDA' ? 'VENCIDA' : insuficiente ? 'CATEGORIA_MENOR' : null;
  return { estado, dias, categoria: i?.categoria ?? null, vigenteHasta: i?.vigenteHasta ?? null, categoriaExigida, problema } as const;
}

// ---------- Experiencia acreditada ----------

const conProyecto = { proyecto: { select: { id: true, nombre: true } } } as const;
type FilaExperiencia = Prisma.ExperienciaAcreditadaGetPayload<{ include: typeof conProyecto }>;

const formatearExperiencia = ({ ruta, ...e }: FilaExperiencia) => ({ ...e, monto: toNumber(e.monto), descargaUrl: ruta ? `/api/v1/experiencias/${e.id}/archivo` : null });

export async function listarExperiencias({ rubro, desde, q }: ListarExperienciasQuery) {
  const contiene = { contains: q, mode: 'insensitive' as const };
  const filas = await prisma.experienciaAcreditada.findMany({
    where: {
      ...(rubro && { rubro }),
      ...(desde && { fechaConformidad: { gte: desde } }),
      ...(q && { OR: [{ cliente: contiene }, { objeto: contiene }, { tipoDocumento: contiene }] }),
    },
    include: conProyecto,
    orderBy: [{ fechaConformidad: 'desc' }, { id: 'desc' }],
  });
  const experiencias = filas.map(formatearExperiencia);
  return { total: round2(experiencias.reduce((s, e) => s + e.monto, 0)), sinDocumento: experiencias.filter((e) => !e.descargaUrl).length, experiencias };
}

/** Proyectos terminados (o con todos sus entregables conformes) que aún no se registraron: sus datos ya están en la intranet */
export async function candidatosExperiencia() {
  const proyectos = await prisma.proyecto.findMany({
    where: {
      experiencias: { none: {} },
      // `none` con null explícito: en SQL un estado vacío no cuenta como distinto de CONFORME
      OR: [
        { estado: EstadoProyecto.FINALIZADA },
        { entregables: { some: {}, none: { OR: [{ estadoEntidad: null }, { estadoEntidad: { not: EstadoEntidad.CONFORME } }] } } },
      ],
    },
    select: {
      id: true,
      nombre: true,
      rubro: true,
      montoContrato: true,
      fechaFin: true,
      cliente: { select: { nombre: true } },
      entregables: { where: { fechaConformidad: { not: null } }, orderBy: { fechaConformidad: 'desc' }, take: 1, select: { fechaConformidad: true } },
    },
    orderBy: { fechaFin: 'desc' },
  });
  return proyectos.map((p) => ({
    proyectoId: p.id,
    objeto: p.nombre,
    cliente: p.cliente.nombre,
    rubro: p.rubro,
    monto: toNumber(p.montoContrato),
    // La última conformidad registrada; si no hay ninguna, la persona la completa
    fechaConformidad: p.entregables[0]?.fechaConformidad ?? null,
  }));
}

async function assertProyecto(id: number | null | undefined) {
  if (id && !(await prisma.proyecto.count({ where: { id } }))) throw invalido('proyectoId', 'El proyecto no existe');
}
const assertPasada = (fecha?: Date) => {
  if (fecha && fecha > hoyEnLima()) throw invalido('fechaConformidad', 'La conformidad no puede ser futura');
};

async function datosArchivo(archivo?: Express.Multer.File) {
  if (!archivo) return null;
  await verificarFirmaArchivo(archivo.path, archivo.originalname);
  return { ruta: toStorageKey(archivo.path), nombreArchivo: archivo.originalname.slice(0, 200), tamano: archivo.size };
}

const archivoCambiado = () => AppError.conflict('Otra persona acaba de reemplazar el archivo: vuelve a abrir el registro');
const borrarArchivo = (ruta: string) => storage.remove(ruta).catch((e) => console.error('[EMPRESA] No se pudo borrar el archivo', ruta, e));

export async function crearExperiencia(data: CrearExperienciaInput, archivo?: Express.Multer.File) {
  assertPasada(data.fechaConformidad);
  await assertProyecto(data.proyectoId);
  return formatearExperiencia(await prisma.experienciaAcreditada.create({ data: { ...data, ...(await datosArchivo(archivo)) }, include: conProyecto }));
}

/** Si llega un archivo nuevo, reemplaza al anterior */
export async function actualizarExperiencia(id: number, data: ActualizarExperienciaInput, archivo?: Express.Multer.File) {
  const actual = await prisma.experienciaAcreditada.findUnique({ where: { id }, select: { ruta: true } });
  if (!actual) throw AppError.notFound('Experiencia no encontrada');
  assertPasada(data.fechaConformidad);
  await assertProyecto(data.proyectoId);
  const nuevo = await datosArchivo(archivo);
  const e = await prisma.$transaction(async (tx) => {
    if (nuevo) {
      // Dos reemplazos a la vez dejarían un archivo sin dueño: el segundo recibe 409
      const { count } = await tx.experienciaAcreditada.updateMany({ where: { id, ruta: actual.ruta }, data: nuevo });
      if (!count) throw archivoCambiado();
    }
    return tx.experienciaAcreditada.update({ where: { id }, data, include: conProyecto });
  });
  if (nuevo && actual.ruta) await borrarArchivo(actual.ruta);
  return formatearExperiencia(e);
}

export async function eliminarExperiencia(id: number) {
  const e = await prisma.experienciaAcreditada.delete({ where: { id } }); // inexistente -> P2025 -> 404
  if (e.ruta) await borrarArchivo(e.ruta);
}

export async function archivoExperiencia(id: number) {
  const e = await prisma.experienciaAcreditada.findUnique({ where: { id }, select: { ruta: true, nombreArchivo: true } });
  if (!e?.ruta || !(await storage.exists(e.ruta))) throw AppError.notFound('Archivo no encontrado');
  return { ruta: e.ruta, nombre: e.nombreArchivo ?? 'experiencia.pdf' };
}

// ---------- Documentos de la empresa ----------

type FilaDocumento = Prisma.DocumentoEmpresaGetPayload<object>;
const formatearDocumento = ({ ruta: _ruta, ...d }: FilaDocumento, hoy: Date, aviso: number) => {
  const dias = d.venceEl ? diasHasta(d.venceEl, hoy) : null;
  return {
    ...d,
    dias,
    nivel: dias === null ? null : dias < 0 ? ('VENCIDO' as const) : dias <= aviso ? ('POR_VENCER' as const) : ('AL_DIA' as const),
    descargaUrl: `/api/v1/documentos-empresa/${d.id}/archivo`,
  };
};

export async function listarDocumentos() {
  const [filas, aviso] = await Promise.all([
    prisma.documentoEmpresa.findMany({ orderBy: [{ venceEl: { sort: 'asc', nulls: 'last' } }, { nombre: 'asc' }] }),
    parametro('aviso_documento_dias'),
  ]);
  const hoy = hoyEnLima();
  return filas.map((d) => formatearDocumento(d, hoy, aviso));
}

export async function crearDocumento(data: CrearDocumentoInput, archivo?: Express.Multer.File) {
  const datos = await datosArchivo(archivo);
  if (!datos) throw invalido('archivo', 'Adjunta el documento');
  // Antes de guardar: si fallara después, el middleware borraría un archivo que la fila ya usa
  const aviso = await parametro('aviso_documento_dias');
  return formatearDocumento(await prisma.documentoEmpresa.create({ data: { ...data, ...datos } }), hoyEnLima(), aviso);
}

/** Para renovar un documento se sube el nuevo archivo con su nueva fecha: reemplaza al anterior */
export async function actualizarDocumento(id: number, data: ActualizarDocumentoInput, archivo?: Express.Multer.File) {
  const actual = await prisma.documentoEmpresa.findUnique({ where: { id }, select: { ruta: true } });
  if (!actual) throw AppError.notFound('Documento no encontrado');
  const nuevo = await datosArchivo(archivo);
  const aviso = await parametro('aviso_documento_dias');
  const d = await prisma.$transaction(async (tx) => {
    if (nuevo) {
      const { count } = await tx.documentoEmpresa.updateMany({ where: { id, ruta: actual.ruta }, data: nuevo });
      if (!count) throw archivoCambiado();
    }
    return tx.documentoEmpresa.update({ where: { id }, data });
  });
  if (nuevo) await borrarArchivo(actual.ruta);
  return formatearDocumento(d, hoyEnLima(), aviso);
}

export async function eliminarDocumento(id: number) {
  const d = await prisma.documentoEmpresa.delete({ where: { id } }); // inexistente -> P2025 -> 404
  await borrarArchivo(d.ruta);
}

export async function archivoDocumento(id: number) {
  const d = await prisma.documentoEmpresa.findUnique({ where: { id }, select: { ruta: true, nombreArchivo: true } });
  if (!d || !(await storage.exists(d.ruta))) throw AppError.notFound('Archivo no encontrado');
  return { ruta: d.ruta, nombre: d.nombreArchivo };
}
