<?php
/** Tema base · bloque «Texto»: título, párrafos, foto y botón. Recibe $b (el bloque). */
echo '<section class="seccion' . cms_bloque_fondo($b) . '"' . cms_bloque_marca($b) . '><div class="contenedor texto-largo">';
cms_bloque_textos($b);
cms_bloque_boton($b);
echo '</div></section>';
