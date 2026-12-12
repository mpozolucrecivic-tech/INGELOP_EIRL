<?php
/**
 * Tema «Corporativo Pro» · inicio. Mismas partes (parte()) y mismas claves de texto (txt/foto_web) que el
 * tema base. Claves nuevas: portada.form.* (formulario corto), osce.sello*, osce.clientes.*.
 * El formulario corto no envía nada: lleva a la página Contacto con el servicio ya elegido.
 */
$pagina = 'inicio';
$portada = true;
require RAIZ_WEB . '/includes/header.php';
$proyectos = proyectos_realizados();
?>

<?php parte('portada'); ?>
<section class="cp-portada"<?= seccion('portada', 'Portada') ?>>
    <div class="contenedor cp-portada__grid">
        <div class="cp-portada__texto" data-revelar>
            <p class="etiqueta"><?= txt('portada.etiqueta', 'Consultoría de obras · Chiclayo, Lambayeque', 'Texto pequeño de arriba') ?></p>
            <h1><?= txt('portada.titulo', 'Ingeniería y arquitectura para obras que *transforman Lambayeque*', 'Título grande') ?></h1>
            <p class="cp-portada__lead"><?= txt('portada.texto', 'Elaboramos estudios de preinversión, expedientes técnicos y proyectos de arquitectura e ingeniería, y supervisamos su ejecución para entidades públicas, empresas y familias del norte del Perú.', 'Texto', true) ?></p>
            <div class="cp-portada__acciones">
                <a class="boton boton--primario" href="contacto.php"><?= txt('portada.boton1', 'Solicitar cotización', 'Botón principal') ?> <?= icono('flecha') ?></a>
                <a class="boton boton--contorno" href="servicios.php"><?= txt('portada.boton2', 'Ver servicios', 'Segundo botón') ?></a>
            </div>
            <ul class="cp-cifras">
                <li><strong><?= count(ESPECIALIDADES_OSCE) ?></strong><span><?= txt('portada.cifra1', 'especialidades inscritas en el OSCE', 'Cifra 1 (texto)') ?></span></li>
                <li><strong>RNP</strong><span><?= txt('portada.cifra2', 'habilitados para contratar con el Estado', 'Cifra 2 (texto)') ?></span></li>
                <li><strong><?= anios_experiencia() ?>+</strong><span><?= txt('portada.cifra3', 'años de actividad', 'Cifra 3 (texto)') ?></span></li>
                <li><strong>17+</strong><span><?= txt('portada.cifra4', 'expedientes y estudios', 'Cifra 4 (texto)') ?></span></li>
            </ul>
        </div>
        <div class="cp-portada__lado">
            <div class="cp-portada__foto" style="background-image: url('<?= e(foto_web('portada.foto', 'assets/img/fotos/inicio.webp')) ?>')"<?= foto_attr('portada.foto', 'Foto de fondo', 'assets/img/fotos/inicio.webp') ?> aria-hidden="true"></div>
            <form class="cp-cotizar" action="contacto.php" method="get" data-revelar style="--retraso:120ms">
                <h2 class="cp-cotizar__titulo"><?= txt('portada.form.titulo', 'Cotiza tu proyecto', 'Formulario: título') ?></h2>
                <p class="cp-cotizar__texto"><?= txt('portada.form.texto', 'Elige el servicio que necesitas. En el siguiente paso nos dejas tus datos y el detalle.', 'Formulario: texto', true) ?></p>
                <div class="campo">
                    <label for="cp-servicio">Servicio</label>
                    <select id="cp-servicio" name="servicio">
                        <?php foreach (SERVICIOS as $s): ?>
                            <option value="<?= e($s['slug']) ?>"><?= e($s['titulo']) ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>
                <button class="boton boton--primario cp-cotizar__boton" type="submit"><?= txt('portada.form.boton', 'Continuar', 'Formulario: botón') ?> <?= icono('flecha') ?></button>
                <p class="cp-cotizar__nota"><?= icono('check') ?> <?= txt('portada.form.nota', 'Sin compromiso: te enviamos una propuesta técnica y económica.', 'Formulario: nota') ?></p>
            </form>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('servicios'); ?>
<section class="seccion"<?= seccion('servicios', 'Servicios') ?>>
    <div class="contenedor">
        <div class="cp-encabezado" data-revelar>
            <div>
                <p class="etiqueta"><?= txt('servicios.etiqueta', 'Especialidades y servicios', 'Texto pequeño de arriba') ?></p>
                <h2><?= txt('servicios.titulo', 'Acompañamos tu proyecto desde la idea hasta la *obra terminada*', 'Título') ?></h2>
            </div>
            <div>
                <p><?= txt('servicios.texto', 'Un solo equipo multidisciplinario para formular estudios de preinversión, expedientes técnicos y supervisión de obra, con la documentación que exigen las entidades públicas y el sector privado.', 'Texto', true) ?></p>
                <a class="enlace" href="servicios.php"><?= txt('servicios.enlace', 'Ver todos los servicios', 'Enlace') ?> <?= icono('flecha') ?></a>
            </div>
        </div>
        <div class="cp-servicios" data-revelar-grupo>
            <?php foreach (array_slice(SERVICIOS, 0, 6) as $s): ?>
                <article class="cp-servicio">
                    <span class="cp-servicio__icono"><?= icono($s['icono']) ?></span>
                    <h3><a class="servicio-enlace" href="<?= e(servicio_url($s)) ?>"><?= e($s['titulo']) ?></a></h3>
                    <p><?= e($s['resumen']) ?></p>
                    <a class="enlace" href="<?= e(servicio_url($s)) ?>">Más información <?= icono('flecha') ?></a>
                </article>
            <?php endforeach; ?>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('osce'); ?>
<section class="cp-franja"<?= seccion('osce', 'Certificaciones y clientes') ?>>
    <div class="contenedor">
        <div class="cp-franja__fila" data-revelar>
            <div class="cp-franja__texto">
                <p class="cp-franja__etiqueta"><?= txt('osce.etiqueta', 'Registro Nacional de Proveedores', 'Texto pequeño de arriba') ?></p>
                <h2><?= txt('osce.titulo', 'Especialidades habilitadas para *contratar con el Estado*', 'Título') ?></h2>
                <p><?= txt('osce.texto', 'Estamos inscritos en el RNP del OSCE y aptos para contratar como consultores de obras en cinco especialidades.', 'Texto', true) ?></p>
            </div>
            <ul class="cp-sellos">
                <li><span class="cp-sellos__sigla">RNP</span><span><?= txt('osce.sello1', 'Registro Nacional de Proveedores', 'Sello 1') ?></span></li>
                <li><span class="cp-sellos__sigla">OSCE</span><span><?= count(ESPECIALIDADES_OSCE) ?> <?= txt('osce.sello2', 'especialidades de consultoría de obras', 'Sello 2') ?></span></li>
                <li><span class="cp-sellos__sigla">CAP</span><span><?= txt('osce.sello3', 'Arquitectos colegiados', 'Sello 3') ?></span></li>
                <li><span class="cp-sellos__sigla">CIP</span><span><?= txt('osce.sello4', 'Ingenieros colegiados', 'Sello 4') ?></span></li>
            </ul>
        </div>
        <ul class="cp-categorias">
            <?php foreach (ESPECIALIDADES_OSCE as $esp): ?>
                <li><?= icono($esp['icono']) ?> <?= e($esp['nombre']) ?> <span>Cat. <?= e($esp['categoria']) ?></span></li>
            <?php endforeach; ?>
        </ul>
        <div class="cp-clientes">
            <p><?= txt('osce.clientes.titulo', 'Trabajamos con', 'Clientes: título') ?></p>
            <ul>
                <li><?= icono('edificio') ?> <?= txt('osce.cliente1', 'Municipalidades', 'Cliente 1') ?></li>
                <li><?= icono('mapa') ?> <?= txt('osce.cliente2', 'Gobiernos regionales', 'Cliente 2') ?></li>
                <li><?= icono('casco') ?> <?= txt('osce.cliente3', 'Empresas constructoras', 'Cliente 3') ?></li>
                <li><?= icono('usuario') ?> <?= txt('osce.cliente4', 'Familias y particulares', 'Cliente 4') ?></li>
            </ul>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('metodo'); ?>
<section class="seccion seccion--gris"<?= seccion('metodo', 'Cómo trabajamos') ?>>
    <div class="contenedor">
        <div class="seccion__cabecera seccion__cabecera--centro" data-revelar>
            <p class="etiqueta"><?= txt('metodo.etiqueta', 'Metodología de trabajo', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('metodo.titulo', 'Un proceso claro, con entregables revisados en *cada etapa*', 'Título') ?></h2>
            <p><?= txt('metodo.texto', 'Control de calidad, rigor técnico y levantamiento ágil de observaciones en cada fase del proyecto.', 'Texto', true) ?></p>
        </div>
        <ol class="cp-pasos" data-revelar-grupo>
            <li>
                <span class="cp-pasos__num">01</span>
                <span class="cp-pasos__fase"><?= txt('metodo.paso1.fase', 'Inicio', 'Paso 1: etapa') ?></span>
                <h3><?= txt('metodo.paso1.titulo', 'Diagnóstico', 'Paso 1: título') ?></h3>
                <p><?= txt('metodo.paso1.texto', 'Visita de campo, levantamiento de información y definición de alcances con el cliente.', 'Paso 1: texto', true) ?></p>
            </li>
            <li>
                <span class="cp-pasos__num">02</span>
                <span class="cp-pasos__fase"><?= txt('metodo.paso2.fase', 'Desarrollo', 'Paso 2: etapa') ?></span>
                <h3><?= txt('metodo.paso2.titulo', 'Estudios y diseño', 'Paso 2: título') ?></h3>
                <p><?= txt('metodo.paso2.texto', 'Topografía, estudios básicos y diseño de arquitectura y especialidades.', 'Paso 2: texto', true) ?></p>
            </li>
            <li>
                <span class="cp-pasos__num">03</span>
                <span class="cp-pasos__fase"><?= txt('metodo.paso3.fase', 'Costos', 'Paso 3: etapa') ?></span>
                <h3><?= txt('metodo.paso3.titulo', 'Metrados y presupuesto', 'Paso 3: título') ?></h3>
                <p><?= txt('metodo.paso3.texto', 'Metrados, análisis de costos unitarios, presupuesto, fórmula polinómica y cronograma.', 'Paso 3: texto', true) ?></p>
            </li>
            <li>
                <span class="cp-pasos__num">04</span>
                <span class="cp-pasos__fase"><?= txt('metodo.paso4.fase', 'Cierre', 'Paso 4: etapa') ?></span>
                <h3><?= txt('metodo.paso4.titulo', 'Entrega y seguimiento', 'Paso 4: título') ?></h3>
                <p><?= txt('metodo.paso4.texto', 'Levantamiento de observaciones hasta la aprobación y, si se requiere, supervisión de la obra.', 'Paso 4: texto', true) ?></p>
            </li>
        </ol>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('franja'); ?>
<section class="seccion"<?= seccion('franja', 'Proyectos') ?>>
    <div class="contenedor">
        <div class="cp-encabezado" data-revelar>
            <div>
                <p class="etiqueta"><?= txt('franja.etiqueta', 'Infraestructura para la región', 'Texto pequeño de arriba') ?></p>
                <h2><?= txt('franja.titulo', 'Proyectos de edificaciones, saneamiento, vías, energía y riego en el norte del Perú', 'Título') ?></h2>
            </div>
            <div>
                <p><?= txt('franja.texto', 'Conoce el tipo de obras en las que trabajamos y los proyectos que hemos desarrollado.', 'Texto', true) ?></p>
                <a class="boton boton--contorno boton--pequeno" href="proyectos.php"><?= txt('franja.boton', 'Ver proyectos', 'Botón') ?> <?= icono('flecha') ?></a>
            </div>
        </div>
        <?php require tema_archivo('partes/mosaico.php'); ?>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('llamado'); ?>
<section class="cta"<?= seccion('llamado', 'Llamado final') ?>>
    <div class="contenedor cp-llamado" data-revelar>
        <div>
            <p class="etiqueta"><?= txt('llamado.etiqueta', 'Atención inmediata', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('llamado.titulo', '¿Tienes un proyecto *en mente*?', 'Título') ?></h2>
            <p><?= txt('llamado.texto', 'Cuéntanos qué necesitas y te enviamos una propuesta técnica y económica.', 'Texto', true) ?></p>
        </div>
        <div class="cp-llamado__acciones">
            <a class="boton boton--primario" href="contacto.php"><?= txt('llamado.boton', 'Solicitar cotización', 'Botón') ?> <?= icono('flecha') ?></a>
            <?php if (hay_whatsapp()): ?><a class="boton boton--whatsapp" href="<?= e(whatsapp()) ?>" target="_blank" rel="noopener"><?= icono('whatsapp') ?> WhatsApp</a><?php endif; ?>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php imprimir_partes(); ?>
<?php require RAIZ_WEB . '/includes/footer.php'; ?>
