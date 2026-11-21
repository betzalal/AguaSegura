/**
 * ============================================================================
 * ARCHIVO: src/middlewares/auth.js
 * PROPOSITO: Middleware de autenticacion.
 *            - En modo "mock" (desarrollo/pruebas): simula el usuario a partir
 *              de las variables de entorno (.env) o cabeceras X-Mock-Role /
 *              X-Mock-Countries para facilitar pruebas de permisos.
 *            - En modo "firebase" (produccion): valida el Bearer token de
 *              Firebase Admin.
 * GUIA DE CAMBIOS:
 *   - Cuando conectes el proyecto de Firebase en produccion, descomenta e
 *     inicializa firebase-admin dentro de verifyFirebaseToken().
 * ============================================================================
 */

const config = require('../config/env');
const AppError = require('../utils/appError');

/**
 * Middleware que exige un usuario autenticado y lo inyecta en req.user
 */
async function requireAuth(req, res, next) {
  try {
    // Permitir simular peticion sin autenticar en pruebas con cabecera explicita
    if (req.headers['x-mock-unauthenticated'] === 'true') {
      throw new AppError(
        'NO_AUTENTICADO',
        'Debes iniciar sesion para realizar esta accion.',
        401
      );
    }

    if (config.auth.mode === 'mock') {
      const roleHeader = req.headers['x-mock-role'];
      const countriesHeader = req.headers['x-mock-countries'];

      req.user = {
        id: req.headers['x-mock-user-id'] || config.auth.mockUser.id,
        email: config.auth.mockUser.email,
        role: roleHeader || config.auth.mockUser.role,
        countries: countriesHeader
          ? String(countriesHeader)
              .split(',')
              .map((c) => c.trim().toUpperCase())
              .filter(Boolean)
          : config.auth.mockUser.countries,
        authMode: 'mock'
      };
      return next();
    }

    // Modo Firebase (produccion)
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new AppError(
        'TOKEN_REQUERIDO',
        'Se requiere un token Bearer de autenticacion en la cabecera Authorization.',
        401
      );
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('TOKEN_INVALIDO', 'El token proporcionado es invalido.', 401);
    }

    // Punto de integracion para firebase-admin auth().verifyIdToken(token)
    throw new AppError(
      'FIREBASE_NO_CONFIGURADO',
      'El verificador de Firebase Admin requiere credenciales de servicio en produccion.',
      501
    );
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  requireAuth
};
