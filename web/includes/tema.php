<?php
/**
 * Motor de temas de la web (como los temas hijos de WordPress).
 *
 * Cada tema es una carpeta temas/<slug>/ con:
 *   tema.json    → { "nombre", "descripcion", "hereda": "base" | null, "paleta", "rubro", "estilo", "orden",
 *                    "variantes": { "texto": "foto-derecha", "servicios": "lista", "portafolio": "mosaico" } (opcional) }
 *   captura.webp → vista previa para la galería de la intranet
 *   estilos.css  → estilos propios del tema
 *   y, si los necesita, su propio HTML: cabecera.php, pie.php, inicio.php, nosotros.php, servicios.php,
 *   servicio.php, proyectos.php, contacto.php, pagina.php y partes/<bloque>.php (texto, servicios, portafolio,
 *   credibilidad, contacto).
 *
 * Variantes de bloque (como los patrones de WordPress): un bloque del CMS puede pedir cómo se ve
 * ("variante"). Si no la pide, se usa la que fija el tema en "variantes"; si el tema tampoco fija una,
 * se dibuja partes/<bloque>.php tal como siempre. Cada variante es partes/<bloque>-<variante>.php
 * (base las trae todas; un tema puede reemplazar las que quiera).
 *
 * tema_archivo('inicio.php') busca el archivo en el tema activo; si no lo tiene, en el tema del que hereda,
 * y al final en temas/base/. Así un tema solo trae lo que cambia.
 *
 * La lista de temas sale de las carpetas: es la única fuente. temas.php la entrega a la intranet.
 */

declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/iconos.php';

if (!defined('RAIZ_WEB')) define('RAIZ_WEB', dirname(__DIR__));

/** Todos los temas instalados (slug => datos de su tema.json), en el orden de la galería */
function temas_disponibles(): array
{
    static $temas = null;
    if ($temas !== null) return $temas;
    $temas = [];
    foreach (glob(RAIZ_WEB . '/temas/*/tema.json') ?: [] as $archivo) {
        $slug = basename(dirname($archivo));
        if (!preg_match('/^[a-z0-9-]{1,40}$/', $slug)) continue;
        $datos = json_decode((string) @file_get_contents($archivo), true);
        if (!is_array($datos)) continue;
        $temas[$slug] = [
            'nombre'      => (string) ($datos['nombre'] ?? $slug),
            'descripcion' => (string) ($datos['descripcion'] ?? ''),
            'hereda'      => is_string($datos['hereda'] ?? null) ? $datos['hereda'] : null,
            'paleta'      => (string) ($datos['paleta'] ?? 'verde'),
            'rubro'       => (string) ($datos['rubro'] ?? ''),
            'estilo'      => (string) ($datos['estilo'] ?? ''),
            'orden'       => (int) ($datos['orden'] ?? 999),
            'variantes'   => is_array($datos['variantes'] ?? null) ? $datos['variantes'] : [],
        ];
    }
    uasort($temas, fn ($a, $b) => [$a['orden'], $a['nombre']] <=> [$b['orden'], $b['nombre']]);
    return $temas;
}

/** true si existe un tema con ese nombre */
function tema_existe(mixed $slug): bool
{
    return is_string($slug) && isset(temas_disponibles()[$slug]);
}

/**
 * Tema con el que se dibuja esta visita: el elegido en la intranet (si existe) o «Constructora».
 * La galería de la intranet puede pedir una muestra con ?muestra_tema=<slug> (solo cambia esta vista).
 */
function tema_activo(): string
{
    static $tema = null;
    if ($tema !== null) return $tema;
    $elegido = cms_documento('configuracion')['diseno'] ?? null;
    $tema = tema_existe($elegido) ? $elegido : (tema_existe('fotografico') ? 'fotografico' : 'base');
    if (tema_existe($_GET['muestra_tema'] ?? null)) $tema = $_GET['muestra_tema'];
    return $tema;
}

/** El tema y los que hereda, del más concreto al más general (siempre termina en base) */
function tema_cadena(?string $slug = null): array
{
    $cadena = [];
    $actual = $slug ?? tema_activo();
    while (is_string($actual) && tema_existe($actual) && !in_array($actual, $cadena, true)) {
        $cadena[] = $actual;
        $actual = temas_disponibles()[$actual]['hereda'];
    }
    if (!in_array('base', $cadena, true)) $cadena[] = 'base';
    return $cadena;
}

/** Ruta del archivo de plantilla: del tema activo o, si no lo tiene, del que hereda (hasta base) */
function tema_archivo(string $archivo): string
{
    if (!preg_match('~^[a-z0-9_-]+(/[a-z0-9_-]+)?\.php$~', $archivo)) {
        throw new InvalidArgumentException('Nombre de plantilla no válido: ' . $archivo);
    }
    foreach (tema_cadena() as $tema) {
        $ruta = RAIZ_WEB . '/temas/' . $tema . '/' . $archivo;
        if (is_file($ruta)) return $ruta;
    }
    return RAIZ_WEB . '/temas/base/' . $archivo;
}

/** Hojas de estilo de un tema y de los que hereda (de la más general a la más concreta). Se omiten las vacías. */
function tema_estilos(?string $slug = null): array
{
    $urls = [];
    foreach (array_reverse(tema_cadena($slug)) as $tema) {
        $ruta = RAIZ_WEB . '/temas/' . $tema . '/estilos.css';
        if (!is_file($ruta)) continue;
        $css = (string) file_get_contents($ruta);
        if (trim((string) preg_replace('~/\*.*?\*/~s', '', $css)) === '') continue;
        $urls[] = 'temas/' . $tema . '/estilos.css?v=' . filemtime($ruta);
    }
    return $urls;
}

/** Scripts propios del tema (temas/<slug>/tema.js), si los tiene */
function tema_scripts(): array
{
    $urls = [];
    foreach (array_reverse(tema_cadena()) as $tema) {
        $ruta = RAIZ_WEB . '/temas/' . $tema . '/tema.js';
        if (is_file($ruta)) $urls[] = 'temas/' . $tema . '/tema.js?v=' . filemtime($ruta);
    }
    return $urls;
}

/** Variantes que admite cada tipo de bloque (las mismas que ofrece el editor de la intranet) */
const VARIANTES_BLOQUE = [
    'texto'      => ['foto-derecha', 'foto-izquierda', 'foto-fondo', 'centrado'],
    'servicios'  => ['cuadricula', 'lista', 'carrusel'],
    'portafolio' => ['mosaico', 'carrusel', 'lista'],
];

/**
 * Variante con la que se dibuja un bloque: la que pidió el bloque, si es válida; si no, la que fija el tema
 * (o el tema del que hereda). null = ninguna: se usa partes/<tipo>.php como siempre.
 */
function tema_variante(string $tipo, mixed $pedida = null): ?string
{
    $validas = VARIANTES_BLOQUE[$tipo] ?? [];
    if (is_string($pedida) && in_array($pedida, $validas, true)) return $pedida;
    foreach (tema_cadena() as $tema) {
        $v = temas_disponibles()[$tema]['variantes'][$tipo] ?? null;
        if (is_string($v) && in_array($v, $validas, true)) return $v;
    }
    return null;
}
