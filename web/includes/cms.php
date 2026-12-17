<?php
declare(strict_types=1);

/**
 * Lista blanca de tipografías permitidas en textos enriquecidos del CMS.
 * Debe mantenerse idéntica a FUENTES_WEB en backend/src/modules/cms/cms.html.ts.
 */
const FUENTES_WEB = [
    'inherit',
    'Arial, sans-serif',
    'Verdana, sans-serif',
    "'Trebuchet MS', sans-serif",
    'Georgia, serif',
    "'Times New Roman', serif",
    "'Courier New', monospace",
    'Montserrat, sans-serif',
    'Roboto, sans-serif',
    'Lora, serif',
    "'Playfair Display', serif",
];

/** Normaliza comillas y espacios de font-family para compararlo con FUENTES_WEB */
function cms_html_clave_fuente(string $valor): string
{
    $partes = [];
    foreach (explode(',', $valor) as $parte) {
        $t = trim($parte);
        $len = strlen($t);
        if ($len >= 2 && (($t[0] === "'" && $t[$len - 1] === "'") || ($t[0] === '"' && $t[$len - 1] === '"'))) {
            $t = substr($t, 1, -1);
        }
        $t = (string) preg_replace('/\s+/', ' ', trim($t));
        $partes[] = strtolower($t);
    }
    return implode(', ', $partes);
}

/** Valida un color CSS permitido (#rgb, #rrggbb, rgb/rgba numérico o var(--marca-50..900)) */
function cms_html_color_valido(string $valor): bool
{
    if (preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i', $valor)) return true;
    $c = '(?:25[0-5]|2[0-4]\d|[01]?\d?\d)';
    if (preg_match('/^rgb\(\s*' . $c . '\s*,\s*' . $c . '\s*,\s*' . $c . '\s*\)$/i', $valor)) return true;
    if (preg_match('/^rgba\(\s*' . $c . '\s*,\s*' . $c . '\s*,\s*' . $c . '\s*,\s*(?:0(?:\.\d{1,4})?|1(?:\.0{1,4})?|\.\d{1,4})\s*\)$/i', $valor)) return true;
    return (bool) preg_match('/^var\(\s*--marca-(?:50|[1-9]00)\s*\)$/', $valor);
}

/** Filtra un atributo style según la lista blanca de propiedades y la etiqueta */
function cms_html_style_seguro(string $style, string $tag): string
{
    static $mapaFuentes = null;
    if ($mapaFuentes === null) {
        $mapaFuentes = [];
        foreach (FUENTES_WEB as $f) {
            $mapaFuentes[cms_html_clave_fuente($f)] = $f;
        }
    }
    $sinComentarios = (string) preg_replace('~/\*.*?\*/~s', '', $style);
    if (trim($sinComentarios) === '') return '';
    $decls = [];
    $enBloque = ($tag === 'p' || $tag === 'li');
    foreach (explode(';', $sinComentarios) as $parte) {
        $pos = strpos($parte, ':');
        if ($pos === false) continue;
        $prop = strtolower(trim(substr($parte, 0, $pos)));
        $val = trim(substr($parte, $pos + 1));
        if ($prop === '' || $val === '') continue;
        switch ($prop) {
            case 'color':
            case 'background-color':
                if (cms_html_color_valido($val)) $decls[$prop] = $val;
                break;
            case 'font-family':
                $clave = cms_html_clave_fuente($val);
                if (isset($mapaFuentes[$clave])) $decls[$prop] = $mapaFuentes[$clave];
                break;
            case 'font-size':
                if (preg_match('/^(?:[1-8]\d|9[0-6])px$/i', $val)) $decls[$prop] = strtolower($val);
                break;
            case 'text-align':
                if ($enBloque && preg_match('/^(?:left|center|right|justify)$/i', $val)) $decls[$prop] = strtolower($val);
                break;
            case 'line-height':
                if ($enBloque && preg_match('/^(?:[12](?:\.\d{1,2})?|3(?:\.0{1,2})?)$/', $val)) $decls[$prop] = $val;
                break;
            case 'font-weight':
                if (preg_match('/^(?:bold|700|normal|400)$/i', $val)) $decls[$prop] = strtolower($val);
                break;
            case 'font-style':
                if (preg_match('/^(?:italic|normal)$/i', $val)) $decls[$prop] = strtolower($val);
                break;
            case 'text-decoration':
            case 'text-decoration-line':
                if (preg_match('/^(?:none|underline|line-through|underline\s+line-through|line-through\s+underline)$/i', $val)) {
                    $decls[$prop] = strtolower((string) preg_replace('/\s+/', ' ', $val));
                }
                break;
        }
    }
    $pares = [];
    foreach ($decls as $k => $v) $pares[] = $k . ':' . $v;
    return implode(';', $pares);
}

/** Recorre un nodo DOM reconstruyendo solo etiquetas/estilos permitidos y escapando texto */
function cms_html_recorrer(DOMNode $nodo, array $permitidas, array $descartarConContenido): string
{
    if ($nodo->nodeType === XML_TEXT_NODE) {
        return htmlspecialchars((string) $nodo->nodeValue, ENT_NOQUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
    if ($nodo->nodeType !== XML_ELEMENT_NODE || !($nodo instanceof DOMElement)) {
        return '';
    }
    $tag = strtolower($nodo->nodeName);
    if (in_array($tag, $descartarConContenido, true)) {
        return '';
    }
    $styleBruto = $nodo->hasAttribute('style') ? $nodo->getAttribute('style') : '';
    if ($tag === 'div') {
        $tag = 'p';
    } elseif ($tag === 'font') {
        $tag = 'span';
        $prefijo = [];
        if ($nodo->hasAttribute('color')) {
            $c = trim($nodo->getAttribute('color'));
            if ($c !== '' && !preg_match('/[;{}]/', $c)) $prefijo[] = 'color: ' . $c;
        }
        if ($nodo->hasAttribute('face')) {
            $f = trim($nodo->getAttribute('face'));
            if ($f !== '' && !preg_match('/[;{}]/', $f)) $prefijo[] = 'font-family: ' . $f;
        }
        if ($prefijo) {
            $styleBruto = implode('; ', $prefijo) . ($styleBruto !== '' ? '; ' . $styleBruto : '');
        }
    }
    $hijos = '';
    foreach ($nodo->childNodes as $hijo) {
        $hijos .= cms_html_recorrer($hijo, $permitidas, $descartarConContenido);
    }
    if (!in_array($tag, $permitidas, true)) {
        return $hijos;
    }
    $styleLimpio = cms_html_style_seguro($styleBruto, $tag);
    $attr = $styleLimpio !== '' ? ' style="' . htmlspecialchars($styleLimpio, ENT_COMPAT | ENT_SUBSTITUTE, 'UTF-8') . '"' : '';
    if ($tag === 'br') {
        return '<br' . $attr . '>';
    }
    return '<' . $tag . $attr . '>' . $hijos . '</' . $tag . '>';
}

/**
 * Defensa en profundidad: vuelve a aplicar la lista blanca de etiquetas y estilos con DOMDocument.
 * Nunca se imprime HTML enriquecido sin pasar por aquí. Si solo queda vacío/espacios, devuelve ''.
 */
function cms_html_seguro(string $html): string
{
    $html = str_replace("\0", '', $html);
    if (trim($html) === '') return '';
    if (!class_exists('DOMDocument')) return '';
    $dom = new DOMDocument('1.0', 'UTF-8');
    $previo = libxml_use_internal_errors(true);
    $ok = $dom->loadHTML(
        '<?xml encoding="utf-8"?><body>' . $html . '</body>',
        LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD | LIBXML_NONET
    );
    libxml_clear_errors();
    libxml_use_internal_errors($previo);
    if (!$ok) return '';
    $permitidas = ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'sub', 'sup', 'span', 'ul', 'ol', 'li'];
    $descartar = ['script', 'style', 'iframe', 'object', 'svg', 'math'];
    $salida = '';
    foreach ($dom->childNodes as $nodo) {
        $salida .= cms_html_recorrer($nodo, $permitidas, $descartar);
    }
    $resultado = trim($salida);
    if ($resultado === '') return '';
    $sinEtiquetas = (string) preg_replace('/<[^>]*>/', '', $resultado);
    $sinEspacios = preg_replace('/(?:&nbsp;|&#160;|&#xa0;|\x{00A0}|\x{200B}|\s)+/iu', '', $sinEtiquetas);
    if ($sinEspacios === null || $sinEspacios === '') return '';
    $largo = function_exists('mb_strlen') ? mb_strlen($resultado, 'UTF-8') : strlen($resultado);
    if ($largo > 20000) return '';
    return $resultado;
}

/**
 * URL de Google Fonts (un solo <link>) con las tipografías opcionales usadas en la página actual.
 * En el editor (vista previa) se cargan las cuatro para que se vean al instante al elegirlas.
 */
function cms_google_fonts_url(?array $doc): string
{
    $catalogo = [
        'Montserrat'       => 'Montserrat:ital,wght@0,400;0,700;1,400;1,700',
        'Roboto'           => 'Roboto:ital,wght@0,400;0,700;1,400;1,700',
        'Lora'             => 'Lora:ital,wght@0,400;0,700;1,400;1,700',
        'Playfair Display' => 'Playfair+Display:ital,wght@0,400;0,700;1,400;1,700',
    ];
    if (cms_en_editor()) {
        return 'https://fonts.googleapis.com/css2?family=' . implode('&family=', array_values($catalogo)) . '&display=swap';
    }
    if ($doc === null) return '';
    $trozos = [];
    if (is_array($doc['camposHtml'] ?? null)) {
        foreach ($doc['camposHtml'] as $v) {
            if (is_string($v) && $v !== '') $trozos[] = $v;
        }
    }
    if (is_array($doc['listas'] ?? null)) {
        foreach ($doc['listas'] as $lista) {
            if (!is_array($lista)) continue;
            foreach ($lista as $t) {
                if (!is_array($t)) continue;
                if (is_string($t['tituloHtml'] ?? null) && $t['tituloHtml'] !== '') $trozos[] = $t['tituloHtml'];
                if (is_string($t['textoHtml'] ?? null) && $t['textoHtml'] !== '') $trozos[] = $t['textoHtml'];
            }
        }
    }
    if (is_array($doc['bloques'] ?? null)) {
        foreach ($doc['bloques'] as $b) {
            if (!is_array($b) || !($b['visible'] ?? true)) continue;
            if (is_string($b['tituloHtml'] ?? null) && $b['tituloHtml'] !== '') $trozos[] = $b['tituloHtml'];
            if (is_string($b['textoHtml'] ?? null) && $b['textoHtml'] !== '') $trozos[] = $b['textoHtml'];
            if (is_array($b['tarjetas'] ?? null)) {
                foreach ($b['tarjetas'] as $t) {
                    if (!is_array($t)) continue;
                    if (is_string($t['tituloHtml'] ?? null) && $t['tituloHtml'] !== '') $trozos[] = $t['tituloHtml'];
                    if (is_string($t['textoHtml'] ?? null) && $t['textoHtml'] !== '') $trozos[] = $t['textoHtml'];
                }
            }
        }
    }
    if (!$trozos) return '';
    $html = implode("\n", $trozos);
    $usadas = [];
    foreach ($catalogo as $nombre => $spec) {
        if (preg_match('/(?:font-family\s*:\s*|face\s*=\s*["\']\s*)["\']?(?:&quot;)?' . preg_quote($nombre, '/') . '\b/i', $html)) {
            $usadas[] = $spec;
        }
    }
    if (!$usadas) return '';
    return 'https://fonts.googleapis.com/css2?family=' . implode('&family=', $usadas) . '&display=swap';
}

function cms_documento(string $clave): ?array
{
    $doc = contenido_web()['cms'][$clave] ?? null;
    return is_array($doc) ? $doc : null;
}

// ---------- Páginas originales editables sobre su plantilla (tipo "plantilla") ----------

/** El contenido editado de la página actual, si es una de las originales; null = todo como viene en la plantilla */
function cms_plantilla(): ?array
{
    global $pagina;
    $doc = cms_documento('pagina.' . ($pagina ?? ''));
    return ($doc['tipo'] ?? '') === 'plantilla' ? $doc : null;
}

/** true dentro del editor de la intranet (vista previa): los textos y fotos llevan sus marcas */
function cms_en_editor(): bool
{
    return isset($_GET['vista_previa']);
}

/** Lo que va *entre asteriscos* se pinta con el color de la marca */
function cms_resaltar(string $html): string
{
    return (string) preg_replace('/\*([^*\n]+)\*/u', '<span class="resaltado">$1</span>', $html);
}

/** Igual que cms_resaltar, pero sobre HTML ya limpio sin romper etiquetas */
function cms_resaltar_html(string $html): string
{
    return (string) preg_replace('/\*([^*\n<>]+)\*/u', '<span class="resaltado">$1</span>', $html);
}

/**
 * Texto editable de una página original: el cambiado en la intranet o, si no, el que trae la plantilla.
 * $largo: admite varios renglones. En el editor se marca para editarlo en la misma página.
 */
function txt(string $clave, string $defecto, string $etiqueta = '', bool $largo = false): string
{
    $plantilla = cms_plantilla();
    $ricoBruto = $plantilla['camposHtml'][$clave] ?? null;
    $rico = is_string($ricoBruto) && $ricoBruto !== '' ? cms_html_seguro($ricoBruto) : '';
    if ($rico !== '') {
        if (!cms_en_editor()) return $rico;
        return '<span data-campo="' . e($clave) . '" data-etiqueta="' . e($etiqueta) . '" data-defecto="' . e($defecto) . '"'
            . ($largo ? ' data-largo' : '') . ' data-rico>' . $rico . '</span>';
    }
    $v = $plantilla['campos'][$clave] ?? null;
    $valor = is_string($v) ? $v : $defecto;
    $html = cms_resaltar(e($valor));
    if ($largo) $html = nl2br($html, false);
    if (!cms_en_editor()) return $html;
    return '<span data-campo="' . e($clave) . '" data-etiqueta="' . e($etiqueta) . '" data-defecto="' . e($defecto) . '"'
        . ($largo ? ' data-largo' : '') . '>' . $html . '</span>';
}

/** Foto editable de una página original: la elegida en la intranet o la que trae la plantilla (URL sin escapar) */
function foto_web(string $clave, string $defecto): string
{
    $id = cms_plantilla()['fotos'][$clave] ?? null;
    return is_int($id) && $id > 0 ? cms_medio_url($id) : $defecto;
}

/** Atributos de una foto editable (solo en el editor) */
function foto_attr(string $clave, string $etiqueta, string $defecto): string
{
    if (!cms_en_editor()) return '';
    return ' data-foto="' . e($clave) . '" data-etiqueta="' . e($etiqueta) . '" data-foto-url="' . e(foto_web($clave, $defecto)) . '" data-foto-defecto="' . e($defecto) . '"';
}

/** Normaliza una lista de tarjetas al formato estándar (id, titulo, texto, items, icono, medioId) */
function cms_normalizar_tarjetas(array $tarjetas): array
{
    $resultado = [];
    foreach (array_values($tarjetas) as $i => $t) {
        if (!is_array($t)) continue;
        $items = [];
        if (is_array($t['items'] ?? null)) {
            foreach ($t['items'] as $item) {
                $s = trim((string) $item);
                if ($s !== '') $items[] = $s;
            }
        }
        $icono = is_string($t['icono'] ?? null) && preg_match('/^[a-z-]{0,30}$/', $t['icono']) ? $t['icono'] : '';
        $medioId = isset($t['medioId']) && is_numeric($t['medioId']) && (int) $t['medioId'] > 0 ? (int) $t['medioId'] : null;
        $id = isset($t['id']) && is_string($t['id']) && $t['id'] !== '' ? $t['id'] : 't-' . ($i + 1);
        $resultado[] = [
            'id'         => $id,
            'titulo'     => (string) ($t['titulo'] ?? ''),
            'texto'      => (string) ($t['texto'] ?? ''),
            'tituloHtml' => is_string($t['tituloHtml'] ?? null) ? $t['tituloHtml'] : '',
            'textoHtml'  => is_string($t['textoHtml'] ?? null) ? $t['textoHtml'] : '',
            'items'      => $items,
            'icono'      => $icono,
            'medioId'    => $medioId,
        ];
    }
    return $resultado;
}

/** Lista editable de tarjetas de una página original: la cambiada en la intranet o la que trae la plantilla */
function lista_web(string $clave, array $defecto, string $etiqueta = ''): array
{
    $guardada = cms_plantilla()['listas'][$clave] ?? null;
    return cms_normalizar_tarjetas(is_array($guardada) ? $guardada : $defecto);
}

/** Atributos de una lista editable de tarjetas (solo en el editor) */
function lista_attr(string $clave, string $etiqueta, array $defecto): string
{
    if (!cms_en_editor()) return '';
    $json = json_encode(cms_normalizar_tarjetas($defecto), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    return ' data-lista="' . e($clave) . '" data-etiqueta="' . e($etiqueta) . '" data-lista-defecto="' . e((string) $json) . '"';
}

// ---------- Orden y visibilidad de las partes de una página original ----------
// Cada parte se captura con parte()/fin_parte() y se imprime al final, con imprimir_partes(),
// en el orden elegido en la intranet. Las ocultas no salen en la web; en el editor salen atenuadas.

$GLOBALS['PARTES'] = [];

function parte(string $id): void
{
    $GLOBALS['PARTE_ACTUAL'] = $id;
    ob_start();
}

function fin_parte(): void
{
    $GLOBALS['PARTES'][$GLOBALS['PARTE_ACTUAL']] = (string) ob_get_clean();
}

function imprimir_partes(): void
{
    $partes = $GLOBALS['PARTES'];
    $doc = cms_plantilla();
    $bloques = [];
    foreach (($doc['bloques'] ?? []) as $b) {
        if (is_array($b) && !empty($b['id']) && is_string($b['id'])) {
            $bloques[$b['id']] = $b;
        }
    }
    $partesIds = array_keys($partes);
    $bloquesIds = array_keys($bloques);
    $todos = array_merge($partesIds, $bloquesIds);
    $orden = array_values(array_filter((array) ($doc['orden'] ?? []), fn ($id) => is_string($id) && in_array($id, $todos, true)));
    foreach ($partesIds as $i => $id) {
        if (in_array($id, $orden, true)) continue;
        $pos = 0;
        for ($j = $i - 1; $j >= 0; $j--) {
            $idx = array_search($partesIds[$j], $orden, true);
            if ($idx !== false) { $pos = $idx + 1; break; }
        }
        array_splice($orden, $pos, 0, [$id]);
    }
    foreach ($bloquesIds as $id) {
        if (!in_array($id, $orden, true)) $orden[] = $id;
    }
    $ocultas = array_filter((array) ($doc['ocultas'] ?? []), 'is_string');
    $previa = cms_en_editor();

    foreach ($orden as $id) {
        if (isset($bloques[$id])) {
            $b = $bloques[$id];
            $GLOBALS['CMS_TITULO_PRINCIPAL'] = false;
            $html = cms_bloque_html($b);
            if ($b['visible'] ?? true) {
                echo $html;
            } elseif ($previa) {
                echo '<div class="parte-oculta" data-oculta="' . e($id) . '">' . $html . '</div>';
            }
            continue;
        }
        if (!in_array($id, $ocultas, true)) { echo $partes[$id]; continue; }
        if ($previa) echo '<div class="parte-oculta" data-oculta="' . e($id) . '">' . $partes[$id] . '</div>';
    }
}

/** Atributos de una parte de la página (solo en el editor): al hacer clic, la intranet abre esa parte */
function seccion(string $id, string $nombre): string
{
    return cms_en_editor() ? ' data-seccion="' . e($id) . '" data-seccion-nombre="' . e($nombre) . '"' : '';
}

function cms_url(string $slug): string
{
    if ($slug === 'inicio') return 'index.php';
    if (in_array($slug, ['nosotros', 'servicios', 'proyectos', 'contacto'], true)) return $slug . '.php';
    return 'pagina.php?slug=' . rawurlencode($slug);
}

function cms_medio_url(?int $id): string
{
    if (!$id) return '';
    $url = API_URL . '/cms/medios/' . $id . '/archivo';
    if (isset($_GET['vista_previa'])) $url .= '?vista_previa=' . rawurlencode((string) $_GET['vista_previa']);
    return $url;
}

function cms_alt(int $id): string
{
    foreach ((contenido_web()['medios'] ?? []) as $medio) {
        if ((int) $medio['id'] === $id) return (string) ($medio['textoAlternativo'] ?? '');
    }
    return '';
}

function cms_enlace_seguro(string $url): bool
{
    return (bool) preg_match('~^(https://[^\s]+|[a-z0-9-]+\.php(?:[?#][a-zA-Z0-9%=&_#.-]*)?)$~', $url);
}

/** HTML de un bloque, dibujado por el tema activo (partes/<tipo>[-<variante>].php) */
function cms_bloque_html(array $b): string
{
    global $pagina, $datos, $errores, $enviado, $servicios, $tipos, $tiposCliente, $maxPhpMb, $adjuntoPerdido, $error, $mapa;
    ob_start();
    $permitidos = ['texto', 'servicios', 'portafolio', 'credibilidad', 'contacto', 'portada', 'tarjetas', 'cta', 'galeria', 'preguntas'];
    $tipo = in_array($b['tipo'] ?? '', $permitidos, true) ? $b['tipo'] : 'texto';
    // Sin variante (ni del bloque ni del tema) se dibuja como siempre: partes/<tipo>.php
    $variante = tema_variante($tipo, $b['variante'] ?? null);
    require tema_archivo('partes/' . $tipo . ($variante !== null ? '-' . $variante : '') . '.php');
    return (string) ob_get_clean();
}

/** Clase de fondo de un bloque según lo elegido en el editor ('blanco', 'suave' o 'marca') */
function cms_bloque_fondo(array $b): string
{
    return match ($b['fondo'] ?? 'blanco') {
        'suave' => ' seccion--suave',
        'marca' => ' seccion--oscura',
        default => '',
    };
}

/**
 * Dibuja una página hecha con bloques. Cada tipo de bloque lo dibuja el tema activo con
 * temas/<tema>/partes/<tipo>.php (texto, servicios, portafolio, credibilidad, contacto), que recibe $b.
 */
function cms_renderizar(array $doc): void
{
    // Fuera del editor de la intranet (enlace abierto en otra pestaña) se avisa que es un borrador
    if (isset($_GET['vista_previa'])) echo '<div class="contenedor aviso-borrador" role="status"><p class="alerta">Vista previa: así se verá la página con los cambios guardados en la intranet. Los visitantes ven la versión publicada.</p></div>';
    $GLOBALS['CMS_TITULO_PRINCIPAL'] = true;
    foreach (($doc['bloques'] ?? []) as $b) {
        if (!($b['visible'] ?? false)) continue;
        echo cms_bloque_html($b);
    }
}

/** En la vista previa, cada bloque sabe cuál es para que la intranet lo abra al hacer clic */
function cms_bloque_marca(array $b): string
{
    return isset($_GET['vista_previa']) && preg_match('/^[A-Za-z0-9_-]{1,80}$/', (string) ($b['id'] ?? '')) ? ' data-bloque="' . e((string) $b['id']) . '"' : '';
}

/** Título (el primero de la página es h1), párrafos y foto de un bloque */
function cms_bloque_textos(array $b): void
{
    cms_bloque_titulo($b);
    cms_bloque_parrafos($b);
    if (!empty($b['medioId'])) {
        echo '<img class="cms-imagen" src="' . e(cms_medio_url((int) $b['medioId'])) . '" alt="' . e(cms_alt((int) $b['medioId'])) . '" loading="lazy">';
    }
}

/**
 * Devuelve el HTML seguro de "{$campo}Html" si existe y no queda vacío, o el texto plano escapado.
 * Con $parrafos=true, el HTML rico se envuelve en <div class="texto-rico"> y el texto plano en <p> con nl2br.
 */
function cms_texto_rico(array $x, string $campo, bool $parrafos = false): string
{
    $bruto = $x[$campo . 'Html'] ?? null;
    $rico = is_string($bruto) && $bruto !== '' ? cms_html_seguro($bruto) : '';
    if ($rico !== '') {
        return $parrafos ? '<div class="texto-rico">' . $rico . '</div>' : cms_resaltar_html($rico);
    }
    $texto = (string) ($x[$campo] ?? '');
    if (!$parrafos) return $texto !== '' ? cms_resaltar(e($texto)) : '';
    $out = '';
    foreach (preg_split('/\R\s*\R/', $texto) ?: [] as $parrafo) {
        if (trim($parrafo) !== '') $out .= '<p>' . nl2br(e($parrafo)) . '</p>';
    }
    return $out;
}

/** true si el bloque tiene título o texto visible (plano o enriquecido) */
function cms_bloque_tiene_cabecera(array $b): bool
{
    return cms_texto_rico($b, 'titulo', false) !== '' || cms_texto_rico($b, 'texto', true) !== '';
}

/** Solo el título del bloque (el primero de la página es h1) */
function cms_bloque_titulo(array $b): void
{
    $tag = ($GLOBALS['CMS_TITULO_PRINCIPAL'] ?? true) ? 'h1' : 'h2';
    $titulo = cms_texto_rico($b, 'titulo', false);
    if ($titulo !== '') { echo '<' . $tag . '>' . $titulo . '</' . $tag . '>'; $GLOBALS['CMS_TITULO_PRINCIPAL'] = false; }
}

/** Solo los párrafos del bloque (una línea en blanco separa párrafos; o HTML seguro si existe textoHtml) */
function cms_bloque_parrafos(array $b): void
{
    echo cms_texto_rico($b, 'texto', true);
}

/** Foto del bloque: [url, texto alternativo] o null si no tiene */
function cms_bloque_foto(array $b): ?array
{
    return empty($b['medioId']) ? null : [cms_medio_url((int) $b['medioId']), cms_alt((int) $b['medioId'])];
}

/** Botón del bloque, solo si lleva a una página de la web o a una dirección https */
function cms_bloque_boton(array $b): void
{
    $url = (string) ($b['botonUrl'] ?? '');
    if (!empty($b['botonTexto']) && cms_enlace_seguro($url)) echo '<p><a class="boton boton--primario" href="' . e($url) . '">' . e($b['botonTexto']) . '</a></p>';
}

/**
 * Solo en la vista previa y dentro del editor de la intranet (header.php la llama). Comunica la página con el
 * editor con postMessage, siempre limitado al origen de INTRANET_URL:
 *  - avisa dónde está mirando la persona (para volver al mismo punto cuando la vista se actualiza);
 *  - aplica al instante el diseño y la paleta que se están eligiendo;
 *  - al hacer clic en un bloque, pide a la intranet que lo abra para editarlo.
 */
function cms_script_editor(): void
{
    $origenes = origenes_intranet();
    if (!$origenes) return;
    echo '<style>'
        . 'html.en-editor{scroll-behavior:auto}'
        . 'html.en-editor .aviso-borrador{display:none}'
        . 'html.en-editor [data-bloque],html.en-editor [data-seccion]{cursor:pointer;position:relative}'
        . 'html.en-editor [data-bloque]:hover,html.en-editor [data-seccion]:hover{outline:4px dashed var(--marca-500);outline-offset:-8px}'
        . 'html.en-editor [data-bloque]:hover::after,html.en-editor [data-seccion]:hover::after{content:"\270E  Editar: " attr(data-seccion-nombre);position:absolute;top:16px;right:16px;z-index:40;'
        . 'background:var(--marca-600);color:#fff;font:700 20px/1 system-ui,sans-serif;padding:12px 18px;border-radius:10px;box-shadow:0 6px 16px rgb(0 0 0/.2);pointer-events:none}'
        . 'html.en-editor [data-bloque]:hover::after{content:"\270E  Editar este bloque"}'
        . 'html.en-editor [data-campo]{cursor:text;border-radius:4px;transition:box-shadow .15s}'
        . 'html.en-editor [data-campo]:hover{box-shadow:0 0 0 2px rgb(var(--marca-400-rgb) / .9)}'
        . 'html.en-editor [data-campo]:focus{outline:none;box-shadow:0 0 0 3px var(--marca-500);background:rgb(var(--marca-500-rgb) / .08)}'
        . 'html.en-editor [data-revelar]{opacity:1!important;transform:none!important}'
        . 'html.en-editor .parte-oculta{position:relative;opacity:.35;filter:grayscale(1)}'
        . 'html.en-editor .parte-oculta::before{content:"Oculta: no se ve en la web";position:absolute;top:16px;left:16px;z-index:41;background:#202625;color:#fff;font:700 18px/1 system-ui,sans-serif;padding:10px 14px;border-radius:8px}'
        . '</style>';
    // Temas instalados (carpetas de temas/) y sus hojas de estilo, para cambiar el aspecto al instante.
    // Si el tema nuevo trae su propio HTML, la intranet vuelve a cargar la vista enseguida.
    $estilosTemas = [];
    foreach (array_keys(temas_disponibles()) as $slug) $estilosTemas[$slug] = tema_estilos($slug);
    $disenos = json_encode($estilosTemas, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP);
    $paletas = json_encode(['verde', 'azul', 'petroleo', 'terracota', 'grafito', 'vino']);
    // Comunicación con el editor (siempre limitada al origen de la intranet)
    // «o» es el origen de la intranet que incrusta la página, solo si está en la lista permitida.
    echo '<script>(function(){if(window.parent===window)return;var O=' . json_encode($origenes, JSON_UNESCAPED_SLASHES) . ','
        . 'a=(location.ancestorOrigins&&location.ancestorOrigins[0])||(document.referrer?new URL(document.referrer).origin:""),'
        . 'o=O.indexOf(a)>=0?a:O[0],D=' . $disenos . ',P=' . $paletas . ';'
        . 'var r=document.documentElement;r.classList.add("en-editor");'
        . 'function avisar(m){window.parent.postMessage(m,o);}'
        // texto del campo <-> valor con *resaltado* y saltos de línea
        . 'function ser(el){var s="";el.childNodes.forEach(function(n){if(n.nodeType===3)s+=n.nodeValue;else if(n.nodeName==="BR")s+="\n";'
        . 'else if(n.classList&&n.classList.contains("resaltado"))s+="*"+n.textContent+"*";else s+=ser(n);});return s;}'
        . 'function ren(v,largo){var d=document.createElement("div");d.textContent=v;var h=d.innerHTML.replace(/\*([^*\n]+)\*/g,"<span class=\"resaltado\">$1</span>");return largo?h.replace(/\n/g,"<br>"):h;}'
        . 'function seccionDe(el){var s=el.closest("[data-seccion]");return s?s.getAttribute("data-seccion"):"";}'
        // inventario de la página para el panel del editor
        . 'function inventario(){var sec=[],vistos={};document.querySelectorAll("[data-seccion]").forEach(function(s){var id=s.getAttribute("data-seccion");if(vistos[id])return;vistos[id]=1;sec.push({id:id,nombre:s.getAttribute("data-seccion-nombre"),oculta:!!s.closest("[data-oculta]")});});'
        . 'var campos=[],ya={};document.querySelectorAll("[data-campo]").forEach(function(c){var k=c.getAttribute("data-campo");if(ya[k])return;ya[k]=1;'
        . 'campos.push({clave:k,etiqueta:c.getAttribute("data-etiqueta"),defecto:c.getAttribute("data-defecto"),valor:ser(c),largo:c.hasAttribute("data-largo"),seccion:seccionDe(c)});});'
        . 'var fotos=[];document.querySelectorAll("[data-foto]").forEach(function(f){fotos.push({clave:f.getAttribute("data-foto"),etiqueta:f.getAttribute("data-etiqueta"),'
        . 'url:new URL(f.getAttribute("data-foto-url"),location.href).href,defecto:new URL(f.getAttribute("data-foto-defecto"),location.href).href,seccion:seccionDe(f)});});'
        . 'var listas=[],yl={};document.querySelectorAll("[data-lista]").forEach(function(l){var k=l.getAttribute("data-lista");if(yl[k])return;yl[k]=1;var def=[];'
        . 'try{def=JSON.parse(l.getAttribute("data-lista-defecto")||"[]");}catch(err){}'
        . 'listas.push({clave:k,etiqueta:l.getAttribute("data-etiqueta"),defecto:Array.isArray(def)?def:[],seccion:seccionDe(l)});});'
        . 'avisar({tipo:"ingelop-inventario",secciones:sec,campos:campos,fotos:fotos,listas:listas});}'
        // escribir directamente sobre la página
        . 'function activar(){document.querySelectorAll("[data-campo]").forEach(function(c){c.setAttribute("contenteditable","true");c.setAttribute("spellcheck","true");'
        . 'c.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();if(c.hasAttribute("data-largo"))document.execCommand("insertLineBreak");}});'
        . 'c.addEventListener("paste",function(e){e.preventDefault();document.execCommand("insertText",false,(e.clipboardData||window.clipboardData).getData("text/plain"));});'
        . 'c.addEventListener("input",function(){var k=c.getAttribute("data-campo"),v=ser(c);'
        . 'document.querySelectorAll("[data-campo=\""+k+"\"]").forEach(function(x){if(x!==c)x.innerHTML=ren(v,x.hasAttribute("data-largo"));});'
        . 'avisar({tipo:"ingelop-campo-editado",clave:k,valor:v});});});}'
        . 'if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",activar);else activar();'
        . 'var t=0;window.addEventListener("scroll",function(){clearTimeout(t);t=setTimeout(function(){avisar({tipo:"ingelop-scroll",y:window.scrollY});},80);},{passive:true});'
        . 'window.addEventListener("message",function(e){if(e.origin!==o||!e.data)return;var d=e.data;'
        . 'if(d.tipo==="ingelop-ir"&&typeof d.y==="number"){window.scrollTo(0,d.y);}'
        . 'if(d.tipo==="ingelop-campo"&&typeof d.clave==="string"&&typeof d.valor==="string"){document.querySelectorAll("[data-campo]").forEach(function(x){'
        . 'if(x.getAttribute("data-campo")===d.clave&&x!==document.activeElement)x.innerHTML=ren(d.valor,x.hasAttribute("data-largo"));});}'
        . 'if(d.tipo==="ingelop-tema"&&document.body){var c=document.body.className;'
        . 'if(Object.prototype.hasOwnProperty.call(D,d.diseno)){c=c.replace(/\bdiseno-[a-z0-9-]+/,"diseno-"+d.diseno);'
        . 'var ant=document.querySelectorAll("link[data-tema-css]"),ref=document.querySelector("link[href*=\"conexion-api\"]");'
        . 'D[d.diseno].forEach(function(h){var l=document.createElement("link");l.rel="stylesheet";l.href=h;l.setAttribute("data-tema-css","");document.head.insertBefore(l,ref);});'
        . 'ant.forEach(function(l){l.remove();});}'
        . 'if(P.indexOf(d.paleta)>=0)c=c.replace(/\bpaleta-[a-z]+/,"paleta-"+d.paleta);document.body.className=c;}});'
        // clics: nada navega; un bloque o una parte se abre en el editor
        . 'document.addEventListener("click",function(e){var a=e.target.closest("a,button");if(a&&!e.target.closest("[data-campo]"))e.preventDefault();'
        . 'var b=e.target.closest("[data-bloque]");if(b){e.preventDefault();avisar({tipo:"ingelop-editar-bloque",bloque:b.getAttribute("data-bloque")});return;}'
        . 'var s=e.target.closest("[data-seccion]");if(s){if(a)e.preventDefault();avisar({tipo:"ingelop-editar-seccion",seccion:s.getAttribute("data-seccion"),campo:(e.target.closest("[data-campo]")||{getAttribute:function(){return null;}}).getAttribute("data-campo")});}},true);'
        . 'window.addEventListener("load",function(){inventario();avisar({tipo:"ingelop-lista"});});})();</script>';
}
