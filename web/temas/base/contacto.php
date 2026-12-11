<?php
/** Tema base · página «contacto». La carga contacto.php después de procesar el formulario (includes/contacto-envio.php). */
require RAIZ_WEB . '/includes/header.php';
?>

<?php parte('portada'); ?>
<section class="portada"<?= seccion('portada', 'Portada') ?>>
    <div class="portada__foto" style="background-image: url('<?= e(foto_web('portada.foto', 'assets/img/fotos/contacto.webp')) ?>')"<?= foto_attr('portada.foto', 'Foto de fondo', 'assets/img/fotos/contacto.webp') ?> aria-hidden="true"></div>
    <div class="contenedor">
        <div class="portada__contenido" data-revelar>
            <p class="etiqueta"><?= txt('portada.etiqueta', 'Contacto', 'Texto pequeño de arriba') ?></p>
            <h1><?= txt('portada.titulo', 'Conversemos sobre *tu proyecto*', 'Título grande') ?></h1>
            <p class="portada__lead"><?= txt('portada.texto', 'Déjanos tus datos y el detalle de lo que necesitas. Te respondemos con una propuesta técnica y económica.', 'Texto', true) ?></p>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('formulario'); ?>
<?php require RAIZ_WEB . '/includes/contacto-form.php'; ?>
<?php fin_parte(); ?>

<?php imprimir_partes(); ?>
<?php require RAIZ_WEB . '/includes/footer.php'; ?>
