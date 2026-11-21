/**
 * ============================================================================
 * ARCHIVO: src/middlewares/errorHandler.js
 * PROPOSITO: Manejador centralizado de rutas no encontradas (404) y errores
 *            globales. Garantiza que SIEMPRE se devuelva el contrato unico:
 *            { error, mensaje, detalle }
 * GUIA DE CAMBIOS:
 *   - Si agregas un nuevo tipo de error (ej. errores de PostgreSQL en el futuro),
 *     mapealo dentro de globalErrorHandler antes de enviar la respuesta.
 * ============================================================================
 */

const { ZodError } = require('zod');
const AppError = require('../utils/appError');
const { logger } = require('../utils/logger');
const config = require('../config/env');

/**
 * Middleware para rutas inexistentes (404)
 */
function notFoundHandler(req, res, next) {
  next(
    new AppError(
      'RUTA_NO_ENCONTRADA',
      `No existe el recurso solicitado: ${req.method} ${req.originalUrl}`,
      404
    )
  );
}

/**
 * Middleware global de errores de Express (4 argumentos)
 */
function globalErrorHandler(err, req, res, next) {
  // 1. Errores de validacion de esquema Zod
  if (err instanceof ZodError) {
    const detalles = err.issues.map((issue) => ({
      campo: issue.path.join('.'),
      mensaje: issue.message
    }));

    return res.status(400).json({
      error: 'DATOS_INVALIDOS',
      mensaje: 'Los datos enviados no cumplen con el formato requerido.',
      detalle: detalles
    });
  }

  // 2. Errores controlados de la aplicacion (AppError)
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.errorCode,
      mensaje: err.message,
      detalle: err.detail
    });
  }

  // 3. Error de JSON mal formado en el body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'JSON_MALFORMADO',
      mensaje: 'El cuerpo de la peticion no es un JSON valido.',
      detalle: err.message
    });
  }

  // 4. Error inesperado o de servidor (500)
  logger.error(`Error no controlado en ${req.method} ${req.originalUrl}: ${err.message}`, {
    stack: err.stack
  });

  return res.status(500).json({
    error: 'ERROR_INTERNO',
    mensaje: 'Ocurrio un error interno en el servidor.',
    detalle: config.isDev ? err.message : null
  });
}

module.exports = {
  notFoundHandler,
  globalErrorHandler
};

