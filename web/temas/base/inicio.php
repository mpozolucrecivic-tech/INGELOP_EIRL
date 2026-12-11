<?php
/** Tema base · página «inicio». La carga index.php (raíz de la web). */
$pagina = 'inicio';
$portada = true;
require RAIZ_WEB . '/includes/header.php';
?>

<?php parte('portada'); ?>
<section class="portada portada--inicio"<?= seccion('portada', 'Portada') ?>>
    <div class="portada__foto" style="background-image: url('<?= e(foto_web('portada.foto', 'assets/img/fotos/inicio.webp')) ?>')"<?= foto_attr('portada.foto', 'Foto de fondo', 'assets/img/fotos/inicio.webp') ?> aria-hidden="true"></div>
    <div class="contenedor">
        <div class="portada__contenido" data-revelar>
            <p class="etiqueta"><?= txt('portada.etiqueta', 'Consultoría de obras · Chiclayo, Lambayeque', 'Texto pequeño de arriba') ?></p>
            <h1><?= txt('portada.titulo', 'Ingeniería y arquitectura para obras que *transforman Lambayeque*', 'Título grande') ?></h1>
            <p class="portada__lead"><?= txt('portada.texto', 'Elaboramos estudios de preinversión, expedientes técnicos y proyectos de arquitectura e ingeniería, y supervisamos su ejecución para entidades públicas, empresas y familias del norte del Perú.', 'Texto', true) ?></p>
            <div class="portada__acciones">
                <a class="boton boton--primario" href="contacto.php"><?= txt('portada.boton1', 'Solicitar cotización', 'Botón principal') ?> <?= icono('flecha') ?></a>
                <a class="boton boton--vidrio" href="servicios.php"><?= txt('portada.boton2', 'Ver servicios', 'Segundo botón') ?></a>
            </div>
        </div>
        <ul class="metricas" data-revelar-grupo>
            <li class="metrica">
                <span class="metrica__icono"><?= icono('escudo') ?></span>
                <div><strong data-contar="<?= count(ESPECIALIDADES_OSCE) ?>"><?= count(ESPECIALIDADES_OSCE) ?></strong><span><?= txt('portada.cifra1', 'especialidades inscritas en el OSCE', 'Cifra 1 (texto)') ?></span></div>
            </li>
            <li class="metrica">
                <span class="metrica__icono"><?= icono('check') ?></span>
                <div><strong>RNP</strong><span><?= txt('portada.cifra2', 'habilitados para contratar con el Estado', 'Cifra 2 (texto)') ?></span></div>
            </li>
            <li class="metrica">
                <span class="metrica__icono"><?= icono('reloj') ?></span>
                <div><strong><span data-contar="<?= anios_experiencia() ?>"><?= anios_experiencia() ?></span><span class="unidad">+</span></strong><span><?= txt('portada.cifra3', 'años de actividad', 'Cifra 3 (texto)') ?></span></div>
            </li>
            <li class="metrica">
                <span class="metrica__icono"><?= icono('casco') ?></span>
                <div><strong><span data-contar="17">17</span><span class="unidad">+</span></strong><span><?= txt('portada.cifra4', 'expedientes y estudios', 'Cifra 4 (texto)') ?></span></div>
            </li>
        </ul>
    </div>
    <span class="portada__bajar" aria-hidden="true"></span>
</section>
<?php fin_parte(); ?>

<?php parte('servicios'); ?>
<section class="seccion"<?= seccion('servicios', 'Servicios') ?>>
    <div class="contenedor">
        <div class="seccion__dividida" data-revelar>
            <div class="seccion__cabecera">
                <p class="etiqueta"><?= txt('servicios.etiqueta', 'Especialidades y servicios', 'Texto pequeño de arriba') ?></p>
                <h2><?= txt('servicios.titulo', 'Acompañamos tu proyecto desde la idea hasta la *obra terminada*', 'Título') ?></h2>
            </div>
            <p>
                <?= txt('servicios.texto', 'Un solo equipo multidisciplinario para formular estudios de preinversión, expedientes técnicos y supervisión de obra, con la documentación que exigen las entidades públicas y el sector privado.', 'Texto', true) ?>
                <br><a class="enlace" href="servicios.php" style="margin-top:10px"><?= txt('servicios.enlace', 'Ver todos los servicios', 'Enlace') ?> <?= icono('flecha') ?></a>
            </p>
        </div>
        <div class="tarjetas tarjetas--3" data-servicios="tarjetas" data-revelar-grupo>
            <?php foreach (array_slice(SERVICIOS, 0, 6) as $i => $s): $foto = foto_servicio($s); ?>
                <article class="tarjeta tarjeta-foto">
                    <?php if ($foto !== ''): ?>
                        <div class="tarjeta-foto__imagen">
                            <img src="<?= e($foto) ?>" alt="" loading="lazy">
                            <span class="tarjeta-foto__num"><?= str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT) ?></span>
                        </div>
                    <?php endif; ?>
                    <div class="tarjeta-foto__cuerpo">
                        <?php if ($foto !== ''): ?><span class="tarjeta-foto__icono"><?= icono($s['icono']) ?></span><?php else: ?><span class="tarjeta__icono"><?= icono($s['icono']) ?></span><?php endif; ?>
                        <h3><a class="servicio-enlace" href="<?= e(servicio_url($s)) ?>"><?= e($s['titulo']) ?></a></h3>
                        <p><?= e($s['resumen']) ?></p>
                        <a class="enlace" href="<?= e(servicio_url($s)) ?>" style="margin-top:auto">Más información <?= icono('flecha') ?></a>
                    </div>
                </article>
            <?php endforeach; ?>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('osce'); ?>
<section class="seccion seccion--oscura"<?= seccion('osce', 'Especialidades OSCE') ?>>
    <div class="contenedor">
        <div class="seccion__cabecera seccion__cabecera--claro seccion__cabecera--centro" data-revelar>
            <p class="etiqueta"><?= txt('osce.etiqueta', 'Registro Nacional de Proveedores', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('osce.titulo', 'Especialidades habilitadas para *contratar con el Estado*', 'Título') ?></h2>
            <p><?= txt('osce.texto', 'Estamos inscritos en el RNP del OSCE y aptos para contratar como consultores de obras en cinco especialidades.', 'Texto', true) ?></p>
        </div>
        <div class="especialidades" data-revelar-grupo>
            <?php foreach (ESPECIALIDADES_OSCE as $esp): ?>
                <article class="especialidad">
                    <span class="especialidad__icono"><?= icono($esp['icono']) ?></span>
                    <div>
                        <h3><?= e($esp['nombre']) ?></h3>
                        <p><?= e($esp['texto']) ?></p>
                    </div>
                    <span class="especialidad__categoria" title="Categoría RNP">Cat. <?= e($esp['categoria']) ?></span>
                </article>
            <?php endforeach; ?>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('metodo'); ?>
<section class="seccion seccion--suave"<?= seccion('metodo', 'Cómo trabajamos') ?>>
    <div class="contenedor">
        <div class="seccion__cabecera seccion__cabecera--centro" data-revelar>
            <p class="etiqueta"><?= txt('metodo.etiqueta', 'Metodología de trabajo', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('metodo.titulo', 'Un proceso claro, con entregables revisados en *cada etapa*', 'Título') ?></h2>
            <p><?= txt('metodo.texto', 'Control de calidad, rigor técnico y levantamiento ágil de observaciones en cada fase del proyecto.', 'Texto', true) ?></p>
        </div>
        <ol class="pasos" data-revelar-grupo>
            <li class="paso">
                <span class="paso__fase"><?= txt('metodo.paso1.fase', 'Inicio', 'Paso 1: etapa') ?></span>
                <span class="paso__num">01</span>
                <h3><?= txt('metodo.paso1.titulo', 'Diagnóstico', 'Paso 1: título') ?></h3>
                <p><?= txt('metodo.paso1.texto', 'Visita de campo, levantamiento de información y definición de alcances con el cliente.', 'Paso 1: texto', true) ?></p>
            </li>
            <li class="paso">
                <span class="paso__fase"><?= txt('metodo.paso2.fase', 'Desarrollo', 'Paso 2: etapa') ?></span>
                <span class="paso__num">02</span>
                <h3><?= txt('metodo.paso2.titulo', 'Estudios y diseño', 'Paso 2: título') ?></h3>
                <p><?= txt('metodo.paso2.texto', 'Topografía, estudios básicos y diseño de arquitectura y especialidades.', 'Paso 2: texto', true) ?></p>
            </li>
            <li class="paso">
                <span class="paso__fase"><?= txt('metodo.paso3.fase', 'Costos', 'Paso 3: etapa') ?></span>
                <span class="paso__num">03</span>
                <h3><?= txt('metodo.paso3.titulo', 'Metrados y presupuesto', 'Paso 3: título') ?></h3>
                <p><?= txt('metodo.paso3.texto', 'Metrados, análisis de costos unitarios, presupuesto, fórmula polinómica y cronograma.', 'Paso 3: texto', true) ?></p>
            </li>
            <li class="paso">
                <span class="paso__fase"><?= txt('metodo.paso4.fase', 'Cierre', 'Paso 4: etapa') ?></span>
                <span class="paso__num">04</span>
                <h3><?= txt('metodo.paso4.titulo', 'Entrega y seguimiento', 'Paso 4: título') ?></h3>
                <p><?= txt('metodo.paso4.texto', 'Levantamiento de observaciones hasta la aprobación y, si se requiere, supervisión de la obra.', 'Paso 4: texto', true) ?></p>
            </li>
        </ol>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('franja'); ?>
<section class="franja"<?= seccion('franja', 'Franja con foto') ?>>
    <div class="franja__foto" style="background-image: url('<?= e(foto_web('franja.foto', 'assets/img/fotos/proyectos.webp')) ?>')"<?= foto_attr('franja.foto', 'Foto de fondo', 'assets/img/fotos/proyectos.webp') ?> aria-hidden="true"></div>
    <div class="contenedor" data-revelar>
        <p class="etiqueta"><?= txt('franja.etiqueta', 'Infraestructura para la región', 'Texto pequeño de arriba') ?></p>
        <h2><?= txt('franja.titulo', 'Proyectos de edificaciones, saneamiento, vías, energía y riego en el norte del Perú', 'Título') ?></h2>
        <p><?= txt('franja.texto', 'Conoce el tipo de obras en las que trabajamos y los proyectos que hemos desarrollado.', 'Texto', true) ?></p>
        <a class="boton boton--vidrio" href="proyectos.php"><?= txt('franja.boton', 'Ver proyectos', 'Botón') ?> <?= icono('flecha') ?></a>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('llamado'); ?>
<section class="cta" style="padding-top:96px"<?= seccion('llamado', 'Llamado final') ?>>
    <div class="contenedor cta__caja" data-revelar>
        <div>
            <p class="etiqueta"><?= txt('llamado.etiqueta', 'Atención inmediata', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('llamado.titulo', '¿Tienes un proyecto *en mente*?', 'Título') ?></h2>
            <p><?= txt('llamado.texto', 'Cuéntanos qué necesitas y te enviamos una propuesta técnica y económica.', 'Texto', true) ?></p>
        </div>
        <div class="cta__acciones">
            <a class="boton boton--primario" href="contacto.php"><?= txt('llamado.boton', 'Solicitar cotización', 'Botón') ?> <?= icono('flecha') ?></a>
            <?php if (hay_whatsapp()): ?><a class="boton boton--whatsapp" href="<?= e(whatsapp()) ?>" target="_blank" rel="noopener"><?= icono('whatsapp') ?> WhatsApp</a><?php endif; ?>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php imprimir_partes(); ?>
<?php require RAIZ_WEB . '/includes/footer.php'; ?>
