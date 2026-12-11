import { ZodError } from 'zod';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { toNumber } from '../../utils/helpers';
import type { ActualizarParametroInput } from './parametros.schema';

/**
 * Porcentajes y plazos del negocio (detracción, IGV, penalidad, días de aviso…). Viven en la tabla
 * ParametroNegocio y NUNCA como constantes del código. Se guardan en memoria y se recargan al editarlos.
 */
export type ClaveParametro =
  | 'detraccion_pct'
  | 'igv_pct'
  | 'gastos_generales_pct'
  | 'utilidad_pct'
  | 'cotizacion_validez_dias'
  | 'amortizacion_adelanto_modo'
  | 'fianza_fiel_cumplimiento_pct'
  | 'penalidad_factor'
  | 'penalidad_f_corto'
  | 'penalidad_f_largo'
  | 'penalidad_f_obras'
  | 'penalidad_umbral_dias'
  | 'penalidad_tope_pct'
  | 'aviso_fianza_dias'
  | 'aviso_observacion_dias'
  | 'aviso_entregable_dias'
  | 'factura_sin_cobrar_dias'
  | 'aviso_plazo_proyecto_dias'
  | 'aviso_cotizacion_dias'
  | 'aviso_rnp_dias'
  | 'aviso_documento_dias'
  | 'aviso_oportunidad_dias'
  | 'costo_aviso_pct'
  | 'costo_limite_pct';

let cache: Map<string, number> | null = null;

async function cargar() {
  const filas = await prisma.parametroNegocio.findMany({ select: { clave: true, valor: true } });
  cache = new Map(filas.map((f) => [f.clave, toNumber(f.valor)]));
  return cache;
}

/** Valor de un parámetro. Si falta en la base es un error de instalación (la migración lo crea). */
export async function parametro(clave: ClaveParametro): Promise<number> {
  const valores = cache ?? (await cargar());
  const valor = valores.get(clave);
  if (valor === undefined) throw new AppError(500, `Falta el parámetro de negocio «${clave}»: revisa las migraciones`);
  return valor;
}

export async function parametros<K extends ClaveParametro>(...claves: K[]): Promise<Record<K, number>> {
  const valores = await Promise.all(claves.map((c) => parametro(c)));
  return Object.fromEntries(claves.map((c, i) => [c, valores[i]])) as Record<K, number>;
}

export async function listar() {
  const filas = await prisma.parametroNegocio.findMany({ orderBy: { clave: 'asc' } });
  return filas.map((f) => ({ ...f, valor: toNumber(f.valor) }));
}

const invalido = (message: string) => new ZodError([{ code: 'custom', path: ['body', 'valor'], message }]);

/** Límites según la unidad: un porcentaje entre 0 y 100, días enteros, el modo solo 1 (proporcional) */
function validarValor(unidad: string, valor: number) {
  if (unidad === '%' && valor > 100) throw invalido('Un porcentaje no puede superar 100');
  if (unidad === 'días' && (!Number.isInteger(valor) || valor > 3650)) throw invalido('Indica un número entero de días (hasta 3650)');
  if (unidad === 'factor' && valor > 10) throw invalido('El factor no puede superar 10');
  if (unidad === 'modo' && valor !== 1) throw invalido('Por ahora solo existe el modo 1 (proporcional)');
}

export async function actualizar(clave: string, data: ActualizarParametroInput) {
  const actual = await prisma.parametroNegocio.findUnique({ where: { clave } });
  if (!actual) throw AppError.notFound('Parámetro no encontrado');
  if (data.valor !== undefined) {
    validarValor(actual.unidad, data.valor);
    // El aviso tiene que saltar antes que el límite
    if (clave === 'costo_aviso_pct' && data.valor >= (await parametro('costo_limite_pct'))) throw invalido('Debe ser menor que el porcentaje que marca el proyecto en rojo');
    if (clave === 'costo_limite_pct' && data.valor <= (await parametro('costo_aviso_pct'))) throw invalido('Debe ser mayor que el porcentaje del aviso');
  }
  const fila = await prisma.parametroNegocio.update({ where: { clave }, data });
  cache = null;
  return { ...fila, valor: toNumber(fila.valor) };
}
