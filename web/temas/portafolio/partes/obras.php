<?php
/**
 * Tema «Portafolio» · rejilla de obras con filtro por tipo de obra y, si se pide, la ficha de cada una.
 * Recibe: $obrasLista (proyectos_realizados()), $obrasLimite (int o null = todas), $obrasFichas (bool),
 * $obrasDestino ('' = las fichas están en esta página; 'proyectos.php' = llevan a la página de proyectos).
 * El tipo de obra se deduce del título y el servicio (tipo_de_obra_de); el filtro funciona sin JavaScript
 * (?tipo=…) y, con JavaScript, sin recargar la página (tema.js).
 */
$obrasLimite ??= null;
$obrasFichas ??= false;
$obrasDestino ??= '';
$iconosTipo = array_column(tipos_de_obra(), 'icono', 'titulo');
$obrasConTipo = array_map(fn ($p) => $p + ['tipo' => tipo_de_obra_de($p) ?: 'Otras obras'], $obrasLista);
$obrasVer = $obrasLimite ? array_slice($obrasConTipo, 0, $obrasLimite) : $obrasConTipo;
$presentes = array_values(array_intersect(array_merge(array_keys($iconosTipo), ['Otras obras']), array_column($obrasVer, 'tipo')));
// Algunas obras van a lo ancho (2 columnas) para que la rejilla de 3 columnas no deje huecos al final
$anchas = [[], [0, count($obrasVer) - 1], [0]][count($obrasVer) % 3];
$filtro = in_array($_GET['tipo'] ?? '', $presentes, true) ? (string) $_GET['tipo'] : '';
$huecoFoto = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
?>
<?php if (count($presentes) > 1): ?>
    <div class="pf-filtro" role="group" aria-label="Filtrar por tipo de obra" data-filtro-obras>
        <a href="<?= e($obrasDestino ?: '?') ?>#obras" data-filtro=""<?= $filtro === '' ? ' aria-current="true"' : '' ?>>Todas <span><?= count($obrasVer) ?></span></a>
        <?php foreach ($presentes as $t): ?>
            <a href="<?= e(($obrasDestino ?: '') . '?tipo=' . rawurlencode($t)) ?>#obras" data-filtro="<?= e($t) ?>"<?= $filtro === $t ? ' aria-current="true"' : '' ?>><?= e($t) ?> <span><?= count(array_filter($obrasVer, fn ($p) => $p['tipo'] === $t)) ?></span></a>
        <?php endforeach; ?>
    </div>
<?php endif; ?>

<div class="pf-obras" data-revelar-grupo>
    <?php foreach ($obrasVer as $i => $p): $ancla = $p['id'] > 0 ? 'obra-' . $p['id'] : ''; ?>
        <a class="pf-obra<?= $p['imagen'] === '' ? ' pf-obra--sin-foto' : '' ?><?= in_array($i, $anchas, true) ? ' pf-obra--ancha' : '' ?>" href="<?= e($obrasDestino) ?><?= $ancla !== '' ? '#' . $ancla : '' ?>" data-tipo="<?= e($p['tipo']) ?>" data-abrir-ficha="<?= e($ancla) ?>"<?= $filtro !== '' && $filtro !== $p['tipo'] ? ' hidden' : '' ?>>
            <?php if ($p['imagen'] !== ''): ?><img src="<?= e($p['imagen']) ?>" alt="" loading="lazy"><?php else: ?><span class="pf-obra__icono" aria-hidden="true"><?= icono($iconosTipo[$p['tipo']] ?? 'edificio') ?></span><?php endif; ?>
            <span class="pf-obra__texto">
                <span class="pf-obra__tipo"><?= e($p['tipo']) ?></span>
                <strong><?= e($p['titulo']) ?></strong>
                <?php $lugar = implode(' · ', array_filter([$p['ubicacion'], $p['anio']], fn ($v) => $v !== '')); ?>
                <?php if ($lugar !== ''): ?><span class="pf-obra__lugar"><?= e($lugar) ?></span><?php endif; ?>
                <?php if (!empty($p['items'])): ?><span class="pf-obra__lugar"><?= e(implode(' · ', $p['items'])) ?></span><?php endif; ?>
            </span>
            <span class="pf-obra__ver" aria-hidden="true"><?= icono('flecha') ?></span>
        </a>
    <?php endforeach; ?>
</div>

<?php if ($obrasFichas): ?>
<div class="pf-fichas<?= cms_en_editor() ? ' pf-fichas--editor' : '' ?>">
    <?php foreach ($obrasConTipo as $p): if ($p['id'] <= 0) continue; $id = $p['id']; ?>
        <article class="pf-ficha" id="obra-<?= $id ?>" role="dialog" aria-modal="true" aria-labelledby="obra-<?= $id ?>-titulo">
            <div class="pf-ficha__caja">
                <a class="pf-ficha__cerrar" href="#obras" data-cerrar-ficha aria-label="Cerrar la ficha"><?= icono('cerrar') ?></a>
                <div class="pf-ficha__galeria">
                    <?php if ($p['imagen'] !== ''): ?>
                        <img class="pf-ficha__principal" src="<?= e($p['imagen']) ?>" alt="<?= e($p['titulo']) ?>" loading="lazy">
                    <?php else: ?>
                        <div class="pf-ficha__principal pf-ficha__principal--vacia" aria-hidden="true"><?= icono($iconosTipo[$p['tipo']] ?? 'edificio') ?></div>
                    <?php endif; ?>
                    <?php for ($n = 1; $n <= 3; $n++): $clave = 'obra' . $id . '.foto' . $n; $foto = foto_web($clave, ''); ?>
                        <?php if ($foto !== ''): ?>
                            <img class="pf-ficha__extra" src="<?= e($foto) ?>" alt="<?= e($p['titulo']) ?> – foto <?= $n + 1 ?>" loading="lazy"<?= foto_attr($clave, 'Obra «' . $p['titulo'] . '»: foto extra ' . $n, '') ?>>
                        <?php elseif (cms_en_editor()): ?>
                            <img class="pf-ficha__extra pf-ficha__extra--hueco" src="<?= $huecoFoto ?>" alt=""<?= foto_attr($clave, 'Obra «' . $p['titulo'] . '»: foto extra ' . $n, '') ?>>
                        <?php endif; ?>
                    <?php endfor; ?>
                </div>
                <div class="pf-ficha__datos">
                    <p class="pf-etiqueta"><?= e($p['tipo']) ?></p>
                    <h2 id="obra-<?= $id ?>-titulo"><?= e($p['titulo']) ?></h2>
                    <?php if (!empty($p['items'])): ?><p class="pf-ficha__detalle"><?= e(implode(' · ', $p['items'])) ?></p><?php endif; ?>
                    <dl>
                        <?php if ($p['cliente'] !== ''): ?><div><dt>Cliente</dt><dd><?= e($p['cliente']) ?></dd></div><?php endif; ?>
                        <?php if ($p['ubicacion'] !== ''): ?><div><dt>Ubicación</dt><dd><?= e($p['ubicacion']) ?></dd></div><?php endif; ?>
                        <?php if ($p['anio'] !== ''): ?><div><dt>Año</dt><dd><?= e($p['anio']) ?></dd></div><?php endif; ?>
                        <?php if ($p['servicio'] !== ''): ?><div><dt>Servicio</dt><dd><?= e($p['servicio']) ?></dd></div><?php endif; ?>
                    </dl>
                    <a class="boton boton--primario" href="contacto.php"><?= txt('ficha.boton', 'Consultar por una obra similar', 'Ficha de obra: botón') ?> <?= icono('flecha') ?></a>
                </div>
            </div>
        </article>
    <?php endforeach; ?>
</div>
<?php endif; ?>
<?php unset($obrasLimite, $obrasFichas, $obrasDestino); ?>
