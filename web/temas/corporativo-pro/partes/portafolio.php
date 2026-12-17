<?php
/** Tema «Corporativo Pro» · bloque «Proyectos realizados»: mosaico. Recibe $b (el bloque). */
echo '<section class="seccion' . cms_bloque_fondo($b) . '"' . cms_bloque_marca($b) . '><div class="contenedor">';
echo '<div class="texto-largo">';
cms_bloque_textos($b);
echo '</div>';
$proyectos = proyectos_realizados();
require tema_archivo('partes/mosaico.php');
cms_bloque_boton($b);
echo '</div></section>';
