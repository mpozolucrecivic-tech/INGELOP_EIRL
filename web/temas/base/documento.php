<?php
/**
 * Tema base · comienzo del documento: <head> (título, SEO, estilos del tema) y apertura de <body>.
 * Lo usan las cabeceras de todos los temas: require tema_archivo('documento.php').
 */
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
<?php if (!empty($cmsFuentesGoogle)): ?>
    <link rel="stylesheet" href="<?= e($cmsFuentesGoogle) ?>">
<?php endif; ?>
    <link rel="stylesheet" href="assets/css/estilos.css?v=6">
    <link rel="stylesheet" href="assets/css/temas.css?v=5">
<?php foreach (tema_estilos() as $hojaTema): ?>
    <link rel="stylesheet" href="<?= e($hojaTema) ?>" data-tema-css>
<?php endforeach; ?>
    <link rel="stylesheet" href="assets/css/conexion-api.css?v=1">
    <script>document.documentElement.classList.add('js')</script>
    <script type="application/ld+json"><?= json_encode($jsonLd, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?></script>
    <?php if (!empty($jsonLdPagina)): ?><script type="application/ld+json"><?= json_encode($jsonLdPagina, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?></script><?php endif; ?>
</head>
<body class="pagina-<?= e($pagina) ?> diseno-<?= e($disenoWeb) ?> paleta-<?= e($paletaWeb) ?>"<?= API_URL !== '' ? ' data-api="' . e(API_URL) . '"' . (SITIO !== '' ? ' data-sitio="' . e(SITIO) . '"' : '') : '' ?>>
<?php if (isset($_GET['vista_previa'])) cms_script_editor(); ?>
<a class="saltar" href="#contenido">Saltar al contenido</a>
