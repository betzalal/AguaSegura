/**
 * ============================================================================
 * ARCHIVO: src/modules/countries/countries.routes.js
 * PROPOSITO: Rutas REST para paises (/api/v1/countries).
 * ============================================================================
 */

const express = require('express');
const countriesController = require('./countries.controller');
const { validate } = require('../../middlewares/validate');
const { publicCache } = require('../../middlewares/cacheControl');
const {
  countryIsoParamSchema,
  validateCoordQuerySchema,
  geocodeQuerySchema
} = require('./countries.schema');

const router = express.Router();

// GET /api/v1/countries
router.get('/', publicCache(120), countriesController.getCountries);

// GET /api/v1/countries/summary
router.get('/summary', publicCache(60), countriesController.getCountriesSummary);

// GET /api/v1/countries/geojson
router.get('/geojson', publicCache(300), countriesController.getCountriesGeoJson);

// GET /api/v1/countries/validate-coordinate?iso=BO&lat=-16.5&lng=-68.1
router.get(
  '/validate-coordinate',
  validate({ query: validateCoordQuerySchema }),
  countriesController.validateCoordinate
);

// GET /api/v1/countries/geocode?q=Cochabamba&pais=BO
router.get(
  '/geocode',
  publicCache(300),
  validate({ query: geocodeQuerySchema }),
  countriesController.geocodeAddress
);

// GET /api/v1/countries/:iso
router.get(
  '/:iso',
  publicCache(60),
  validate({ params: countryIsoParamSchema }),
  countriesController.getCountryByIso
);

module.exports = router;
