/**
 * ============================================================================
 * ARCHIVO: src/utils/appError.js
 * PROPOSITO: Clase de error personalizada para lanzar errores controlados
 *            desde servicios, controladores o middlewares respetando el
 *            formato unico de la API: { error, mensaje, detalle }.
 * GUIA DE CAMBIOS:
 *   - Usa new AppError(codigoError, mensaje, statusCode, detalle) en cualquier
 *     modulo cuando quieras cortar el flujo y responder un error HTTP claro.
 * ============================================================================
 */

class AppError extends Error {
  /**
   * @param {string} errorCode - Codigo identificador legible (ej: 'PUNTO_NO_ENCONTRADO')
   * @param {string} message - Mensaje claro para el usuario o cliente
   * @param {number} [statusCode=400] - Codigo de estado HTTP
   * @param {any} [detail=null] - Detalle adicional u objeto con errores por campo
   */
  constructor(errorCode, message, statusCode = 400, detail = null) {
    super(message);
    this.name = 'AppError';
    this.errorCode = errorCode;
    this.statusCode = statusCode;
    this.detail = detail;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;

