import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contenidoSchema, enlaceSchema } from '../src/modules/cms/cms.schema';
import { FUENTES_WEB, limpiarHtml } from '../src/modules/cms/cms.html';
import { predeterminados } from '../src/modules/cms/cms.defaults';
import { esImagenPermitida } from '../src/modules/cms/cms.images';
import { actualizarProyectoWebSchema, crearProyectoWebSchema } from '../src/modules/portafolio/portafolio.schema';
import { PROYECTOS_WEB_INICIALES } from '../src/modules/portafolio/portafolio.defaults';

test('Los documentos iniciales cumplen el contrato editorial', () => {
  for (const doc of Object.values(predeterminados)) assert.equal(contenidoSchema.safeParse(doc).success, true);
});
test('Una extensión de imagen no hace válido un archivo con otra firma', () => {
  assert.equal(esImagenPermitida(Buffer.from('<script>mal</script>'), 'image/png'), false);
  assert.equal(esImagenPermitida(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), 'image/png'), true);
  assert.equal(esImagenPermitida(Buffer.from([255, 216, 255]), 'image/jpeg'), true);
  assert.equal(esImagenPermitida(Buffer.from('RIFF0000WEBP'), 'image/webp'), true);
  assert.equal(esImagenPermitida(Buffer.from('RIFF0000WAVE'), 'image/webp'), false);
});
test('Enlaces y formularios rechazan contenido peligroso o ambiguo', () => {
  for (const url of ['javascript:alert(1)', 'data:text/html,x', '//otro.example', 'https://x.com\nmal', '../admin.php'])
    assert.equal(enlaceSchema.safeParse(url).success, false, url);
  for (const url of ['https://example.com', 'contacto.php', 'pagina.php?slug=equipo']) assert.equal(enlaceSchema.safeParse(url).success, true);
  // Página hecha con bloques (las 5 originales se editan sobre su plantilla)
  const bloque = { id: 'b1', tipo: 'texto' as const, visible: true, titulo: 'Hola', texto: '', medioId: null, botonTexto: '', botonUrl: '' };
  const pagina = { tipo: 'pagina' as const, slug: 'equipo', titulo: 'Equipo', descripcion: '', imagenSocialId: null, bloques: [bloque] };
  assert.equal(contenidoSchema.safeParse(pagina).success, true);
  assert.equal(contenidoSchema.safeParse({ ...pagina, bloques: [bloque, { ...bloque }] }).success, false, 'ids repetidos');
  // El formulario de contacto solo va en la página contacto
  assert.equal(contenidoSchema.safeParse({ ...pagina, bloques: [{ ...bloque, tipo: 'contacto' }] }).success, false);
  assert.equal(contenidoSchema.safeParse({ ...pagina, bloques: [{ ...bloque, tipo: 'credibilidad' }] }).success, true, 'bloque de credibilidad');
  // Páginas originales: solo textos y fotos por clave segura
  const plantilla = structuredClone(predeterminados['pagina.contacto']);
  assert.equal(plantilla.tipo, 'plantilla');
  assert.equal(contenidoSchema.safeParse({ ...plantilla, campos: { 'portada.titulo': 'Hola *mundo*' } }).success, true);
  assert.equal(contenidoSchema.safeParse({ ...plantilla, campos: { '<script>': 'x' } }).success, false, 'clave insegura');
  assert.equal(contenidoSchema.safeParse({ ...plantilla, fotos: { 'portada.foto': -1 } }).success, false, 'foto inválida');
  assert.equal(contenidoSchema.safeParse({ ...plantilla, slug: 'equipo' }).success, false, 'solo las 5 originales');
});

test('Nuevos bloques, tarjetas, fondos y compatibilidad con documentos antiguos', () => {
  // (a) Página vieja con un bloque sin tarjetas ni fondo → valida y rellena valores por defecto
  const bloqueViejo = { id: 'b1', tipo: 'texto' as const, visible: true, titulo: 'Hola', texto: '', medioId: null, botonTexto: '', botonUrl: '' };
  const paginaVieja = { tipo: 'pagina' as const, slug: 'equipo', titulo: 'Equipo', descripcion: '', imagenSocialId: null, bloques: [bloqueViejo] };
  const resPagina = contenidoSchema.safeParse(paginaVieja);
  assert.ok(resPagina.success);
  assert.equal(resPagina.data.tipo, 'pagina');
  if (resPagina.data.tipo === 'pagina') {
    assert.deepEqual(resPagina.data.bloques[0].tarjetas, []);
    assert.equal(resPagina.data.bloques[0].fondo, 'blanco');
  }
  // (b) Plantilla vieja sin listas → valida y trae listas: {}
  const plantillaVieja = { tipo: 'plantilla' as const, slug: 'inicio' as const, titulo: 'Inicio', descripcion: '', imagenSocialId: null, campos: {}, fotos: {} };
  const resPlantilla = contenidoSchema.safeParse(plantillaVieja);
  assert.ok(resPlantilla.success);
  assert.equal(resPlantilla.data.tipo, 'plantilla');
  if (resPlantilla.data.tipo === 'plantilla') {
    assert.deepEqual(resPlantilla.data.listas, {});
  }
  // (c) Bloque tarjetas con 2 tarjetas válidas → valida
  const bloqueTarjetas = {
    ...bloqueViejo,
    id: 'b-tarjetas',
    tipo: 'tarjetas' as const,
    fondo: 'suave' as const,
    tarjetas: [
      { id: 't1', titulo: 'Primera', texto: 'Descripción 1', items: ['Viñeta 1'], icono: 'edificio', medioId: null },
      { id: 't2', titulo: 'Segunda', texto: 'Descripción 2', items: [], icono: 'casco', medioId: 7 },
    ],
  };
  assert.equal(contenidoSchema.safeParse({ ...paginaVieja, bloques: [bloqueTarjetas] }).success, true);
  // (d) fondo no permitido → se rechaza
  assert.equal(contenidoSchema.safeParse({ ...paginaVieja, bloques: [{ ...bloqueViejo, fondo: 'rojo' }] }).success, false, 'fondo inválido');
  // (e) Tarjeta con ícono inválido → se rechaza
  assert.equal(
    contenidoSchema.safeParse({
      ...paginaVieja,
      bloques: [{ ...bloqueTarjetas, tarjetas: [{ ...bloqueTarjetas.tarjetas[0], icono: '<x>' }] }],
    }).success,
    false,
    'ícono inválido',
  );
  // (f) Los documentos predeterminados siguen validando
  for (const doc of Object.values(predeterminados)) assert.equal(contenidoSchema.safeParse(doc).success, true);
});

test('limpiarHtml: lista blanca de etiquetas, estilos, fuentes y compatibilidad con documentos antiguos', () => {
  // Quita <script> y otras etiquetas peligrosas CON su contenido
  assert.equal(limpiarHtml('<p>Hola</p><script>alert(1)</script>'), '<p>Hola</p>');
  assert.equal(limpiarHtml('<style>body{display:none}</style><iframe src="https://x.test">malo</iframe><object>obj</object><svg><text>svg</text></svg><math><mi>x</mi></math><p>Ok</p>'), '<p>Ok</p>');

  // Quita onclick y href="javascript:" (conservando el texto de etiquetas no permitidas como <a>)
  const sinEventos = limpiarHtml('<p onclick="alert(1)">Hola</p><a href="javascript:alert(2)">Enlace</a>');
  assert.ok(!sinEventos.includes('onclick'));
  assert.ok(!sinEventos.includes('javascript:'));
  assert.ok(!sinEventos.includes('<a'));
  assert.equal(sinEventos, '<p>Hola</p>Enlace');

  // Quita propiedades peligrosas de style (position:fixed, background:url(...))
  const sinEstilosPeligrosos = limpiarHtml('<p style="position:fixed; background:url(https://evil.test/x.png); background-color:url(x)">Texto</p>');
  assert.equal(sinEstilosPeligrosos, '<p>Texto</p>');

  // Conserva color y font-size válidos
  const spanEstilo = limpiarHtml('<span style="color: #ff0000; font-size: 24px">Rojo grande</span>');
  assert.equal(spanEstilo, '<span style="color:#ff0000;font-size:24px">Rojo grande</span>');

  // Colores válidos (hex corto, rgb, rgba, var(--marca-50..900)) e inválidos
  assert.equal(limpiarHtml('<span style="color:#abc; background-color:var(--marca-100)">Ok</span>'), '<span style="color:#abc;background-color:var(--marca-100)">Ok</span>');
  assert.equal(limpiarHtml('<span style="color:rgb(10, 20, 30); background-color:rgba(10, 20, 30, 0.5)">Ok</span>'), '<span style="color:rgb(10, 20, 30);background-color:rgba(10, 20, 30, 0.5)">Ok</span>');
  assert.equal(limpiarHtml('<span style="color:rgb(300, 0, 0); background-color:var(--otro)">Ok</span>'), '<span>Ok</span>');

  // Límites de font-size (10..96 entero)
  assert.equal(limpiarHtml('<span style="font-size:10px">A</span><span style="font-size:96px">B</span>'), '<span style="font-size:10px">A</span><span style="font-size:96px">B</span>');
  assert.equal(limpiarHtml('<span style="font-size:9px">A</span><span style="font-size:97px">B</span><span style="font-size:14.5px">C</span>'), '<span>A</span><span>B</span><span>C</span>');

  // Fuentes permitidas (normalizando comillas y espacios) y rechazo de Comic Sans
  assert.equal(limpiarHtml('<span style="font-family: Comic Sans">Malo</span>'), '<span>Malo</span>');
  assert.equal(limpiarHtml('<span style=\'font-family: "Playfair Display",  serif\'>Elegante</span>'), '<span style="font-family:\'Playfair Display\', serif">Elegante</span>');
  assert.equal(limpiarHtml('<span style="font-family: Montserrat,sans-serif">Moderna</span>'), '<span style="font-family:Montserrat, sans-serif">Moderna</span>');
  assert.equal(FUENTES_WEB.length, 11);

  // text-align y line-height permitidos en p y li (y descartados en span)
  assert.equal(limpiarHtml('<p style="text-align: center; line-height: 1.5">Centrado</p>'), '<p style="text-align:center;line-height:1.5">Centrado</p>');
  assert.equal(limpiarHtml('<ul><li style="text-align: justify; line-height: 2.25">Ítem</li></ul>'), '<ul><li style="text-align:justify;line-height:2.25">Ítem</li></ul>');
  assert.equal(limpiarHtml('<span style="text-align: center; line-height: 1.5">Inline</span>'), '<span>Inline</span>');
  assert.equal(limpiarHtml('<p style="line-height: 0.9">Bajo</p><p style="line-height: 3.01">Alto</p>'), '<p>Bajo</p><p>Alto</p>');

  // Peso, cursiva, subrayado y tachado (y ambos), sub/sup
  assert.equal(
    limpiarHtml('<span style="font-weight:bold; font-style:italic; text-decoration: underline line-through">Combo</span> H<sub>2</sub>O m<sup>2</sup>'),
    '<span style="font-weight:bold;font-style:italic;text-decoration:underline line-through">Combo</span> H<sub>2</sub>O m<sup>2</sup>',
  );

  // Convierte <div> en <p> y <font> en <span>
  assert.equal(limpiarHtml('<div style="text-align: right">Bloque</div>'), '<p style="text-align:right">Bloque</p>');
  assert.equal(limpiarHtml('<font color="#00ff00" face="Lora, serif">Verde</font>'), '<span style="color:#00ff00;font-family:Lora, serif">Verde</span>');
  assert.equal(limpiarHtml('<font color="red">Rojo nombre</font>'), '<span>Rojo nombre</span>');

  // HTML vacío o solo espacios / <br> devuelve ''
  assert.equal(limpiarHtml('<p><br></p>'), '');
  assert.equal(limpiarHtml('<p></p>'), '');
  assert.equal(limpiarHtml('<p>  &nbsp;  </p>'), '');
  assert.equal(limpiarHtml('<div><br></div>'), '');

  // Compatibilidad con documentos antiguos sin camposHtml / tituloHtml / textoHtml
  const bloqueSinHtml = { id: 'b1', tipo: 'texto' as const, visible: true, titulo: 'Título', texto: 'Cuerpo', medioId: null, botonTexto: '', botonUrl: '' };
  const pagVieja = contenidoSchema.safeParse({ tipo: 'pagina', slug: 'equipo', titulo: 'Equipo', descripcion: '', imagenSocialId: null, bloques: [bloqueSinHtml] });
  assert.ok(pagVieja.success);
  if (pagVieja.success && pagVieja.data.tipo === 'pagina') {
    assert.equal(pagVieja.data.bloques[0].tituloHtml, '');
    assert.equal(pagVieja.data.bloques[0].textoHtml, '');
  }
  const plantVieja = contenidoSchema.safeParse({ tipo: 'plantilla', slug: 'inicio', titulo: 'Inicio', descripcion: '', imagenSocialId: null, campos: {}, fotos: {} });
  assert.ok(plantVieja.success);
  if (plantVieja.success && plantVieja.data.tipo === 'plantilla') {
    assert.deepEqual(plantVieja.data.camposHtml, {});
  }

  // El esquema limpia el HTML automáticamente al validar
  const pagConHtml = contenidoSchema.safeParse({
    tipo: 'pagina',
    slug: 'equipo',
    titulo: 'Equipo',
    descripcion: '',
    imagenSocialId: null,
    bloques: [{
      ...bloqueSinHtml,
      tituloHtml: '<span style="color:#ff0000">Hola</span><script>alert(1)</script>',
      textoHtml: '<p style="text-align:center">Párrafo</p><p><br></p>',
      tarjetas: [{ id: 't1', titulo: 'T', texto: 'X', tituloHtml: '<b>T</b><script>x</script>', textoHtml: '<p><br></p>', items: [], icono: '', medioId: null }],
    }],
  });
  assert.ok(pagConHtml.success);
  if (pagConHtml.success && pagConHtml.data.tipo === 'pagina') {
    assert.equal(pagConHtml.data.bloques[0].tituloHtml, '<span style="color:#ff0000">Hola</span>');
    assert.equal(pagConHtml.data.bloques[0].textoHtml, '<p style="text-align:center">Párrafo</p><p><br /></p>');
    assert.equal(pagConHtml.data.bloques[0].tarjetas[0].tituloHtml, '<b>T</b>');
    assert.equal(pagConHtml.data.bloques[0].tarjetas[0].textoHtml, '');
  }
});

test('Portafolio: acepta detalle con viñetas, título «Vías» y los 5 proyectos iniciales', () => {
  const vias = crearProyectoWebSchema.safeParse({
    titulo: 'Vías',
    rubro: 'VIALES',
    detalle: 'Pistas y veredas\nPavimentos\nCaminos vecinales\nSeñalización',
  });
  assert.equal(vias.success, true);
  if (vias.success) {
    assert.equal(vias.data.titulo, 'Vías');
    assert.equal(vias.data.detalle, 'Pistas y veredas\nPavimentos\nCaminos vecinales\nSeñalización');
  }
  assert.equal(crearProyectoWebSchema.safeParse({ titulo: 'ab' }).success, false, 'menos de 3 caracteres');
  assert.equal(actualizarProyectoWebSchema.safeParse({ detalle: 'Canales\nBocatomas' }).success, true);
  assert.equal(PROYECTOS_WEB_INICIALES.length, 5);
  for (const p of PROYECTOS_WEB_INICIALES) {
    assert.equal(crearProyectoWebSchema.safeParse(p).success, true, p.titulo);
  }
});

// Prueba HTTP con persistencia simulada: no necesita una BD ni toca datos reales.
test('API CMS: permisos, aislamiento de borradores, publicación, conflictos, historial y vista previa', async () => {
  process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
  process.env.JWT_SECRET = 'cms-test-secret-with-at-least-32-characters';
  const { prisma } = await import('../src/config/prisma');
  const { env } = await import('../src/config/env');
  const { default: jwt } = await import('jsonwebtoken');
  const usuarios = new Map<number, any>([
    [1, { id: 1, nombre: 'Jefatura', rol: 'ADMIN', activo: true, puedeEditarWeb: false }],
    [2, { id: 2, nombre: 'Editor', rol: 'USUARIO', activo: true, puedeEditarWeb: true }],
    [3, { id: 3, nombre: 'Técnico', rol: 'USUARIO', activo: true, puedeEditarWeb: false }],
  ]);
  // Dos webs: la principal (id 1) y otra (id 2), que se pausa al final de la prueba
  const sitios = [
    { id: 1, slug: 'ingelop', nombre: 'INGELOP', url: null, activo: true, creadoEn: new Date(), actualizadoEn: new Date() },
    { id: 2, slug: 'obras', nombre: 'Obras', url: 'https://obras.example.pe', activo: true, creadoEn: new Date(), actualizadoEn: new Date() },
  ];
  // Documentos por web: la clave del mapa es "sitioId:clave"
  const documentos = new Map<string, any>();
  const revisiones: any[] = [];
  const clone = (x: any) => x === null || x === undefined ? x : structuredClone(x);
  const llave = (sitioId: number, clave: string) => `${sitioId}:${clave}`;
  const llaveDe = (where: any) => where.sitioId_clave ? llave(where.sitioId_clave.sitioId, where.sitioId_clave.clave) : llave(where.sitioId, where.clave);
  const sitioActivo = (id: number) => sitios.find((x) => x.id === id)?.activo;
  const docDelegate = {
    findMany: async ({ where, select }: any = {}) => [...documentos.values()]
      .filter((d) => (where?.sitioId === undefined || d.sitioId === where.sitioId) && (!where?.publicado || d.publicado !== null) && (!where?.sitio || sitioActivo(d.sitioId)))
      .map((d) => select ? { clave: d.clave, publicado: clone(d.publicado) } : clone(d)),
    findUnique: async ({ where }: any) => clone(documentos.get(llaveDe(where)) ?? null),
    findUniqueOrThrow: async ({ where }: any) => clone(documentos.get(llaveDe(where))),
    create: async ({ data }: any) => { const d = { ...clone(data), publicado: null, publicadoEn: null, actualizadoEn: new Date() }; documentos.set(llave(d.sitioId, d.clave), d); return clone(d); },
    updateMany: async ({ where, data }: any) => {
      const d = documentos.get(llaveDe(where));
      if (!d || d.version !== where.version) return { count: 0 };
      const patch = { ...data };
      // Prisma DbNull es un valor especial que structuredClone no conserva.
      if (patch.publicado && typeof patch.publicado === 'object' && !('tipo' in patch.publicado)) patch.publicado = null;
      documentos.set(llaveDe(where), { ...d, ...clone(patch) }); return { count: 1 };
    },
  };
  Object.assign(prisma.sitio, {
    findMany: async ({ include }: any = {}) => clone(sitios).map((x: any) => include
      ? { ...x, _count: { servicios: 0, proyectos: 0, documentos: [...documentos.values()].filter((d) => d.sitioId === x.id && d.publicado !== null).length } }
      : x),
    findUnique: async ({ where }: any) => clone(sitios.find((x) => x.id === where.id) ?? null),
    update: async ({ where, data }: any) => { const x = sitios.find((y) => y.id === where.id)!; Object.assign(x, data); return clone(x); },
  });
  Object.assign(prisma.documentoCms, docDelegate);
  Object.assign(prisma.usuario, {
    findUnique: async ({ where }: any) => clone(usuarios.get(where.id) ?? null),
    findUniqueOrThrow: async ({ where }: any) => clone(usuarios.get(where.id)),
  });
  Object.assign(prisma.revisionCms, {
    create: async ({ data }: any) => { const r = { id: revisiones.length + 1, ...clone(data), fecha: new Date() }; revisiones.push(r); return r; },
    findMany: async ({ where }: any) => revisiones.filter((r) => r.sitioId === where.sitioId && r.documentoClave === where.documentoClave).slice().reverse(),
    findFirst: async ({ where }: any) => revisiones.find((r) => r.id === where.id && r.sitioId === where.sitioId && r.documentoClave === where.documentoClave) ?? null,
  });
  Object.assign(prisma.datoSitio, { findMany: async () => [] });
  Object.assign(prisma.mensajeContacto, { groupBy: async () => [] });
  Object.assign(prisma.proyectoWeb, { findMany: async () => [] });
  Object.assign(prisma.servicio, { findMany: async () => [] });
  Object.assign(prisma.inscripcionRnp, { findMany: async () => [] });
  Object.assign(prisma.medioCms, { findMany: async () => [], count: async () => 0 });
  (prisma as any).$transaction = async (fn: any) => fn(prisma);
  // Auditoría simulada: se comprueba qué eventos registra la API
  const auditoria: any[] = [];
  (prisma as any).$queryRaw = async () => [];
  (prisma as any).$executeRaw = async () => 0;
  Object.assign(prisma.auditoria, {
    findFirst: async () => (auditoria.length ? { hash: auditoria[auditoria.length - 1].hash } : null),
    create: async ({ data }: any) => { auditoria.push(data); return data; },
    count: async () => 0,
  });
  const { app } = await import('../src/app');
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address() as { port: number };
  const base = `http://127.0.0.1:${address.port}/api/v1`;
  const tokens = [1, 2, 3].map((id) => jwt.sign({ id, rol: usuarios.get(id).rol }, env.JWT_SECRET, { expiresIn: '1h' }));
  const call = async (path: string, method = 'GET', body?: unknown, token?: string, sitio?: number | string) => {
    const r = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(sitio !== undefined ? { 'X-Sitio': String(sitio) } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: r.status, body: await r.json(), headers: r.headers };
  };
  try {
    assert.equal((await call('/cms/documentos')).status, 401);
    assert.equal((await call('/cms/documentos', 'GET', undefined, tokens[2])).status, 403);
    assert.equal((await call('/cms/documentos', 'GET', undefined, tokens[1])).status, 200);
    const contenido = { tipo: 'pagina', slug: 'prueba', titulo: 'Borrador privado', descripcion: '', imagenSocialId: null, bloques: [] };
    const path = '/cms/documentos/pagina.prueba';
    assert.equal((await call(path, 'PUT', { version: 0, contenido }, tokens[1])).status, 200);
    assert.equal((await call('/web')).body.cms['pagina.prueba'], undefined);
    assert.equal((await call(`${path}/publicar`, 'POST', { version: 1 }, tokens[1])).status, 403);
    assert.equal((await call(`${path}/publicar`, 'POST', { version: 1 }, tokens[0])).status, 200);
    assert.equal((await call('/web')).body.cms['pagina.prueba'].titulo, contenido.titulo);
    assert.equal((await call(path, 'PUT', { version: 2, contenido: { ...contenido, titulo: 'Nueva versión privada' } }, tokens[1])).status, 200);
    assert.equal((await call('/web')).body.cms['pagina.prueba'].titulo, contenido.titulo);
    assert.equal((await call(path, 'PUT', { version: 2, contenido }, tokens[1])).status, 409);
    const preview = await call(`${path}/vista-previa`, 'POST', { version: 3 }, tokens[1]);
    assert.equal(preview.status, 200);
    const token = new URL(preview.body.url).searchParams.get('vista_previa')!;
    const p = await call(`/cms/vista-previa/${token}`);
    assert.equal(p.body.cms['pagina.prueba'].titulo, 'Nueva versión privada');
    assert.equal(p.headers.get('cache-control'), 'no-store');
    assert.equal((await call('/cms/documentos', 'GET', undefined, token)).status, 401);
    assert.equal((await call(`${path}/restaurar`, 'POST', { version: 3, revisionId: 1 }, tokens[1])).status, 200);
    assert.equal((await call(`/cms/vista-previa/${token}`)).status, 409);
    assert.equal((await call(`${path}/historial`, 'GET', undefined, tokens[1])).body.length, 4);
    assert.equal((await call(`${path}/retirar`, 'POST', { version: 4 }, tokens[0])).status, 200);
    assert.equal((await call('/web')).body.cms['pagina.prueba'], undefined);
    const invalid = await call(path, 'PUT', { version: 5, contenido: { ...contenido, slug: 'otra' } }, tokens[1]);
    assert.equal(invalid.status, 400);

    // ---------- Varias webs: cada una tiene sus propios documentos ----------
    // La misma clave en la web 2 es otro documento (empieza en versión 0) y no toca la principal
    const enObras = { ...contenido, titulo: 'Solo en Obras' };
    assert.equal((await call(path, 'PUT', { version: 0, contenido: enObras }, tokens[1], 2)).status, 200);
    assert.equal((await call(`${path}/publicar`, 'POST', { version: 1 }, tokens[0], 2)).status, 200);
    assert.equal((await call('/web?sitio=obras')).body.cms['pagina.prueba'].titulo, 'Solo en Obras');
    assert.equal((await call('/web')).body.cms['pagina.prueba'], undefined, 'la principal no ve lo publicado en otra web');
    assert.equal((await call('/web?sitio=ingelop')).body.cms['pagina.prueba'], undefined);
    assert.equal((await call(`${path}/historial`, 'GET', undefined, tokens[1], 2)).body.length, 2, 'historial separado por web');
    assert.equal((await call(`${path}/historial`, 'GET', undefined, tokens[1])).body.length, 5);
    // Restaurar una revisión de otra web no está permitido
    assert.equal((await call(`${path}/restaurar`, 'POST', { version: 2, revisionId: 1 }, tokens[1], 2)).status, 404);
    // Lista del editor: la web nueva arranca con su propio nombre en el diseño
    const docsObras = (await call('/cms/documentos', 'GET', undefined, tokens[1], 2)).body;
    assert.equal(docsObras.find((d: any) => d.clave === 'configuracion').borrador.nombre, 'Obras');
    assert.equal((await call('/cms/documentos', 'GET', undefined, tokens[1])).body.find((d: any) => d.clave === 'configuracion').borrador.nombre, 'INGELOP');
    // Vista previa: abre en la dirección de la web y muestra su contenido
    const previewObras = await call(`${path}/vista-previa`, 'POST', { version: 2 }, tokens[1], 2);
    assert.ok(previewObras.body.url.startsWith('https://obras.example.pe/'), previewObras.body.url);
    const tokenObras = new URL(previewObras.body.url).searchParams.get('vista_previa')!;
    assert.equal((await call(`/cms/vista-previa/${tokenObras}`)).body.cms['pagina.prueba'].titulo, 'Solo en Obras');
    const vivo = await call(`${path}/vista-en-vivo`, 'POST', { contenido: { ...enObras, titulo: 'En vivo' } }, tokens[1], 2);
    const tokenVivo = new URL(vivo.body.url).searchParams.get('vista_previa')!;
    const pv = (await call(`/cms/vista-previa/${tokenVivo}`)).body;
    assert.equal(pv.cms['pagina.prueba'].titulo, 'En vivo');
    assert.equal(pv.sitioUrl, 'https://obras.example.pe');
    // Web inexistente o con un valor no válido
    assert.equal((await call('/cms/documentos', 'GET', undefined, tokens[1], 99)).status, 404);
    assert.equal((await call('/cms/documentos', 'GET', undefined, tokens[1], '1 OR 1=1')).status, 404);
    assert.equal((await call('/web?sitio=no-existe')).status, 404);
    // Mis webs: el editor ve la lista; crear o pausar es solo de la jefatura; la principal no se pausa
    assert.equal((await call('/sitios', 'GET', undefined, tokens[2])).status, 403);
    const lista = await call('/sitios', 'GET', undefined, tokens[1]);
    assert.equal(lista.status, 200);
    assert.deepEqual(lista.body.map((x: any) => [x.slug, x.principal]), [['ingelop', true], ['obras', false]]);
    assert.equal(lista.body[0].urlPublica, env.CMS_WEB_URL.replace(/\/$/, ''), 'la principal sin dirección propia usa CMS_WEB_URL');
    assert.equal(lista.body[1].resumen.publicados, 1);
    assert.equal((await call('/sitios', 'POST', { slug: 'otra', nombre: 'Otra' }, tokens[1])).status, 403);
    assert.equal((await call('/sitios', 'POST', { slug: 'No Válido', nombre: 'Otra' }, tokens[0])).status, 422);
    assert.equal((await call('/sitios', 'POST', { slug: 'otra', nombre: 'Otra', url: 'http://otra.example.pe' }, tokens[0])).status, 422, 'solo https');
    assert.equal((await call('/sitios/1', 'PUT', { activo: false }, tokens[0])).status, 400);
    assert.equal((await call('/sitios/2', 'PUT', { activo: false }, tokens[1])).status, 403);
    assert.equal((await call('/sitios/2', 'PUT', { activo: false }, tokens[0])).status, 200);
    // Pausada: su web pública deja de recibir contenido, pero se sigue editando en la intranet
    assert.equal((await call('/web?sitio=obras')).status, 404);
    assert.equal((await call('/cms/documentos', 'GET', undefined, tokens[1], 2)).status, 200);
    assert.equal((await call('/web')).status, 200);
    usuarios.get(2).puedeEditarWeb = false;
    assert.equal((await call('/cms/documentos', 'GET', undefined, tokens[1])).status, 403);
    usuarios.get(1).rol = 'USUARIO';
    assert.equal((await call('/usuarios', 'GET', undefined, tokens[0])).status, 403);
    usuarios.get(3).activo = false;
    assert.equal((await call('/proyectos', 'GET', undefined, tokens[2])).status, 401);
    // Auditoría: accesos denegados, publicación, token de vista previa usado como sesión y cuenta desactivada
    await new Promise((r) => setTimeout(r, 50));
    const acciones = auditoria.map((e) => e.accion);
    assert.ok(acciones.includes('ACCESO_DENEGADO'), acciones.join(','));
    assert.ok(auditoria.some((e) => e.accion === 'PUBLICAR' && e.registroId === 'pagina.prueba' && e.usuarioId === 1), acciones.join(','));
    assert.ok(acciones.includes('TOKEN_ALTERADO'), acciones.join(','));
    assert.ok(acciones.includes('SESION_RECHAZADA'), acciones.join(','));
    assert.ok(auditoria.every((e, i) => e.hashAnterior === (i === 0 ? '0'.repeat(64) : auditoria[i - 1].hash)), 'cadena de huellas');
    assert.ok(auditoria.every((e) => !String(e.ruta).includes(token)), 'la ruta nunca guarda el token de vista previa');
  } finally {
    await new Promise<void>((resolve, reject) => server.close((e) => e ? reject(e) : resolve()));
    await prisma.$disconnect();
  }
});
