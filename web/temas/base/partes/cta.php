<?php
/** Tema base · bloque «Llamado a la acción»: caja destacada (.cta) o franja con foto de fondo (.franja). Recibe $b (el bloque). */
$foto = cms_bloque_foto($b);
$urlBoton = (string) ($b['botonUrl'] ?? '');
$tieneBoton = !empty($b['botonTexto']) && cms_enlace_seguro($urlBoton);
if ($foto):
?>
<section class="franja"<?= cms_bloque_marca($b) ?>>
    <div class="franja__foto" style="background-image: url('<?= e($foto[0]) ?>')" aria-hidden="true"></div>
    <div class="contenedor" data-revelar>
        <?php cms_bloque_titulo($b); ?>
        <?php cms_bloque_parrafos($b); ?>
        <?php if ($tieneBoton): ?>
            <a class="boton boton--primario" href="<?= e($urlBoton) ?>"><?= e($b['botonTexto']) ?> <?= icono('flecha') ?></a>
        <?php endif; ?>
    </div>
</section>
<?php else: ?>
<section class="cta variante--cta"<?= cms_bloque_marca($b) ?>>
    <div class="contenedor">
        <div class="cta__caja" data-revelar>
            <div>
                <?php cms_bloque_titulo($b); ?>
                <?php cms_bloque_parrafos($b); ?>
            </div>
            <?php if ($tieneBoton): ?>
                <div class="cta__acciones">
                    <a class="boton boton--primario" href="<?= e($urlBoton) ?>"><?= e($b['botonTexto']) ?> <?= icono('flecha') ?></a>
                </div>
            <?php endif; ?>
        </div>
    </div>
</section>
<?php endif; ?>
