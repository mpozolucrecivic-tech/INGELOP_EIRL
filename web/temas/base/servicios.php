<?php
/** Tema base · página «servicios». La carga servicios.php (raíz de la web). */
$pagina = 'servicios';
$portada = true;
$titulo = 'Servicios';
$descripcion = 'Estudios de preinversión, expedientes técnicos, diseño arquitectónico y de ingeniería, supervisión y liquidación de obras en Chiclayo y Lambayeque.';
require RAIZ_WEB . '/includes/header.php';

$componentes = [
    'Memoria descriptiva', 'Estudio topográfico', 'Estudio de mecánica de suelos', 'Planos de arquitectura',
    'Planos de estructuras', 'Instalaciones sanitarias', 'Instalaciones eléctricas', 'Especificaciones técnicas',
    'Planilla de metrados', 'Análisis de costos unitarios', 'Presupuesto de obra', 'Fórmula polinómica',
    'Cronograma de ejecución', 'Panel fotográfico',
];
$sectores = [
    ['icono' => 'edificio', 'tipo' => 'Estado y RNP', 'titulo' => 'Sector público', 'destacado' => false,
     'texto' => 'Municipalidades distritales, provinciales y gobiernos regionales que requieren expedientes técnicos conformes a Invierte.pe y a la Ley de Contrataciones del Estado.',
     'items' => ['Fichas técnicas y estudios de preinversión', 'Expedientes listos para licitación pública', 'Supervisión y liquidación de obras por contrata']],
    ['icono' => 'casco', 'tipo' => 'Empresas', 'titulo' => 'Empresas constructoras', 'destacado' => true,
     'texto' => 'Consorcios y contratistas que necesitan respaldo técnico en gabinete o en campo para cumplir los plazos y especificaciones de obra.',
     'items' => ['Metrados de precisión y análisis de precios unitarios', 'Compatibilización de planos de todas las especialidades', 'Sustento de adicionales y ampliaciones de plazo']],
    ['icono' => 'compas', 'tipo' => 'Inversión privada', 'titulo' => 'Promotores y particulares', 'destacado' => false,
     'texto' => 'Propietarios, emprendedores y desarrolladores con proyectos comerciales, industriales o residenciales en Lambayeque y el norte.',
     'items' => ['Diseño arquitectónico y estructural sismorresistente', 'Expedientes para licencia de edificación', 'Asesoría técnica previa a la construcción']],
];
?>

<?php parte('portada'); ?>
<section class="portada"<?= seccion('portada', 'Portada') ?>>
    <div class="portada__foto" style="background-image: url('<?= e(foto_web('portada.foto', 'assets/img/fotos/servicios.webp')) ?>')"<?= foto_attr('portada.foto', 'Foto de fondo', 'assets/img/fotos/servicios.webp') ?> aria-hidden="true"></div>
    <div class="contenedor">
        <div class="portada__contenido" data-revelar>
            <p class="etiqueta"><?= txt('portada.etiqueta', 'Catálogo de servicios', 'Texto pequeño de arriba') ?></p>
            <h1><?= txt('portada.titulo', 'Consultoría de obras *de principio a fin*', 'Título grande') ?></h1>
            <p class="portada__lead"><?= txt('portada.texto', 'Desde el estudio de preinversión hasta la liquidación de la obra, con un mismo equipo de arquitectos e ingenieros colegiados.', 'Texto', true) ?></p>
            <ul class="portada__chips">
                <li><?= icono('check') ?> <?= txt('portada.punto1', 'Expedientes listos para licitar', 'Punto 1') ?></li>
                <li><?= icono('check') ?> <?= txt('portada.punto2', 'Supervisión y control de calidad', 'Punto 2') ?></li>
                <li><?= icono('check') ?> <?= txt('portada.punto3', 'Conformes a Invierte.pe y la normativa de contrataciones', 'Punto 3') ?></li>
            </ul>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('lista'); ?>
<section class="seccion"<?= seccion('lista', 'Lista de servicios') ?>>
    <div class="contenedor tarjetas tarjetas--3" data-servicios="lista" data-revelar-grupo>
        <?php foreach (SERVICIOS as $i => $s): $foto = foto_servicio($s); ?>
            <article class="tarjeta tarjeta-foto" id="<?= e($s['slug']) ?>">
                <?php if ($foto !== ''): ?>
                    <div class="tarjeta-foto__imagen">
                        <img src="<?= e($foto) ?>" alt="" loading="lazy">
                        <span class="tarjeta-foto__num"><?= str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT) ?></span>
                    </div>
                <?php endif; ?>
                <div class="tarjeta-foto__cuerpo">
                    <?php if ($foto !== ''): ?><span class="tarjeta-foto__icono"><?= icono($s['icono']) ?></span><?php else: ?><span class="tarjeta__icono"><?= icono($s['icono']) ?></span><?php endif; ?>
                    <h2 class="tarjeta__titulo"><a class="servicio-enlace" href="<?= e(servicio_url($s)) ?>"><?= e($s['titulo']) ?></a></h2>
                    <p><?= e($s['resumen']) ?></p>
                    <?php if ($s['items']): ?>
                        <div class="tarjeta-foto__detalles" id="detalle-<?= e($s['slug']) ?>">
                            <div>
                                <ul class="lista-check">
                                    <?php foreach ($s['items'] as $item): ?>
                                        <li><?= icono('check') ?> <?= e($item) ?></li>
                                    <?php endforeach; ?>
                                </ul>
                            </div>
                        </div>
                    <?php endif; ?>
                    <div class="tarjeta-foto__acciones">
                        <a class="boton boton--primario boton--pequeno" href="contacto.php?servicio=<?= e($s['slug']) ?>">Solicitar cotización <?= icono('flecha') ?></a>
                        <?php if ($s['items']): ?><button type="button" class="tarjeta-foto__ver" data-ver-mas aria-expanded="false" aria-controls="detalle-<?= e($s['slug']) ?>">Ver más</button><?php endif; ?>
                    </div>
                </div>
            </article>
        <?php endforeach; ?>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('equipo'); ?>
<section class="seccion seccion--suave"<?= seccion('equipo', 'Equipo y expediente técnico') ?>>
    <div class="contenedor">
        <div class="seccion__cabecera seccion__cabecera--centro" data-revelar>
            <p class="etiqueta"><?= txt('equipo.etiqueta', 'Capacidad técnica y normativa', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('equipo.titulo', 'Equipo colegiado y *expedientes técnicos*', 'Título') ?></h2>
            <p><?= txt('equipo.texto', 'Entregamos todos los componentes que las entidades públicas y privadas exigen para aprobar, licitar y convocar una obra.', 'Texto', true) ?></p>
        </div>
        <div class="dos-cajas">
            <div data-revelar>
                <h3><?= txt('equipo.subtitulo', 'Nuestro equipo de trabajo', 'Subtítulo del equipo') ?></h3>
                <p style="color:var(--texto-suave)"><?= txt('equipo.descripcion', 'Profesionales titulados y colegiados con experiencia en formulación y evaluación de proyectos bajo Invierte.pe y la Ley de Contrataciones del Estado.', 'Texto del equipo', true) ?></p>
                <div class="profesional">
                    <span class="profesional__sigla">ARQ</span>
                    <div>
                        <h3><?= txt('equipo.arquitectos.titulo', 'Arquitectos colegiados', 'Arquitectos: título') ?> <span class="insignia">CAP</span></h3>
                        <p><?= txt('equipo.arquitectos.texto', 'Diseño arquitectónico, distribución funcional, volumetría 3D, habilitaciones urbanas y compatibilización de espacios.', 'Arquitectos: texto') ?></p>
                    </div>
                </div>
                <div class="profesional">
                    <span class="profesional__sigla">ING</span>
                    <div>
                        <h3><?= txt('equipo.ingenieros.titulo', 'Ingenieros civiles', 'Ingenieros: título') ?> <span class="insignia">CIP</span></h3>
                        <p><?= txt('equipo.ingenieros.texto', 'Cálculo estructural, diseño sismorresistente, mecánica de suelos, topografía, metrados, costos y programación.', 'Ingenieros: texto') ?></p>
                    </div>
                </div>
                <p class="nota"><?= icono('escudo') ?> <?= txt('equipo.nota', 'Proyectos firmados por profesionales habilitados ante el CAP y el CIP.', 'Nota') ?></p>
            </div>
            <div class="expediente" data-revelar style="--retraso:120ms">
                <div class="expediente__cabecera">
                    <h3><?= txt('equipo.expediente', '¿Qué incluye el expediente técnico?', 'Título del expediente') ?></h3>
                    <span class="expediente__total"><?= count($componentes) ?> componentes</span>
                </div>
                <ul class="chips">
                    <?php foreach ($componentes as $componente): ?>
                        <li><?= icono('check') ?> <?= e($componente) ?></li>
                    <?php endforeach; ?>
                </ul>
            </div>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('clientes'); ?>
<section class="seccion"<?= seccion('clientes', 'Nuestros clientes') ?>>
    <div class="contenedor">
        <div class="seccion__cabecera seccion__cabecera--centro" data-revelar>
            <p class="etiqueta"><?= txt('clientes.etiqueta', 'Sectores atendidos', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('clientes.titulo', '¿Quiénes son nuestros *clientes*?', 'Título') ?></h2>
            <p><?= txt('clientes.texto', 'Soluciones técnicas adaptadas a entidades del Estado, empresas constructoras y promotores inmobiliarios.', 'Texto', true) ?></p>
        </div>
        <div class="tarjetas tarjetas--3" data-revelar-grupo>
            <?php foreach ($sectores as $n => $sec): $k = 'clientes.' . ($n + 1); ?>
                <article class="sector<?= $sec['destacado'] ? ' sector--destacado' : '' ?>">
                    <span class="sector__icono"><?= icono($sec['icono']) ?></span>
                    <p class="sector__tipo"><?= txt("$k.tipo", $sec['tipo'], 'Cliente ' . ($n + 1) . ': tipo') ?></p>
                    <h3><?= txt("$k.titulo", $sec['titulo'], 'Cliente ' . ($n + 1) . ': título') ?></h3>
                    <p><?= txt("$k.texto", $sec['texto'], 'Cliente ' . ($n + 1) . ': texto', true) ?></p>
                    <ul class="lista-check">
                        <?php foreach ($sec['items'] as $i => $item): ?><li><?= icono('check') ?> <?= txt("$k.punto" . ($i + 1), $item, 'Cliente ' . ($n + 1) . ': punto ' . ($i + 1)) ?></li><?php endforeach; ?>
                    </ul>
                </article>
            <?php endforeach; ?>
        </div>
    </div>
</section>
<?php fin_parte(); ?>

<?php parte('llamado'); ?>
<section class="cta"<?= seccion('llamado', 'Llamado final') ?>>
    <div class="contenedor cta__caja" data-revelar>
        <div>
            <p class="etiqueta"><?= txt('llamado.etiqueta', 'Atención inmediata', 'Texto pequeño de arriba') ?></p>
            <h2><?= txt('llamado.titulo', 'Solicita una *propuesta*', 'Título') ?></h2>
            <p><?= txt('llamado.texto', 'Cuéntanos tu proyecto y te indicamos los términos de referencia y requisitos técnicos para cotizarlo con precisión.', 'Texto', true) ?></p>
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
