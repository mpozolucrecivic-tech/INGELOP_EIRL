<?php
/** Tema base · bloque «Preguntas frecuentes»: lista desplegable de preguntas y respuestas. Recibe $b (el bloque). */
$tarjetas = cms_normalizar_tarjetas(is_array($b['tarjetas'] ?? null) ? $b['tarjetas'] : []);
$preguntas = array_values(array_filter($tarjetas, fn ($t) => $t['titulo'] !== '' || $t['texto'] !== ''));
$oscura = ($b['fondo'] ?? 'blanco') === 'marca';
?>
<section class="seccion variante variante--preguntas<?= cms_bloque_fondo($b) ?>"<?= cms_bloque_marca($b) ?>>
    <div class="contenedor">
        <?php if (($b['titulo'] ?? '') !== '' || ($b['texto'] ?? '') !== ''): ?>
            <div class="seccion__cabecera<?= $oscura ? ' seccion__cabecera--claro' : '' ?> texto-largo" data-revelar>
                <?php cms_bloque_titulo($b); ?>
                <?php cms_bloque_parrafos($b); ?>
            </div>
        <?php endif; ?>
        <?php if ($preguntas): ?>
            <div class="variante--preguntas__lista" data-revelar-grupo>
                <?php foreach ($preguntas as $t): ?>
                    <details class="variante--preguntas__item">
                        <summary><?= e($t['titulo']) ?></summary>
                        <?php if ($t['texto'] !== ''): ?>
                            <p><?= nl2br(e($t['texto'])) ?></p>
                        <?php endif; ?>
                    </details>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
        <div class="variante__pie"><?php cms_bloque_boton($b); ?></div>
    </div>
</section>
