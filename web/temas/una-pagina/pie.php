<?php
/** Tema «Una página» · pie corto: marca, accesos a las secciones, contacto y «Volver arriba». */
$enInicioUp ??= false;
?>
</main>

<footer class="up-pie">
    <div class="contenedor up-pie__fila">
        <div class="up-pie__marca">
            <a class="marca marca--pie" href="index.php">
                <img src="<?= e($cmsLogo ?? 'assets/img/logo.svg?v=2') ?>" alt="" width="40" height="40">
                <span class="marca__texto">
                    <strong><?= e(EMPRESA['nombre_corto']) ?></strong>
                    <small><?= e($cmsMarca['subtitulo'] ?? 'Consultores y Ejecutores E.I.R.L.') ?></small>
                </span>
            </a>
            <p><?= e(EMPRESA['descripcion']) ?></p>
        </div>
        <ul class="up-pie__menu">
            <?php foreach ($menu as $clave => [$texto, $url]): ?><li><a href="<?= e(isset($destinoUp) ? $destinoUp($clave, $url) : $url) ?>"><?= e($texto) ?></a></li><?php endforeach; ?>
        </ul>
        <ul class="up-pie__datos">
            <?php if (EMPRESA['telefono'] !== ''): ?><li><?= icono('telefono') ?><a href="tel:<?= e(telefono_enlace()) ?>"><?= e(EMPRESA['telefono']) ?></a></li><?php endif; ?>
            <?php if (EMPRESA['email'] !== ''): ?><li><?= icono('correo') ?><a href="mailto:<?= e(EMPRESA['email']) ?>"><?= e(EMPRESA['email']) ?></a></li><?php endif; ?>
            <li><?= icono('mapa') ?><span><?= e(EMPRESA['direccion'] !== '' ? direccion_completa() : EMPRESA['ciudad']) ?>, <?= e(EMPRESA['region']) ?></span></li>
            <li><?= icono('escudo') ?><span>RUC <?= e(EMPRESA['ruc']) ?></span></li>
        </ul>
    </div>
    <div class="up-pie__base">
        <div class="contenedor up-pie__base-fila">
            <span>© <?= date('Y') ?> <?= e(rtrim(EMPRESA['razon_social'], '.')) ?>. <?= e(EMPRESA['ciudad']) ?>, <?= e(EMPRESA['region']) ?> – Perú.</span>
            <a href="privacidad.php">Política de privacidad</a>
            <a class="up-arriba" href="<?= $enInicioUp ? '#inicio' : '#contenido' ?>"><?= icono('flecha') ?> Volver arriba</a>
        </div>
    </div>
</footer>

<?php require tema_archivo('cierre.php'); ?>
