<?php
/**
 * Página Contacto: sesión, protección y envío del formulario (antes de dibujar nada).
 * La carga contacto.php (raíz); después se dibuja el tema (temas/<tema>/contacto.php).
 */
declare(strict_types=1);

session_start();
require_once __DIR__ . '/tema.php';

$servicios = array_column(SERVICIOS, 'titulo', 'slug');
// Mismos valores que la API (TipoMensaje)
$tipos = ['CONTACTO' => 'Cotización', 'CONSULTA_TECNICA' => 'Consulta técnica'];
// Mismos valores que la API (TipoCliente)
$tiposCliente = ['MUNICIPALIDAD' => 'Municipalidad', 'GOBIERNO_REGIONAL' => 'Gobierno regional', 'EMPRESA_PRIVADA' => 'Empresa privada', 'PERSONA' => 'Persona natural'];
$datos = ['nombre' => '', 'email' => '', 'telefono' => '', 'entidad' => '', 'servicio' => '', 'tipo' => 'CONTACTO', 'tipoCliente' => '', 'ubicacion' => '', 'plazoDeseado' => '', 'mensaje' => ''];
$errores = [];
$enviado = false;
$adjuntoPerdido = false; // el mensaje llegó, pero el PDF no
// Lo que acepta este servidor PHP (solo se usa si la API no responde o no hay JavaScript)
// Los valores de PHP traen sufijo («2M», «512K», «1G»); 0 o vacío es «sin límite»
$enMb = function (string $ini): float {
    $n = (float) $ini * (['k' => 1 / 1024, 'm' => 1, 'g' => 1024][strtolower(substr(trim($ini), -1))] ?? 1 / 1048576);
    return $n > 0 ? $n : INF;
};
$maxPhpMb = floor(min(adjunto_max_mb(), $enMb((string) ini_get('upload_max_filesize')), $enMb((string) ini_get('post_max_size'))) * 10) / 10;

if (empty($_SESSION['csrf'])) {
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && !$_POST && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
    // PHP descarta todo el formulario cuando el envío supera post_max_size
    $errores['general'] = "El archivo pesa demasiado. Adjunta un PDF de hasta {$maxPhpMb} MB o envía la solicitud sin él.";
} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    foreach ($datos as $campo => $_) {
        $datos[$campo] = trim((string) ($_POST[$campo] ?? ''));
    }

    // Protección: token CSRF, campo trampa para bots y un envío cada 30 s por sesión
    $tokenOk = hash_equals($_SESSION['csrf'], (string) ($_POST['csrf'] ?? ''));
    $esBot = ($_POST['sitio_web'] ?? '') !== '';
    $muyRapido = isset($_SESSION['ultimo_envio']) && time() - $_SESSION['ultimo_envio'] < 30;

    if (!$tokenOk) {
        $errores['general'] = 'La sesión expiró. Vuelve a enviar el formulario.';
    } elseif ($muyRapido) {
        $errores['general'] = 'Espera unos segundos antes de enviar otro mensaje.';
    }

    if (mb_strlen($datos['nombre']) < 3) $errores['nombre'] = 'Ingresa tu nombre.';
    if (!filter_var($datos['email'], FILTER_VALIDATE_EMAIL)) $errores['email'] = 'Ingresa un correo válido.';
    if ($datos['telefono'] !== '' && !preg_match('/^[0-9 +()-]{6,20}$/', $datos['telefono'])) $errores['telefono'] = 'Teléfono no válido.';
    // La lista puede venir de la API (servicios nuevos): se acepta cualquier slug con formato válido
    if ($datos['servicio'] !== '' && !isset($servicios[$datos['servicio']]) && !preg_match('/^[a-z0-9]+(-[a-z0-9]+)*$/', $datos['servicio'])) $errores['servicio'] = 'Selecciona un servicio de la lista.';
    if (!isset($tipos[$datos['tipo']])) $errores['tipo'] = 'Selecciona un tipo de consulta válido.';
    if ($datos['tipoCliente'] !== '' && !isset($tiposCliente[$datos['tipoCliente']])) $errores['tipoCliente'] = 'Selecciona un tipo de cliente válido.';
    if (mb_strlen($datos['mensaje']) < 10) $errores['mensaje'] = 'Cuéntanos un poco más sobre tu proyecto (mínimo 10 caracteres).';
    foreach (['nombre' => 120, 'email' => 150, 'entidad' => 150, 'ubicacion' => 200, 'plazoDeseado' => 80, 'mensaje' => 3000] as $campo => $max) {
        if (mb_strlen($datos[$campo]) > $max) $errores[$campo] = 'Texto demasiado largo.';
    }

    $adjunto = $_FILES['archivo'] ?? null;
    if (is_array($adjunto) && is_string($adjunto['name'] ?? null) && $adjunto['error'] !== UPLOAD_ERR_NO_FILE) {
        if (in_array($adjunto['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) || $adjunto['size'] > $maxPhpMb * 1048576) $errores['archivo'] = "El PDF debe pesar como máximo {$maxPhpMb} MB.";
        elseif ($adjunto['error'] !== UPLOAD_ERR_OK) $errores['archivo'] = 'No se pudo recibir el archivo. Vuelve a adjuntarlo.';
        // Como en la API: cuenta lo que hay dentro del archivo, no su nombre
        elseif (@file_get_contents($adjunto['tmp_name'], false, null, 0, 5) !== '%PDF-') $errores['archivo'] = 'El archivo no es un PDF válido.';
    } else {
        $adjunto = null;
    }

    if (!$errores) {
        $adjuntoPerdido = ($_POST['adjunto_perdido'] ?? '') === '1';
        if (!$esBot) {
            $guardado = $adjunto ? guardarAdjunto($adjunto['tmp_name']) : '';
            if ($adjunto && $guardado === '') $adjuntoPerdido = true;
            $nombreAdjunto = $adjuntoPerdido ? 'No se recibió: pedirlo al cliente' : $guardado;
            guardarMensaje($datos, $servicios, $tipos, $tiposCliente, $nombreAdjunto);
            enviarCorreo($datos, $servicios, $tipos, $tiposCliente, $nombreAdjunto);
        }
        // Al bot se le responde igual que a un usuario real, sin guardar nada
        $_SESSION['ultimo_envio'] = time();
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        $enviado = true;
        $datos = array_map(fn () => '', $datos);
        $datos['tipo'] = 'CONTACTO';
    }
} elseif (isset($_GET['servicio'], $servicios[$_GET['servicio']])) {
    $datos['servicio'] = $_GET['servicio'];
}

/** Guarda el PDF con un nombre al azar en storage/adjuntos (carpeta privada). Devuelve la ruta o '' si no se pudo. */
function guardarAdjunto(string $temporal): string
{
    $dir = dirname(__DIR__) . '/storage/adjuntos';
    if (!is_dir($dir)) @mkdir($dir, 0750, true);
    $nombre = date('Ymd-His') . '-' . bin2hex(random_bytes(8)) . '.pdf';
    return @move_uploaded_file($temporal, "$dir/$nombre") ? "storage/adjuntos/$nombre" : '';
}

/**
 * Respaldo: cada mensaje queda en storage/mensajes.csv (carpeta protegida por .htaccess).
 * Solo se usa si la API no responde (o sin JavaScript); normalmente los mensajes llegan a la intranet.
 */
function guardarMensaje(array $d, array $servicios, array $tipos, array $tiposCliente, string $adjunto): void
{
    $dir = dirname(__DIR__) . '/storage';
    if (!is_dir($dir)) @mkdir($dir, 0750, true);
    $archivo = $dir . '/mensajes.csv';
    $nuevo = !file_exists($archivo);
    $fp = @fopen($archivo, 'ab');
    if (!$fp) return;
    // Las columnas nuevas van al final para no desordenar las columnas de un mensajes.csv ya existente
    if ($nuevo) fputcsv($fp, ['fecha', 'nombre', 'email', 'telefono', 'entidad', 'servicio', 'mensaje', 'ip', 'tipo', 'tipo_cliente', 'ubicacion', 'plazo', 'tdr']);
    // Evita inyección de fórmulas al abrir el CSV en Excel
    $limpio = fn (string $v) => preg_match('/^[=+\-@]/', $v) ? "'" . $v : $v;
    fputcsv($fp, array_map($limpio, [
        date('Y-m-d H:i:s'), $d['nombre'], $d['email'], $d['telefono'], $d['entidad'],
        $servicios[$d['servicio']] ?? $d['servicio'], $d['mensaje'], $_SERVER['REMOTE_ADDR'] ?? '',
        $tipos[$d['tipo']] ?? '', $tiposCliente[$d['tipoCliente']] ?? '', $d['ubicacion'], $d['plazoDeseado'], $adjunto,
    ]));
    fclose($fp);
}

/** Envía el aviso por correo con mail() (funciona en la mayoría de hostings compartidos) */
function enviarCorreo(array $d, array $servicios, array $tipos, array $tiposCliente, string $adjunto): void
{
    $sinSaltos = fn (string $v) => str_replace(["\r", "\n"], ' ', $v);
    $asunto = '=?UTF-8?B?' . base64_encode('Nuevo mensaje desde la web – ' . $sinSaltos($d['nombre'])) . '?=';
    $cuerpo = "Nombre: {$d['nombre']}\nCorreo: {$d['email']}\nTeléfono: {$d['telefono']}\n"
        . "Entidad / empresa: {$d['entidad']}\nTipo de consulta: " . ($tipos[$d['tipo']] ?? '-')
        . "\nServicio: " . ($servicios[$d['servicio']] ?? ($d['servicio'] ?: '-'))
        . "\nTipo de cliente: " . ($tiposCliente[$d['tipoCliente']] ?? '-') . "\nUbicación de la obra: " . ($d['ubicacion'] ?: '-')
        . "\nPlazo deseado: " . ($d['plazoDeseado'] ?: '-') . "\nTérminos de referencia: " . ($adjunto ?: '-') . "\n\n{$d['mensaje']}\n";
    $cabeceras = [
        'From: Web INGELOP <no-responder@' . ($_SERVER['SERVER_NAME'] ?? 'localhost') . '>',
        'Reply-To: ' . $sinSaltos($d['email']),
        'Content-Type: text/plain; charset=UTF-8',
    ];
    @mail(EMPRESA['email_formulario'], $asunto, $cuerpo, implode("\r\n", $cabeceras));
}

$pagina = 'contacto';
$portada = true;
$titulo = 'Contacto';
$descripcion = 'Solicita una cotización de expedientes técnicos, diseño o supervisión de obras. Oficina en Chiclayo.';
$error = fn (string $campo) => isset($errores[$campo]) ? '<p class="campo__error">' . e($errores[$campo]) . '</p>' : '';
$mapa = rawurlencode(direccion_completa() . ', Perú');
