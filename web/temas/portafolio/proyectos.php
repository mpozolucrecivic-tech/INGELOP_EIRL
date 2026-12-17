<?php
/**
 * Tema «Portafolio» · proyectos: todas las obras con filtro por tipo de obra y la ficha de cada una
 * (galería con la foto del proyecto y hasta 3 fotos más, que se eligen en el editor de la intranet).
 * Mismas claves y partes que la página base (portada, tipos, lista).
 */
$pagina = 'proyectos';
$portada = true;
$titulo = 'Proyectos';
$descripcion = 'Proyectos de edificaciones, saneamiento, vías, obras electromecánicas e irrigaciones desarrollados por INGELOP en Lambayeque.';
require RAIZ_WEB . '/includes/header.php';
$proyectos = proyectos_realizados();
?>

<?php parte('portada'); ?>
<section class="pf-cabeza"<?= seccion('portada', 'Portada') ?>>
    <div class="contenedor pf-cabeza__fila" data-revelar>
        <div>
            <p class="pf-etiqueta"><?= txt('portada.etiqueta', 'Proyectos', 'Texto pequeño de arriba') ?></p>
            <h1><?= txt('portada.titulo', 'Infraestructura para el *desarrollo de la región*', 'Título grande') ?></h1>
        </div>
        <p><?= txt('portada.texto', 'Desarrollamos proyectos en las cinco especialidades de consultoría de obras en las que estamos habilitados.', 'Texto', true) ?></p>
    </div>
    <div class="contenedor">
        <div class="pf-cabeza__foto" style="background-image: url('<?= e(foto_web('portada.foto', 'assets/img/fotos/proyectos.webp')) ?>')"<?= foto_attr('portada.foto', 'Foto de la portada', 'assets/img/fotos/proyectos.webp') ?> role="img" aria-label=""></div>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('tipos'); ?>
<?php
$tiposDefecto = array_map(fn ($t) => [
    'id'      => strtolower($t['rubro']),
    'titulo'  => $t['titulo'],
    'texto'   => '',
    'items'   => $t['ejemplos'],
    'icono'   => $t['icono'],
    'medioId' => null,
], tipos_de_obra());
$tarjetasTipos = lista_web('tipos', $tiposDefecto, 'Tarjetas de tipos de proyecto');
?>
<section class="seccion pf-lista" id="tipos"<?= seccion('tipos', 'Tipos de proyecto') ?>>
    <div class="contenedor">
        <div class="pf-titulo" data-revelar>
            <div>
                <p class="pf-etiqueta"><?= txt('tipos.etiqueta', 'Tipos de proyecto', 'Texto pequeño de arriba') ?></p>
                <h2><?= txt('tipos.titulo', 'Lo que diseñamos y *supervisamos*', 'Título') ?></h2>
            </div>
        </div>
        <div class="pf-tipos"<?= lista_attr('tipos', 'Tarjetas de tipos de proyecto', $tiposDefecto) ?> data-revelar-grupo>
            <?php foreach ($tarjetasTipos as $t):
                $fotoTarjeta = !empty($t['medioId']) ? cms_medio_url((int) $t['medioId']) : '';
                $titT = cms_texto_rico($t, 'titulo', false);
                $txtT = cms_texto_rico($t, 'texto', true);
                $altT = $fotoTarjeta !== '' ? (cms_alt((int) $t['medioId']) ?: ($t['titulo'] !== '' ? str_replace('*', '', $t['titulo']) : trim(html_entity_decode(strip_tags($titT), ENT_QUOTES | ENT_HTML5, 'UTF-8')))) : '';
            ?>
                <?php if ($fotoTarjeta !== ''): ?>
                    <article class="pf-tipo tarjeta-foto">
                        <div class="tarjeta-foto__imagen">
                            <img src="<?= e($fotoTarjeta) ?>" alt="<?= e($altT) ?>" loading="lazy">
                        </div>
                        <div class="tarjeta-foto__cuerpo">
                            <?php if ($t['icono'] !== ''): ?><span class="pf-tipo__icono"><?= icono($t['icono']) ?></span><?php endif; ?>
                            <?php if ($titT !== ''): ?><h3><?= $titT ?></h3><?php endif; ?>
                            <?= $txtT ?>
                            <?php if ($t['items']): ?><p><?= e(implode(' · ', $t['items'])) ?></p><?php endif; ?>
                        </div>
                    </article>
                <?php else: ?>
                    <article class="pf-tipo">
                        <?php if ($t['icono'] !== ''): ?><span class="pf-tipo__icono"><?= icono($t['icono']) ?></span><?php endif; ?>
                        <?php if ($titT !== ''): ?><h3><?= $titT ?></h3><?php endif; ?>
                        <?= $txtT ?>
                        <?php if ($t['items']): ?><p><?= e(implode(' · ', $t['items'])) ?></p><?php endif; ?>
                    </article>
                <?php endif; ?>
            <?php endforeach; ?>
            <article class="pf-tipo pf-tipo--consulta">
                <h3><?= txt('tipos.consulta.titulo', '¿Tu proyecto no está en la lista?', 'Recuadro: título') ?></h3>
                <p><?= txt('tipos.consulta.texto', 'Cuéntanos de qué se trata y evaluamos cómo podemos ayudarte.', 'Recuadro: texto') ?></p>
                <a class="boton boton--primario" href="contacto.php"><?= txt('tipos.consulta.boton', 'Consultar', 'Recuadro: botón') ?></a>
            </article>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('lista'); ?>
<?php if ($proyectos || cms_en_editor()): ?>
<section class="seccion pf-lista" id="obras"<?= seccion('lista', 'Proyectos realizados') ?>>
    <div class="contenedor">
        <div class="pf-titulo" data-revelar>
            <div>
                <p class="pf-etiqueta"><?= txt('lista.etiqueta', 'Proyectos realizados', 'Texto pequeño de arriba') ?></p>
                <h2><?= txt('lista.titulo', 'Obras que respaldan nuestra *experiencia*', 'Título') ?></h2>
            </div>
        </div>
        <?php if ($proyectos): ?>
            <?php $obrasLista = $proyectos; $obrasFichas = true; require tema_archivo('partes/obras.php'); ?>
        <?php else: ?>
            <p class="texto-ayuda">Aún no hay proyectos realizados visibles. Agrégalos en Portafolio.</p>
        <?php endif; ?>
    </div>
</section>
<?php endif; ?>
<?php fin_parte(); ?>

<?php imprimir_partes(); ?>
<?php require RAIZ_WEB . '/includes/footer.php'; ?>
