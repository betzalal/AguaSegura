/**
 * ============================================================================
 * ARCHIVO: src/server.js
 * PROPOSITO: Punto de entrada del servidor HTTP. Inicializa la escucha en el
 *            puerto configurado y gestiona el cierre ordenado (graceful shutdown)
 *            ante senales de PM2 o del sistema operativo (SIGINT / SIGTERM).
 * GUIA DE CAMBIOS:
 *   - No agregues rutas ni logica de negocio aqui. Todo lo de Express va en
 *     src/app.js y la logica en src/modules/.
 * ============================================================================
 */

const http = require('http');
const app = require('./app');
const config = require('./config/env');
const { logger } = require('./utils/logger');

const server = http.createServer(app);

server.listen(config.port, () => {
  logger.info(
    `Servidor "${config.appName}" escuchando en http://localhost:${config.port} [entorno: ${config.nodeEnv}]`
  );
  logger.info(`Endpoint de salud disponible en http://localhost:${config.port}/health`);
});

/**
 * Cierre ordenado (Graceful Shutdown) para PM2 y Ubuntu VPS
 */
function gracefulShutdown(signal) {
  logger.warn(`Senal ${signal} recibida. Cerrando servidor HTTP de forma ordenada...`);
  server.close((err) => {
    if (err) {
      logger.error('Error durante el cierre del servidor:', { error: err.message });
      process.exit(1);
    }
    logger.info('Servidor cerrado correctamente. Saliendo del proceso.');
    process.exit(0);
  });

  // Forzar salida si alguna conexion colgada tarda mas de 10 segundos
  setTimeout(() => {
    logger.error('Tiempo de espera agotado al cerrar conexiones. Forzando salida.');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error('Promesa rechazada no manejada (Unhandled Rejection):', {
    reason: reason instanceof Error ? reason.message : String(reason)
  });
});

process.on('uncaughtException', (err) => {
  logger.error('Excepcion no capturada (Uncaught Exception):', {
    message: err.message,
    stack: err.stack
  });
  gracefulShutdown('uncaughtException');
});

module.exports = server;

