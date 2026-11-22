<?php
/**
 * ============================================================================
 * ARCHIVO: php/sitemap.php
 * PROPOSITO: Generador dinámico de Sitemap XML para SEO en cPanel (Parte 2.1).
 * ============================================================================
 */

header('Content-Type: application/xml; charset=utf-8');

$base = 'https://aguasegura.org';
$paginas = [
    '',
    '/bienvenida.html',
    '/mapa.html',
    '/paises.html',
    '/nosotros.html',
    '/noticias.html',
    '/noticias-plus.html',
    '/buscar.html',
    '/biblioteca.html',
    '/quienes-son-parte.html',
    '/contacto.html',
    '/faq.html',
    '/terminos.html',
    '/privacidad.html',
    '/cookies.html',
    '/moderacion.html'
];

echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";

foreach ($paginas as $ruta) {
    echo "  <url>\n";
    echo "    <loc>{$base}{$ruta}</loc>\n";
    echo "    <changefreq>weekly</changefreq>\n";
    echo "    <priority>" . ($ruta === '' ? '1.0' : '0.8') . "</priority>\n";
    echo "  </url>\n";
}

echo "</urlset>\n";

