/**
 * ============================================================================
 * ARCHIVO: src/middlewares/roles.js
 * PROPOSITO: Control de acceso basado en roles (RBAC) y validacion de pais
 *            asignado para colaboradores ("colaborador_pais").
 *            Roles soportados: visitante | colaborador_pais | editor | admin
 * GUIA DE CAMBIOS:
 *   - Usa requireRole(['colaborador_pais', 'editor', 'admin']) en rutas protegidas.
 *   - Usa requireCountryPermission() en POST/PUT de puntos para verificar que
 *     el colaborador tenga asignado el pais_iso del punto.
 * ============================================================================
 */

const AppError = require('../utils/appError');

/**
 * Verifica que el usuario autenticado tenga uno de los roles permitidos.
 * @param {Array<string>} allowedRoles
 */
function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return next(
        new AppError('NO_AUTENTICADO', 'Usuario no autenticado.', 401)
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          'PERMISO_DENEGADO',
          `Tu rol actual (${req.user.role}) no tiene permiso para realizar esta operacion.`,
          403,
          { rolActual: req.user.role, rolesPermitidos: allowedRoles }
        )
      );
    }

    return next();
  };
}

/**
 * Verifica que un usuario con rol "colaborador_pais" tenga permiso sobre el
 * pais indicado en req.body.pais_iso (los roles "editor" y "admin" tienen
 * acceso a todos los paises).
 */
function requireCountryPermission(req, res, next) {
  if (!req.user) {
    return next(new AppError('NO_AUTENTICADO', 'Usuario no autenticado.', 401));
  }

  if (req.user.role === 'admin' || req.user.role === 'editor') {
    return next();
  }

  const targetIso = String(req.body?.pais_iso || req.params?.iso || '').toUpperCase();
  const assignedCountries = Array.isArray(req.user.countries) ? req.user.countries : [];

  if (!targetIso || !assignedCountries.includes(targetIso)) {
    return next(
      new AppError(
        'PAIS_NO_ASIGNADO',
        `No tienes permisos de carga para el pais "${targetIso}". Paises asignados: ${assignedCountries.join(', ') || 'ninguno'}.`,
        403,
        { paisSolicitado: targetIso, paisesAsignados: assignedCountries }
      )
    );
  }

  return next();
}

module.exports = {
  requireRole,
  requireCountryPermission
};
