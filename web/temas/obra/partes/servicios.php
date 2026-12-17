<?php
/** Tema «Obra» · bloque «Servicios»: lista numerada grande. Recibe $b (el bloque). */
echo '<section class="seccion ob-servicios' . cms_bloque_fondo($b) . '"' . cms_bloque_marca($b) . '><div class="contenedor">';
echo '<div class="texto-largo">';
cms_bloque_textos($b);
echo '</div><ol class="ob-lista">';
foreach (SERVICIOS as $i => $s) {
    echo '<li class="ob-lista__item" id="' . e($s['slug']) . '"><span class="ob-lista__num">' . str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT) . '</span>'
        . '<div class="ob-lista__cuerpo"><h3><a class="servicio-enlace" href="' . e(servicio_url($s)) . '">' . e($s['titulo']) . '</a></h3><p>' . e($s['resumen']) . '</p></div>'
        . '<a class="ob-lista__ir" href="contacto.php?servicio=' . e($s['slug']) . '" aria-label="Solicitar cotización: ' . e($s['titulo']) . '">' . icono('flecha') . '</a></li>';
}
echo '</ol>';
cms_bloque_boton($b);
echo '</div></section>';
