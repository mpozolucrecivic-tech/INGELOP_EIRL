<?php
/**
 * Tema «Portafolio» · cabecera blanca y fina: marca a la izquierda, menú al centro y, a la derecha,
 * el acceso directo a las obras. Siempre fija arriba (no va transparente sobre la portada).
 */
require tema_archivo('documento.php');
?>
<header class="cabecera pf-cabecera" id="cabecera">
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
            <?php if ($pagina !== 'proyectos'): ?><a class="pf-cabecera__obras cabecera__accion" href="proyectos.php">Ver obras <?= icono('flecha') ?></a><?php endif; ?>
            <button class="menu__abrir" id="menu-boton" aria-controls="menu" aria-expanded="false" aria-label="Abrir menú">
                <?= icono('menu') ?>
            </button>
        </div>
    </div>
</header>

<main id="contenido">
