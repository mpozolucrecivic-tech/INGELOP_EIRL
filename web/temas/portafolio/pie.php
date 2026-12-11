<?php
/** Tema «Portafolio» · pie oscuro: la marca grande, las páginas, los tipos de obra (enlazan al filtro) y el contacto. */
?>
</main>

<footer class="pf-pie">
    <div class="contenedor pf-pie__grid">
        <div class="pf-pie__marca">
            <a class="marca marca--pie" href="index.php">
                <img src="<?= e($cmsLogo ?? 'assets/img/logo.svg?v=2') ?>" alt="" width="40" height="40">
                <span class="marca__texto">
                    <strong><?= e(EMPRESA['nombre_corto']) ?></strong>
                    <small><?= e($cmsMarca['subtitulo'] ?? 'Consultores y Ejecutores E.I.R.L.') ?></small>
                </span>
            </a>
            <p><?= e(EMPRESA['descripcion']) ?></p>
        </div>
        <div>
            <h2 class="pf-pie__titulo">Páginas</h2>
            <ul class="pf-pie__lista">
                <?php foreach ($menu as [$texto, $url]): ?><li><a href="<?= e($url) ?>"><?= e($texto) ?></a></li><?php endforeach; ?>
            </ul>
        </div>
        <div>
            <h2 class="pf-pie__titulo">Obras</h2>
            <ul class="pf-pie__lista">
                <?php foreach (tipos_de_obra() as $t): ?><li><a href="proyectos.php?tipo=<?= e(rawurlencode($t['titulo'])) ?>#obras"><?= e($t['titulo']) ?></a></li><?php endforeach; ?>
            </ul>
        </div>
        <div>
            <h2 class="pf-pie__titulo">Contacto</h2>
            <ul class="pf-pie__lista pf-pie__lista--iconos">
                <?php if (EMPRESA['telefono'] !== ''): ?><li><?= icono('telefono') ?><a href="tel:<?= e(telefono_enlace()) ?>"><?= e(EMPRESA['telefono']) ?></a></li><?php endif; ?>
                <?php if (EMPRESA['email'] !== ''): ?><li><?= icono('correo') ?><a href="mailto:<?= e(EMPRESA['email']) ?>"><?= e(EMPRESA['email']) ?></a></li><?php endif; ?>
                <li><?= icono('mapa') ?><span><?= e(EMPRESA['direccion'] !== '' ? direccion_completa() : EMPRESA['ciudad']) ?>, <?= e(EMPRESA['region']) ?></span></li>
                <li><?= icono('escudo') ?><span>RUC <?= e(EMPRESA['ruc']) ?></span></li>
            </ul>
            <a class="enlace pf-pie__enlace" href="contacto.php">Escríbenos <?= icono('flecha') ?></a>
        </div>
    </div>
    <div class="pf-pie__base">
        <div class="contenedor pf-pie__base-fila">
            <span>© <?= date('Y') ?> <?= e(rtrim(EMPRESA['razon_social'], '.')) ?>. <?= e(EMPRESA['ciudad']) ?>, <?= e(EMPRESA['region']) ?> – Perú.</span>
            <a href="privacidad.php">Política de privacidad</a>
        </div>
    </div>
</footer>

<?php require tema_archivo('cierre.php'); ?>
