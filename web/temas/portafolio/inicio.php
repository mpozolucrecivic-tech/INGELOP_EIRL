<?php
/**
 * Tema «Portafolio» · inicio. Las obras primero: portada con el mosaico de proyectos, obras destacadas con
 * filtro por tipo, servicios en lista, especialidades, método y llamado final.
 * Mismas claves de texto y partes que el inicio base (portada, servicios, osce, metodo, franja, llamado).
 */
$pagina = 'inicio';
$portada = true;
require RAIZ_WEB . '/includes/header.php';
$proyectos = proyectos_realizados();
$conFoto = array_values(array_filter($proyectos, fn ($p) => $p['imagen'] !== ''));
?>

<?php parte('portada'); ?>
<section class="pf-portada"<?= seccion('portada', 'Portada') ?>>
    <div class="contenedor pf-portada__grid">
        <div class="pf-portada__texto" data-revelar>
            <p class="pf-etiqueta"><?= txt('portada.etiqueta', 'Consultoría de obras · Chiclayo, Lambayeque', 'Texto pequeño de arriba') ?></p>
            <h1><?= txt('portada.titulo', 'Ingeniería y arquitectura para obras que *transforman Lambayeque*', 'Título grande') ?></h1>
            <p class="pf-portada__lead"><?= txt('portada.texto', 'Elaboramos estudios de preinversión, expedientes técnicos y proyectos de arquitectura e ingeniería, y supervisamos su ejecución para entidades públicas, empresas y familias del norte del Perú.', 'Texto', true) ?></p>
            <div class="pf-acciones">
                <a class="boton boton--primario" href="proyectos.php"><?= txt('portada.obras', 'Ver todas las obras', 'Botón de las obras') ?> <?= icono('flecha') ?></a>
                <a class="boton boton--contorno" href="contacto.php"><?= txt('portada.boton1', 'Solicitar cotización', 'Botón principal') ?></a>
            </div>
            <ul class="pf-datos">
                <li><strong><?= anios_experiencia() ?>+</strong><span><?= txt('portada.cifra3', 'años de actividad', 'Cifra 3 (texto)') ?></span></li>
                <li><strong><?= count(ESPECIALIDADES_OSCE) ?></strong><span><?= txt('portada.cifra1', 'especialidades inscritas en el OSCE', 'Cifra 1 (texto)') ?></span></li>
                <?php if ($proyectos): ?><li><strong><?= count($proyectos) ?></strong><span><?= txt('portada.obras.texto', 'obras en el portafolio', 'Cifra de obras (texto)') ?></span></li><?php endif; ?>
            </ul>
        </div>

        <div class="pf-collage<?= $conFoto ? '' : ' pf-collage--fotos' ?>" data-revelar style="--retraso:120ms">
            <?php if ($conFoto): ?>
                <?php foreach (array_slice($conFoto, 0, 3) as $p): ?>
                    <a class="pf-collage__pieza" href="proyectos.php<?= $p['id'] > 0 ? '#obra-' . $p['id'] : '' ?>">
                        <img src="<?= e($p['imagen']) ?>" alt="" loading="lazy">
                        <span><?= e($p['titulo']) ?></span>
                    </a>
                <?php endforeach; ?>
            <?php else: ?>
                <?php foreach ([
                    ['portada.foto', 'Foto grande', 'assets/img/fotos/inicio.webp'],
                    ['portada.mosaico2', 'Foto del mosaico 2', 'assets/img/fotos/proyectos.webp'],
                    ['portada.mosaico3', 'Foto del mosaico 3', 'assets/img/fotos/servicio-supervision.webp'],
                ] as [$clave, $nombre, $defecto]): ?>
                    <div class="pf-collage__pieza"><img src="<?= e(foto_web($clave, $defecto)) ?>" alt=""<?= foto_attr($clave, $nombre, $defecto) ?> loading="lazy"></div>
                <?php endforeach; ?>
            <?php endif; ?>
            <a class="pf-collage__total" href="proyectos.php">
                <strong><?= $proyectos ? count($proyectos) : count(tipos_de_obra()) ?></strong>
                <span><?= $proyectos ? 'obras realizadas' : 'tipos de obra' ?></span>
                <?= icono('flecha') ?>
            </a>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('franja'); ?>
<section class="seccion pf-destacadas" id="obras"<?= seccion('franja', 'Obras destacadas') ?>>
    <div class="contenedor">
        <div class="pf-titulo" data-revelar>
            <div>
                <p class="pf-etiqueta"><?= txt('franja.etiqueta', 'Infraestructura para la región', 'Texto pequeño de arriba') ?></p>
                <h2><?= txt('franja.titulo', 'Proyectos de edificaciones, saneamiento, vías, energía y riego en el norte del Perú', 'Título') ?></h2>
            </div>
            <p><?= txt('franja.texto', 'Conoce el tipo de obras en las que trabajamos y los proyectos que hemos desarrollado.', 'Texto', true) ?></p>
        </div>
        <?php if ($proyectos): ?>
            <?php $obrasLista = $proyectos; $obrasLimite = 5; $obrasDestino = 'proyectos.php'; require tema_archivo('partes/obras.php'); ?>
        <?php else: ?>
            <div class="pf-tipos" data-revelar-grupo>
                <?php foreach (tipos_de_obra() as $t): ?>
                    <article class="pf-tipo">
                        <span class="pf-tipo__icono"><?= icono($t['icono']) ?></span>
                        <h3><?= e($t['titulo']) ?></h3>
                        <p><?= e(implode(' · ', $t['ejemplos'])) ?></p>
                    </article>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
        <p class="pf-centro"><a class="boton boton--contorno" href="proyectos.php"><?= txt('franja.boton', 'Ver proyectos', 'Botón') ?> <?= icono('flecha') ?></a></p>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('servicios'); ?>
<section class="seccion seccion--gris"<?= seccion('servicios', 'Servicios') ?>>
    <div class="contenedor pf-servicios">
        <div class="pf-servicios__cabeza" data-revelar>
            <p class="pf-etiqueta"><?= txt('servicios.etiqueta', 'Especialidades y servicios', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('servicios.titulo', 'Acompañamos tu proyecto desde la idea hasta la *obra terminada*', 'Título') ?></h2>
            <p><?= txt('servicios.texto', 'Un solo equipo multidisciplinario para formular estudios de preinversión, expedientes técnicos y supervisión de obra, con la documentación que exigen las entidades públicas y el sector privado.', 'Texto', true) ?></p>
            <a class="enlace" href="servicios.php"><?= txt('servicios.enlace', 'Ver todos los servicios', 'Enlace') ?> <?= icono('flecha') ?></a>
        </div>
        <ol class="pf-servicios__lista" data-servicios="lista" data-revelar-grupo>
            <?php foreach (array_values(array_slice(SERVICIOS, 0, 6)) as $i => $s): ?>
                <li>
                    <span class="pf-servicios__num"><?= str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT) ?></span>
                    <div>
                        <h3><a class="servicio-enlace" href="<?= e(servicio_url($s)) ?>"><?= e($s['titulo']) ?></a></h3>
                        <p><?= e($s['resumen']) ?></p>
                    </div>
                </li>
            <?php endforeach; ?>
        </ol>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('osce'); ?>
<section class="seccion pf-osce"<?= seccion('osce', 'Especialidades OSCE') ?>>
    <div class="contenedor">
        <div class="pf-titulo pf-titulo--centro" data-revelar>
            <div>
                <p class="pf-etiqueta"><?= txt('osce.etiqueta', 'Registro Nacional de Proveedores', 'Texto pequeño de arriba') ?></p>
                <h2><?= txt('osce.titulo', 'Especialidades habilitadas para *contratar con el Estado*', 'Título') ?></h2>
            </div>
            <p><?= txt('osce.texto', 'Estamos inscritos en el RNP del OSCE y aptos para contratar como consultores de obras en cinco especialidades.', 'Texto', true) ?></p>
        </div>
        <ul class="pf-osce__lista" data-revelar-grupo>
            <?php foreach (ESPECIALIDADES_OSCE as $esp): ?>
                <li><?= icono($esp['icono']) ?><span><?= e($esp['nombre']) ?></span><b>Cat. <?= e($esp['categoria']) ?></b></li>
            <?php endforeach; ?>
        </ul>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('metodo'); ?>
<section class="seccion seccion--gris"<?= seccion('metodo', 'Cómo trabajamos') ?>>
    <div class="contenedor">
        <div class="pf-titulo" data-revelar>
            <div>
                <p class="pf-etiqueta"><?= txt('metodo.etiqueta', 'Metodología de trabajo', 'Texto pequeño de arriba') ?></p>
                <h2><?= txt('metodo.titulo', 'Un proceso claro, con entregables revisados en *cada etapa*', 'Título') ?></h2>
            </div>
            <p><?= txt('metodo.texto', 'Control de calidad, rigor técnico y levantamiento ágil de observaciones en cada fase del proyecto.', 'Texto', true) ?></p>
        </div>
        <ol class="pf-pasos" data-revelar-grupo>
            <?php foreach ([
                ['Inicio', 'Diagnóstico', 'Visita de campo, levantamiento de información y definición de alcances con el cliente.'],
                ['Desarrollo', 'Estudios y diseño', 'Topografía, estudios básicos y diseño de arquitectura y especialidades.'],
                ['Costos', 'Metrados y presupuesto', 'Metrados, análisis de costos unitarios, presupuesto, fórmula polinómica y cronograma.'],
                ['Cierre', 'Entrega y seguimiento', 'Levantamiento de observaciones hasta la aprobación y, si se requiere, supervisión de la obra.'],
            ] as $i => [$fase, $tit, $tex]): $n = $i + 1; ?>
                <li>
                    <span class="pf-pasos__fase"><?= txt("metodo.paso$n.fase", $fase, "Paso $n: etapa") ?></span>
                    <h3><?= txt("metodo.paso$n.titulo", $tit, "Paso $n: título") ?></h3>
                    <p><?= txt("metodo.paso$n.texto", $tex, "Paso $n: texto", true) ?></p>
                </li>
            <?php endforeach; ?>
        </ol>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('llamado'); ?>
<section class="pf-llamado"<?= seccion('llamado', 'Llamado final') ?>>
    <div class="contenedor pf-llamado__fila" data-revelar>
        <div>
            <p class="pf-etiqueta"><?= txt('llamado.etiqueta', 'Atención inmediata', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('llamado.titulo', '¿Tienes un proyecto *en mente*?', 'Título') ?></h2>
            <p><?= txt('llamado.texto', 'Cuéntanos qué necesitas y te enviamos una propuesta técnica y económica.', 'Texto', true) ?></p>
        </div>
        <div class="pf-acciones">
            <a class="boton boton--primario" href="contacto.php"><?= txt('llamado.boton', 'Solicitar cotización', 'Botón') ?> <?= icono('flecha') ?></a>
            <?php if (hay_whatsapp()): ?><a class="boton boton--whatsapp" href="<?= e(whatsapp()) ?>" target="_blank" rel="noopener"><?= icono('whatsapp') ?> WhatsApp</a><?php endif; ?>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php imprimir_partes(); ?>
<?php require RAIZ_WEB . '/includes/footer.php'; ?>
