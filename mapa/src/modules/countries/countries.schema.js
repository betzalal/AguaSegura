/**
 * ============================================================================
 * ARCHIVO: src/modules/countries/countries.schema.js
 * PROPOSITO: Esquemas Zod para parametros de consulta y ruta de paises.
 * ============================================================================
 */

const { z } = require('zod');

const countryIsoParamSchema = z.object({
  iso: z.string().trim().min(2).max(3)
});

const validateCoordQuerySchema = z.object({
  iso: z.string().trim().min(2).max(3),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180)
});

const geocodeQuerySchema = z.object({
  q: z.string().trim().min(2, 'Ingresa al menos 2 caracteres para buscar'),
  pais: z.string().trim().optional()
});

module.exports = {
  countryIsoParamSchema,
  validateCoordQuerySchema,
  geocodeQuerySchema
};
