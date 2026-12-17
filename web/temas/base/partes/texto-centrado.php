<?php
/** Tema base · bloque «Texto», variante «centrado»: título y párrafos al centro, la foto debajo a lo ancho. Recibe $b (el bloque). */
$foto = cms_bloque_foto($b);
echo '<section class="seccion variante variante--texto-centrado' . cms_bloque_fondo($b) . '"' . cms_bloque_marca($b) . '><div class="contenedor">';
echo '<div class="variante__texto">';
cms_bloque_titulo($b);
cms_bloque_parrafos($b);
cms_bloque_boton($b);
echo '</div>';
if ($foto) echo '<figure class="variante__foto"><img src="' . e($foto[0]) . '" alt="' . e($foto[1]) . '" loading="lazy"></figure>';
echo '</div></section>';
