/**
 * ============================================================================
 * ARCHIVO: src/modules/ranking/ranking.schema.js
 * PROPOSITO: Validacion de parametros de consulta para el endpoint GET /ranking.
 *            Permite filtrar por idea tematica y/o por capa (proyectos, politicas).
 * ============================================================================
 */

const { z } = require('zod');

const rankingQuerySchema = z.object({
  idea: z.string().trim().optional(),
  capa: z.string().trim().optional()
});

module.exports = {
  rankingQuerySchema
};
