<?php
/**
 * Cabecera común. Antes de incluirla, cada página define:
 *   $pagina      = 'inicio' | 'nosotros' | 'servicios' | 'proyectos' | 'contacto'
 *   $titulo      = título del documento (opcional)
 *   $descripcion = meta description (opcional)
 *   $canonico    = dirección propia si no es la de $pagina, ej. 'servicio.php?slug=diseno' (opcional)
 *   $jsonLdPagina = datos estructurados propios de la página, además de los de la empresa (opcional)
 *   $portada     = true si la página empieza con una portada con foto (la cabecera va transparente encima)
 *
 * Aquí se prepara todo lo que necesita la cabecera; el HTML lo pone el tema activo (temas/<tema>/cabecera.php).
 */
require_once __DIR__ . '/tema.php';

$pagina ??= 'inicio';
$cmsPagina = cms_documento('pagina.' . $pagina);
$cmsMarca = cms_documento('configuracion');
// Tema y paleta elegidos en la intranet («Página web → Diseño, colores y menú»); solo valores conocidos.
// El tema lo decide tema_activo() (includes/tema.php): si el elegido no existe, se usa «Constructora».
$paletasWeb = ['verde', 'azul', 'petroleo', 'terracota', 'grafito', 'vino'];
$disenoWeb = tema_activo();
$paletaWeb = in_array($cmsMarca['paleta'] ?? '', $paletasWeb, true) ? $cmsMarca['paleta'] : 'verde';
// Muestra de una plantilla para la galería de la intranet (?muestra_tema=…): solo cambia el aspecto de esta vista
if (in_array($_GET['muestra_paleta'] ?? '', $paletasWeb, true)) $paletaWeb = $_GET['muestra_paleta'];
$esMuestra = isset($_GET['muestra_tema']);
if ($cmsPagina) { $titulo = $cmsPagina['titulo']; $descripcion = $cmsPagina['descripcion']; }
$titulo = isset($titulo) ? $titulo . ' | ' . EMPRESA['nombre_corto'] : EMPRESA['nombre_corto'] . ' | Consultoría en ingeniería y arquitectura en Chiclayo';
$descripcion ??= EMPRESA['descripcion'];

$menu = [
    'inicio'    => ['Inicio', 'index.php'],
    'nosotros'  => ['Nosotros', 'nosotros.php'],
    'servicios' => ['Servicios', 'servicios.php'],
    'proyectos' => ['Proyectos', 'proyectos.php'],
    'contacto'  => ['Contacto', 'contacto.php'],
];

if ($cmsMarca !== null) {
    $menu = [];
    foreach ($cmsMarca['menu'] as $item) {
        $slug = $item['slug'];
        if (in_array($slug, ['inicio', 'nosotros', 'servicios', 'proyectos', 'contacto'], true) || cms_documento('pagina.' . $slug))
            $menu[$slug] = [$item['etiqueta'], cms_url($slug)];
    }
}
// Las páginas originales editadas siguen usando su plantilla; solo las hechas con bloques la reemplazan
$cmsBloques = ($cmsPagina['tipo'] ?? '') === 'pagina' ? $cmsPagina : null;
$primerBloqueVisible = null;
if ($cmsBloques !== null) {
    foreach (($cmsBloques['bloques'] ?? []) as $cmsBq) {
        if (is_array($cmsBq) && ($cmsBq['visible'] ?? false)) { $primerBloqueVisible = $cmsBq; break; }
    }
}
// Si la página de bloques empieza con una portada visible, la cabecera va transparente encima como en las originales
$cabeceraTransparente = ($cmsBloques === null && !empty($portada))
    || ($primerBloqueVisible !== null && ($primerBloqueVisible['tipo'] ?? '') === 'portada');
$cmsLogo = !empty($cmsMarca['logoId']) ? cms_medio_url((int) $cmsMarca['logoId']) : 'assets/img/logo.svg?v=2';
$cmsFuentesGoogle = cms_google_fonts_url($cmsPagina);
$cmsSitioUrl = (string) (contenido_web()['sitioUrl'] ?? '');
$cmsCanonical = $cmsSitioUrl !== '' ? rtrim($cmsSitioUrl, '/') . '/' . ($canonico ?? cms_url($pagina)) : '';
// Datos estructurados para buscadores (Google: empresa local)
$jsonLd = [
    '@context'  => 'https://schema.org',
    '@type'     => 'ProfessionalService',
    'name'      => EMPRESA['razon_social'],
    'alternateName' => EMPRESA['nombre_corto'],
    'description'   => EMPRESA['descripcion'],
    'taxID'     => EMPRESA['ruc'],
    // Teléfono, correo y calle solo si están publicados en config.php
    'telephone' => EMPRESA['telefono'] !== '' ? telefono_enlace() : null,
    'email'     => EMPRESA['email'] !== '' ? EMPRESA['email'] : null,
    'address'   => array_filter([
        '@type' => 'PostalAddress',
        'streetAddress'   => EMPRESA['direccion'] !== '' ? EMPRESA['direccion'] : null,
        'addressLocality' => implode(', ', array_filter([EMPRESA['distrito'], EMPRESA['ciudad']], fn ($v) => $v !== '')),
        'addressRegion'   => EMPRESA['region'],
        'addressCountry'  => 'PE',
    ]),
    'areaServed' => ['Lambayeque', 'Norte del Perú'],
    'sameAs'     => array_values(array_filter([EMPRESA['facebook'], EMPRESA['linkedin']])) ?: null,
];
$jsonLd = array_filter($jsonLd, fn ($v) => $v !== null);

require tema_archivo('cabecera.php');

// Página hecha con bloques en la intranet: la dibuja el tema (pagina.php) y aquí termina
if ($cmsBloques !== null) {
    require tema_archivo('pagina.php');
    exit;
}
