/**
 * ============================================================================
 * ARCHIVO: src/modules/categories/categories.routes.js
 * PROPOSITO: Rutas REST para categorias (/api/v1/categories).
 * ============================================================================
 */

const express = require('express');
const categoriesController = require('./categories.controller');
const { validate } = require('../../middlewares/validate');
const { publicCache } = require('../../middlewares/cacheControl');
const { categoryParamSchema } = require('./categories.schema');

const router = express.Router();

router.get('/', publicCache(120), categoriesController.getCategories);
router.get(
  '/:slug',
  publicCache(120),
  validate({ params: categoryParamSchema }),
  categoriesController.getCategoryBySlug
);

module.exports = router;
