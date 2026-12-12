<?php
// Página propia de un servicio: servicio.php?slug=expedientes
declare(strict_types=1);
require_once __DIR__ . '/includes/tema.php';
$servicio = null;
foreach (SERVICIOS as $s) if ($s['slug'] === ($_GET['slug'] ?? null)) { $servicio = $s; break; }
if ($servicio === null) { require __DIR__ . '/404.php'; exit; }
require tema_archivo('servicio.php');
