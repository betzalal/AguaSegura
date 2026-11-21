/**
 * ============================================================================
 * ARCHIVO: src/modules/ranking/ranking.controller.js
 * PROPOSITO: Controlador HTTP para obtener el ranking (-5 a +5) calculado
 *            dinamicamente desde la base de datos de Proyectos y Politicas.
 * ============================================================================
 */

const rankingService = require('./ranking.service');

async function getRanking(req, res, next) {
  try {
    const { idea, capa } = req.query;
    const resultado = await rankingService.obtenerRanking({
      ideaSlug: idea || null,
      capaSlug: capa || null
    });
    return res.status(200).json(resultado);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getRanking
};
