/**
 * ============================================================================
 * ARCHIVO: src/modules/views/views.routes.js
 * PROPOSITO: Rutas para servir las vistas HTML del visor (map.html, picker.html,
 *            ranking.html), la configuracion publica del visor (/api/v1/map-config)
 *            y el contrato OpenAPI (/api/docs y /api/v1/openapi.yaml).
 * GUIA DE CAMBIOS:
 *   - Para agregar una nueva pantalla HTML en src/public/views/, registra su
 *     ruta GET aqui usando path.join.
 * ============================================================================
 */

const path = require('path');
const fs = require('fs');
const express = require('express');
const config = require('../../config/env');
const { publicCache } = require('../../middlewares/cacheControl');

const router = express.Router();
const viewsDir = path.join(__dirname, '..', '..', 'public', 'views');
const openApiPath = path.join(__dirname, '..', '..', 'docs', 'openapi.yaml');

/**
 * Resuelve la URL final de teselas inyectando TILE_API_KEY si el proveedor
 * (como MapTiler o Stadia Maps) lo requiere.
 */
function buildFinalTileUrl() {
  let url = config.tiles.url;
  const key = config.tiles.apiKey;
  if (key) {
    if (url.includes('{apiKey}') || url.includes('{key}')) {
      url = url.replace('{apiKey}', key).replace('{key}', key);
    } else if (url.includes('maptiler.com') && !url.includes('key=')) {
      url += `${url.includes('?') ? '&' : '?'}key=${encodeURIComponent(key)}`;
    } else if (url.includes('stadiamaps.com') && !url.includes('api_key=')) {
      url += `${url.includes('?') ? '&' : '?'}api_key=${encodeURIComponent(key)}`;
    }
  }
  return url;
}

// Configuracion publica del visor (teselas, canal Flutter, idioma por defecto)
router.get(`${config.apiPrefix}/map-config`, publicCache(120), (req, res) => {
  res.status(200).json({
    appName: config.appName,
    apiPrefix: config.apiPrefix,
    flutterChannelName: config.flutterChannelName,
    tiles: {
      provider: config.tiles.provider,
      url: buildFinalTileUrl(),
      attribution: config.tiles.attribution,
      requiresKey: Boolean(config.tiles.apiKey)
    },
    defaultCenter: { lat: -16.5, lng: -64.5 },
    defaultZoom: 4,
    supportedLocales: ['es', 'pt', 'en']
  });
});

// Contrato OpenAPI en YAML
router.get(['/api/docs', `${config.apiPrefix}/openapi.yaml`], publicCache(120), (req, res) => {
  res.set('Content-Type', 'text/yaml; charset=utf-8');
  res.send(fs.readFileSync(openApiPath, 'utf8'));
});

// Vistas HTML principales (y soporte por parametro ?modo=ubicar en /)
router.get(['/', '/map', '/map.html'], (req, res) => {
  if (req.query.modo === 'ubicar') {
    return res.sendFile(path.join(viewsDir, 'picker.html'));
  }
  return res.sendFile(path.join(viewsDir, 'map.html'));
});

router.get(['/picker', '/picker.html'], (req, res) => {
  res.sendFile(path.join(viewsDir, 'picker.html'));
});

router.get(['/ranking', '/ranking.html'], (req, res) => {
  res.sendFile(path.join(viewsDir, 'ranking.html'));
});

module.exports = router;
