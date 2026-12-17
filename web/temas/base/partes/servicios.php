<?php
/** Tema base · bloque «Servicios»: tarjetas con la lista de servicios publicada. Recibe $b (el bloque). */
echo '<section class="seccion' . cms_bloque_fondo($b) . '"' . cms_bloque_marca($b) . '><div class="contenedor texto-largo">';
cms_bloque_textos($b);
echo '<div class="tarjetas tarjetas--3">';
foreach (SERVICIOS as $s) {
    echo '<article class="tarjeta" id="' . e($s['slug']) . '">';
    if (!empty($s['foto'])) echo '<img class="cms-imagen" src="' . e($s['foto']) . '" alt="' . e($s['titulo']) . '" loading="lazy">';
    echo '<h2><a class="servicio-enlace" href="' . e(servicio_url($s)) . '">' . e($s['titulo']) . '</a></h2><p>' . e($s['resumen']) . '</p><ul class="lista-check">';
    foreach ($s['items'] as $item) echo '<li>' . e($item) . '</li>';
    echo '</ul><a class="enlace" href="contacto.php?servicio=' . e($s['slug']) . '">Solicitar cotización</a></article>';
}
echo '</div>';
cms_bloque_boton($b);
echo '</div></section>';
