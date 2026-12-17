<?php
/**
 * Tema base · bloque «Proyectos realizados», variante «mosaico»: el primero en grande y los demás alrededor.
 * Mientras no haya proyectos publicados muestra los tipos de obra. Recibe $b (el bloque).
 */
$forma = $forma ?? 'mosaico';
$proyectosBloque = proyectos_realizados();
echo '<section class="seccion variante variante--portafolio-' . e($forma) . cms_bloque_fondo($b) . '"' . cms_bloque_marca($b) . '><div class="contenedor">';
echo '<div class="variante__cabeza texto-largo">'; cms_bloque_titulo($b); cms_bloque_parrafos($b); echo '</div>';
echo '<div class="variante__obras"' . ($forma === 'carrusel' ? ' tabindex="0" aria-label="Proyectos (desliza para ver más)"' : '') . '>';
if ($proyectosBloque) {
    foreach ($proyectosBloque as $p) {
        $meta = implode(' · ', array_filter([$p['cliente'], $p['ubicacion'], $p['anio'], $p['servicio']], fn ($v) => $v !== ''));
        echo '<article class="variante__obra">'
            . ($p['imagen'] !== '' ? '<img src="' . e($p['imagen']) . '" alt="' . e($p['titulo']) . '" loading="lazy">' : '<span class="variante__icono">' . icono('edificio') . '</span>')
            . '<div class="variante__obra-texto"><h3>' . e($p['titulo']) . '</h3>' . ($meta !== '' ? '<p>' . e($meta) . '</p>' : '') . '</div></article>';
    }
} else {
    foreach (tipos_de_obra() as $t) {
        echo '<article class="variante__obra variante__obra--tipo"><span class="variante__icono">' . icono($t['icono']) . '</span>'
            . '<div class="variante__obra-texto"><h3>' . e($t['titulo']) . '</h3><p>' . e(implode(' · ', array_slice($t['ejemplos'], 0, 3))) . '</p></div></article>';
    }
}
echo '</div>';
cms_bloque_boton($b);
echo '</div></section>';
unset($forma);
