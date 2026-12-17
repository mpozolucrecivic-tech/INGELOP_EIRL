<?php
/** Tema «Corporativo Pro» · bloque «Servicios»: tarjetas con icono. Recibe $b (el bloque). */
echo '<section class="seccion' . cms_bloque_fondo($b) . '"' . cms_bloque_marca($b) . '><div class="contenedor">';
echo '<div class="texto-largo">';
cms_bloque_textos($b);
echo '</div><div class="cp-servicios">';
foreach (SERVICIOS as $s) {
    echo '<article class="cp-servicio" id="' . e($s['slug']) . '"><span class="cp-servicio__icono">' . icono($s['icono']) . '</span>'
        . '<h3><a class="servicio-enlace" href="' . e(servicio_url($s)) . '">' . e($s['titulo']) . '</a></h3><p>' . e($s['resumen']) . '</p>'
        . '<a class="enlace" href="contacto.php?servicio=' . e($s['slug']) . '">Solicitar cotización ' . icono('flecha') . '</a></article>';
}
echo '</div>';
cms_bloque_boton($b);
echo '</div></section>';
