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

// Tipos de proyecto por especialidad (se muestran mientras no haya proyectos realizados publicados)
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

<?php parte('lista'); ?>
<section class="seccion" id="obras"<?= seccion('lista', 'Proyectos realizados') ?>>
    <div class="contenedor">
        <?php if ($todos): ?>
            <div class="seccion__cabecera" data-revelar>
                <p class="etiqueta"><?= txt('lista.etiqueta', 'Proyectos realizados', 'Texto pequeño de arriba') ?></p>
                <h2><?= txt('lista.titulo', 'Obras que respaldan nuestra *experiencia*', 'Título') ?></h2>
            </div>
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
            <div class="seccion__cabecera" data-revelar>
                <p class="etiqueta"><?= txt('tipos.etiqueta', 'Tipos de proyecto', 'Sin proyectos: texto pequeño') ?></p>
                <h2><?= txt('tipos.titulo', 'Lo que diseñamos y *supervisamos*', 'Sin proyectos: título') ?></h2>
            </div>
            <div class="tarjetas tarjetas--3" data-revelar-grupo>
                <?php foreach ($tipos as $t): ?>
                    <article class="tarjeta">
                        <span class="tarjeta__icono"><?= icono($t['icono']) ?></span>
                        <h2 class="tarjeta__titulo"><?= e($t['titulo']) ?></h2>
                        <ul class="lista-simple">
                            <?php foreach ($t['ejemplos'] as $ej): ?><li><?= e($ej) ?></li><?php endforeach; ?>
                        </ul>
                    </article>
                <?php endforeach; ?>
                <article class="tarjeta tarjeta--destacada">
                    <h2 class="tarjeta__titulo"><?= txt('tipos.consulta.titulo', '¿Tu proyecto no está en la lista?', 'Recuadro: título') ?></h2>
                    <p><?= txt('tipos.consulta.texto', 'Cuéntanos de qué se trata y evaluamos cómo podemos ayudarte.', 'Recuadro: texto') ?></p>
                    <a class="boton boton--primario" href="contacto.php"><?= txt('tipos.consulta.boton', 'Consultar', 'Recuadro: botón') ?></a>
                </article>
            </div>
        <?php endif; ?>
    </div>
</section>
<?php fin_parte(); ?>

<?php imprimir_partes(); ?>
<?php require RAIZ_WEB . '/includes/footer.php'; ?>
