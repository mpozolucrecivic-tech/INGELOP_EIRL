<?php
/**
 * Tema «Corporativo Pro» · cabecera de dos niveles: arriba los datos de contacto y el RUC; abajo el logo,
 * el menú y el botón de cotización. Queda fija arriba (no va transparente sobre la portada).
 */
require tema_archivo('documento.php');
?>
<header class="cabecera cp-cabecera" id="cabecera">
    <div class="cp-superior">
        <div class="contenedor cp-superior__fila">
            <ul class="cp-superior__datos">
                <?php if (EMPRESA['telefono'] !== ''): ?><li><a href="tel:<?= e(telefono_enlace()) ?>"><?= icono('telefono') ?> <?= e(EMPRESA['telefono']) ?></a></li><?php endif; ?>
                <?php if (EMPRESA['email'] !== ''): ?><li><a href="mailto:<?= e(EMPRESA['email']) ?>"><?= icono('correo') ?> <?= e(EMPRESA['email']) ?></a></li><?php endif; ?>
                <?php if (EMPRESA['horario'] !== ''): ?><li><?= icono('reloj') ?> <?= e(EMPRESA['horario']) ?></li><?php endif; ?>
                <?php if (EMPRESA['telefono'] === '' && EMPRESA['email'] === ''): ?><li><?= icono('mapa') ?> <?= e(EMPRESA['ciudad']) ?>, <?= e(EMPRESA['region']) ?></li><?php endif; ?>
            </ul>
            <ul class="cp-superior__extra">
                <li><?= icono('escudo') ?> RUC <?= e(EMPRESA['ruc']) ?></li>
                <?php if (hay_whatsapp()): ?><li><a href="<?= e(whatsapp()) ?>" target="_blank" rel="noopener"><?= icono('whatsapp') ?> WhatsApp</a></li><?php endif; ?>
                <?php if (EMPRESA['linkedin'] !== ''): ?><li><a href="<?= e(EMPRESA['linkedin']) ?>" target="_blank" rel="noopener">LinkedIn</a></li><?php endif; ?>
                <?php if (EMPRESA['facebook'] !== ''): ?><li><a href="<?= e(EMPRESA['facebook']) ?>" target="_blank" rel="noopener">Facebook</a></li><?php endif; ?>
            </ul>
        </div>
    </div>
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
