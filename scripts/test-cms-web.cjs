const assert = require('node:assert/strict');
const { test } = require('node:test');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

test('Web PHP: páginas CMS, contacto, SEO, imágenes, publicación vacía y caché de vista previa', async () => {
  const php = process.env.PHP_BIN || 'php';
  const temporal = fs.mkdtempSync(path.join(os.tmpdir(), 'ingelop-cms-test-'));
  fs.cpSync(path.resolve('web'), temporal, { recursive: true, filter: (p) => !p.includes(`${path.sep}storage`) });
  const sesiones = path.join(temporal, 'sesiones');
  fs.mkdirSync(sesiones);
  const bloque = { id: 'texto', tipo: 'texto', titulo: 'Contenido <seguro>', texto: '<script>alert(1)</script>', visible: true, medioId: 7, botonTexto: 'Contacto', botonUrl: 'contacto.php' };
  const bloquesEquipo = [
    { id: 'portada', tipo: 'portada', titulo: 'Nuestro equipo', texto: 'Experiencia en ingeniería.', visible: true, medioId: 7, botonTexto: 'Contáctanos', botonUrl: 'contacto.php', tarjetas: [], fondo: 'blanco' },
    bloque,
    { id: 'texto-rico', tipo: 'texto', titulo: '', texto: '', textoHtml: '<p style="color:#ff0000">Rojo</p><script>alert(3)</script><p onclick="x()">Hola</p>', visible: true, medioId: null, botonTexto: '', botonUrl: '', tarjetas: [], fondo: 'blanco' },
    { id: 'tarjetas', tipo: 'tarjetas', titulo: 'Especialidades', texto: 'Áreas de trabajo.', visible: true, medioId: null, botonTexto: '', botonUrl: '', fondo: 'suave', tarjetas: [
      { id: 't1', titulo: '<b>malo</b>', texto: 'Detalle seguro', items: ['Item 1'], icono: 'edificio', medioId: null },
      { id: 't2', titulo: '<script>*x*</script>', texto: 'Tarjeta escapada', items: [], icono: '', medioId: null },
    ] },
    { id: 'cta', tipo: 'cta', titulo: '¿Tienes un proyecto?', texto: 'Escríbenos hoy.', visible: true, medioId: null, botonTexto: 'Solicitar cotización', botonUrl: 'contacto.php', tarjetas: [], fondo: 'blanco' },
    { id: 'cta-resaltado', tipo: 'cta', titulo: 'Obras de *experiencia*', texto: 'Respaldo técnico.', visible: true, medioId: null, botonTexto: '', botonUrl: '', tarjetas: [], fondo: 'blanco' },
    { id: 'titulo-rico', tipo: 'texto', titulo: '', tituloHtml: '<strong>*color*</strong>', texto: '', visible: true, medioId: null, botonTexto: '', botonUrl: '', tarjetas: [], fondo: 'blanco' },
    { id: 'galeria', tipo: 'galeria', titulo: 'Galería', texto: '', visible: true, medioId: null, botonTexto: '', botonUrl: '', fondo: 'blanco', tarjetas: [
      { id: 'g1', titulo: 'Obra en ejecución', texto: '', items: [], icono: '', medioId: 7 },
      { id: 'g2', titulo: 'Obra *destacada*', texto: '', items: [], icono: '', medioId: 8 },
    ] },
    { id: 'preguntas', tipo: 'preguntas', titulo: 'Preguntas frecuentes', texto: '', visible: true, medioId: null, botonTexto: '', botonUrl: '', fondo: 'marca', tarjetas: [{ id: 'p1', titulo: '¿Dónde trabajan?', texto: 'En Chiclayo y todo el norte del Perú.', items: [], icono: '', medioId: null }] },
  ];
  const pagina = (slug, bloques = [bloque]) => ({ tipo: 'pagina', slug, titulo: 'Título editorial', descripcion: 'Descripción para buscadores', imagenSocialId: 7, bloques });
  const web = { datos: {}, proyectos: [], servicios: [], medios: [{ id: 7, textoAlternativo: 'Foto del equipo' }, { id: 8, textoAlternativo: '' }], sitioUrl: 'https://ingelop.example', cms: {
    configuracion: { tipo: 'configuracion', nombre: 'Marca </script><script>alert(2)</script>', subtitulo: 'Consultoría', descripcion: 'Descripción de marca', logoId: null, menu: [{ etiqueta: 'Equipo', slug: 'equipo' }] },
    'pagina.equipo': pagina('equipo', bloquesEquipo), 'pagina.contacto': pagina('contacto', [{ ...bloque, medioId: null, tipo: 'contacto' }]),
  } };
  let disponible = true;
  const api = http.createServer((req, res) => {
    if (!disponible) { res.writeHead(503); return res.end(); }
    res.setHeader('Content-Type', 'application/json');
    if (req.url.startsWith('/cms/vista-previa/')) {
      return res.end(JSON.stringify({ ...web, cms: { ...web.cms, 'pagina.equipo': { ...pagina('equipo'), titulo: 'Título privado' } } }));
    }
    res.end(JSON.stringify(web));
  });
  await new Promise((r) => api.listen(0, '127.0.0.1', r));
  const reserva = http.createServer();
  await new Promise((r) => reserva.listen(0, '127.0.0.1', r));
  const port = reserva.address().port;
  await new Promise((r) => reserva.close(r));
  const url = `http://127.0.0.1:${port}`;
  const apiUrl = `http://127.0.0.1:${api.address().port}`;
  const proc = spawn(php, ['-d', `session.save_path=${sesiones}`, '-S', `127.0.0.1:${port}`, '-t', temporal], { env: { ...process.env, API_URL: apiUrl, API_URL_SERVIDOR: apiUrl }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let logs = '';
  let spawnError;
  proc.on('error', (e) => { spawnError = e; });
  proc.stderr.on('data', (d) => { logs += d; });
  try {
    let listo = false;
    for (let i = 0; i < 50; i++) {
      if (spawnError) throw spawnError;
      try { await fetch(url + '/assets/css/estilos.css'); listo = true; break; } catch { await new Promise((r) => setTimeout(r, 100)); }
    }
    assert.ok(listo, logs);
    const r = await fetch(url + '/pagina.php?slug=equipo');
    const html = await r.text();
    assert.equal(r.status, 200);
    assert.ok(html.includes('Marca &lt;/script&gt;&lt;script&gt;alert(2)&lt;/script&gt;'));
    assert.ok(!html.includes('</script><script>alert(2)</script>'));
    assert.ok(html.includes('Marca \\u003C/script\\u003E\\u003Cscript\\u003Ealert(2)\\u003C/script\\u003E'));
    assert.ok(html.includes('Contenido &lt;seguro&gt;'));
    assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.ok(!html.includes('<script>alert(1)</script>'));
    assert.ok(html.includes('alt="Foto del equipo"'));
    assert.ok(html.includes('class="portada'));
    assert.ok(html.includes('class="tarjeta'));
    assert.ok(html.includes('<details'));
    assert.ok(!html.includes('<b>malo</b>'));
    assert.ok(html.includes('&lt;b&gt;malo&lt;/b&gt;'));
    assert.ok(html.includes('Obras de <span class="resaltado">experiencia</span>'));
    assert.ok(!html.includes('*experiencia*'));
    assert.ok(html.includes('&lt;script&gt;<span class="resaltado">x</span>&lt;/script&gt;'));
    assert.ok(!html.includes('<script>*x*</script>'));
    assert.ok(!html.includes('<script><span class="resaltado">x</span></script>'));
    assert.ok(html.includes('<strong><span class="resaltado">color</span></strong>'));
    assert.ok(html.includes('alt="Obra destacada"'));
    assert.ok(html.includes('Obra <span class="resaltado">destacada</span>'));
    assert.ok(html.includes('style="color:#ff0000"'));
    assert.ok(html.includes('Rojo'));
    assert.ok(!html.includes('alert(3)'));
    assert.ok(!html.includes('onclick'));
    assert.ok(html.includes('rel="canonical" href="https://ingelop.example/pagina.php?slug=equipo"'));
    assert.ok(html.includes('property="og:image"'));
    assert.equal((await fetch(url + '/pagina.php?slug=no-existe')).status, 404);
    const contact = await fetch(url + '/contacto.php');
    const contactHtml = await contact.text();
    assert.ok(contactHtml.includes('name="csrf"'));
    assert.ok(contactHtml.includes('data-contacto-api'));
    assert.equal((contactHtml.match(/<form /g) || []).length, 1);
    const cookie = contact.headers.get('set-cookie').split(';')[0];
    const post = await fetch(url + '/contacto.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookie }, body: 'csrf=invalido&nombre=Persona&email=persona%40example.com&mensaje=Mensaje+de+prueba&tipo=CONTACTO' });
    assert.ok((await post.text()).includes('La sesión expiró'));
    const cached = fs.readFileSync(path.join(temporal, 'storage/cache/web.json'), 'utf8');
    const preview = await fetch(url + '/pagina.php?slug=equipo&vista_previa=' + 'a'.repeat(30));
    const previewHtml = await preview.text();
    assert.ok(previewHtml.includes('Título privado'));
    assert.equal(preview.headers.get('cache-control'), 'no-store, private');
    assert.equal(preview.headers.get('referrer-policy'), 'no-referrer');
    assert.equal(fs.readFileSync(path.join(temporal, 'storage/cache/web.json'), 'utf8'), cached);
    const servicesHtml = await (await fetch(url + '/servicios.php')).text();
    assert.ok(!servicesHtml.includes('<h2>Estudios de preinversión</h2>'));
    assert.ok(!servicesHtml.includes('servicios.php#preinversion'));
    const sitemap = await (await fetch(url + '/sitemap.php')).text();
    assert.ok(sitemap.includes('https://ingelop.example/pagina.php?slug=equipo'));
    // Página Proyectos: tipos siempre visibles y proyectos realizados debajo solo si existen
    const proyVacio = await (await fetch(url + '/proyectos.php')).text();
    assert.ok(proyVacio.includes('Lo que diseñamos'));
    assert.ok(!proyVacio.includes('id="obras"'));
    const proyVacioPrev = await (await fetch(url + '/proyectos.php?vista_previa=' + 'a'.repeat(30))).text();
    assert.ok(proyVacioPrev.includes('id="obras"'));
    assert.ok(proyVacioPrev.includes('Aún no hay proyectos realizados visibles'));
    web.proyectos = [{ id: 1, titulo: 'Mejoramiento de colegio', cliente: 'Municipalidad', ubicacion: 'Chiclayo', anio: 2025, servicio: 'Expedientes técnicos', rubro: 'EDIFICACIONES', detalle: 'Aulas' }];
    const proyConObras = await (await fetch(url + '/proyectos.php')).text();
    assert.ok(proyConObras.includes('Lo que diseñamos'));
    assert.ok(proyConObras.includes('id="obras"'));
    assert.ok(proyConObras.includes('Mejoramiento de colegio'));
    assert.ok(proyConObras.indexOf('Lo que diseñamos') < proyConObras.indexOf('id="obras"'));
    web.cms['pagina.proyectos'] = { tipo: 'plantilla', titulo: 'Proyectos', descripcion: 'Proyectos', orden: ['portada', 'lista'] };
    const proyOrden = await (await fetch(url + '/proyectos.php')).text();
    assert.ok(proyOrden.includes('Lo que diseñamos'));
    assert.ok(proyOrden.includes('id="obras"'));
    assert.ok(proyOrden.indexOf('Lo que diseñamos') < proyOrden.indexOf('id="obras"'));
    const proyPortafolio = await (await fetch(url + '/proyectos.php?muestra_tema=portafolio')).text();
    assert.ok(proyPortafolio.includes('Lo que diseñamos'));
    assert.ok(proyPortafolio.includes('id="obras"'));
    assert.ok(proyPortafolio.indexOf('Lo que diseñamos') < proyPortafolio.indexOf('id="obras"'));
    web.cms['pagina.proyectos'] = { tipo: 'plantilla', titulo: 'Proyectos', descripcion: 'Proyectos', orden: ['portada', 'tipos', 'lista'], ocultas: ['tipos'] };
    const proySinTipos = await (await fetch(url + '/proyectos.php')).text();
    assert.ok(!proySinTipos.includes('Lo que diseñamos'));
    assert.ok(proySinTipos.includes('id="obras"'));
    assert.ok(proySinTipos.includes('Mejoramiento de colegio'));
    delete web.cms['pagina.proyectos'];
    web.proyectos = [];
    disponible = false;
    const fallaPreview = await fetch(url + '/pagina.php?slug=equipo&vista_previa=' + 'a'.repeat(30));
    assert.equal(fallaPreview.status, 401);
    const cachePath = path.join(temporal, 'storage/cache/web.json');
    // API caída: se usa la copia de respaldo aunque sea antigua (no vence)
    const vieja = new Date(Date.now() - 24 * 3600 * 1000);
    fs.utimesSync(cachePath, vieja, vieja);
    const conCopia = await fetch(url + '/pagina.php?slug=equipo');
    assert.equal(conCopia.status, 200);
    // API caída y sin copia: los servicios fijos evitan que la web se vea vacía
    fs.rmSync(cachePath);
    fs.rmSync(path.join(temporal, 'storage/cache/web.fallo'), { force: true });
    const sinCopia = await (await fetch(url + '/servicios.php')).text();
    assert.ok(sinCopia.includes('Estudios de preinversión'));
    assert.ok(!logs.includes('PHP Warning') && !logs.includes('PHP Fatal'), logs);
  } finally {
    if (proc.exitCode === null && !spawnError) { const cerrado = new Promise((r) => proc.once('exit', r)); proc.kill(); await cerrado; }
    await new Promise((r) => api.close(r));
    // Solo elimina el directorio temporal creado por esta prueba.
    assert.ok(path.resolve(temporal).startsWith(path.resolve(os.tmpdir()) + path.sep));
    fs.rmSync(temporal, { recursive: true, force: true });
  }
});
