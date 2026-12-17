<?php
/** Tema base · bloque «Galería de fotos»: título, texto y rejilla de fotos con pie de foto opcional. Recibe $b (el bloque). */
$tarjetas = cms_normalizar_tarjetas(is_array($b['tarjetas'] ?? null) ? $b['tarjetas'] : []);
$fotos = array_values(array_filter($tarjetas, fn ($t) => !empty($t['medioId'])));
$oscura = ($b['fondo'] ?? 'blanco') === 'marca';
?>
<section class="seccion variante variante--galeria<?= cms_bloque_fondo($b) ?>"<?= cms_bloque_marca($b) ?>>
    <div class="contenedor">
        <?php if (($b['titulo'] ?? '') !== '' || ($b['texto'] ?? '') !== ''): ?>
            <div class="seccion__cabecera<?= $oscura ? ' seccion__cabecera--claro' : '' ?> texto-largo" data-revelar>
                <?php cms_bloque_titulo($b); ?>
                <?php cms_bloque_parrafos($b); ?>
            </div>
        <?php endif; ?>
        <?php if ($fotos): ?>
            <div class="variante--galeria__rejilla" data-revelar-grupo>
                <?php foreach ($fotos as $t): $idMedio = (int) $t['medioId']; ?>
                    <figure class="variante--galeria__item">
                        <img src="<?= e(cms_medio_url($idMedio)) ?>" alt="<?= e(cms_alt($idMedio) ?: $t['titulo']) ?>" loading="lazy">
                        <?php if ($t['titulo'] !== ''): ?>
                            <figcaption><?= e($t['titulo']) ?></figcaption>
                        <?php endif; ?>
                    </figure>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
        <div class="variante__pie"><?php cms_bloque_boton($b); ?></div>
    </div>
</section>
