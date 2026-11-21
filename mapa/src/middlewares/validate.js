/**
 * ============================================================================
 * ARCHIVO: src/middlewares/validate.js
 * PROPOSITO: Middleware reutilizable para validar body, query o params de una
 *            peticion HTTP usando esquemas de Zod. Si falla, pasa el ZodError
 *            al globalErrorHandler para devolver { error, mensaje, detalle }.
 * GUIA DE CAMBIOS:
 *   - En cualquier ruta usa: validate({ body: miEsquema, query: miQuerySchema })
 * ============================================================================
 */

/**
 * @param {{ body?: import('zod').ZodSchema, query?: import('zod').ZodSchema, params?: import('zod').ZodSchema }} schemas
 */
function validate(schemas = {}) {
  return (req, res, next) => {
    try {
      if (schemas.params) {
        req.params = schemas.params.parse(req.params);
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query);
      }
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = {
  validate
};

