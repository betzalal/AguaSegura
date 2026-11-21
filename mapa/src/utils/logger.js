/**
 * ============================================================================
 * ARCHIVO: src/utils/logger.js
 * PROPOSITO: Centralizar el registro de eventos en consola/archivos (para PM2)
 *            y proveer el middleware HTTP de Morgan.
 * GUIA DE CAMBIOS:
 *   - Si en el futuro deseas enviar logs a un servicio externo, modifica
 *     unicamente las funciones info, warn y error de este archivo.
 * ============================================================================
 */

const morgan = require('morgan');
const config = require('../config/env');

function formatTimestamp() {
  return new Date().toISOString();
}

const logger = {
  info(message, meta = null) {
    if (config.isTest) return;
    const extra = meta ? ` | ${JSON.stringify(meta)}` : '';
    console.log(`[${formatTimestamp()}] [INFO] ${message}${extra}`);
  },

  warn(message, meta = null) {
    if (config.isTest) return;
    const extra = meta ? ` | ${JSON.stringify(meta)}` : '';
    console.warn(`[${formatTimestamp()}] [WARN] ${message}${extra}`);
  },

  error(message, meta = null) {
    if (config.isTest) return;
    const extra = meta ? ` | ${JSON.stringify(meta)}` : '';
    console.error(`[${formatTimestamp()}] [ERROR] ${message}${extra}`);
  }
};

/**
 * Middleware de logs HTTP para Express (se silencia durante ejecucion de tests)
 */
const httpLogger = config.isTest
  ? (req, res, next) => next()
  : morgan(config.isDev ? 'dev' : 'combined');

module.exports = {
  logger,
  httpLogger
};

