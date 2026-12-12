<?php
/** Tema base · tarjeta de un proyecto realizado. Recibe $p (uno de proyectos_realizados()). */
?>
<article class="proyecto">
    <?php if (!empty($p['imagen'])): ?>
        <img class="proyecto__imagen" src="<?= e($p['imagen']) ?>" alt="<?= e($p['titulo']) ?>" loading="lazy">
    <?php else: ?>
        <div class="proyecto__imagen proyecto__imagen--vacia" aria-hidden="true"><?= icono('edificio') ?></div>
    <?php endif; ?>
    <div class="proyecto__cuerpo">
        <?php $meta = implode(' · ', array_filter([$p['servicio'], $p['anio']], fn ($v) => $v !== '')); ?>
        <?php if ($meta !== ''): ?><p class="proyecto__meta"><?= e($meta) ?></p><?php endif; ?>
        <h2><?= e($p['titulo']) ?></h2>
        <?php if ($p['cliente'] !== ''): ?><p><?= e($p['cliente']) ?></p><?php endif; ?>
        <?php if ($p['ubicacion'] !== ''): ?><p class="proyecto__lugar"><?= icono('mapa') ?> <?= e($p['ubicacion']) ?></p><?php endif; ?>
    </div>
</article>
