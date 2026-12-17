<?php
/** Tema base · bloque «Portada con foto»: foto de fondo (o degradado de marca), título, texto y botón. Recibe $b (el bloque). */
$foto = cms_bloque_foto($b);
$urlBoton = (string) ($b['botonUrl'] ?? '');
$tieneBoton = !empty($b['botonTexto']) && cms_enlace_seguro($urlBoton);
?>
<section class="portada<?= $foto ? '' : ' variante--portada-sin-foto' ?>"<?= cms_bloque_marca($b) ?>>
    <?php if ($foto): ?>
        <div class="portada__foto" style="background-image: url('<?= e($foto[0]) ?>')" aria-hidden="true"></div>
    <?php endif; ?>
    <div class="contenedor">
        <div class="portada__contenido" data-revelar>
            <?php cms_bloque_titulo($b); ?>
            <?php foreach (preg_split('/\R\s*\R/', (string) ($b['texto'] ?? '')) as $parrafo): ?>
                <?php if (trim($parrafo) !== ''): ?><p class="portada__lead"><?= nl2br(e($parrafo)) ?></p><?php endif; ?>
            <?php endforeach; ?>
            <?php if ($tieneBoton): ?>
                <div class="portada__acciones">
                    <a class="boton boton--primario" href="<?= e($urlBoton) ?>"><?= e($b['botonTexto']) ?> <?= icono('flecha') ?></a>
                </div>
            <?php endif; ?>
        </div>
    </div>
</section>
