<?php
/** Tema «Institucional» · pie formal: datos de la empresa (razón social, RUC, domicilio), servicios, información y contacto. */
$hayDescargas = descargas_web() !== [];
?>
</main>

<footer class="in-pie">
    <div class="contenedor in-pie__grid">
        <div>
            <a class="marca marca--pie" href="index.php">
                <img src="<?= e($cmsLogo ?? 'assets/img/logo.svg?v=2') ?>" alt="" width="40" height="40">
                <span class="marca__texto"><strong><?= e(EMPRESA['nombre_corto']) ?></strong><small><?= e($cmsMarca['subtitulo'] ?? 'Consultores y Ejecutores E.I.R.L.') ?></small></span>
            </a>
            <dl class="in-pie__datos">
                <div><dt>Razón social</dt><dd><?= e(EMPRESA['razon_social']) ?></dd></div>
                <div><dt>RUC</dt><dd><?= e(EMPRESA['ruc']) ?></dd></div>
                <div><dt>Domicilio</dt><dd><?= e(EMPRESA['direccion'] !== '' ? direccion_completa() : EMPRESA['ciudad']) ?>, <?= e(EMPRESA['region']) ?></dd></div>
            </dl>
        </div>
        <div>
            <h2 class="in-pie__titulo">Servicios</h2>
            <ul class="in-pie__lista">
                <?php foreach (SERVICIOS as $s): ?><li><a href="servicios.php#<?= e($s['slug']) ?>"><?= e($s['titulo']) ?></a></li><?php endforeach; ?>
            </ul>
        </div>
        <div>
            <h2 class="in-pie__titulo">Información</h2>
            <ul class="in-pie__lista">
                <?php foreach ($menu as [$texto, $url]): ?><li><a href="<?= e($url) ?>"><?= e($texto) ?></a></li><?php endforeach; ?>
                <?php if ($hayDescargas): ?><li><a href="index.php#descargas">Descargas</a></li><?php endif; ?>
                <li><a href="privacidad.php">Política de privacidad</a></li>
            </ul>
        </div>
        <div>
            <h2 class="in-pie__titulo">Contacto</h2>
            <ul class="in-pie__lista in-pie__lista--iconos">
                <?php if (EMPRESA['telefono'] !== ''): ?><li><?= icono('telefono') ?><a href="tel:<?= e(telefono_enlace()) ?>"><?= e(EMPRESA['telefono']) ?></a></li><?php endif; ?>
                <?php if (EMPRESA['email'] !== ''): ?><li><?= icono('correo') ?><a href="mailto:<?= e(EMPRESA['email']) ?>"><?= e(EMPRESA['email']) ?></a></li><?php endif; ?>
                <?php if (EMPRESA['horario'] !== ''): ?><li><?= icono('reloj') ?><span><?= e(EMPRESA['horario']) ?></span></li><?php endif; ?>
                <li><?= icono('chat') ?><a href="contacto.php">Formulario de contacto</a></li>
            </ul>
        </div>
    </div>
    <div class="in-pie__base">
        <div class="contenedor">© <?= date('Y') ?> <?= e(rtrim(EMPRESA['razon_social'], '.')) ?> · RUC <?= e(EMPRESA['ruc']) ?> · <?= e(EMPRESA['ciudad']) ?>, <?= e(EMPRESA['region']) ?> – Perú.</div>
    </div>
</footer>

<?php require tema_archivo('cierre.php'); ?>
