<?php
/** Tema base · bloque «Texto», variante «foto a la derecha»: texto a un lado y la foto al otro. Recibe $b (el bloque). */
$foto = cms_bloque_foto($b);
$lado = $lado ?? 'derecha';
echo '<section class="seccion variante variante--texto-' . e($lado) . cms_bloque_fondo($b) . '"' . cms_bloque_marca($b) . '><div class="contenedor' . ($foto ? ' variante__dos' : ' texto-largo') . '">';
echo '<div class="variante__texto texto-largo">';
cms_bloque_titulo($b);
cms_bloque_parrafos($b);
cms_bloque_boton($b);
echo '</div>';
if ($foto) echo '<figure class="variante__foto"><img src="' . e($foto[0]) . '" alt="' . e($foto[1]) . '" loading="lazy"></figure>';
echo '</div></section>';
unset($lado);
