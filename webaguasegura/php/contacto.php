<?php
/**
 * ============================================================================
 * ARCHIVO: php/contacto.php
 * PROPOSITO: Endpoint ligero en PHP para cPanel (Parte 0.3 y 2.1) que recibe
 *            el formulario de contacto, valida el honeypot anti-bots y envía
 *            notificación por correo al equipo de Agua Segura.
 * ============================================================================
 */

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'mensaje' => 'Método no permitido']);
    exit;
}

$raw = file_get_contents('php://input');
$data = json_decode($raw, true) ?: $_POST;

// Campo trampa (Honeypot Parte 2.8)
if (!empty($data['hp_trap'])) {
    echo json_encode(['ok' => true]);
    exit;
}

$nombre = trim($data['nombre'] ?? '');
$correo = filter_var(trim($data['correo'] ?? ''), FILTER_VALIDATE_EMAIL);
$motivo = trim($data['motivo'] ?? 'otro');
$paisIso = trim($data['paisIso'] ?? '');
$mensaje = trim($data['mensaje'] ?? '');

if (empty($nombre) || !$correo || empty($mensaje)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'mensaje' => 'Por favor completa todos los campos obligatorios.']);
    exit;
}

$destinatario = 'contacto@aguasegura.org';
$asunto = "[Agua Segura Contacto - {$motivo}] de {$nombre} ({$paisIso})";
$cuerpo = "Nombre: {$nombre}\nCorreo: {$correo}\nPaís: {$paisIso}\nMotivo: {$motivo}\n\nMensaje:\n{$mensaje}\n";
$headers = "From: no-reply@aguasegura.org\r\nReply-To: {$correo}\r\nContent-Type: text/plain; charset=UTF-8\r\n";

@mail($destinatario, $asunto, $cuerpo, $headers);

echo json_encode([
    'ok' => true,
    'mensaje' => 'Mensaje recibido correctamente en Agua Segura.'
]);

