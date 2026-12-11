<?php
/**
 * Tema «Obra» · carrusel de proyectos realizados (o, mientras no haya ninguno publicado, de los tipos de obra).
 * Se desliza con el dedo o la rueda; con JavaScript aparecen las flechas (tema.js).
 */
$proyectos ??= proyectos_realizados();
?>
<div class="ob-carrusel" data-carrusel>
    <div class="ob-carrusel__pista" tabindex="0" aria-label="Proyectos">
        <?php if ($proyectos): ?>
            <?php foreach ($proyectos as $p): $meta = implode(' · ', array_filter([$p['servicio'], $p['anio']], fn ($v) => $v !== '')); ?>
                <article class="ob-carrusel__item">
                    <?php if (!empty($p['imagen'])): ?>
                        <img class="ob-carrusel__foto" src="<?= e($p['imagen']) ?>" alt="<?= e($p['titulo']) ?>" loading="lazy">
                    <?php else: ?>
                        <div class="ob-carrusel__foto ob-carrusel__foto--vacia" aria-hidden="true"><?= icono('edificio') ?></div>
                    <?php endif; ?>
                    <div class="ob-carrusel__cuerpo">
                        <?php if ($meta !== ''): ?><p class="ob-carrusel__meta"><?= e($meta) ?></p><?php endif; ?>
                        <h3><?= e($p['titulo']) ?></h3>
                        <?php if ($p['cliente'] !== ''): ?><p><?= e($p['cliente']) ?></p><?php endif; ?>
                        <?php if ($p['ubicacion'] !== ''): ?><p class="ob-carrusel__lugar"><?= icono('mapa') ?> <?= e($p['ubicacion']) ?></p><?php endif; ?>
                    </div>
                </article>
            <?php endforeach; ?>
        <?php else: ?>
            <?php foreach (tipos_de_obra() as $t): ?>
                <article class="ob-carrusel__item">
                    <div class="ob-carrusel__foto ob-carrusel__foto--vacia" aria-hidden="true"><?= icono($t['icono']) ?></div>
                    <div class="ob-carrusel__cuerpo">
                        <p class="ob-carrusel__meta">Tipo de obra</p>
                        <h3><?= e($t['titulo']) ?></h3>
                        <p><?= e(implode(' · ', $t['ejemplos'])) ?></p>
                    </div>
                </article>
            <?php endforeach; ?>
        <?php endif; ?>
    </div>
    <div class="ob-carrusel__controles">
        <button type="button" class="ob-carrusel__boton ob-carrusel__boton--ant" data-carrusel-ant aria-label="Anterior"><?= icono('flecha') ?></button>
        <button type="button" class="ob-carrusel__boton" data-carrusel-sig aria-label="Siguiente"><?= icono('flecha') ?></button>
    </div>
</div>
