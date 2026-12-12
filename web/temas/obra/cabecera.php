<?php
/**
 * Tema «Obra» · cabecera: barra superior con teléfono y WhatsApp, y debajo el menú sobre fondo oscuro.
 * La cabecera queda fija arriba (no va transparente sobre la portada).
 */
require tema_archivo('documento.php');
?>
<header class="cabecera ob-cabecera" id="cabecera">
    <div class="ob-barra">
        <div class="contenedor ob-barra__fila">
            <span class="ob-barra__lugar"><?= icono('mapa') ?> <?= e(EMPRESA['ciudad']) ?>, <?= e(EMPRESA['region']) ?></span>
            <span class="ob-barra__acciones">
                <?php if (EMPRESA['telefono'] !== ''): ?><a href="tel:<?= e(telefono_enlace()) ?>"><?= icono('telefono') ?> <span><?= e(EMPRESA['telefono']) ?></span></a><?php endif; ?>
                <?php if (hay_whatsapp()): ?><a class="ob-barra__wsp" href="<?= e(whatsapp()) ?>" target="_blank" rel="noopener"><?= icono('whatsapp') ?> <span>WhatsApp</span></a><?php endif; ?>
                <?php if (EMPRESA['telefono'] === '' && !hay_whatsapp()): ?><a href="contacto.php"><?= icono('chat') ?> <span>Solicitar cotización</span></a><?php endif; ?>
            </span>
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
