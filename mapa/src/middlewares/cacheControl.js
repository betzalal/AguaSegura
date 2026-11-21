/**
 * ============================================================================
 * ARCHIVO: src/middlewares/cacheControl.js
 * PROPOSITO: Configurar cabeceras Cache-Control en los endpoints GET publicos
 *            para aprovechar ETag y reducir trafico desde Web y App Flutter.
 * GUIA DE CAMBIOS:
 *   - Usa publicCache(segundos) como middleware en cualquier ruta GET publica.
 * ============================================================================
 */

/**
 * Genera un middleware que asigna Cache-Control publico por N segundos.
 * @param {number} [seconds=60] - Tiempo en segundos de validez de cache
 */
function publicCache(seconds = 60) {
  return (req, res, next) => {
    if (req.method === 'GET') {
      res.set('Cache-Control', `public, max-age=${seconds}, must-revalidate`);
    }
    next();
  };
}

/**
 * Desactiva la cache para rutas privadas o de escritura.
 */
function noCache(req, res, next) {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  next();
}

module.exports = {
  publicCache,
  noCache
};

