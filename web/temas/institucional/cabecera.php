<?php
/**
 * Tema «Institucional» · cabecera de dos filas: franja con RUC y registros de la empresa, y debajo la marca con
 * la razón social completa y el menú en una barra sobria. Siempre fija arriba.
 */
require tema_archivo('documento.php');
?>
<header class="cabecera in-cabecera" id="cabecera">
    <div class="in-registros">
        <div class="contenedor in-registros__fila">
            <span><?= icono('escudo') ?> RUC <strong><?= e(EMPRESA['ruc']) ?></strong></span>
            <span><?= icono('check') ?> RNP · consultor de obras</span>
            <span class="in-registros__extra"><?= icono('carpeta') ?> CIIU 7110 · arquitectura e ingeniería</span>
            <?php if (EMPRESA['email'] !== ''): ?><a class="in-registros__fin" href="mailto:<?= e(EMPRESA['email']) ?>"><?= icono('correo') ?> <?= e(EMPRESA['email']) ?></a>
            <?php elseif (EMPRESA['telefono'] !== ''): ?><a class="in-registros__fin" href="tel:<?= e(telefono_enlace()) ?>"><?= icono('telefono') ?> <?= e(EMPRESA['telefono']) ?></a>
            <?php else: ?><span class="in-registros__fin"><?= icono('mapa') ?> <?= e(EMPRESA['ciudad']) ?>, <?= e(EMPRESA['region']) ?></span><?php endif; ?>
        </div>
    </div>
    <div class="contenedor cabecera__fila">
        <a class="marca in-marca" href="index.php" aria-label="<?= e(EMPRESA['razon_social']) ?> – inicio">
            <img src="<?= e($cmsLogo) ?>" alt="" width="44" height="44">
            <span class="marca__texto">
                <strong><?= e(EMPRESA['nombre_corto']) ?></strong>
                <small><?= e(EMPRESA['razon_social']) ?></small>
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
