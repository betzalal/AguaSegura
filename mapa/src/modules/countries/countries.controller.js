/**
 * ============================================================================
 * ARCHIVO: src/modules/countries/countries.controller.js
 * PROPOSITO: Controlador HTTP para los endpoints de paises (/api/v1/countries).
 * ============================================================================
 */

const countriesService = require('./countries.service');

async function getCountries(req, res, next) {
  try {
    const items = await countriesService.listarPaises();
    return res.status(200).json({ total: items.length, items });
  } catch (err) {
    return next(err);
  }
}

async function getCountriesSummary(req, res, next) {
  try {
    const { capa, idea } = req.query;
    const summary = await countriesService.obtenerResumenPaises({ capa, idea });
    return res.status(200).json(summary);
  } catch (err) {
    return next(err);
  }
}

async function getCountriesGeoJson(req, res, next) {
  try {
    const geojson = await countriesService.obtenerPoligonos();
    return res.status(200).json(geojson);
  } catch (err) {
    return next(err);
  }
}

async function validateCoordinate(req, res, next) {
  try {
    const { iso, lat, lng } = req.query;
    const result = await countriesService.validarCoordenadaEnPais({ iso, lat, lng });
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function geocodeAddress(req, res, next) {
  try {
    const { q, pais } = req.query;
    const items = await countriesService.buscarDireccionNominatim({ q, pais });
    return res.status(200).json({ total: items.length, items });
  } catch (err) {
    return next(err);
  }
}

async function getCountryByIso(req, res, next) {
  try {
    const ficha = await countriesService.obtenerFichaPais(req.params.iso);
    return res.status(200).json(ficha);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getCountries,
  getCountriesSummary,
  getCountriesGeoJson,
  validateCoordinate,
  geocodeAddress,
  getCountryByIso
};
