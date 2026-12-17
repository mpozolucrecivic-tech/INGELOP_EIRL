<?php
/** Tema base · página «proyectos». La carga proyectos.php (raíz de la web). */
$pagina = 'proyectos';
$portada = true;
$titulo = 'Proyectos';
$descripcion = 'Proyectos de edificaciones, saneamiento, vías, obras electromecánicas e irrigaciones desarrollados por INGELOP en Lambayeque.';
require RAIZ_WEB . '/includes/header.php';

// Proyectos realizados (se gestionan en la intranet)
$todos = proyectos_realizados();

// Filtro por especialidad (?tipo=…), sin JavaScript. Solo cuenta la especialidad elegida en la intranet: los
// proyectos que aún no la tienen se ven en «Todos».
$porTipo = array_count_values(array_filter(array_map('tipo_por_rubro', $todos)));
$filtro = is_string($_GET['tipo'] ?? null) && isset($porTipo[$_GET['tipo']]) ? $_GET['tipo'] : '';
$proyectos = $filtro === '' ? $todos : array_values(array_filter($todos, fn ($p) => tipo_por_rubro($p) === $filtro));

// Tipos de proyecto por especialidad (se muestran en «Tipos de proyecto» y se usan en el filtro)
$tipos = tipos_de_obra();
?>

<?php parte('portada'); ?>
<section class="portada"<?= seccion('portada', 'Portada') ?>>
    <div class="portada__foto" style="background-image: url('<?= e(foto_web('portada.foto', 'assets/img/fotos/proyectos.webp')) ?>')"<?= foto_attr('portada.foto', 'Foto de fondo', 'assets/img/fotos/proyectos.webp') ?> aria-hidden="true"></div>
    <div class="contenedor">
        <div class="portada__contenido" data-revelar>
            <p class="etiqueta"><?= txt('portada.etiqueta', 'Proyectos', 'Texto pequeño de arriba') ?></p>
            <h1><?= txt('portada.titulo', 'Infraestructura para el *desarrollo de la región*', 'Título grande') ?></h1>
            <p class="portada__lead"><?= txt('portada.texto', 'Desarrollamos proyectos en las cinco especialidades de consultoría de obras en las que estamos habilitados.', 'Texto', true) ?></p>
        </div>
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
], $tipos);
$tarjetasTipos = lista_web('tipos', $tiposDefecto, 'Tarjetas de tipos de proyecto');
?>
<section class="seccion" id="tipos"<?= seccion('tipos', 'Tipos de proyecto') ?>>
    <div class="contenedor">
        <div class="seccion__cabecera" data-revelar>
            <p class="etiqueta"><?= txt('tipos.etiqueta', 'Tipos de proyecto', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('tipos.titulo', 'Lo que diseñamos y *supervisamos*', 'Título') ?></h2>
        </div>
        <div class="tarjetas tarjetas--3"<?= lista_attr('tipos', 'Tarjetas de tipos de proyecto', $tiposDefecto) ?> data-revelar-grupo>
            <?php foreach ($tarjetasTipos as $t):
                $fotoTarjeta = !empty($t['medioId']) ? cms_medio_url((int) $t['medioId']) : '';
                $titT = cms_texto_rico($t, 'titulo', false);
                $txtT = cms_texto_rico($t, 'texto', true);
                $altT = $fotoTarjeta !== '' ? (cms_alt((int) $t['medioId']) ?: ($t['titulo'] !== '' ? str_replace('*', '', $t['titulo']) : trim(html_entity_decode(strip_tags($titT), ENT_QUOTES | ENT_HTML5, 'UTF-8')))) : '';
            ?>
                <?php if ($fotoTarjeta !== ''): ?>
                    <article class="tarjeta tarjeta-foto">
                        <div class="tarjeta-foto__imagen">
                            <img src="<?= e($fotoTarjeta) ?>" alt="<?= e($altT) ?>" loading="lazy">
                        </div>
                        <div class="tarjeta-foto__cuerpo">
                            <?php if ($t['icono'] !== ''): ?><span class="tarjeta-foto__icono"><?= icono($t['icono']) ?></span><?php endif; ?>
                            <?php if ($titT !== ''): ?><h2 class="tarjeta__titulo"><?= $titT ?></h2><?php endif; ?>
                            <?= $txtT ?>
                            <?php if ($t['items']): ?>
                                <ul class="lista-simple">
                                    <?php foreach ($t['items'] as $ej): ?><li><?= e($ej) ?></li><?php endforeach; ?>
                                </ul>
                            <?php endif; ?>
                        </div>
                    </article>
                <?php else: ?>
                    <article class="tarjeta">
                        <?php if ($t['icono'] !== ''): ?><span class="tarjeta__icono"><?= icono($t['icono']) ?></span><?php endif; ?>
                        <?php if ($titT !== ''): ?><h2 class="tarjeta__titulo"><?= $titT ?></h2><?php endif; ?>
                        <?= $txtT ?>
                        <?php if ($t['items']): ?>
                            <ul class="lista-simple">
                                <?php foreach ($t['items'] as $ej): ?><li><?= e($ej) ?></li><?php endforeach; ?>
                            </ul>
                        <?php endif; ?>
                    </article>
                <?php endif; ?>
            <?php endforeach; ?>
            <article class="tarjeta tarjeta--destacada">
                <h2 class="tarjeta__titulo"><?= txt('tipos.consulta.titulo', '¿Tu proyecto no está en la lista?', 'Recuadro: título') ?></h2>
                <p><?= txt('tipos.consulta.texto', 'Cuéntanos de qué se trata y evaluamos cómo podemos ayudarte.', 'Recuadro: texto') ?></p>
                <a class="boton boton--primario" href="contacto.php"><?= txt('tipos.consulta.boton', 'Consultar', 'Recuadro: botón') ?></a>
            </article>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('lista'); ?>
<?php if ($todos || cms_en_editor()): ?>
<section class="seccion" id="obras"<?= seccion('lista', 'Proyectos realizados') ?>>
    <div class="contenedor">
        <div class="seccion__cabecera" data-revelar>
            <p class="etiqueta"><?= txt('lista.etiqueta', 'Proyectos realizados', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('lista.titulo', 'Obras que respaldan nuestra *experiencia*', 'Título') ?></h2>
        </div>
        <?php if ($todos): ?>
            <?php if (count($porTipo) > 1 || (count($porTipo) === 1 && array_sum($porTipo) < count($todos))): ?>
                <nav class="filtro" aria-label="Filtrar por especialidad">
                    <a href="proyectos.php#obras"<?= $filtro === '' ? ' aria-current="true"' : '' ?>>Todos <span><?= count($todos) ?></span></a>
                    <?php foreach ($tipos as $t): if (!isset($porTipo[$t['titulo']])) continue; ?>
                        <a href="proyectos.php?tipo=<?= e(rawurlencode($t['titulo'])) ?>#obras"<?= $filtro === $t['titulo'] ? ' aria-current="true"' : '' ?>><?= e($t['titulo']) ?> <span><?= $porTipo[$t['titulo']] ?></span></a>
                    <?php endforeach; ?>
                </nav>
            <?php endif; ?>
            <div class="tarjetas tarjetas--3" data-revelar-grupo>
                <?php foreach ($proyectos as $p): ?>
                    <?php require tema_archivo('partes/proyecto.php'); ?>
                <?php endforeach; ?>
            </div>
        <?php else: ?>
            <p class="texto-ayuda">Aún no hay proyectos realizados visibles. Agrégalos en Portafolio.</p>
        <?php endif; ?>
    </div>
</section>
<?php endif; ?>
<?php fin_parte(); ?>

<?php imprimir_partes(); ?>
<?php require RAIZ_WEB . '/includes/footer.php'; ?>
