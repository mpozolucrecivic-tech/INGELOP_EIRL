<?php
/** Tema base · bloque «Proyectos realizados»: tarjetas con el portafolio publicado. Recibe $b (el bloque). */
echo '<section class="seccion' . cms_bloque_fondo($b) . '"' . cms_bloque_marca($b) . '><div class="contenedor texto-largo">';
cms_bloque_textos($b);
echo '<div class="tarjetas tarjetas--3">';
foreach (proyectos_realizados() as $p) {
    echo '<article class="tarjeta">';
    if ($p['imagen'] !== '') echo '<img class="cms-imagen" src="' . e($p['imagen']) . '" alt="' . e($p['titulo']) . '" loading="lazy">';
    echo '<h2>' . e($p['titulo']) . '</h2><p>' . e(implode(' · ', array_filter([$p['cliente'], $p['ubicacion'], $p['anio'], $p['servicio']]))) . '</p></article>';
}
echo '</div>';
cms_bloque_boton($b);
echo '</div></section>';
