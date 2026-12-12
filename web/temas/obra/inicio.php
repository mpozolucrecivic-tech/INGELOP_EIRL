<?php
/**
 * Tema «Obra» · inicio. Mismas partes (parte()) y mismas claves de texto (txt/foto_web) que el tema base,
 * para que lo editado en la intranet se vea igual en cualquier tema. Claves nuevas: portada.m2, portada.m2.texto.
 */
$pagina = 'inicio';
$portada = true;
require RAIZ_WEB . '/includes/header.php';
$proyectos = proyectos_realizados();
?>

<?php parte('portada'); ?>
<section class="ob-portada"<?= seccion('portada', 'Portada') ?>>
    <div class="ob-portada__foto" style="background-image: url('<?= e(foto_web('portada.foto', 'assets/img/fotos/inicio.webp')) ?>')"<?= foto_attr('portada.foto', 'Foto de fondo', 'assets/img/fotos/inicio.webp') ?> aria-hidden="true"></div>
    <div class="contenedor ob-portada__contenido" data-revelar>
        <p class="ob-etiqueta"><?= txt('portada.etiqueta', 'Consultoría de obras · Chiclayo, Lambayeque', 'Texto pequeño de arriba') ?></p>
        <h1><?= txt('portada.titulo', 'Ingeniería y arquitectura para obras que *transforman Lambayeque*', 'Título grande') ?></h1>
        <p class="ob-portada__texto"><?= txt('portada.texto', 'Elaboramos estudios de preinversión, expedientes técnicos y proyectos de arquitectura e ingeniería, y supervisamos su ejecución para entidades públicas, empresas y familias del norte del Perú.', 'Texto', true) ?></p>
        <div class="ob-portada__acciones">
            <a class="boton boton--primario" href="contacto.php"><?= txt('portada.boton1', 'Solicitar cotización', 'Botón principal') ?> <?= icono('flecha') ?></a>
            <a class="boton boton--vidrio" href="servicios.php"><?= txt('portada.boton2', 'Ver servicios', 'Segundo botón') ?></a>
        </div>
    </div>
    <div class="contenedor">
        <ul class="ob-cifras" data-revelar-grupo>
            <li>
                <strong><span data-contar="<?= anios_experiencia() ?>"><?= anios_experiencia() ?></span><span class="ob-cifras__unidad">+</span></strong>
                <span><?= txt('portada.cifra3', 'años de actividad', 'Cifra 3 (texto)') ?></span>
            </li>
            <li>
                <strong><span data-contar="17">17</span><span class="ob-cifras__unidad">+</span></strong>
                <span><?= txt('portada.cifra4', 'expedientes y estudios', 'Cifra 4 (texto)') ?></span>
            </li>
            <li>
                <strong><?= txt('portada.m2', '12 000', 'Cifra de m² (número)') ?></strong>
                <span><?= txt('portada.m2.texto', 'm² construidos', 'Cifra de m² (texto)') ?></span>
            </li>
        </ul>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('servicios'); ?>
<section class="seccion ob-servicios"<?= seccion('servicios', 'Servicios') ?>>
    <div class="contenedor ob-servicios__grid">
        <div class="ob-titulo" data-revelar>
            <p class="ob-etiqueta ob-etiqueta--oscura"><?= txt('servicios.etiqueta', 'Especialidades y servicios', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('servicios.titulo', 'Acompañamos tu proyecto desde la idea hasta la *obra terminada*', 'Título') ?></h2>
            <p><?= txt('servicios.texto', 'Un solo equipo multidisciplinario para formular estudios de preinversión, expedientes técnicos y supervisión de obra, con la documentación que exigen las entidades públicas y el sector privado.', 'Texto', true) ?></p>
            <a class="enlace" href="servicios.php"><?= txt('servicios.enlace', 'Ver todos los servicios', 'Enlace') ?> <?= icono('flecha') ?></a>
        </div>
        <ol class="ob-lista" data-revelar-grupo>
            <?php foreach (array_slice(SERVICIOS, 0, 6) as $i => $s): ?>
                <li class="ob-lista__item">
                    <span class="ob-lista__num"><?= str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT) ?></span>
                    <div class="ob-lista__cuerpo">
                        <h3><a class="servicio-enlace" href="<?= e(servicio_url($s)) ?>"><?= e($s['titulo']) ?></a></h3>
                        <p><?= e($s['resumen']) ?></p>
                    </div>
                    <a class="ob-lista__ir" href="<?= e(servicio_url($s)) ?>" aria-label="Más información: <?= e($s['titulo']) ?>"><?= icono('flecha') ?></a>
                </li>
            <?php endforeach; ?>
        </ol>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('osce'); ?>
<section class="seccion ob-osce"<?= seccion('osce', 'Especialidades OSCE') ?>>
    <div class="contenedor">
        <div class="ob-titulo ob-titulo--centro" data-revelar>
            <p class="ob-etiqueta"><?= txt('osce.etiqueta', 'Registro Nacional de Proveedores', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('osce.titulo', 'Especialidades habilitadas para *contratar con el Estado*', 'Título') ?></h2>
            <p><?= txt('osce.texto', 'Estamos inscritos en el RNP del OSCE y aptos para contratar como consultores de obras en cinco especialidades.', 'Texto', true) ?></p>
        </div>
        <ul class="ob-osce__lista" data-revelar-grupo>
            <?php foreach (ESPECIALIDADES_OSCE as $esp): ?>
                <li>
                    <span class="ob-osce__icono"><?= icono($esp['icono']) ?></span>
                    <span class="ob-osce__nombre"><?= e($esp['nombre']) ?></span>
                    <span class="ob-osce__cat" title="Categoría RNP">Cat. <?= e($esp['categoria']) ?></span>
                </li>
            <?php endforeach; ?>
        </ul>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('metodo'); ?>
<section class="seccion ob-metodo"<?= seccion('metodo', 'Cómo trabajamos') ?>>
    <div class="contenedor">
        <div class="ob-titulo ob-titulo--centro" data-revelar>
            <p class="ob-etiqueta ob-etiqueta--oscura"><?= txt('metodo.etiqueta', 'Metodología de trabajo', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('metodo.titulo', 'Un proceso claro, con entregables revisados en *cada etapa*', 'Título') ?></h2>
            <p><?= txt('metodo.texto', 'Control de calidad, rigor técnico y levantamiento ágil de observaciones en cada fase del proyecto.', 'Texto', true) ?></p>
        </div>
        <ol class="ob-pasos" data-revelar-grupo>
            <li>
                <span class="ob-pasos__num">1</span>
                <span class="ob-pasos__fase"><?= txt('metodo.paso1.fase', 'Inicio', 'Paso 1: etapa') ?></span>
                <h3><?= txt('metodo.paso1.titulo', 'Diagnóstico', 'Paso 1: título') ?></h3>
                <p><?= txt('metodo.paso1.texto', 'Visita de campo, levantamiento de información y definición de alcances con el cliente.', 'Paso 1: texto', true) ?></p>
            </li>
            <li>
                <span class="ob-pasos__num">2</span>
                <span class="ob-pasos__fase"><?= txt('metodo.paso2.fase', 'Desarrollo', 'Paso 2: etapa') ?></span>
                <h3><?= txt('metodo.paso2.titulo', 'Estudios y diseño', 'Paso 2: título') ?></h3>
                <p><?= txt('metodo.paso2.texto', 'Topografía, estudios básicos y diseño de arquitectura y especialidades.', 'Paso 2: texto', true) ?></p>
            </li>
            <li>
                <span class="ob-pasos__num">3</span>
                <span class="ob-pasos__fase"><?= txt('metodo.paso3.fase', 'Costos', 'Paso 3: etapa') ?></span>
                <h3><?= txt('metodo.paso3.titulo', 'Metrados y presupuesto', 'Paso 3: título') ?></h3>
                <p><?= txt('metodo.paso3.texto', 'Metrados, análisis de costos unitarios, presupuesto, fórmula polinómica y cronograma.', 'Paso 3: texto', true) ?></p>
            </li>
            <li>
                <span class="ob-pasos__num">4</span>
                <span class="ob-pasos__fase"><?= txt('metodo.paso4.fase', 'Cierre', 'Paso 4: etapa') ?></span>
                <h3><?= txt('metodo.paso4.titulo', 'Entrega y seguimiento', 'Paso 4: título') ?></h3>
                <p><?= txt('metodo.paso4.texto', 'Levantamiento de observaciones hasta la aprobación y, si se requiere, supervisión de la obra.', 'Paso 4: texto', true) ?></p>
            </li>
        </ol>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('franja'); ?>
<section class="seccion ob-proyectos"<?= seccion('franja', 'Proyectos') ?>>
    <div class="ob-proyectos__foto" style="background-image: url('<?= e(foto_web('franja.foto', 'assets/img/fotos/proyectos.webp')) ?>')"<?= foto_attr('franja.foto', 'Foto de fondo', 'assets/img/fotos/proyectos.webp') ?> aria-hidden="true"></div>
    <div class="contenedor">
        <div class="ob-proyectos__cabecera" data-revelar>
            <div class="ob-titulo">
                <p class="ob-etiqueta"><?= txt('franja.etiqueta', 'Infraestructura para la región', 'Texto pequeño de arriba') ?></p>
                <h2><?= txt('franja.titulo', 'Proyectos de edificaciones, saneamiento, vías, energía y riego en el norte del Perú', 'Título') ?></h2>
                <p><?= txt('franja.texto', 'Conoce el tipo de obras en las que trabajamos y los proyectos que hemos desarrollado.', 'Texto', true) ?></p>
            </div>
            <a class="boton boton--vidrio" href="proyectos.php"><?= txt('franja.boton', 'Ver proyectos', 'Botón') ?> <?= icono('flecha') ?></a>
        </div>
        <?php require tema_archivo('partes/carrusel.php'); ?>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('llamado'); ?>
<section class="ob-llamado"<?= seccion('llamado', 'Llamado final') ?>>
    <div class="contenedor ob-llamado__fila" data-revelar>
        <div>
            <p class="ob-etiqueta ob-etiqueta--oscura"><?= txt('llamado.etiqueta', 'Atención inmediata', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('llamado.titulo', '¿Tienes un proyecto *en mente*?', 'Título') ?></h2>
            <p><?= txt('llamado.texto', 'Cuéntanos qué necesitas y te enviamos una propuesta técnica y económica.', 'Texto', true) ?></p>
        </div>
        <div class="ob-llamado__acciones">
            <a class="boton ob-boton-oscuro" href="contacto.php"><?= txt('llamado.boton', 'Solicitar cotización', 'Botón') ?> <?= icono('flecha') ?></a>
            <?php if (hay_whatsapp()): ?><a class="boton boton--whatsapp" href="<?= e(whatsapp()) ?>" target="_blank" rel="noopener"><?= icono('whatsapp') ?> WhatsApp</a><?php endif; ?>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php imprimir_partes(); ?>
<?php require RAIZ_WEB . '/includes/footer.php'; ?>
