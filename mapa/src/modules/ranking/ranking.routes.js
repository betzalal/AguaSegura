/**
 * ============================================================================
 * ARCHIVO: src/modules/ranking/ranking.routes.js
 * PROPOSITO: Rutas REST del modulo de Ranking (/api/v1/ranking).
 * ============================================================================
 */

const express = require('express');
const rankingController = require('./ranking.controller');
const { validate } = require('../../middlewares/validate');
const { publicCache } = require('../../middlewares/cacheControl');
const { rankingQuerySchema } = require('./ranking.schema');

const router = express.Router();

// GET /api/v1/ranking?idea=cosecha_lluvia
router.get(
  '/',
  publicCache(60),
  validate({ query: rankingQuerySchema }),
  rankingController.getRanking
);

module.exports = router;
