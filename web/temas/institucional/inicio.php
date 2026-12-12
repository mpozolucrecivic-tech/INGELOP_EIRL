<?php
/**
 * Tema «Institucional» · inicio sobrio para el sector público: portada con la ficha de la empresa,
 * especialidades RNP en tabla, experiencia en obras públicas, servicios, método, descargas y llamado.
 * Mismas claves y partes que el inicio base; agrega «descargas» (solo si hay archivos en descargas/) y
 * textos nuevos para la experiencia. Las cifras de experiencia son textos de EJEMPLO para completar.
 */
$pagina = 'inicio';
$portada = true;
require RAIZ_WEB . '/includes/header.php';
$proyectos = proyectos_realizados();
$descargas = descargas_web();
?>

<?php parte('portada'); ?>
<section class="in-portada"<?= seccion('portada', 'Portada') ?>>
    <div class="contenedor in-portada__grid">
        <div data-revelar>
            <p class="in-etiqueta"><?= txt('portada.etiqueta', 'Consultoría de obras · Chiclayo, Lambayeque', 'Texto pequeño de arriba') ?></p>
            <h1><?= txt('portada.titulo', 'Ingeniería y arquitectura para obras que *transforman Lambayeque*', 'Título grande') ?></h1>
            <p class="in-portada__lead"><?= txt('portada.texto', 'Elaboramos estudios de preinversión, expedientes técnicos y proyectos de arquitectura e ingeniería, y supervisamos su ejecución para entidades públicas, empresas y familias del norte del Perú.', 'Texto', true) ?></p>
            <div class="in-acciones">
                <a class="boton boton--primario" href="contacto.php"><?= txt('portada.boton1', 'Solicitar cotización', 'Botón principal') ?> <?= icono('flecha') ?></a>
                <a class="boton boton--contorno" href="servicios.php"><?= txt('portada.boton2', 'Ver servicios', 'Segundo botón') ?></a>
            </div>
        </div>
        <aside class="in-ficha" data-revelar style="--retraso:120ms">
            <div class="in-ficha__foto" style="background-image: url('<?= e(foto_web('portada.foto', 'assets/img/fotos/inicio.webp')) ?>')"<?= foto_attr('portada.foto', 'Foto de la ficha', 'assets/img/fotos/inicio.webp') ?> aria-hidden="true"></div>
            <h2 class="in-ficha__titulo"><?= icono('escudo') ?> <?= txt('portada.ficha', 'Datos de la empresa', 'Título de la ficha') ?></h2>
            <dl>
                <div><dt>Razón social</dt><dd><?= e(EMPRESA['razon_social']) ?></dd></div>
                <div><dt>RUC</dt><dd><?= e(EMPRESA['ruc']) ?></dd></div>
                <div><dt>Registro Nacional de Proveedores</dt><dd><?= txt('portada.cifra2', 'habilitados para contratar con el Estado', 'Cifra 2 (texto)') ?></dd></div>
                <div><dt>Especialidades RNP</dt><dd><?= count(ESPECIALIDADES_OSCE) ?> <?= txt('portada.cifra1', 'especialidades inscritas en el OSCE', 'Cifra 1 (texto)') ?></dd></div>
                <div><dt>Inicio de actividades</dt><dd><?= e(EMPRESA['inicio']) ?> · <?= anios_experiencia() ?>+ <?= txt('portada.cifra3', 'años de actividad', 'Cifra 3 (texto)') ?></dd></div>
            </dl>
        </aside>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('osce'); ?>
<section class="seccion in-seccion"<?= seccion('osce', 'Especialidades OSCE') ?>>
    <div class="contenedor">
        <div class="in-titulo" data-revelar>
            <p class="in-etiqueta"><?= txt('osce.etiqueta', 'Registro Nacional de Proveedores', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('osce.titulo', 'Especialidades habilitadas para *contratar con el Estado*', 'Título') ?></h2>
            <p><?= txt('osce.texto', 'Estamos inscritos en el RNP del OSCE y aptos para contratar como consultores de obras en cinco especialidades.', 'Texto', true) ?></p>
        </div>
        <div class="in-tabla" data-revelar>
            <table>
                <thead><tr><th>Especialidad</th><th>Qué incluye</th><th>Categoría</th></tr></thead>
                <tbody>
                <?php foreach (ESPECIALIDADES_OSCE as $esp): ?>
                    <tr><td><span class="in-tabla__icono"><?= icono($esp['icono']) ?></span><strong><?= e($esp['nombre']) ?></strong></td><td><?= e($esp['texto']) ?></td><td><span class="in-categoria">Cat. <?= e($esp['categoria']) ?></span></td></tr>
                <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('franja'); ?>
<section class="seccion in-seccion in-experiencia"<?= seccion('franja', 'Experiencia en obras públicas') ?>>
    <div class="contenedor">
        <div class="in-titulo" data-revelar>
            <p class="in-etiqueta"><?= txt('franja.etiqueta', 'Infraestructura para la región', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('experiencia.titulo', 'Experiencia en *obras públicas*', 'Título de la experiencia') ?></h2>
            <p><?= txt('franja.texto', 'Conoce el tipo de obras en las que trabajamos y los proyectos que hemos desarrollado.', 'Texto', true) ?></p>
        </div>
        <ul class="in-cifras" data-revelar-grupo>
            <li><strong><?= txt('experiencia.cifra1', '[Escribe aquí el número de obras]', 'Cifra 1: número (EJEMPLO, reemplázalo)') ?></strong><span><?= txt('experiencia.cifra1.texto', 'obras y estudios para el Estado', 'Cifra 1: texto') ?></span></li>
            <li><strong><?= txt('experiencia.cifra2', '[Escribe aquí el número de entidades]', 'Cifra 2: número (EJEMPLO, reemplázalo)') ?></strong><span><?= txt('experiencia.cifra2.texto', 'entidades públicas atendidas', 'Cifra 2: texto') ?></span></li>
            <li><strong><?= anios_experiencia() ?>+</strong><span><?= txt('portada.cifra3', 'años de actividad', 'Cifra 3 (texto)') ?></span></li>
        </ul>
        <?php if ($proyectos): ?>
            <div class="in-tabla" data-revelar>
                <table>
                    <thead><tr><th>Obra o estudio</th><th>Entidad / cliente</th><th>Ubicación</th><th>Año</th><th>Servicio</th></tr></thead>
                    <tbody>
                    <?php foreach ($proyectos as $p): ?>
                        <tr>
                            <td><strong><?= e($p['titulo']) ?></strong></td>
                            <td data-titulo="Entidad"><?= e($p['cliente'] ?: '—') ?></td>
                            <td data-titulo="Ubicación"><?= e($p['ubicacion'] ?: '—') ?></td>
                            <td data-titulo="Año"><?= e($p['anio'] ?: '—') ?></td>
                            <td data-titulo="Servicio"><?= e($p['servicio'] ?: '—') ?></td>
                        </tr>
                    <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        <?php else: ?>
            <div class="in-tipos" data-revelar-grupo>
                <?php foreach (tipos_de_obra() as $t): ?>
                    <article><span class="in-tabla__icono"><?= icono($t['icono']) ?></span><div><h3><?= e($t['titulo']) ?></h3><p><?= e(implode(' · ', $t['ejemplos'])) ?></p></div></article>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
        <p class="in-mas"><a class="enlace" href="proyectos.php"><?= txt('franja.boton', 'Ver proyectos', 'Botón') ?> <?= icono('flecha') ?></a></p>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('servicios'); ?>
<section class="seccion in-seccion in-gris"<?= seccion('servicios', 'Servicios') ?>>
    <div class="contenedor">
        <div class="in-titulo" data-revelar>
            <p class="in-etiqueta"><?= txt('servicios.etiqueta', 'Especialidades y servicios', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('servicios.titulo', 'Acompañamos tu proyecto desde la idea hasta la *obra terminada*', 'Título') ?></h2>
            <p><?= txt('servicios.texto', 'Un solo equipo multidisciplinario para formular estudios de preinversión, expedientes técnicos y supervisión de obra, con la documentación que exigen las entidades públicas y el sector privado.', 'Texto', true) ?></p>
        </div>
        <div class="in-servicios" data-servicios="tarjetas" data-revelar-grupo>
            <?php foreach (array_slice(SERVICIOS, 0, 6) as $s): ?>
                <article>
                    <span class="in-tabla__icono"><?= icono($s['icono']) ?></span>
                    <h3><a class="servicio-enlace" href="<?= e(servicio_url($s)) ?>"><?= e($s['titulo']) ?></a></h3>
                    <p><?= e($s['resumen']) ?></p>
                    <a class="enlace" href="<?= e(servicio_url($s)) ?>">Más información <?= icono('flecha') ?></a>
                </article>
            <?php endforeach; ?>
        </div>
        <p class="in-mas"><a class="enlace" href="servicios.php"><?= txt('servicios.enlace', 'Ver todos los servicios', 'Enlace') ?> <?= icono('flecha') ?></a></p>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('metodo'); ?>
<section class="seccion in-seccion"<?= seccion('metodo', 'Cómo trabajamos') ?>>
    <div class="contenedor">
        <div class="in-titulo" data-revelar>
            <p class="in-etiqueta"><?= txt('metodo.etiqueta', 'Metodología de trabajo', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('metodo.titulo', 'Un proceso claro, con entregables revisados en *cada etapa*', 'Título') ?></h2>
            <p><?= txt('metodo.texto', 'Control de calidad, rigor técnico y levantamiento ágil de observaciones en cada fase del proyecto.', 'Texto', true) ?></p>
        </div>
        <ol class="in-pasos" data-revelar-grupo>
            <?php foreach ([
                ['Inicio', 'Diagnóstico', 'Visita de campo, levantamiento de información y definición de alcances con el cliente.'],
                ['Desarrollo', 'Estudios y diseño', 'Topografía, estudios básicos y diseño de arquitectura y especialidades.'],
                ['Costos', 'Metrados y presupuesto', 'Metrados, análisis de costos unitarios, presupuesto, fórmula polinómica y cronograma.'],
                ['Cierre', 'Entrega y seguimiento', 'Levantamiento de observaciones hasta la aprobación y, si se requiere, supervisión de la obra.'],
            ] as $i => [$fase, $tit, $tex]): $n = $i + 1; ?>
                <li>
                    <span class="in-pasos__fase"><?= $n ?>. <?= txt("metodo.paso$n.fase", $fase, "Paso $n: etapa") ?></span>
                    <h3><?= txt("metodo.paso$n.titulo", $tit, "Paso $n: título") ?></h3>
                    <p><?= txt("metodo.paso$n.texto", $tex, "Paso $n: texto", true) ?></p>
                </li>
            <?php endforeach; ?>
        </ol>
    </div>
</section>
<?php fin_parte(); ?>

<?php if ($descargas || cms_en_editor()): ?>
<?php parte('descargas'); ?>
<section class="seccion in-seccion in-gris" id="descargas"<?= seccion('descargas', 'Descargas') ?>>
    <div class="contenedor">
        <div class="in-titulo" data-revelar>
            <p class="in-etiqueta"><?= txt('descargas.etiqueta', 'Documentos', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('descargas.titulo', 'Descargas', 'Título') ?></h2>
            <p><?= txt('descargas.texto', 'Brochure de la empresa, certificados y constancias para los procesos de contratación.', 'Texto', true) ?></p>
        </div>
        <?php if ($descargas): ?>
            <ul class="in-descargas" data-revelar-grupo>
                <?php foreach ($descargas as $d): ?>
                    <li><a href="<?= e($d['url']) ?>" download><span class="in-descargas__formato"><?= e($d['formato']) ?></span><span><strong><?= e($d['titulo']) ?></strong><small><?= e($d['peso']) ?></small></span><?= icono('flecha') ?></a></li>
                <?php endforeach; ?>
            </ul>
        <?php else: ?>
            <p class="alerta">Esta zona solo se ve en el editor: en la web aparece cuando subas archivos (PDF, Word, Excel…) a la carpeta <strong>descargas/</strong> del hosting. El nombre del archivo se usa como título.</p>
        <?php endif; ?>
    </div>
</section>
<?php fin_parte(); ?>
<?php endif; ?>

<?php parte('llamado'); ?>
<section class="in-llamado"<?= seccion('llamado', 'Llamado final') ?>>
    <div class="contenedor in-llamado__fila" data-revelar>
        <div>
            <p class="in-etiqueta in-etiqueta--clara"><?= txt('llamado.etiqueta', 'Atención inmediata', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('llamado.titulo', '¿Tienes un proyecto *en mente*?', 'Título') ?></h2>
            <p><?= txt('llamado.texto', 'Cuéntanos qué necesitas y te enviamos una propuesta técnica y económica.', 'Texto', true) ?></p>
        </div>
        <a class="boton boton--primario" href="contacto.php"><?= txt('llamado.boton', 'Solicitar cotización', 'Botón') ?> <?= icono('flecha') ?></a>
    </div>
</section>
<?php fin_parte(); ?>

<?php imprimir_partes(); ?>
<?php require RAIZ_WEB . '/includes/footer.php'; ?>
