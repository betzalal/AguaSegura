/**
 * ============================================================================
 * ARCHIVO: src/modules/categories/categories.schema.js
 * PROPOSITO: Esquemas Zod para validacion de categorias/capas del mapa.
 * ============================================================================
 */

const { z } = require('zod');

const categoryParamSchema = z.object({
  slug: z.string().trim().min(1)
});

module.exports = {
  categoryParamSchema
};
