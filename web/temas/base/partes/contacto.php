<?php
/**
 * Tema base · bloque «Formulario de contacto». Recibe $b (el bloque). El formulario solo funciona
 * en la página Contacto (allí se procesa el envío); en otras páginas el bloque muestra solo sus textos.
 */
echo '<section class="seccion"' . cms_bloque_marca($b) . '><div class="contenedor texto-largo">';
cms_bloque_textos($b);
if ($pagina === 'contacto') require RAIZ_WEB . '/includes/contacto-form.php';
cms_bloque_boton($b);
echo '</div></section>';
