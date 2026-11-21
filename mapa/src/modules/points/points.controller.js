/**
 * ============================================================================
 * ARCHIVO: src/modules/points/points.controller.js
 * PROPOSITO: Controlador HTTP para los endpoints de puntos (/api/v1/points).
 * ============================================================================
 */

const pointsService = require('./points.service');

async function getPoints(req, res, next) {
  try {
    const result = await pointsService.listarPuntos(req.query);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function getPointById(req, res, next) {
  try {
    const detail = await pointsService.obtenerDetallePunto(req.params.id);
    return res.status(200).json(detail);
  } catch (err) {
    return next(err);
  }
}

async function createPoint(req, res, next) {
  try {
    const creado = await pointsService.crearPunto(req.body, req.user);
    return res.status(201).json({
      mensaje:
        'Punto registrado exitosamente en estado "borrador". Pendiente de revision editorial para su publicacion en el mapa.',
      punto: creado
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getPoints,
  getPointById,
  createPoint
};
