/**
 * ============================================================================
 * ARCHIVO: src/modules/points/points.routes.js
 * PROPOSITO: Rutas REST para puntos geoespaciales (/api/v1/points).
 *            - GET / y GET /:id son publicos (solo devuelven "publicado")
 *            - POST / requiere autenticacion, rol autorizado y pais asignado,
 *              y guarda el registro como "borrador".
 * ============================================================================
 */

const express = require('express');
const pointsController = require('./points.controller');
const { validate } = require('../../middlewares/validate');
const { publicCache, noCache } = require('../../middlewares/cacheControl');
const { requireAuth } = require('../../middlewares/auth');
const { requireRole, requireCountryPermission } = require('../../middlewares/roles');
const {
  listPointsQuerySchema,
  pointIdParamSchema,
  createPointBodySchema
} = require('./points.schema');

const router = express.Router();

// GET /api/v1/points
router.get(
  '/',
  publicCache(30),
  validate({ query: listPointsQuerySchema }),
  pointsController.getPoints
);

// GET /api/v1/points/:id
router.get(
  '/:id',
  publicCache(60),
  validate({ params: pointIdParamSchema }),
  pointsController.getPointById
);

// POST /api/v1/points (Protegido: requiere usuario con pais asignado)
router.post(
  '/',
  noCache,
  requireAuth,
  requireRole(['colaborador_pais', 'editor', 'admin']),
  validate({ body: createPointBodySchema }),
  requireCountryPermission,
  pointsController.createPoint
);

module.exports = router;
