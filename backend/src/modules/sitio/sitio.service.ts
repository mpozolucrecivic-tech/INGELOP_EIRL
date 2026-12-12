import type { Sitio } from '../../generated/prisma/client';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import { CLAVES_SITIO, type ClaveSitio, type GuardarSitioInput } from './sitio.schema';
import { listarPublicos as proyectosPublicos } from '../portafolio/portafolio.service';
import { publicados, mediosPublicados } from '../cms/cms.service';
import { listarActivos } from '../servicios/servicios.service';
import { rnpPublico } from '../empresa/empresa.service';
import { esPrincipal, principal, urlPublica } from '../sitios/sitios.service';

/** Intranet (ADMIN): todos los datos de una web, en el orden fijo de las claves, con su estado */
export async function listar(sitioId: number) {
  const filas = await prisma.datoSitio.findMany({ where: { sitioId } });
  const porClave = new Map(filas.map((f) => [f.clave, f]));
  return CLAVES_SITIO.map((clave) => {
    const f = porClave.get(clave);
    return { clave, valor: f?.valor ?? '', publicado: f?.publicado ?? false, actualizadoEn: f?.actualizadoEn ?? null };
  });
}

export async function guardar(sitioId: number, { datos }: GuardarSitioInput) {
  await prisma.$transaction(
    datos.map(({ clave, valor, publicado }) =>
      prisma.datoSitio.upsert({
        where: { sitioId_clave: { sitioId, clave } },
        update: { valor, publicado },
        create: { sitioId, clave, valor, publicado },
      }),
    ),
  );
  return listar(sitioId);
}

/**
 * Web pública: SOLO los datos publicados y con valor, más los proyectos realizados activos, de UNA web.
 * Es una sola respuesta para que cada página de la web haga una sola petición.
 */
export async function contenidoWeb(sitio: Sitio) {
  const [filas, proyectos, cms, servicios, medios, sitioUrl, rnp] = await Promise.all([
    prisma.datoSitio.findMany({ where: { sitioId: sitio.id, publicado: true, valor: { not: '' } } }),
    proyectosPublicos(sitio.id),
    publicados(sitio.id),
    listarActivos(sitio.id),
    mediosPublicados(sitio.id),
    urlPublica(sitio),
    // Solo la web principal es la de la empresa inscrita; las demás siguen con lo que traen
    esPrincipal(sitio).then((si) => (si ? rnpPublico() : undefined)),
  ]);
  const datos: Partial<Record<ClaveSitio, string>> = {};
  for (const f of filas) if ((CLAVES_SITIO as string[]).includes(f.clave)) datos[f.clave as ClaveSitio] = f.valor;
  // rnp y adjuntoMaxMb son campos opcionales: una web antigua los ignora
  return { datos, proyectos, cms, servicios, medios, sitioUrl, ...(rnp && { rnp }), adjuntoMaxMb: env.MAX_UPLOAD_MB };
}

/** Crea las claves que falten en una web (vacías y ocultas); sin indicarla, la principal. Nunca modifica las existentes. */
export async function cargarClaves(sitioId?: number) {
  const id = sitioId ?? (await principal()).id;
  const { count } = await prisma.datoSitio.createMany({
    data: CLAVES_SITIO.map((clave) => ({ sitioId: id, clave, valor: '', publicado: false })),
    skipDuplicates: true,
  });
  return count;
}
