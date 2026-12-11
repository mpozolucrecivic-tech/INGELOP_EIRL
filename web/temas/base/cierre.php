<?php
/**
 * Tema base · cierre del documento: botón flotante de WhatsApp, scripts y </body>.
 * Lo usan los pies de todos los temas: require tema_archivo('cierre.php').
 */
?>
<?php if (hay_whatsapp()): ?>
<a class="whatsapp-flotante" href="<?= e(whatsapp()) ?>" target="_blank" rel="noopener" aria-label="Escríbenos por WhatsApp">
    <?= icono('whatsapp') ?>
</a>
<?php endif; ?>

<script src="assets/js/main.js?v=2" defer></script>
<?php foreach (tema_scripts() as $jsTema): ?><script src="<?= e($jsTema) ?>" defer></script>
<?php endforeach; ?>
<?php if (API_URL !== '' && ($pagina === 'contacto' || !empty($conFormulario))): /* $conFormulario: la página trae el formulario (tema «Una página») */ ?>
<!-- Ícono que usa assets/js/contacto.js en el aviso de "Mensaje enviado" -->
<template id="iconos-api"><span data-icono="check"><?= icono('check') ?></span></template>
<script src="assets/js/contacto.js?v=1" defer></script>
<?php endif; ?>
</body>
</html>
