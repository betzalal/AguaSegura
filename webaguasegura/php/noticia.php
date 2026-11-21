<?php
/**
 * ============================================================================
 * ARCHIVO: php/noticia.php
 * PROPOSITO: Puente SEO y OpenGraph para cPanel (Parte 0.5 y Parte 2.1):
 *            Cuando alguien comparte una noticia en WhatsApp, Facebook o X,
 *            este script consulta la colección noticias en Firestore por REST,
 *            inyecta <title>, <meta property="og:title">, og:description y
 *            og:image en el HTML estático y entrega la página lista.
 * ============================================================================
 */

$slug = isset($_GET['slug']) ? preg_replace('/[^a-zA-Z0-9\-]/', '', $_GET['slug']) : '';
$projectId = getenv('FIREBASE_PROJECT_ID') ?: 'aguasegura-org';

$titulo = 'Agua Segura · Observatorio Hídrico de Sudamérica';
$descripcion = 'Proyectos y políticas de agua país por país en Sudamérica.';
$imagen = 'https://aguasegura.org/mock/img-cosecha-1.svg';
$urlActual = 'https://aguasegura.org/noticia/' . htmlspecialchars($slug, ENT_QUOTES, 'UTF-8');

if (!empty($slug)) {
    // Consulta REST estructurada a Firestore por slug
    $firestoreUrl = "https://firestore.googleapis.com/v1/projects/{$projectId}/databases/(default)/documents:runQuery";
    $payload = json_encode([
        'structuredQuery' => [
            'from' => [['collectionId' => 'noticias']],
            'where' => [
                'fieldFilter' => [
                    'field' => ['fieldPath' => 'slug'],
                    'op' => 'EQUAL',
                    'value' => ['stringValue' => $slug]
                ]
            ],
            'limit' => 1
        ]
    ]);

    $opts = [
        'http' => [
            'method' => 'POST',
            'header' => "Content-Type: application/json\r\n",
            'content' => $payload,
            'timeout' => 3
        ]
    ];
    $context = stream_context_create($opts);
    $raw = @file_get_contents($firestoreUrl, false, $context);
    if ($raw) {
        $json = json_decode($raw, true);
        if (!empty($json[0]['document']['fields'])) {
            $fields = $json[0]['document']['fields'];
            if (!empty($fields['titulo']['stringValue'])) {
                $titulo = $fields['titulo']['stringValue'] . ' | Agua Segura';
            }
            if (!empty($fields['bajada']['stringValue'])) {
                $descripcion = $fields['bajada']['stringValue'];
            }
            if (!empty($fields['portada']['stringValue'])) {
                $imagen = $fields['portada']['stringValue'];
            }
        }
    }
}

$htmlBase = @file_get_contents(__DIR__ . '/../noticia.html');
if ($htmlBase) {
    $ogTags = sprintf(
        '<title>%s</title>' . "\n" .
        '<meta name="description" content="%s" />' . "\n" .
        '<meta property="og:type" content="article" />' . "\n" .
        '<meta property="og:title" content="%s" />' . "\n" .
        '<meta property="og:description" content="%s" />' . "\n" .
        '<meta property="og:image" content="%s" />' . "\n" .
        '<meta property="og:url" content="%s" />' . "\n" .
        '<meta name="twitter:card" content="summary_large_image" />',
        htmlspecialchars($titulo, ENT_QUOTES, 'UTF-8'),
        htmlspecialchars($descripcion, ENT_QUOTES, 'UTF-8'),
        htmlspecialchars($titulo, ENT_QUOTES, 'UTF-8'),
        htmlspecialchars($descripcion, ENT_QUOTES, 'UTF-8'),
        htmlspecialchars($imagen, ENT_QUOTES, 'UTF-8'),
        $urlActual
    );

    $htmlFinal = preg_replace('/<title>.*?<\/title>/s', $ogTags, $htmlBase, 1);
    echo $htmlFinal;
} else {
    header("Location: /noticia.html?slug=" . urlencode($slug));
}

