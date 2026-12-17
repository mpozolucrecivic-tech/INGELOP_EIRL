<?php
/**
 * Tema base · bloque «Credibilidad»: quién es la empresa y con qué puede contratar con el Estado (razón social,
 * RUC y especialidades del RNP, que vienen de la intranet). Recibe $b (el bloque; título, texto y botón opcionales).
 */
?>
<section class="seccion credibilidad<?= cms_bloque_fondo($b) ?>"<?= cms_bloque_marca($b) ?>>
    <div class="contenedor">
        <?php if (($b['titulo'] ?? '') !== '' || ($b['texto'] ?? '') !== ''): ?>
            <div class="seccion__cabecera texto-largo"><?php cms_bloque_titulo($b); cms_bloque_parrafos($b); ?></div>
        <?php endif; ?>
        <div class="credibilidad__caja">
            <dl class="credibilidad__empresa">
                <div><dt>Razón social</dt><dd><?= e(EMPRESA['razon_social']) ?></dd></div>
                <div><dt>RUC</dt><dd><?= e(EMPRESA['ruc']) ?></dd></div>
                <div><dt>Registro Nacional de Proveedores</dt><dd>Consultor de obras en <?= count(ESPECIALIDADES_OSCE) ?> <?= count(ESPECIALIDADES_OSCE) === 1 ? 'especialidad' : 'especialidades' ?></dd></div>
            </dl>
            <ul class="credibilidad__rnp" aria-label="Especialidades y categorías del RNP">
                <?php foreach (ESPECIALIDADES_OSCE as $esp): ?>
                    <li>
                        <span class="credibilidad__icono"><?= icono($esp['icono']) ?></span>
                        <span><?= e($esp['nombre']) ?></span>
                        <span class="insignia">Categoría <?= e($esp['categoria']) ?></span>
                    </li>
                <?php endforeach; ?>
            </ul>
        </div>
        <?php cms_bloque_boton($b); ?>
    </div>
</section>
