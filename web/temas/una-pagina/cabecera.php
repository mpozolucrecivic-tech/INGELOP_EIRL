<?php
/**
 * Tema «Una página» · cabecera fija con barra de avance de lectura. En el inicio, el menú lleva a las secciones
 * de la misma página (#servicios, #nosotros…) y marca la que se está viendo (tema.js); en las demás páginas
 * lleva a esas secciones del inicio. Las páginas hechas con bloques en la intranet siguen con su dirección.
 */
require tema_archivo('documento.php');
$anclasUp = ['inicio' => 'inicio', 'servicios' => 'servicios', 'nosotros' => 'nosotros', 'proyectos' => 'proyectos', 'contacto' => 'contacto'];
$enInicioUp = $pagina === 'inicio' && empty($cmsBloques);
$destinoUp = fn (string $clave, string $url) => isset($anclasUp[$clave]) ? ($enInicioUp ? '' : 'index.php') . '#' . $anclasUp[$clave] : $url;
?>
<header class="cabecera up-cabecera" id="cabecera">
    <span class="up-avance" aria-hidden="true"></span>
    <div class="contenedor cabecera__fila">
        <a class="marca" href="<?= $enInicioUp ? '#inicio' : 'index.php' ?>" aria-label="<?= e(EMPRESA['razon_social']) ?> – inicio">
            <img src="<?= e($cmsLogo) ?>" alt="" width="40" height="40">
            <span class="marca__texto">
                <strong><?= e(EMPRESA['nombre_corto']) ?></strong>
                <small><?= e($cmsMarca['subtitulo'] ?? 'Consultores y Ejecutores') ?></small>
            </span>
        </a>

        <nav class="menu" id="menu" aria-label="Principal">
            <ul data-menu-secciones>
                <?php foreach ($menu as $clave => [$texto, $url]): ?>
                    <li><a href="<?= e($destinoUp($clave, $url)) ?>"<?= !$enInicioUp && $clave === $pagina ? ' aria-current="page"' : '' ?>><?= e($texto) ?></a></li>
                <?php endforeach; ?>
            </ul>
        </nav>

        <div class="cabecera__acciones">
            <a class="boton boton--primario boton--pequeno cabecera__accion" href="<?= $enInicioUp ? '#contacto' : 'index.php#contacto' ?>">Solicitar cotización</a>
            <button class="menu__abrir" id="menu-boton" aria-controls="menu" aria-expanded="false" aria-label="Abrir menú">
                <?= icono('menu') ?>
            </button>
        </div>
    </div>
</header>

<main id="contenido">
