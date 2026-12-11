<?php
/** Tema «Obra» · pie oscuro de 4 columnas: la empresa, servicios, enlaces y contacto. */
?>
</main>

<footer class="ob-pie">
    <div class="contenedor ob-pie__grid">
        <div>
            <a class="marca marca--pie" href="index.php">
                <img src="<?= e($cmsLogo ?? 'assets/img/logo.svg?v=2') ?>" alt="" width="40" height="40">
                <span class="marca__texto">
                    <strong><?= e(EMPRESA['nombre_corto']) ?></strong>
                    <small><?= e($cmsMarca['subtitulo'] ?? 'Consultores y Ejecutores E.I.R.L.') ?></small>
                </span>
            </a>
            <p class="ob-pie__texto"><?= e(EMPRESA['descripcion']) ?></p>
            <p class="ob-pie__ruc"><?= icono('escudo') ?> RUC <?= e(EMPRESA['ruc']) ?></p>
        </div>

        <div>
            <h2 class="ob-pie__titulo">Servicios</h2>
            <ul class="ob-pie__lista">
                <?php foreach (SERVICIOS as $s): ?>
                    <li><a href="servicios.php#<?= e($s['slug']) ?>"><?= e($s['titulo']) ?></a></li>
                <?php endforeach; ?>
            </ul>
        </div>

        <div>
            <h2 class="ob-pie__titulo">La empresa</h2>
            <ul class="ob-pie__lista">
                <?php foreach ($menu as [$texto, $url]): ?>
                    <li><a href="<?= e($url) ?>"><?= e($texto) ?></a></li>
                <?php endforeach; ?>
                <li><a href="privacidad.php">Política de privacidad</a></li>
            </ul>
        </div>

        <div>
            <h2 class="ob-pie__titulo">Contacto</h2>
            <ul class="ob-pie__lista ob-pie__lista--iconos">
                <?php if (EMPRESA['telefono'] !== ''): ?><li><?= icono('telefono') ?><a href="tel:<?= e(telefono_enlace()) ?>"><?= e(EMPRESA['telefono']) ?></a></li><?php endif; ?>
                <?php if (hay_whatsapp()): ?><li><?= icono('whatsapp') ?><a href="<?= e(whatsapp()) ?>" target="_blank" rel="noopener">WhatsApp</a></li><?php endif; ?>
                <?php if (EMPRESA['email'] !== ''): ?><li><?= icono('correo') ?><a href="mailto:<?= e(EMPRESA['email']) ?>"><?= e(EMPRESA['email']) ?></a></li><?php endif; ?>
                <li><?= icono('mapa') ?><span><?= e(direccion_completa()) ?>, <?= e(EMPRESA['region']) ?></span></li>
                <?php if (EMPRESA['horario'] !== ''): ?><li><?= icono('reloj') ?><span><?= e(EMPRESA['horario']) ?></span></li><?php endif; ?>
            </ul>
            <a class="boton boton--primario boton--pequeno" href="contacto.php">Escríbenos <?= icono('flecha') ?></a>
        </div>
    </div>
    <div class="ob-pie__base">
        <div class="contenedor ob-pie__base-fila">
            <span>© <?= date('Y') ?> <?= e(rtrim(EMPRESA['razon_social'], '.')) ?>. <?= e(EMPRESA['ciudad']) ?>, <?= e(EMPRESA['region']) ?> – Perú.</span>
            <?php if (EMPRESA['facebook'] !== '' || EMPRESA['linkedin'] !== ''): ?>
            <span class="ob-pie__redes">
                <?php if (EMPRESA['facebook'] !== ''): ?><a href="<?= e(EMPRESA['facebook']) ?>" target="_blank" rel="noopener">Facebook</a><?php endif; ?>
                <?php if (EMPRESA['linkedin'] !== ''): ?><a href="<?= e(EMPRESA['linkedin']) ?>" target="_blank" rel="noopener">LinkedIn</a><?php endif; ?>
            </span>
            <?php endif; ?>
        </div>
    </div>
</footer>

<?php require tema_archivo('cierre.php'); ?>
