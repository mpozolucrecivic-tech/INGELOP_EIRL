<?php
/**
 * Tema base · página de un servicio. La carga servicio.php (raíz), que ya puso el servicio en $servicio.
 * Todo sale de la lista de servicios y de los proyectos realizados de la intranet.
 */
$pagina = 'servicio';
$portada = true;
$titulo = $servicio['titulo'];
$descripcion = $servicio['resumen'];
$canonico = servicio_url($servicio);
// Datos para buscadores: el servicio y quién lo presta
$jsonLdPagina = array_filter([
    '@context'    => 'https://schema.org',
    '@type'       => 'Service',
    'name'        => $servicio['titulo'],
    'serviceType' => $servicio['titulo'],
    'description' => $servicio['resumen'],
    'areaServed'  => ['Lambayeque', 'Norte del Perú'],
    'provider'    => ['@type' => 'ProfessionalService', 'name' => EMPRESA['razon_social'], 'taxID' => EMPRESA['ruc']],
    'hasOfferCatalog' => $servicio['items'] ? [
        '@type' => 'OfferCatalog', 'name' => 'Qué entrega',
        'itemListElement' => array_map(fn ($i) => ['@type' => 'Offer', 'itemOffered' => ['@type' => 'Service', 'name' => $i]], array_values($servicio['items'])),
    ] : null,
]);
require RAIZ_WEB . '/includes/header.php';

$foto = foto_servicio($servicio) ?: 'assets/img/fotos/servicios.webp';
$cotizar = 'contacto.php?servicio=' . rawurlencode($servicio['slug']);
// Proyectos de este servicio: los que en la intranet dicen el mismo servicio (sin importar mayúsculas ni plurales)
$clave = fn (string $t) => preg_replace('/s\b/u', '', mb_strtolower(trim($t)));
$nombre = $clave($servicio['titulo']);
$proyectos = array_slice(array_values(array_filter(proyectos_realizados(), fn ($p) => $clave($p['servicio']) === $nombre)), 0, 6);
$publico = [
    ['icono' => 'edificio', 'titulo' => 'Sector público', 'texto' => 'Municipalidades y gobiernos regionales que trabajan con Invierte.pe y la Ley de Contrataciones del Estado.'],
    ['icono' => 'casco', 'titulo' => 'Empresas constructoras', 'texto' => 'Consorcios y contratistas que necesitan respaldo técnico en gabinete o en campo.'],
    ['icono' => 'compas', 'titulo' => 'Promotores y particulares', 'texto' => 'Propietarios y desarrolladores con proyectos comerciales, industriales o residenciales.'],
];
?>

<section class="portada">
    <div class="portada__foto" style="background-image: url('<?= e($foto) ?>')" aria-hidden="true"></div>
    <div class="contenedor">
        <div class="portada__contenido">
            <nav class="migas" aria-label="Estás en"><a href="servicios.php">Servicios</a> <span aria-hidden="true">›</span> <span aria-current="page"><?= e($servicio['titulo']) ?></span></nav>
            <h1><?= e($servicio['titulo']) ?></h1>
            <p class="portada__lead"><?= e($servicio['resumen']) ?></p>
            <p class="portada__acciones"><a class="boton boton--primario" href="<?= e($cotizar) ?>">Solicitar cotización <?= icono('flecha') ?></a></p>
        </div>
    </div>
</section>

<section class="seccion">
    <div class="contenedor servicio-detalle">
        <?php if ($servicio['items']): ?>
            <div>
                <h2>Qué entregamos</h2>
                <ul class="lista-check servicio-entregables">
                    <?php foreach ($servicio['items'] as $item): ?><li><?= icono('check') ?> <span><?= e($item) ?></span></li><?php endforeach; ?>
                </ul>
            </div>
        <?php endif; ?>
        <div>
            <h2>Para quién</h2>
            <ul class="servicio-publico">
                <?php foreach ($publico as $p): ?>
                    <li><span class="credibilidad__icono"><?= icono($p['icono']) ?></span><div><strong><?= e($p['titulo']) ?></strong><p><?= e($p['texto']) ?></p></div></li>
                <?php endforeach; ?>
            </ul>
        </div>
    </div>
</section>

<?php if ($proyectos): ?>
<section class="seccion seccion--suave">
    <div class="contenedor">
        <div class="seccion__cabecera"><h2>Proyectos de este servicio</h2></div>
        <div class="tarjetas tarjetas--3">
            <?php foreach ($proyectos as $p) require tema_archivo('partes/proyecto.php'); ?>
        </div>
    </div>
</section>
<?php endif; ?>

<?php $b = ['titulo' => 'Con quién contratas']; $GLOBALS['CMS_TITULO_PRINCIPAL'] = false; require tema_archivo('partes/credibilidad.php'); ?>

<section class="cta">
    <div class="contenedor cta__caja">
        <div>
            <h2>¿Tienes los términos de referencia?</h2>
            <p>Adjúntalos en PDF y cotizamos sobre lo que pide la entidad.</p>
        </div>
        <div class="cta__acciones">
            <a class="boton boton--primario" href="<?= e($cotizar) ?>">Solicitar cotización <?= icono('flecha') ?></a>
            <?php if (hay_whatsapp()): ?><a class="boton boton--whatsapp" href="<?= e(whatsapp('Hola INGELOP, quisiera cotizar: ' . $servicio['titulo'])) ?>" target="_blank" rel="noopener"><?= icono('whatsapp') ?> WhatsApp</a><?php endif; ?>
        </div>
    </div>
</section>

<?php require RAIZ_WEB . '/includes/footer.php'; ?>
