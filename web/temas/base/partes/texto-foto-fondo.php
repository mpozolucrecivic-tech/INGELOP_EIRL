<?php
/** Tema base · bloque «Texto», variante «foto de fondo»: el texto en blanco sobre la foto oscurecida. Recibe $b (el bloque). */
$foto = cms_bloque_foto($b);
echo '<section class="variante variante--texto-fondo' . ($foto ? '' : ' variante--sin-foto') . '"' . cms_bloque_marca($b) . '>';
if ($foto) echo '<img class="variante__fondo" src="' . e($foto[0]) . '" alt="' . e($foto[1]) . '" loading="lazy">';
echo '<div class="contenedor"><div class="variante__texto">';
cms_bloque_titulo($b);
cms_bloque_parrafos($b);
cms_bloque_boton($b);
echo '</div></div></section>';
