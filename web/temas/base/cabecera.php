<?php
/**
 * Tema base · cabecera. Lo incluye includes/header.php, que ya preparó: $pagina, $titulo, $descripcion,
 * $menu, $cmsMarca, $cmsLogo, $cabeceraTransparente, $disenoWeb, $paletaWeb, $esMuestra, $jsonLd…
 * Debe abrir <main id="contenido"> (pie.php lo cierra).
 */
?>
<?php require tema_archivo('documento.php'); ?>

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
            <?php if ($pagina !== 'contacto'): ?><a class="boton boton--primario boton--pequeno cabecera__accion" href="contacto.php">Solicitar cotización</a><?php endif; ?>
            <button class="menu__abrir" id="menu-boton" aria-controls="menu" aria-expanded="false" aria-label="Abrir menú">
                <?= icono('menu') ?>
            </button>
        </div>
    </div>
</header>

<main id="contenido">
