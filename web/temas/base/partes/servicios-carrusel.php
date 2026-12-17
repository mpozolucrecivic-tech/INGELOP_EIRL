<?php
/** Tema base · bloque «Servicios», variante «carrusel»: tarjetas en una fila que se desliza (sin JavaScript). Recibe $b (el bloque). */
echo '<section class="seccion variante variante--servicios-carrusel' . cms_bloque_fondo($b) . '"' . cms_bloque_marca($b) . '><div class="contenedor">';
echo '<div class="variante__cabeza texto-largo">'; cms_bloque_titulo($b); cms_bloque_parrafos($b); echo '</div>';
echo '<div class="variante__carrusel" tabindex="0" aria-label="Servicios (desliza para ver más)">';
foreach (SERVICIOS as $s) {
    $foto = foto_servicio($s);
    echo '<article class="variante__tarjeta" id="' . e($s['slug']) . '">'
        . ($foto !== '' ? '<img src="' . e($foto) . '" alt="" loading="lazy">' : '<span class="variante__icono">' . icono($s['icono']) . '</span>')
        . '<h3><a class="servicio-enlace" href="' . e(servicio_url($s)) . '">' . e($s['titulo']) . '</a></h3><p>' . e($s['resumen']) . '</p>'
        . '<a class="enlace" href="contacto.php?servicio=' . e($s['slug']) . '">Solicitar cotización ' . icono('flecha') . '</a></article>';
}
echo '</div>';
cms_bloque_boton($b);
echo '</div></section>';
