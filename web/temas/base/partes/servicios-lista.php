<?php
/** Tema base · bloque «Servicios», variante «lista»: una fila numerada por servicio, con lo que incluye. Recibe $b (el bloque). */
echo '<section class="seccion variante variante--servicios-lista' . cms_bloque_fondo($b) . '"' . cms_bloque_marca($b) . '><div class="contenedor">';
echo '<div class="variante__cabeza texto-largo">'; cms_bloque_titulo($b); cms_bloque_parrafos($b); echo '</div>';
echo '<ol class="variante__filas">';
foreach (array_values(SERVICIOS) as $i => $s) {
    echo '<li class="variante__fila" id="' . e($s['slug']) . '"><span class="variante__num">' . str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT) . '</span>'
        . '<div><h3><a class="servicio-enlace" href="' . e(servicio_url($s)) . '">' . e($s['titulo']) . '</a></h3><p>' . e($s['resumen']) . '</p></div><ul class="lista-check">';
    foreach (array_slice($s['items'], 0, 4) as $item) echo '<li>' . icono('check') . ' ' . e($item) . '</li>';
    echo '</ul><a class="enlace" href="contacto.php?servicio=' . e($s['slug']) . '">Solicitar cotización ' . icono('flecha') . '</a></li>';
}
echo '</ol>';
cms_bloque_boton($b);
echo '</div></section>';
