<?php
/** Tema base · página «nosotros». La carga nosotros.php (raíz de la web). */
$pagina = 'nosotros';
$portada = true;
$titulo = 'Nosotros';
$descripcion = 'INGELOP es una consultora de arquitectura e ingeniería con sede en Chiclayo, habilitada en el RNP del OSCE como consultor de obras.';
require RAIZ_WEB . '/includes/header.php';
?>

<?php parte('portada'); ?>
<section class="portada"<?= seccion('portada', 'Portada') ?>>
    <div class="portada__foto" style="background-image: url('<?= e(foto_web('portada.foto', 'assets/img/fotos/nosotros.webp')) ?>')"<?= foto_attr('portada.foto', 'Foto de fondo', 'assets/img/fotos/nosotros.webp') ?> aria-hidden="true"></div>
    <div class="contenedor">
        <div class="portada__contenido" data-revelar>
            <p class="etiqueta"><?= txt('portada.etiqueta', 'Sobre nosotros', 'Texto pequeño de arriba') ?></p>
            <h1><?= txt('portada.titulo', 'Ingeniería y arquitectura hecha en *Chiclayo*', 'Título grande') ?></h1>
            <p class="portada__lead"><?= txt('portada.texto', 'Somos una empresa lambayecana dedicada a la consultoría de obras: estudiamos, diseñamos y supervisamos proyectos de infraestructura pública y privada con precisión técnica y rigor normativo.', 'Texto', true) ?></p>
            <ul class="portada__chips">
                <li><?= icono('check') ?> <?= txt('portada.punto1', 'Equipo multidisciplinario colegiado', 'Punto 1') ?></li>
                <li><?= icono('check') ?> <?= txt('portada.punto2', 'Conformidad técnica ante entidades públicas', 'Punto 2') ?></li>
                <li><?= icono('check') ?> <?= txt('portada.punto3', 'Registro Nacional de Proveedores (RNP)', 'Punto 3') ?></li>
            </ul>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('cifras'); ?>
<div class="contenedor">
    <ul class="cifras" data-revelar<?= seccion('cifras', 'Cifras') ?>>
        <li class="cifra">
            <span class="cifra__icono"><?= icono('escudo') ?></span>
            <div><strong data-contar="<?= count(ESPECIALIDADES_OSCE) ?>"><?= count(ESPECIALIDADES_OSCE) ?></strong><span><?= txt('cifras.1', 'Especialidades RNP / OSCE', 'Cifra 1 (texto)') ?></span></div>
        </li>
        <li class="cifra">
            <span class="cifra__icono"><?= icono('check') ?></span>
            <div><strong><span data-contar="90">90</span><span class="unidad">%</span></strong><span><?= txt('cifras.2', 'Conformidad en entregables', 'Cifra 2 (texto)') ?></span></div>
        </li>
        <li class="cifra">
            <span class="cifra__icono"><?= icono('carpeta') ?></span>
            <div><strong><span class="unidad">+</span><span data-contar="17">17</span></strong><span><?= txt('cifras.3', 'Expedientes y estudios', 'Cifra 3 (texto)') ?></span></div>
        </li>
        <li class="cifra">
            <span class="cifra__icono"><?= icono('mapa') ?></span>
            <div><strong data-contar="2022" data-desde="2015">2022</strong><span><?= txt('cifras.4', 'Constituida en Lambayeque', 'Cifra 4 (texto)') ?></span></div>
        </li>
    </ul>
</div>
<?php fin_parte(); ?>

<?php parte('quienes'); ?>
<section class="seccion"<?= seccion('quienes', 'Quiénes somos') ?>>
    <div class="contenedor dos-columnas">
        <div class="texto-largo" data-revelar>
            <p class="etiqueta"><?= txt('quienes.etiqueta', 'Identidad institucional', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('quienes.titulo', 'Quiénes somos', 'Título') ?></h2>
            <p>
                <strong><?= e(EMPRESA['razon_social']) ?></strong> es una empresa individual de responsabilidad limitada
                inscrita en los Registros Públicos en noviembre de 2022 e inició actividades en enero de 2023.
                Nuestra actividad principal es la <strong>arquitectura, la ingeniería y la consultoría técnica</strong>.
            </p>
            <p><?= txt('quienes.texto', 'Trabajamos con municipalidades, gobiernos regionales, empresas y particulares de Lambayeque y el norte del país. Elaboramos la documentación técnica que un proyecto necesita para aprobarse, licitarse y ejecutarse correctamente, y acompañamos su ejecución como supervisores.', 'Texto', true) ?></p>
            <h2><?= txt('quienes.compromiso', 'Nuestro compromiso', 'Título del compromiso') ?></h2>
            <ul class="compromisos" data-revelar-grupo>
                <li class="compromiso"><?= icono('carpeta') ?><div><strong><?= txt('quienes.compromiso1.titulo', 'Expedientes integrales', 'Compromiso 1: título') ?></strong><span><?= txt('quienes.compromiso1.texto', 'Completos y coherentes entre todas las especialidades.', 'Compromiso 1: texto') ?></span></div></li>
                <li class="compromiso"><?= icono('regla') ?><div><strong><?= txt('quienes.compromiso2.titulo', 'Presupuestos sustentados', 'Compromiso 2: título') ?></strong><span><?= txt('quienes.compromiso2.texto', 'Metrados rigurosos y análisis de costos unitarios reales.', 'Compromiso 2: texto') ?></span></div></li>
                <li class="compromiso"><?= icono('reloj') ?><div><strong><?= txt('quienes.compromiso3.titulo', 'Cumplimiento de plazos', 'Compromiso 3: título') ?></strong><span><?= txt('quienes.compromiso3.texto', 'Control del cronograma y levantamiento oportuno de observaciones.', 'Compromiso 3: texto') ?></span></div></li>
                <li class="compromiso"><?= icono('chat') ?><div><strong><?= txt('quienes.compromiso4.titulo', 'Trato directo', 'Compromiso 4: título') ?></strong><span><?= txt('quienes.compromiso4.texto', 'Comunicación sin intermediarios con el equipo técnico.', 'Compromiso 4: texto') ?></span></div></li>
            </ul>
        </div>

        <aside class="ficha" data-revelar style="--retraso:120ms">
            <h2 class="ficha__titulo"><?= icono('escudo') ?> Datos de la empresa</h2>
            <dl>
                <div><dt>Razón social</dt><dd><?= e(EMPRESA['razon_social']) ?></dd></div>
                <div><dt>RUC</dt><dd><?= e(EMPRESA['ruc']) ?> <span class="insignia">Activo</span></dd></div>
                <div><dt>Actividad</dt><dd>Actividades de arquitectura e ingeniería y consultoría técnica (CIIU 7110)</dd></div>
                <div><dt>Registro Nacional de Proveedores</dt><dd>Habilitado como consultor de obras, apto para contratar con el Estado</dd></div>
                <?php if (EMPRESA['direccion'] !== ''): ?><div><dt>Domicilio</dt><dd><?= e(direccion_completa()) ?> – <?= e(EMPRESA['region']) ?></dd></div><?php endif; ?>
                <div><dt>Inicio de actividades</dt><dd>Enero de <?= e(EMPRESA['inicio']) ?></dd></div>
            </dl>
            <p class="ficha__pie"><?= icono('check') ?> Información de SUNAT y OSCE</p>
        </aside>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('osce'); ?>
<section class="seccion seccion--suave"<?= seccion('osce', 'Especialidades OSCE') ?>>
    <div class="contenedor">
        <div class="seccion__cabecera seccion__cabecera--centro" data-revelar>
            <p class="etiqueta"><?= txt('osce.etiqueta', 'RNP · OSCE', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('osce.titulo', 'Especialidades y *categorías*', 'Título') ?></h2>
            <p><?= txt('osce.texto', 'La categoría indica el monto máximo de los contratos de consultoría de obras a los que la empresa puede postular en cada especialidad.', 'Texto', true) ?></p>
        </div>
        <div class="tabla-envoltura" data-revelar>
            <table class="tabla">
                <thead><tr><th>Especialidad</th><th>Qué incluye</th><th>Categoría</th></tr></thead>
                <tbody>
                <?php foreach (ESPECIALIDADES_OSCE as $esp): ?>
                    <tr>
                        <td><strong><?= e($esp['nombre']) ?></strong></td>
                        <td><?= e($esp['texto']) ?></td>
                        <td><span class="insignia">Cat. <?= e($esp['categoria']) ?></span></td>
                    </tr>
                <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('llamado'); ?>
<section class="cta" style="padding-top:96px"<?= seccion('llamado', 'Llamado final') ?>>
    <div class="contenedor cta__caja" data-revelar>
        <div>
            <p class="etiqueta"><?= txt('llamado.etiqueta', 'Cobertura regional', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('llamado.titulo', 'Trabajemos *juntos*', 'Título') ?></h2>
            <p><?= txt('llamado.texto', 'Atendemos proyectos en Chiclayo, Lambayeque y todo el norte del país con solvencia técnica, rigor normativo y cumplimiento de plazos.', 'Texto', true) ?></p>
            <p style="margin-top:22px"><a class="boton boton--primario" href="contacto.php"><?= txt('llamado.boton', 'Contáctanos', 'Botón') ?> <?= icono('flecha') ?></a></p>
        </div>
        <ul class="cta__lista">
            <li><?= icono('lupa') ?><div><strong><?= txt('llamado.punto1.titulo', 'Evaluación técnica inicial', 'Punto 1: título') ?></strong><span><?= txt('llamado.punto1.texto', 'Revisión de requerimientos y términos de referencia.', 'Punto 1: texto') ?></span></div></li>
            <li><?= icono('regla') ?><div><strong><?= txt('llamado.punto2.titulo', 'Propuesta valorizada y cronograma', 'Punto 2: título') ?></strong><span><?= txt('llamado.punto2.texto', 'Presupuesto ajustado al alcance real del encargo.', 'Punto 2: texto') ?></span></div></li>
            <li><?= icono('casco') ?><div><strong><?= txt('llamado.punto3.titulo', 'Coordinación en obra o gabinete', 'Punto 3: título') ?></strong><span><?= txt('llamado.punto3.texto', 'Reuniones en Chiclayo y atención remota permanente.', 'Punto 3: texto') ?></span></div></li>
        </ul>
    </div>
</section>
<?php fin_parte(); ?>

<?php imprimir_partes(); ?>
<?php require RAIZ_WEB . '/includes/footer.php'; ?>
