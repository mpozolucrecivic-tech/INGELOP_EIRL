<?php
/** Tema base · bloque «Cuadrícula de tarjetas»: cabecera, tarjetas con ícono/foto/texto/viñetas y botón opcional. Recibe $b (el bloque). */
$tarjetas = cms_normalizar_tarjetas(is_array($b['tarjetas'] ?? null) ? $b['tarjetas'] : []);
$oscura = ($b['fondo'] ?? 'blanco') === 'marca';
?>
<section class="seccion<?= cms_bloque_fondo($b) ?>"<?= cms_bloque_marca($b) ?>>
    <div class="contenedor">
        <?php if (cms_bloque_tiene_cabecera($b)): ?>
            <div class="seccion__cabecera<?= $oscura ? ' seccion__cabecera--claro' : '' ?> texto-largo" data-revelar>
                <?php cms_bloque_titulo($b); ?>
                <?php cms_bloque_parrafos($b); ?>
            </div>
        <?php endif; ?>
        <?php if ($tarjetas): ?>
            <div class="tarjetas tarjetas--3" data-revelar-grupo>
                <?php foreach ($tarjetas as $t):
                    $foto = !empty($t['medioId']) ? cms_medio_url((int) $t['medioId']) : '';
                    $titT = cms_texto_rico($t, 'titulo', false);
                    $txtT = cms_texto_rico($t, 'texto', true);
                    $altT = $foto !== '' ? (cms_alt((int) $t['medioId']) ?: ($t['titulo'] !== '' ? str_replace('*', '', $t['titulo']) : trim(html_entity_decode(strip_tags($titT), ENT_QUOTES | ENT_HTML5, 'UTF-8')))) : '';
                ?>
                    <?php if ($foto !== ''): ?>
                        <article class="tarjeta tarjeta-foto">
                            <div class="tarjeta-foto__imagen">
                                <img src="<?= e($foto) ?>" alt="<?= e($altT) ?>" loading="lazy">
                            </div>
                            <div class="tarjeta-foto__cuerpo">
                                <?php if ($t['icono'] !== ''): ?><span class="tarjeta-foto__icono"><?= icono($t['icono']) ?></span><?php endif; ?>
                                <?php if ($titT !== ''): ?><h3 class="tarjeta__titulo"><?= $titT ?></h3><?php endif; ?>
                                <?= $txtT ?>
                                <?php if ($t['items']): ?>
                                    <ul class="lista-simple">
                                        <?php foreach ($t['items'] as $item): ?><li><?= e($item) ?></li><?php endforeach; ?>
                                    </ul>
                                <?php endif; ?>
                            </div>
                        </article>
                    <?php else: ?>
                        <article class="tarjeta">
                            <?php if ($t['icono'] !== ''): ?><span class="tarjeta__icono"><?= icono($t['icono']) ?></span><?php endif; ?>
                            <?php if ($titT !== ''): ?><h3 class="tarjeta__titulo"><?= $titT ?></h3><?php endif; ?>
                            <?= $txtT ?>
                            <?php if ($t['items']): ?>
                                <ul class="lista-simple">
                                    <?php foreach ($t['items'] as $item): ?><li><?= e($item) ?></li><?php endforeach; ?>
                                </ul>
                            <?php endif; ?>
                        </article>
                    <?php endif; ?>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
        <div class="variante__pie"><?php cms_bloque_boton($b); ?></div>
    </div>
</section>
