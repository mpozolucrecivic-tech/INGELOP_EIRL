<?php
/**
 * Tema «Corporativo Pro» · mosaico de proyectos: el primero en grande y los demás alrededor (hasta 6).
 * Mientras no haya proyectos realizados publicados, muestra la foto de la franja y los tipos de obra.
 */
$proyectos ??= proyectos_realizados();
?>
<div class="cp-mosaico" data-revelar-grupo>
    <?php if ($proyectos): ?>
        <?php foreach (array_slice($proyectos, 0, 6) as $p): $meta = implode(' · ', array_filter([$p['servicio'], $p['anio']], fn ($v) => $v !== '')); ?>
            <article class="cp-mosaico__pieza<?= empty($p['imagen']) ? ' cp-mosaico__pieza--sin-foto' : '' ?>">
                <?php if (!empty($p['imagen'])): ?><img src="<?= e($p['imagen']) ?>" alt="" loading="lazy"><?php else: ?><span class="cp-mosaico__icono" aria-hidden="true"><?= icono('edificio') ?></span><?php endif; ?>
                <div class="cp-mosaico__texto">
                    <?php if ($meta !== ''): ?><p class="cp-mosaico__meta"><?= e($meta) ?></p><?php endif; ?>
                    <h3><?= e($p['titulo']) ?></h3>
                    <?php if ($p['ubicacion'] !== ''): ?><p><?= icono('mapa') ?> <?= e($p['ubicacion']) ?></p><?php endif; ?>
                </div>
            </article>
        <?php endforeach; ?>
    <?php else: ?>
        <article class="cp-mosaico__pieza">
            <img src="<?= e(foto_web('franja.foto', 'assets/img/fotos/proyectos.webp')) ?>" alt=""<?= foto_attr('franja.foto', 'Foto de los proyectos', 'assets/img/fotos/proyectos.webp') ?> loading="lazy">
            <div class="cp-mosaico__texto">
                <p class="cp-mosaico__meta">Tipos de obra</p>
                <h3>Lo que diseñamos y supervisamos</h3>
            </div>
        </article>
        <?php foreach (tipos_de_obra() as $t): ?>
            <article class="cp-mosaico__pieza cp-mosaico__pieza--sin-foto">
                <span class="cp-mosaico__icono" aria-hidden="true"><?= icono($t['icono']) ?></span>
                <div class="cp-mosaico__texto">
                    <h3><?= e($t['titulo']) ?></h3>
                    <p><?= e(implode(' · ', array_slice($t['ejemplos'], 0, 3))) ?></p>
                </div>
            </article>
        <?php endforeach; ?>
    <?php endif; ?>
</div>
