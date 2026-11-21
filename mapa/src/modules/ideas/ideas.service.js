/**
 * ============================================================================
 * ARCHIVO: src/modules/ideas/ideas.service.js
 * PROPOSITO: Logica de negocio para Ideas / Ejes tematicos del comparador.
 * ============================================================================
 */

const ideasRepo = require('./ideas.repository');
const pointsRepo = require('../points/points.repository');
const AppError = require('../../utils/appError');

async function listarIdeas() {
  const [ideas, puntosPublicados] = await Promise.all([
    ideasRepo.listar({ soloActivas: true }),
    pointsRepo.listar({ incluirNoPublicados: false })
  ]);

  return ideas.map((idea) => ({
    ...idea,
    total_puntos: puntosPublicados.filter((pt) => pt.idea_id === idea.id).length
  }));
}

async function obtenerIdea(slug) {
  const idea = await ideasRepo.obtenerPorId(slug);
  if (!idea) {
    throw new AppError(
      'IDEA_NO_ENCONTRADA',
      `No existe la idea o eje tematico "${slug}".`,
      404
    );
  }
  return idea;
}

module.exports = {
  listarIdeas,
  obtenerIdea
};
