<?php
/**
 * Conexión de la web con la API de INGELOP. ÚNICO lugar donde se define su dirección.
 *
 *   Local:       http://localhost:4000/api/v1
 *   Producción:  https://<tu-servicio>.onrender.com/api/v1   (siempre HTTPS si la web usa HTTPS)
 *
 * En el servidor también se puede definir con la variable de entorno API_URL (tiene prioridad).
 * Dejar vacío ('') para no usar la API: la web muestra los servicios fijos de config.php
 * y el formulario se procesa solo con PHP.
 *
 * Importante: el dominio de esta web debe estar en CORS_ORIGIN del backend, o registrado con su dirección en
 * la intranet («Página web → Mis webs»): las webs activas de esa lista se aceptan solas.
 */

declare(strict_types=1);

/** Íconos que se pueden asignar a un servicio desde la intranet (nombres de includes/iconos.php) */
const ICONOS_SERVICIO = ['lupa', 'carpeta', 'compas', 'casco', 'check', 'chat', 'edificio', 'agua', 'via', 'rayo', 'represa', 'escudo', 'regla', 'usuario', 'flecha'];

define('API_URL', rtrim(getenv('API_URL') !== false ? (string) getenv('API_URL') : 'http://localhost:4000/api/v1', '/'));

// Qué web de «Mis webs» es esta copia de la carpeta web/: su identificador, ej. 'obras' (se ve en la intranet).
// Vacío = la web principal (INGELOP), como siempre. Igual que API_URL: variable de entorno SITIO, o se cambia
// aquí el valor por defecto en un hosting que no permite variables de entorno (InfinityFree).
define('SITIO', strtolower(trim(getenv('SITIO') !== false ? (string) getenv('SITIO') : '')));

/** Ruta de la API con la web de esta copia (?sitio=…); sin SITIO queda igual que antes */
function ruta_sitio(string $ruta): string
{
    return SITIO === '' ? $ruta : $ruta . (str_contains($ruta, '?') ? '&' : '?') . 'sitio=' . rawurlencode(SITIO);
}

// Dirección que usa el PROPIO SERVIDOR PHP para leer la API. Normalmente es la misma (InfinityFree, Render).
// Solo cambia dentro de Docker, donde "localhost" es el contenedor: ver docker-compose.yml.
define('API_URL_SERVIDOR', rtrim(getenv('API_URL_SERVIDOR') !== false ? (string) getenv('API_URL_SERVIDOR') : API_URL, '/'));

// Dirección de la intranet. Solo ella (además de la propia web) puede mostrar estas páginas dentro de su editor,
// para comparar «Ahora en la web» con «Con tus cambios». Ningún otro sitio puede incrustarlas.
// Admite varias direcciones separadas por comas (p. ej. la intranet de desarrollo en :5173 y en :5174).
define('INTRANET_URL', trim(getenv('INTRANET_URL') !== false ? (string) getenv('INTRANET_URL') : 'http://localhost:5173'));

/** Orígenes válidos (esquema://host[:puerto]) de INTRANET_URL, sin repetir; los que no son URL se descartan */
function origenes_intranet(): array
{
    $origenes = [];
    foreach (preg_split('/[\s,]+/', INTRANET_URL, -1, PREG_SPLIT_NO_EMPTY) as $url) {
        $p = parse_url(rtrim($url, '/'));
        if (!is_array($p) || !in_array($p['scheme'] ?? '', ['http', 'https'], true) || !preg_match('/^[a-z0-9.-]+$/i', $p['host'] ?? '')) continue;
        $origenes[] = $p['scheme'] . '://' . $p['host'] . (isset($p['port']) ? ':' . (int) $p['port'] : '');
    }
    return array_values(array_unique($origenes));
}

/** Primer origen de la intranet, o '' si no hay ninguno válido */
function origen_intranet(): string
{
    return origenes_intranet()[0] ?? '';
}

// frame-ancestors reemplaza a X-Frame-Options en los navegadores: solo la web y la intranet pueden incrustarla
if (PHP_SAPI !== 'cli' && !headers_sent()) {
    $origenes = origenes_intranet();
    header("Content-Security-Policy: frame-ancestors 'self'" . ($origenes ? ' ' . implode(' ', $origenes) : ''));
}

// ---------------------------------------------------------------------------
// Contenido editable desde la intranet (datos de contacto publicados y proyectos realizados).
// El PHP lo pide a la API ANTES de enviar la página (lo ven Google y los visitantes sin esperar).
//
//  - Tiempo máximo de espera: 3 s.
//  - Si la API responde bien, se usa y se actualiza la copia de respaldo.
//  - Si no responde, se usa la copia de respaldo; y durante 60 s no se vuelve a intentar,
//    para que los visitantes no esperen 3 s cada uno mientras la API está caída o "dormida".
//  - La copia vive en storage/cache/ (bloqueada al navegador por storage/.htaccess y fuera de Git).
// ---------------------------------------------------------------------------

const API_TIEMPO_MAX = 3;          // segundos
const API_PAUSA_TRAS_FALLO = 60;   // segundos
define('CACHE_DIR', dirname(__DIR__) . '/storage/cache');
// Una copia por web: si dos webs compartieran la carpeta storage/, nunca se mezclan sus contenidos
define('CACHE_NOMBRE', SITIO === '' ? 'web' : 'web-' . preg_replace('/[^a-z0-9-]/', '_', SITIO));
define('CACHE_WEB', CACHE_DIR . '/' . CACHE_NOMBRE . '.json');
define('CACHE_FALLO', CACHE_DIR . '/' . CACHE_NOMBRE . '.fallo');

/**
 * Datos publicados y proyectos realizados: ['datos' => [clave => valor], 'proyectos' => [...]].
 * null si no hay API configurada ni copia de respaldo (la web usa entonces los valores de config.php).
 */
function contenido_web(): ?array
{
    static $cargado = false, $contenido = null;
    if ($cargado) return $contenido;
    $cargado = true;

    if (isset($_GET['vista_previa'])) {
        header('Cache-Control: no-store, private');
        header('Referrer-Policy: no-referrer');
        header('X-Robots-Tag: noindex, nofollow');
        $token = (string) $_GET['vista_previa'];
        $contenido = preg_match('/^[a-zA-Z0-9_.-]{20,2000}$/', $token) ? pedir_api('/cms/vista-previa/' . rawurlencode($token)) : null;
        if ($contenido === null) {
            http_response_code(401);
            exit('La vista previa expiró o no está disponible. Genera un nuevo enlace desde la intranet.');
        }
        return $contenido; // los borradores nunca se guardan en la caché pública
    }

    if (API_URL === '') return null;
    if (!is_dir(CACHE_DIR)) @mkdir(CACHE_DIR, 0750, true);

    $enPausa = is_file(CACHE_FALLO) && time() - (int) @filemtime(CACHE_FALLO) < API_PAUSA_TRAS_FALLO;
    if (!$enPausa) {
        $respuesta = pedir_api(ruta_sitio('/web'));
        if ($respuesta !== null && is_array($respuesta['datos'] ?? null) && is_array($respuesta['proyectos'] ?? null)) {
            guardar_copia($respuesta);
            @unlink(CACHE_FALLO);
            return $contenido = $respuesta;
        }
        @touch(CACHE_FALLO);
    }
    return $contenido = leer_copia();
}

/** GET a la API con tiempo límite; devuelve el JSON decodificado o null si falla */
function pedir_api(string $ruta): ?array
{
    $url = API_URL_SERVIDOR . $ruta;
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => API_TIEMPO_MAX,
            CURLOPT_TIMEOUT        => API_TIEMPO_MAX,
            CURLOPT_HTTPHEADER     => ['Accept: application/json'],
            CURLOPT_USERAGENT      => 'INGELOP-web',
        ]);
        $cuerpo = curl_exec($ch);
        $codigo = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
    } else {
        $contexto = stream_context_create(['http' => ['timeout' => API_TIEMPO_MAX, 'ignore_errors' => true, 'header' => "Accept: application/json\r\n"]]);
        $cuerpo = @file_get_contents($url, false, $contexto);
        $codigo = isset($http_response_header[0]) && preg_match('/\s(\d{3})\s/', $http_response_header[0], $m) ? (int) $m[1] : 0;
    }
    if ($cuerpo === false || $codigo !== 200) return null;
    $json = json_decode((string) $cuerpo, true);
    return is_array($json) ? $json : null;
}

/** Escribe la copia de forma atómica (archivo temporal + rename) para no dejarla a medias */
function guardar_copia(array $contenido): void
{
    $tmp = CACHE_WEB . '.' . bin2hex(random_bytes(4)) . '.tmp';
    if (@file_put_contents($tmp, json_encode($contenido, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)) !== false) {
        @rename($tmp, CACHE_WEB);
    }
    @unlink($tmp);
}

function leer_copia(): ?array
{
    // Sin vencimiento: si la API está caída, la web muestra la última versión buena aunque sea antigua.
    // (Una publicación retirada puede seguir viéndose hasta que la API vuelva a responder.)
    if (!is_file(CACHE_WEB)) return null;
    $json = json_decode((string) @file_get_contents(CACHE_WEB), true);
    return is_array($json) ? $json : null;
}
