/**
 * ============================================================================
 * ARCHIVO: src/middlewares/rateLimit.js
 * PROPOSITO: Proteger la API contra abuso o exceso de peticiones desde una
 *            misma IP, respondiendo con el formato unico de error.
 * GUIA DE CAMBIOS:
 *   - Ajusta RATE_LIMIT_WINDOW_MS y RATE_LIMIT_MAX en .env para cambiar limites.
 * ============================================================================
 */

const rateLimit = require('express-rate-limit');
const config = require('../config/env');

const apiRateLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.isTest,
  handler: (req, res) => {
    res.status(429).json({
      error: 'LIMITE_PETICIONES_EXCEDIDO',
      mensaje: 'Demasiadas peticiones desde esta direccion. Intenta nuevamente en unos minutos.',
      detalle: {
        ventanaSegundos: Math.round(config.rateLimit.windowMs / 1000),
        maxPeticiones: config.rateLimit.max
      }
    });
  }
});

module.exports = {
  apiRateLimiter
};

