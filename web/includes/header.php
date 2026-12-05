<?php
/**
 * Cabecera común. Antes de incluirla, cada página define:
 *   $pagina      = 'inicio' | 'nosotros' | 'servicios' | 'proyectos' | 'contacto'
 *   $titulo      = título del documento (opcional)
 *   $descripcion = meta description (opcional)
 *   $portada     = true si la página empieza con una portada con foto (la cabecera va transparente encima)
 */
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/iconos.php';
require_once __DIR__ . '/api.php';

$pagina ??= 'inicio';
$cmsPagina = cms_documento('pagina.' . $pagina);
$cmsMarca = cms_documento('configuracion');
// Diseño y paleta elegidos en la intranet («Mi página web → Diseño y colores»); solo valores conocidos
$temasWeb = ['fotografico', 'dividido', 'minimalista', 'oscuro', 'corporativo', 'audaz', 'startup', 'editorial', 'calido'];
$paletasWeb = ['verde', 'azul', 'petroleo', 'terracota', 'grafito', 'vino'];
$disenoWeb = in_array($cmsMarca['diseno'] ?? '', $temasWeb, true) ? $cmsMarca['diseno'] : 'fotografico';
$paletaWeb = in_array($cmsMarca['paleta'] ?? '', $paletasWeb, true) ? $cmsMarca['paleta'] : 'verde';
// Muestra de una plantilla para la galería de la intranet (?muestra_tema=…): solo cambia el aspecto de esta vista
if (in_array($_GET['muestra_tema'] ?? '', $temasWeb, true)) $disenoWeb = $_GET['muestra_tema'];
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
// Con una página hecha con bloques no hay portada con foto: la cabecera va blanca
$cabeceraTransparente = !empty($portada) && $cmsBloques === null;
$cmsLogo = !empty($cmsMarca['logoId']) ? cms_medio_url((int) $cmsMarca['logoId']) : 'assets/img/logo.svg?v=2';
$cmsSitioUrl = (string) (contenido_web()['sitioUrl'] ?? '');
$cmsCanonical = $cmsSitioUrl !== '' ? rtrim($cmsSitioUrl, '/') . '/' . cms_url($pagina) : '';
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
?>
<!doctype html>
<html lang="es-PE">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <?php if (isset($_GET['vista_previa']) || $esMuestra): ?><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex, nofollow"><?php endif; ?>
    <?php if ($esMuestra): ?><style>[data-revelar],[data-revelar-grupo]>*{opacity:1!important;transform:none!important}.whatsapp-flotante{display:none}</style><?php endif; ?>
    <title><?= e($titulo) ?></title>
    <meta name="description" content="<?= e($descripcion) ?>">
    <meta property="og:type" content="website">
    <meta property="og:title" content="<?= e($titulo) ?>">
    <meta property="og:description" content="<?= e($descripcion) ?>">
    <meta property="og:locale" content="es_PE">
    <?php if ($cmsCanonical !== ''): ?><link rel="canonical" href="<?= e($cmsCanonical) ?>"><meta property="og:url" content="<?= e($cmsCanonical) ?>"><?php endif; ?>
    <?php if (!empty($cmsPagina['imagenSocialId'])): ?><meta property="og:image" content="<?= e(cms_medio_url((int) $cmsPagina['imagenSocialId'])) ?>"><?php endif; ?>
    <meta name="theme-color" content="#202625">
    <link rel="icon" type="image/svg+xml" href="assets/img/favicon.svg?v=2">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="assets/css/estilos.css?v=4">
    <link rel="stylesheet" href="assets/css/temas.css?v=4">
    <link rel="stylesheet" href="assets/css/conexion-api.css?v=1">
    <script>document.documentElement.classList.add('js')</script>
    <script type="application/ld+json"><?= json_encode($jsonLd, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?></script>
</head>
<body class="pagina-<?= e($pagina) ?> diseno-<?= e($disenoWeb) ?> paleta-<?= e($paletaWeb) ?>"<?= API_URL !== '' ? ' data-api="' . e(API_URL) . '"' : '' ?>>
<?php if (isset($_GET['vista_previa'])) cms_script_editor(); ?>
<a class="saltar" href="#contenido">Saltar al contenido</a>

<header class="cabecera<?= $cabeceraTransparente ? ' cabecera--transparente' : '' ?>" id="cabecera">
    <?php if (EMPRESA['telefono'] !== '' || EMPRESA['email'] !== ''): ?>
    <div class="barra-contacto"><div class="contenedor">
        <span><?= e(EMPRESA['ciudad']) ?>, <?= e(EMPRESA['region']) ?></span>
        <span class="barra-contacto__datos">
            <?php if (EMPRESA['telefono'] !== ''): ?><a href="<?= e(telefono_enlace()) ?>"><?= icono('telefono') ?> <?= e(EMPRESA['telefono']) ?></a><?php endif; ?>
            <?php if (EMPRESA['email'] !== ''): ?><a href="mailto:<?= e(EMPRESA['email']) ?>"><?= icono('correo') ?> <?= e(EMPRESA['email']) ?></a><?php endif; ?>
        </span>
    </div></div>
    <?php endif; ?>
    <div class="contenedor cabecera__fila">
        <a class="marca" href="index.php" aria-label="<?= e(EMPRESA['razon_social']) ?> – inicio">
            <img src="<?= e($cmsLogo) ?>" alt="" width="40" height="40">
            <span class="marca__texto">
                <strong><?= e(EMPRESA['nombre_corto']) ?></strong>
                <small><?= e($cmsMarca['subtitulo'] ?? 'Consultores y Ejecutores') ?></small>
            </span>
        </a>

        <nav class="menu" id="menu" aria-label="Principal">
            <ul>
                <?php foreach ($menu as $clave => [$texto, $url]): ?>
                    <li><a href="<?= e($url) ?>"<?= $clave === $pagina ? ' aria-current="page"' : '' ?>><?= e($texto) ?></a></li>
                <?php endforeach; ?>
            </ul>
        </nav>

        <div class="cabecera__acciones">
            <?php if ($pagina !== 'contacto'): ?><a class="boton boton--primario boton--pequeno cabecera__accion" href="contacto.php">Escríbenos</a><?php endif; ?>
            <button class="menu__abrir" id="menu-boton" aria-controls="menu" aria-expanded="false" aria-label="Abrir menú">
                <?= icono('menu') ?>
            </button>
        </div>
    </div>
</header>

<main id="contenido">

<?php
if ($cmsBloques !== null) {
    cms_renderizar($cmsBloques);
    require __DIR__ . '/footer.php';
    exit;
}
?>
