<?php
/**
 * Datos de la empresa usados en todo el sitio.
 * Fuente: Ficha RUC (SUNAT) y Registro Nacional de Proveedores (OSCE), consultados en setiembre de 2026.
 *
 * Los datos de contacto y los proyectos realizados se editan desde la INTRANET
 * (Página web → Datos de la empresa / Proyectos realizados) y llegan por la API (includes/api.php).
 * Los valores de abajo solo se usan si la API nunca respondió y no hay copia de respaldo.
 */

declare(strict_types=1);

date_default_timezone_set('America/Lima');

require_once __DIR__ . '/api.php';
require_once __DIR__ . '/cms.php';

/** Datos de contacto que llegan publicados desde la intranet (vacío si no hay API ni copia) */
function datos_publicados(): array
{
    $datos = contenido_web()['datos'] ?? [];
    $permitidos = ['telefono', 'whatsapp', 'email', 'direccion', 'distrito', 'horario', 'facebook', 'linkedin'];
    return array_map('strval', array_intersect_key(is_array($datos) ? $datos : [], array_flip($permitidos)));
}

// define() (y no const) porque los datos de contacto vienen de la API
define('EMPRESA', array_merge([
    'nombre_corto'   => 'INGELOP',
    'razon_social'   => 'INGELOP Consultores y Ejecutores E.I.R.L.',
    'ruc'            => '20610231676',
    'eslogan'        => 'Ingeniería y arquitectura para obras que transforman Lambayeque',
    'descripcion'    => 'Consultora chiclayana de arquitectura e ingeniería: estudios de preinversión, expedientes técnicos, diseño y supervisión de obras públicas y privadas.',
    'inicio'         => 2023, // inicio de actividades según SUNAT (inscrita el 11/11/2022)
    'ciudad'         => 'Chiclayo',
    'region'         => 'Lambayeque',
    // Correo que RECIBE los mensajes del formulario cuando se envían por PHP (no se muestra en la web).
    // En el servidor se puede definir con la variable de entorno CONTACTO_EMAIL.
    'email_formulario' => getenv('CONTACTO_EMAIL') ?: 'luisalbertolopez19@gmail.com',
    // Datos de contacto VISIBLES: vienen de la intranet. Lo que esté vacío u oculto no se muestra
    // en ninguna página (pie, Contacto, Nosotros, botones de WhatsApp y datos para Google).
    'telefono'       => '',
    'whatsapp'       => '', // formato internacional sin "+": 51 + 9 dígitos
    'email'          => '',
    'direccion'      => '',
    'distrito'       => '',
    'horario'        => '',
    'facebook'       => '',
    'linkedin'       => '',
], datos_publicados(), (($marca = cms_documento('configuracion')) !== null ? [
    'nombre_corto' => $marca['nombre'], 'descripcion' => $marca['descripcion'],
] : [])));

/**
 * Especialidades inscritas en el RNP del OSCE como consultor de obras. Los nombres y textos son fijos; qué
 * especialidades y con qué categoría llegan de la intranet (Empresa → RNP y experiencia). Sin API ni copia de
 * respaldo se usan las categorías de abajo.
 */
define('ESPECIALIDADES_OSCE', especialidades_vigentes([
    ['rubro' => 'EDIFICACIONES', 'icono' => 'edificio',   'nombre' => 'Obras urbanas, edificaciones y afines',                        'categoria' => 'C',
     'texto' => 'Instituciones educativas, establecimientos de salud, locales municipales, viviendas, habilitaciones urbanas y espacios públicos.'],
    ['rubro' => 'SANEAMIENTO', 'icono' => 'agua',       'nombre' => 'Obras de saneamiento y afines',                                'categoria' => 'C',
     'texto' => 'Sistemas de agua potable, redes de alcantarillado, plantas de tratamiento y drenaje pluvial.'],
    ['rubro' => 'VIALES', 'icono' => 'via',        'nombre' => 'Obras viales, puertos y afines',                               'categoria' => 'B',
     'texto' => 'Pistas, veredas, pavimentos, caminos vecinales, puentes y señalización vial.'],
    ['rubro' => 'ELECTROMECANICAS', 'icono' => 'rayo',       'nombre' => 'Obras electromecánicas, energéticas, telecomunicaciones y afines', 'categoria' => 'A',
     'texto' => 'Redes de distribución eléctrica, alumbrado público, subsistemas de utilización e instalaciones electromecánicas.'],
    ['rubro' => 'REPRESAS_IRRIGACIONES', 'icono' => 'represa',    'nombre' => 'Obras de represas, irrigaciones y afines',                     'categoria' => 'A',
     'texto' => 'Canales de riego, bocatomas, reservorios y obras de defensa ribereña.'],
]));

define('SERVICIOS', servicios_publicados([
    ['slug' => 'preinversion', 'icono' => 'lupa',     'titulo' => 'Estudios de preinversión',
     'resumen' => 'Fichas técnicas y estudios de perfil para proyectos de inversión pública en el marco de Invierte.pe.',
     'items' => ['Diagnóstico y levantamiento de información', 'Planteamiento técnico de alternativas', 'Costos, evaluación social y sostenibilidad']],
    ['slug' => 'expedientes', 'icono' => 'carpeta',   'titulo' => 'Expedientes técnicos',
     'resumen' => 'Expedientes completos listos para licitar y ejecutar, con todas las especialidades integradas.',
     'items' => ['Memoria descriptiva y especificaciones técnicas', 'Planos de todas las especialidades', 'Metrados, análisis de costos unitarios y presupuesto', 'Fórmula polinómica y cronograma de obra']],
    ['slug' => 'diseno', 'icono' => 'compas',         'titulo' => 'Diseño arquitectónico y de ingeniería',
     'resumen' => 'Proyectos de arquitectura, estructuras e instalaciones para inversión pública y privada.',
     'items' => ['Anteproyecto y proyecto arquitectónico', 'Diseño estructural', 'Instalaciones sanitarias y eléctricas', 'Expedientes para licencia de edificación']],
    ['slug' => 'supervision', 'icono' => 'casco',     'titulo' => 'Supervisión de obras',
     'resumen' => 'Control técnico, económico y de plazos para que la obra se ejecute según el expediente aprobado.',
     'items' => ['Control de calidad y valorizaciones', 'Revisión de adicionales y ampliaciones de plazo', 'Informes mensuales a la entidad', 'Recepción de obra']],
    ['slug' => 'liquidacion', 'icono' => 'check',     'titulo' => 'Liquidación de obras',
     'resumen' => 'Liquidación técnica y financiera de contratos de obra y consultoría.',
     'items' => ['Revisión de metrados finales', 'Cálculo de reajustes y saldos', 'Expediente de liquidación']],
    ['slug' => 'consultoria', 'icono' => 'chat',      'titulo' => 'Consultoría técnica',
     'resumen' => 'Asesoría a entidades públicas, empresas y particulares en proyectos de construcción.',
     'items' => ['Evaluación y revisión de expedientes', 'Peritajes e informes técnicos', 'Asesoría en procesos de contratación']],
]));

/**
 * Proyectos realizados: se gestionan en la intranet (Página web → Proyectos realizados).
 * Si no hay ninguno, la página "Proyectos" muestra los tipos de proyecto que desarrolla la empresa.
 * Devuelve: [['id', 'titulo', 'cliente', 'ubicacion', 'anio', 'servicio', 'rubro', 'items', 'imagen'], ...]
 */
function proyectos_realizados(): array
{
    $lista = contenido_web()['proyectos'] ?? [];
    if (!is_array($lista)) return [];
    $proyectos = [];
    foreach ($lista as $p) {
        if (!is_array($p) || empty($p['titulo'])) continue;
        $detalle = (string) ($p['detalle'] ?? '');
        $items = $detalle !== ''
            ? array_values(array_filter(array_map('trim', preg_split('/\r\n|\r|\n/', $detalle) ?: []), fn ($v) => $v !== ''))
            : [];
        $proyectos[] = [
            'id'        => (int) ($p['id'] ?? 0),
            'titulo'    => (string) $p['titulo'],
            'cliente'   => (string) ($p['cliente'] ?? ''),
            'ubicacion' => (string) ($p['ubicacion'] ?? ''),
            'anio'      => (string) ($p['anio'] ?? ''),
            'servicio'  => (string) ($p['servicio'] ?? ''),
            'rubro'     => (string) ($p['rubro'] ?? ''),
            'items'     => $items,
            // La foto la sirve la API (ruta pública); fotoUrl es relativa a API_URL
            'imagen'    => !empty($p['fotoUrl']) ? API_URL . $p['fotoUrl'] : '',
        ];
    }
    return $proyectos;
}

/** Escapa texto para HTML */
function e(string|int|null $texto): string
{
    return htmlspecialchars((string) $texto, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** true si hay al menos un dato de contacto publicado */
function hay_contacto_visible(): bool
{
    foreach (['telefono', 'email', 'direccion', 'horario', 'facebook', 'linkedin'] as $clave) {
        if (EMPRESA[$clave] !== '') return true;
    }
    return false;
}

/** Enlace tel: del teléfono publicado (celulares de 9 dígitos con +51; fijos tal cual) */
function telefono_enlace(): string
{
    $digitos = preg_replace('/\D/', '', EMPRESA['telefono']);
    if (strlen($digitos) === 9 && $digitos[0] === '9') return '+51' . $digitos;
    if (strlen($digitos) === 11 && str_starts_with($digitos, '51')) return '+' . $digitos;
    return $digitos;
}

/** Dirección con distrito y ciudad, omitiendo las partes vacías */
function direccion_completa(): string
{
    return implode(', ', array_filter([EMPRESA['direccion'], EMPRESA['distrito'], EMPRESA['ciudad']], fn ($v) => $v !== ''));
}

/** true si hay un número de WhatsApp publicado (si no, se ocultan todos los botones de WhatsApp) */
function hay_whatsapp(): bool
{
    return EMPRESA['whatsapp'] !== '';
}

/** Enlace de WhatsApp con mensaje prellenado */
function whatsapp(string $mensaje = 'Hola INGELOP, quisiera información sobre sus servicios.'): string
{
    return 'https://wa.me/' . EMPRESA['whatsapp'] . '?text=' . rawurlencode($mensaje);
}

function anios_experiencia(): int
{
    return max(1, (int) date('Y') - EMPRESA['inicio']);
}

/**
 * Servicios de la API. Si la API no responde y no hay copia de respaldo, se usan los fijos
 * para que la web nunca se vea vacía. Una lista vacía que SÍ envía la API (todos ocultos) se respeta.
 */
function servicios_publicados(array $fijos): array
{
    $web = contenido_web();
    if (!is_array($web) || !is_array($web['servicios'] ?? null)) return $fijos;
    return array_map(fn ($s) => [
        'slug' => $s['slug'] ?: 'servicio-' . $s['id'], 'icono' => $s['icono'] ?: 'regla',
        'titulo' => $s['nombre'], 'resumen' => $s['descripcion'], 'items' => $s['items'],
        'foto' => !empty($s['fotoUrl']) ? API_URL . $s['fotoUrl'] : '',
    ], $web['servicios']);
}

/** Especialidades del RNP vigentes según la intranet, con su categoría. Si la API no las manda (o es otra web), las fijas. */
function especialidades_vigentes(array $fijas): array
{
    $rnp = contenido_web()['rnp'] ?? null;
    if (!is_array($rnp)) return $fijas;
    $categorias = [];
    foreach ($rnp as $i) if (is_array($i) && preg_match('/^[A-D]$/', (string) ($i['categoria'] ?? ''))) $categorias[(string) ($i['rubro'] ?? '')] = (string) $i['categoria'];
    $vigentes = [];
    foreach ($fijas as $e) if (isset($categorias[$e['rubro']])) $vigentes[] = array_merge($e, ['categoria' => $categorias[$e['rubro']]]);
    return $vigentes;
}

/** Tamaño máximo (MB) del PDF que se puede adjuntar en el formulario: el mismo límite que aplica la API */
function adjunto_max_mb(): int
{
    $mb = contenido_web()['adjuntoMaxMb'] ?? null;
    return is_numeric($mb) && $mb > 0 ? (int) $mb : 10;
}

/** Página propia de un servicio: qué entrega, para quién y los proyectos hechos */
function servicio_url(array $s): string
{
    return 'servicio.php?slug=' . rawurlencode($s['slug']);
}

/** Foto del servicio: la subida desde la intranet o, si no hay, la de assets/img/fotos/servicio-<slug>.webp */
function foto_servicio(array $s): string
{
    if (!empty($s['foto'])) return $s['foto'];
    $local = 'assets/img/fotos/servicio-' . $s['slug'] . '.webp';
    return is_file(__DIR__ . '/../' . $local) ? $local : '';
}

/** Tipos de obra por especialidad: se muestran mientras no haya proyectos realizados publicados */
function tipos_de_obra(): array
{
    return [
        ['rubro' => 'EDIFICACIONES', 'icono' => 'edificio', 'titulo' => 'Edificaciones', 'ejemplos' => ['Instituciones educativas', 'Establecimientos de salud', 'Locales municipales y comunales', 'Viviendas y edificios multifamiliares']],
        ['rubro' => 'SANEAMIENTO', 'icono' => 'agua',     'titulo' => 'Saneamiento',   'ejemplos' => ['Agua potable', 'Alcantarillado sanitario', 'Plantas de tratamiento', 'Drenaje pluvial']],
        ['rubro' => 'VIALES', 'icono' => 'via',      'titulo' => 'Vías',          'ejemplos' => ['Pistas y veredas', 'Pavimentos', 'Caminos vecinales', 'Señalización']],
        ['rubro' => 'ELECTROMECANICAS', 'icono' => 'rayo',     'titulo' => 'Electromecánicas', 'ejemplos' => ['Redes de distribución', 'Alumbrado público', 'Subsistemas de utilización']],
        ['rubro' => 'REPRESAS_IRRIGACIONES', 'icono' => 'represa',  'titulo' => 'Riego',         'ejemplos' => ['Canales', 'Bocatomas', 'Reservorios', 'Defensas ribereñas']],
    ];
}

/** Tipo de obra según la especialidad elegida en la intranet; '' si el proyecto todavía no la tiene */
function tipo_por_rubro(array $p): string
{
    return array_column(tipos_de_obra(), 'titulo', 'rubro')[$p['rubro'] ?? ''] ?? '';
}

/**
 * Tipo de obra de un proyecto (Edificaciones, Saneamiento, Vías, Electromecánicas o Riego): el de su especialidad.
 * Solo si todavía no la tiene se deduce de las palabras de su título y su servicio; si no se reconoce, ''.
 */
function tipo_de_obra_de(array $p): string
{
    if (($tipo = tipo_por_rubro($p)) !== '') return $tipo;
    $claves = [
        'Edificaciones'    => ['educativ', 'colegio', 'escuela', 'salud', 'hospital', 'posta', 'local', 'edific', 'vivienda', 'multifamiliar', 'mercado', 'estadio', 'losa', 'coliseo', 'iglesia', 'comunal', 'municipal'],
        'Saneamiento'      => ['agua', 'alcantarill', 'desag', 'saneamiento', 'tratamiento', 'drenaje', 'pluvial', 'ptar'],
        'Vías'             => ['pista', 'vereda', 'pavimen', 'camino', 'vial', 'carretera', 'trocha', 'puente', 'señaliz', 'calle', 'avenida'],
        'Electromecánicas' => ['eléctric', 'electric', 'alumbrado', 'redes de distribución', 'subsistema', 'energ', 'electromec'],
        'Riego'            => ['riego', 'canal', 'bocatoma', 'reservorio', 'ribereñ', 'represa', 'irrigaci', 'drenes'],
    ];
    $texto = mb_strtolower($p['titulo'] . ' ' . ($p['servicio'] ?? ''));
    foreach ($claves as $tipo => $palabras) {
        foreach ($palabras as $palabra) if (str_contains($texto, $palabra)) return $tipo;
    }
    return '';
}

/**
 * Archivos para descargar (brochure, certificados…): los que se suben por FTP a la carpeta descargas/.
 * El nombre del archivo se muestra como título ("brochure-ingelop.pdf" → "Brochure ingelop"). Vacío si no hay.
 */
function descargas_web(): array
{
    $lista = [];
    foreach (glob(dirname(__DIR__) . '/descargas/*') ?: [] as $ruta) {
        $nombre = basename($ruta);
        $ext = strtolower(pathinfo($nombre, PATHINFO_EXTENSION));
        if (!is_file($ruta) || !in_array($ext, ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'jpg', 'png'], true)) continue;
        $titulo = trim((string) preg_replace('/[-_ ]+/', ' ', pathinfo($nombre, PATHINFO_FILENAME)));
        $lista[] = [
            'titulo'  => mb_strtoupper(mb_substr($titulo, 0, 1)) . mb_substr($titulo, 1),
            'url'     => 'descargas/' . rawurlencode($nombre),
            'formato' => strtoupper($ext),
            'peso'    => max(1, (int) round(filesize($ruta) / 1024)) . ' KB',
        ];
    }
    usort($lista, fn ($a, $b) => strcasecmp($a['titulo'], $b['titulo']));
    return $lista;
}

/** Eslogan con las dos últimas palabras resaltadas en verde */
function eslogan_resaltado(): string
{
    $palabras = preg_split('/\s+/', trim(EMPRESA['eslogan']));
    if (count($palabras) < 4) return e(EMPRESA['eslogan']);
    $final = array_splice($palabras, -2);
    return e(implode(' ', $palabras)) . ' <span class="resaltado">' . e(implode(' ', $final)) . '</span>';
}
