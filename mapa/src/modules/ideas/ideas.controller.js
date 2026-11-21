/**
 * ============================================================================
 * ARCHIVO: src/modules/ideas/ideas.controller.js
 * PROPOSITO: Controlador HTTP para endpoints de ideas (/api/v1/ideas).
 * ============================================================================
 */

const ideasService = require('./ideas.service');

async function getIdeas(req, res, next) {
  try {
    const items = await ideasService.listarIdeas();
    return res.status(200).json({
      total: items.length,
      items
    });
  } catch (err) {
    return next(err);
  }
}

async function getIdeaBySlug(req, res, next) {
  try {
    const item = await ideasService.obtenerIdea(req.params.slug);
    return res.status(200).json(item);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getIdeas,
  getIdeaBySlug
};
