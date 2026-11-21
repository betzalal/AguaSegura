/**
 * ============================================================================
 * ARCHIVO: src/modules/categories/categories.service.js
 * PROPOSITO: Logica de negocio para Categorias / Capas dinamicas del mapa.
 * ============================================================================
 */

const categoriesRepo = require('./categories.repository');
const pointsRepo = require('../points/points.repository');
const AppError = require('../../utils/appError');

async function listarCategorias() {
  const [categorias, puntosPublicados] = await Promise.all([
    categoriesRepo.listar({ soloActivas: true }),
    pointsRepo.listar({ incluirNoPublicados: false })
  ]);

  return categorias.map((cat) => ({
    ...cat,
    total_puntos: puntosPublicados.filter((pt) => pt.capa === cat.slug).length
  }));
}

async function obtenerCategoria(slug) {
  const cat = await categoriesRepo.obtenerPorId(slug);
  if (!cat) {
    throw new AppError(
      'CATEGORIA_NO_ENCONTRADA',
      `No existe la categoria o capa "${slug}".`,
      404
    );
  }
  return cat;
}

module.exports = {
  listarCategorias,
  obtenerCategoria
};
