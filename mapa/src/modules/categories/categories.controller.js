/**
 * ============================================================================
 * ARCHIVO: src/modules/categories/categories.controller.js
 * PROPOSITO: Controlador HTTP para endpoints de categorias (/api/v1/categories).
 * ============================================================================
 */

const categoriesService = require('./categories.service');

async function getCategories(req, res, next) {
  try {
    const items = await categoriesService.listarCategorias();
    return res.status(200).json({
      total: items.length,
      items
    });
  } catch (err) {
    return next(err);
  }
}

async function getCategoryBySlug(req, res, next) {
  try {
    const item = await categoriesService.obtenerCategoria(req.params.slug);
    return res.status(200).json(item);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getCategories,
  getCategoryBySlug
};
