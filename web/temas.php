<?php
/**
 * Lista pública de temas para la galería del CMS (intranet).
 * Única fuente de verdad: web/temas/<slug>/tema.json. El tema «base» no se lista (es la plantilla madre).
 */
declare(strict_types=1);
require_once __DIR__ . '/includes/tema.php';

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Cache-Control: no-cache');

$lista = [];
foreach (temas_disponibles() as $slug => $t) {
    if ($slug === 'base') continue;
    $captura = RAIZ_WEB . "/temas/$slug/captura.webp";
    $lista[] = [
        'slug'        => $slug,
        'nombre'      => $t['nombre'],
        'descripcion' => $t['descripcion'],
        'paleta'      => $t['paleta'],
        'estilo'      => $t['estilo'],
        'captura'     => is_file($captura) ? "temas/$slug/captura.webp?v=" . filemtime($captura) : null,
    ];
}
echo json_encode($lista, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
