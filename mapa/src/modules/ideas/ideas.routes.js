/**
 * ============================================================================
 * ARCHIVO: src/modules/ideas/ideas.routes.js
 * PROPOSITO: Rutas REST para ideas (/api/v1/ideas).
 * ============================================================================
 */

const express = require('express');
const ideasController = require('./ideas.controller');
const { validate } = require('../../middlewares/validate');
const { publicCache } = require('../../middlewares/cacheControl');
const { ideaParamSchema } = require('./ideas.schema');

const router = express.Router();

router.get('/', publicCache(120), ideasController.getIdeas);
router.get(
  '/:slug',
  publicCache(120),
  validate({ params: ideaParamSchema }),
  ideasController.getIdeaBySlug
);

module.exports = router;
