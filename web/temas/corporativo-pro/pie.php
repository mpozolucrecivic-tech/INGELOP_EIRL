<?php
/**
 * Tema «Corporativo Pro» · pie con la empresa, servicios, contacto y un mapa de la ubicación.
 * El mapa solo aparece si hay una dirección cargada, y no se pide nada a Google hasta que la persona pulsa «Ver mapa» (tema.js).
 */
$hayMapa = EMPRESA['direccion'] !== '';
$lugarMapa = direccion_completa() . ', ' . EMPRESA['region'] . ', Perú';
?>
</main>

<footer class="cp-pie">
    <div class="contenedor cp-pie__grid<?= $hayMapa ? '' : ' cp-pie__grid--sin-mapa' ?>">
        <div class="cp-pie__empresa">
            <a class="marca marca--pie" href="index.php">
                <img src="<?= e($cmsLogo ?? 'assets/img/logo.svg?v=2') ?>" alt="" width="40" height="40">
                <span class="marca__texto">
                    <strong><?= e(EMPRESA['nombre_corto']) ?></strong>
                    <small><?= e($cmsMarca['subtitulo'] ?? 'Consultores y Ejecutores E.I.R.L.') ?></small>
                </span>
            </a>
            <p><?= e(EMPRESA['descripcion']) ?></p>
            <p class="cp-pie__ruc"><?= icono('escudo') ?> RUC <?= e(EMPRESA['ruc']) ?></p>
        </div>

        <div>
            <h2 class="cp-pie__titulo">Servicios</h2>
            <ul class="cp-pie__lista">
                <?php foreach (SERVICIOS as $s): ?>
                    <li><a href="servicios.php#<?= e($s['slug']) ?>"><?= e($s['titulo']) ?></a></li>
                <?php endforeach; ?>
            </ul>
        </div>

        <div>
            <h2 class="cp-pie__titulo">Contacto</h2>
            <ul class="cp-pie__lista cp-pie__lista--iconos">
                <?php if (EMPRESA['telefono'] !== ''): ?><li><?= icono('telefono') ?><a href="tel:<?= e(telefono_enlace()) ?>"><?= e(EMPRESA['telefono']) ?></a></li><?php endif; ?>
                <?php if (EMPRESA['email'] !== ''): ?><li><?= icono('correo') ?><a href="mailto:<?= e(EMPRESA['email']) ?>"><?= e(EMPRESA['email']) ?></a></li><?php endif; ?>
                <li><?= icono('mapa') ?><span><?= e(direccion_completa()) ?>, <?= e(EMPRESA['region']) ?></span></li>
                <?php if (EMPRESA['horario'] !== ''): ?><li><?= icono('reloj') ?><span><?= e(EMPRESA['horario']) ?></span></li><?php endif; ?>
            </ul>
            <a class="enlace cp-pie__enlace" href="contacto.php">Escríbenos <?= icono('flecha') ?></a>
        </div>

        <?php if ($hayMapa): ?>
            <div class="cp-pie__mapa">
                <div class="cp-pie__mapa-caja" data-mapa="https://www.google.com/maps?q=<?= e(rawurlencode($lugarMapa)) ?>&amp;output=embed" data-mapa-titulo="Ubicación de <?= e(EMPRESA['nombre_corto']) ?> en el mapa">
                    <p class="cp-pie__mapa-direccion"><?= icono('mapa') ?><span><?= e($lugarMapa) ?></span></p>
                    <button type="button" class="boton boton--vidrio cp-pie__mapa-boton" data-ver-mapa>Ver mapa</button>
                    <p class="cp-pie__mapa-nota">El mapa es de Google Maps y solo se carga si lo pides. <a href="privacidad.php#mapa">Más información</a></p>
                </div>
                <a class="cp-pie__mapa-enlace" href="https://www.google.com/maps/search/?api=1&amp;query=<?= e(rawurlencode($lugarMapa)) ?>" target="_blank" rel="noopener"><?= icono('mapa') ?> Abrir en Google Maps</a>
            </div>
        <?php endif; ?>
    </div>
    <div class="cp-pie__base">
        <div class="contenedor cp-pie__base-fila">
            <span>© <?= date('Y') ?> <?= e(rtrim(EMPRESA['razon_social'], '.')) ?>. <?= e(EMPRESA['ciudad']) ?>, <?= e(EMPRESA['region']) ?> – Perú.</span>
            <a href="privacidad.php">Política de privacidad</a>
        </div>
    </div>
</footer>

<?php require tema_archivo('cierre.php'); ?>
