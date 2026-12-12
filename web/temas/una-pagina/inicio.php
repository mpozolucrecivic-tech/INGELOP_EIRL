<?php
/**
 * Tema «Una página» · todo el contenido en el inicio, en secciones con ancla: #inicio, #servicios, #nosotros,
 * #proyectos y #contacto (con el formulario). Usa las claves del inicio base (portada, servicios, osce, metodo,
 * franja, llamado) y agrega dos partes: «nosotros» (textos nuevos con los mismos textos de la página Nosotros
 * como punto de partida) y «formulario».
 */
// El formulario va en esta página: sesión y protección igual que en Contacto (el envío lo sigue recibiendo contacto.php)
require RAIZ_WEB . '/includes/contacto-envio.php';
$pagina = 'inicio';
$portada = true;
unset($titulo, $descripcion);
$conFormulario = true;
require RAIZ_WEB . '/includes/header.php';
$proyectos = proyectos_realizados();
?>

<?php parte('portada'); ?>
<section class="up-portada" id="inicio"<?= seccion('portada', 'Portada') ?>>
    <img class="up-portada__foto" src="<?= e(foto_web('portada.foto', 'assets/img/fotos/inicio.webp')) ?>" alt=""<?= foto_attr('portada.foto', 'Foto de fondo', 'assets/img/fotos/inicio.webp') ?>>
    <div class="contenedor up-portada__contenido" data-revelar>
        <p class="up-etiqueta up-etiqueta--clara"><?= txt('portada.etiqueta', 'Consultoría de obras · Chiclayo, Lambayeque', 'Texto pequeño de arriba') ?></p>
        <h1><?= txt('portada.titulo', 'Ingeniería y arquitectura para obras que *transforman Lambayeque*', 'Título grande') ?></h1>
        <p class="up-portada__lead"><?= txt('portada.texto', 'Elaboramos estudios de preinversión, expedientes técnicos y proyectos de arquitectura e ingeniería, y supervisamos su ejecución para entidades públicas, empresas y familias del norte del Perú.', 'Texto', true) ?></p>
        <div class="up-acciones">
            <a class="boton boton--primario" href="#contacto"><?= txt('portada.boton1', 'Solicitar cotización', 'Botón principal') ?> <?= icono('flecha') ?></a>
            <a class="boton boton--vidrio" href="#servicios"><?= txt('portada.boton2', 'Ver servicios', 'Segundo botón') ?></a>
        </div>
    </div>
    <div class="contenedor">
        <ul class="up-cifras" data-revelar-grupo>
            <li><strong><?= count(ESPECIALIDADES_OSCE) ?></strong><span><?= txt('portada.cifra1', 'especialidades inscritas en el OSCE', 'Cifra 1 (texto)') ?></span></li>
            <li><strong>RNP</strong><span><?= txt('portada.cifra2', 'habilitados para contratar con el Estado', 'Cifra 2 (texto)') ?></span></li>
            <li><strong><?= anios_experiencia() ?>+</strong><span><?= txt('portada.cifra3', 'años de actividad', 'Cifra 3 (texto)') ?></span></li>
        </ul>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('servicios'); ?>
<section class="seccion up-seccion" id="servicios"<?= seccion('servicios', 'Servicios') ?>>
    <div class="contenedor">
        <div class="up-titulo" data-revelar>
            <p class="up-etiqueta"><?= txt('servicios.etiqueta', 'Especialidades y servicios', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('servicios.titulo', 'Acompañamos tu proyecto desde la idea hasta la *obra terminada*', 'Título') ?></h2>
            <p><?= txt('servicios.texto', 'Un solo equipo multidisciplinario para formular estudios de preinversión, expedientes técnicos y supervisión de obra, con la documentación que exigen las entidades públicas y el sector privado.', 'Texto', true) ?></p>
        </div>
        <div class="up-servicios" data-servicios="tarjetas" data-revelar-grupo>
            <?php foreach (array_values(array_slice(SERVICIOS, 0, 6)) as $i => $s): ?>
                <article class="up-servicio">
                    <span class="up-servicio__icono"><?= icono($s['icono']) ?></span>
                    <h3><a class="servicio-enlace" href="<?= e(servicio_url($s)) ?>"><?= e($s['titulo']) ?></a></h3>
                    <p><?= e($s['resumen']) ?></p>
                    <a class="enlace" href="contacto.php?servicio=<?= e($s['slug']) ?>">Solicitar cotización <?= icono('flecha') ?></a>
                </article>
            <?php endforeach; ?>
        </div>
        <p class="up-mas"><a class="enlace" href="servicios.php"><?= txt('servicios.enlace', 'Ver todos los servicios', 'Enlace') ?> <?= icono('flecha') ?></a></p>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('nosotros'); ?>
<section class="seccion seccion--suave up-seccion" id="nosotros"<?= seccion('nosotros', 'Nosotros') ?>>
    <div class="contenedor up-nosotros">
        <figure class="up-nosotros__foto" data-revelar>
            <img src="<?= e(foto_web('nosotros.foto', 'assets/img/fotos/nosotros.webp')) ?>" alt=""<?= foto_attr('nosotros.foto', 'Foto de nosotros', 'assets/img/fotos/nosotros.webp') ?> loading="lazy">
            <figcaption><strong><?= e(EMPRESA['razon_social']) ?></strong><span>RUC <?= e(EMPRESA['ruc']) ?></span></figcaption>
        </figure>
        <div data-revelar style="--retraso:120ms">
            <p class="up-etiqueta"><?= txt('nosotros.etiqueta', 'Sobre nosotros', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('nosotros.titulo', 'Ingeniería y arquitectura hecha en *Chiclayo*', 'Título') ?></h2>
            <p><?= txt('nosotros.texto', 'Somos una empresa lambayecana dedicada a la consultoría de obras: estudiamos, diseñamos y supervisamos proyectos de infraestructura pública y privada con precisión técnica y rigor normativo.', 'Texto', true) ?></p>
            <ul class="up-puntos">
                <li><?= icono('check') ?> <?= txt('nosotros.punto1', 'Equipo multidisciplinario colegiado', 'Punto 1') ?></li>
                <li><?= icono('check') ?> <?= txt('nosotros.punto2', 'Conformidad técnica ante entidades públicas', 'Punto 2') ?></li>
                <li><?= icono('check') ?> <?= txt('nosotros.punto3', 'Registro Nacional de Proveedores (RNP)', 'Punto 3') ?></li>
            </ul>
            <a class="enlace" href="nosotros.php"><?= txt('nosotros.enlace', 'Conoce más de la empresa', 'Enlace') ?> <?= icono('flecha') ?></a>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('osce'); ?>
<section class="seccion up-seccion up-osce"<?= seccion('osce', 'Especialidades OSCE') ?>>
    <div class="contenedor">
        <div class="up-titulo" data-revelar>
            <p class="up-etiqueta up-etiqueta--clara"><?= txt('osce.etiqueta', 'Registro Nacional de Proveedores', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('osce.titulo', 'Especialidades habilitadas para *contratar con el Estado*', 'Título') ?></h2>
            <p><?= txt('osce.texto', 'Estamos inscritos en el RNP del OSCE y aptos para contratar como consultores de obras en cinco especialidades.', 'Texto', true) ?></p>
        </div>
        <ul class="up-osce__lista" data-revelar-grupo>
            <?php foreach (ESPECIALIDADES_OSCE as $esp): ?>
                <li><span class="up-osce__icono"><?= icono($esp['icono']) ?></span><span><?= e($esp['nombre']) ?></span><b>Cat. <?= e($esp['categoria']) ?></b></li>
            <?php endforeach; ?>
        </ul>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('metodo'); ?>
<section class="seccion up-seccion" id="metodo"<?= seccion('metodo', 'Cómo trabajamos') ?>>
    <div class="contenedor">
        <div class="up-titulo" data-revelar>
            <p class="up-etiqueta"><?= txt('metodo.etiqueta', 'Metodología de trabajo', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('metodo.titulo', 'Un proceso claro, con entregables revisados en *cada etapa*', 'Título') ?></h2>
            <p><?= txt('metodo.texto', 'Control de calidad, rigor técnico y levantamiento ágil de observaciones en cada fase del proyecto.', 'Texto', true) ?></p>
        </div>
        <ol class="up-pasos" data-revelar-grupo>
            <?php foreach ([
                ['Inicio', 'Diagnóstico', 'Visita de campo, levantamiento de información y definición de alcances con el cliente.'],
                ['Desarrollo', 'Estudios y diseño', 'Topografía, estudios básicos y diseño de arquitectura y especialidades.'],
                ['Costos', 'Metrados y presupuesto', 'Metrados, análisis de costos unitarios, presupuesto, fórmula polinómica y cronograma.'],
                ['Cierre', 'Entrega y seguimiento', 'Levantamiento de observaciones hasta la aprobación y, si se requiere, supervisión de la obra.'],
            ] as $i => [$fase, $tit, $tex]): $n = $i + 1; ?>
                <li>
                    <span class="up-pasos__num"><?= $n ?></span>
                    <div>
                        <span class="up-pasos__fase"><?= txt("metodo.paso$n.fase", $fase, "Paso $n: etapa") ?></span>
                        <h3><?= txt("metodo.paso$n.titulo", $tit, "Paso $n: título") ?></h3>
                        <p><?= txt("metodo.paso$n.texto", $tex, "Paso $n: texto", true) ?></p>
                    </div>
                </li>
            <?php endforeach; ?>
        </ol>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('franja'); ?>
<section class="seccion seccion--suave up-seccion" id="proyectos"<?= seccion('franja', 'Proyectos') ?>>
    <div class="contenedor">
        <div class="up-titulo up-titulo--fila" data-revelar>
            <div>
                <p class="up-etiqueta"><?= txt('franja.etiqueta', 'Infraestructura para la región', 'Texto pequeño de arriba') ?></p>
                <h2><?= txt('franja.titulo', 'Proyectos de edificaciones, saneamiento, vías, energía y riego en el norte del Perú', 'Título') ?></h2>
                <p><?= txt('franja.texto', 'Conoce el tipo de obras en las que trabajamos y los proyectos que hemos desarrollado.', 'Texto', true) ?></p>
            </div>
            <div class="up-flechas" aria-hidden="true">
                <button type="button" data-deslizar="-1"><?= icono('flecha') ?></button>
                <button type="button" data-deslizar="1"><?= icono('flecha') ?></button>
            </div>
        </div>
        <div class="up-carrusel" tabindex="0" aria-label="<?= $proyectos ? 'Proyectos realizados' : 'Tipos de obra' ?> (desliza para ver más)" data-carrusel>
            <?php if ($proyectos): ?>
                <?php foreach ($proyectos as $p): $meta = implode(' · ', array_filter([$p['ubicacion'], $p['anio']], fn ($v) => $v !== '')); ?>
                    <article class="up-obra">
                        <?php if ($p['imagen'] !== ''): ?><img src="<?= e($p['imagen']) ?>" alt="" loading="lazy"><?php else: ?><span class="up-obra__vacia" aria-hidden="true"><?= icono('edificio') ?></span><?php endif; ?>
                        <div>
                            <?php if ($p['servicio'] !== ''): ?><p class="up-obra__servicio"><?= e($p['servicio']) ?></p><?php endif; ?>
                            <h3><?= e($p['titulo']) ?></h3>
                            <?php if ($meta !== ''): ?><p><?= e($meta) ?></p><?php endif; ?>
                        </div>
                    </article>
                <?php endforeach; ?>
            <?php else: ?>
                <?php foreach (tipos_de_obra() as $t): ?>
                    <article class="up-obra up-obra--tipo">
                        <span class="up-obra__vacia" aria-hidden="true"><?= icono($t['icono']) ?></span>
                        <div>
                            <h3><?= e($t['titulo']) ?></h3>
                            <p><?= e(implode(' · ', $t['ejemplos'])) ?></p>
                        </div>
                    </article>
                <?php endforeach; ?>
            <?php endif; ?>
        </div>
        <p class="up-mas"><a class="enlace" href="proyectos.php"><?= txt('franja.boton', 'Ver proyectos', 'Botón') ?> <?= icono('flecha') ?></a></p>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('llamado'); ?>
<section class="up-llamado up-seccion" id="contacto"<?= seccion('llamado', 'Contacto') ?>>
    <div class="contenedor up-titulo up-titulo--centro" data-revelar>
        <p class="up-etiqueta up-etiqueta--clara"><?= txt('llamado.etiqueta', 'Atención inmediata', 'Texto pequeño de arriba') ?></p>
        <h2><?= txt('llamado.titulo', '¿Tienes un proyecto *en mente*?', 'Título') ?></h2>
        <p><?= txt('llamado.texto', 'Cuéntanos qué necesitas y te enviamos una propuesta técnica y económica.', 'Texto', true) ?></p>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('formulario'); ?>
<div class="up-formulario"><?php require RAIZ_WEB . '/includes/contacto-form.php'; ?></div>
<?php fin_parte(); ?>

<?php imprimir_partes(); ?>
<?php require RAIZ_WEB . '/includes/footer.php'; ?>
