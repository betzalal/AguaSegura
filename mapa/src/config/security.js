/**
 * ============================================================================
 * ARCHIVO: src/config/security.js
 * PROPOSITO: Configurar Helmet (incluyendo frame-ancestors para permitir que
 *            la Web en Vue y la App en Flutter incrusten el mapa en iframe/webview)
 *            y las reglas de CORS.
 * GUIA DE CAMBIOS:
 *   - Para agregar nuevos dominios permitidos en el iframe o CORS, modifica
 *     CORS_ORIGINS y FRAME_ANCESTORS en el archivo .env (no toques codigo).
 * ============================================================================
 */

const helmet = require('helmet');
const cors = require('cors');
const config = require('./env');

function resolveDjangoOrigin() {
  try {
    return new URL(config.djangoApiUrl).origin;
  } catch {
    return 'http://127.0.0.1:8000';
  }
}

/**
 * Construye el middleware de Helmet permitiendo el modo incrustado (iframe)
 * desde los dominios autorizados en FRAME_ANCESTORS y carga de teselas externas.
 */
function buildHelmetMiddleware() {
  return helmet({
    // Desactivamos X-Frame-Options clasico porque usamos CSP frame-ancestors
    frameguard: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: [
          "'self'",
          'data:',
          'blob:',
          'https://*.tile.openstreetmap.org',
          'https://tile.openstreetmap.org',
          'https://*.google.com',
          'https://*.googleapis.com',
          'https://server.arcgisonline.com',
          'https://*.arcgisonline.com',
          'https://*.basemaps.cartocdn.com',
          'https://api.maptiler.com',
          'https://*.maptiler.com',
          'https://tiles.stadiamaps.com',
          'https://flagcdn.com',
          'https://images.unsplash.com',
          'http://144.91.118.73:8000',
          'https://144.91.118.73',
          resolveDjangoOrigin()
        ],
        connectSrc: [
          "'self'",
          'https://nominatim.openstreetmap.org',
          'https://*.basemaps.cartocdn.com',
          'https://server.arcgisonline.com',
          'https://api.maptiler.com',
          'https://tiles.stadiamaps.com',
          'http://144.91.118.73:8000',
          'https://144.91.118.73',
          resolveDjangoOrigin()
        ],
        frameAncestors: config.frameAncestors,
        upgradeInsecureRequests: config.isProd ? [] : null
      }
    }
  });
}

/**
 * Construye el middleware de CORS segun CORS_ORIGINS del archivo .env
 */
function buildCorsMiddleware() {
  const allowAll = config.corsOrigins.includes('*');

  return cors({
    origin: (origin, callback) => {
      // Permitir peticiones sin origin (apps moviles Flutter, curl, mismo servidor)
      if (!origin || allowAll || config.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origen no permitido por CORS: ${origin}`));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Mock-Role',
      'X-Mock-Countries',
      'If-None-Match'
    ],
    exposedHeaders: ['ETag'],
    credentials: true
  });
}

module.exports = {
  buildHelmetMiddleware,
  buildCorsMiddleware
};
