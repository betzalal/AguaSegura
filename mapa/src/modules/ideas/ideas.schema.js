/**
 * ============================================================================
 * ARCHIVO: src/modules/ideas/ideas.schema.js
 * PROPOSITO: Esquemas Zod para validacion de ideas / ejes tematicos.
 * ============================================================================
 */

const { z } = require('zod');

const ideaParamSchema = z.object({
  slug: z.string().trim().min(1)
});

module.exports = {
  ideaParamSchema
};
