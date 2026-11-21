/**
 * ============================================================================
 * ARCHIVO: src/modules/points/points.schema.js
 * PROPOSITO: Esquemas de validacion Zod para listar, obtener y crear puntos
 *            geoespaciales (/api/v1/points).
 * ============================================================================
 */

const { z } = require('zod');

const listPointsQuerySchema = z.object({
  capa: z.string().trim().optional(),
  idea: z.string().trim().optional(),
  pais: z.string().trim().optional(),
  estado: z.string().trim().optional(),
  anio: z.string().trim().optional(),
  bbox: z
    .string()
    .trim()
    .regex(
      /^-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?$/,
      'El parametro bbox debe tener el formato minLng,minLat,maxLng,maxLat'
    )
    .optional(),
  texto: z.string().trim().optional(),
  formato: z.enum(['json', 'geojson']).default('json'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(100)
});

const pointIdParamSchema = z.object({
  id: z.string().trim().min(1)
});

const createPointBodySchema = z.object({
  capa: z.string().trim().min(1, 'La capa/categoria es obligatoria'),
  idea_id: z.string().trim().min(1, 'La idea/eje tematico es obligatoria'),
  pais_iso: z
    .string()
    .trim()
    .length(2, 'El codigo ISO del pais debe tener 2 letras (ej. BO, PE)'),
  ciudad: z.string().trim().min(2, 'La ciudad o localidad es obligatoria'),
  lat: z.coerce
    .number()
    .min(-90, 'Latitud minima -90')
    .max(90, 'Latitud maxima 90'),
  lng: z.coerce
    .number()
    .min(-180, 'Longitud minima -180')
    .max(180, 'Longitud maxima 180'),
  titulo: z.string().trim().min(5, 'El titulo debe tener al menos 5 caracteres').max(180),
  resumen: z.string().trim().min(10, 'El resumen debe tener al menos 10 caracteres').max(500),
  descripcion: z.string().trim().optional().default(''),
  portada_url: z.string().trim().optional().default('/public/mock/img-cosecha-1.svg'),
  thumb_url: z.string().trim().optional().default('/public/mock/img-cosecha-1.svg'),
  galeria: z.array(z.string()).optional().default([]),
  documentos: z
    .array(
      z.object({
        titulo: z.string().trim().min(1),
        url: z.string().trim().min(1),
        tipo: z.string().trim().default('pdf')
      })
    )
    .optional()
    .default([]),
  noticia_slug: z.string().trim().optional(),
  promotor: z.enum(['gobierno', 'ong', 'privado', 'academia', 'mixto']),
  alcance: z.enum(['comunitario', 'local', 'regional', 'nacional']),
  estado: z.enum([
    'planificado',
    'en_ejecucion',
    'finalizado',
    'vigente',
    'derogada',
    'en_discusion'
  ]),
  implementacion_masiva: z.boolean().optional().default(false),
  modelo_exportado: z.boolean().optional().default(false),
  fecha_inicio: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'fecha_inicio debe tener formato YYYY-MM-DD'),
  resultados_verificados: z.boolean().optional().default(false),
  fuentes: z
    .array(
      z.object({
        nombre: z.string().trim().min(1),
        url: z.string().trim().min(1)
      })
    )
    .optional()
    .default([])
});

module.exports = {
  listPointsQuerySchema,
  pointIdParamSchema,
  createPointBodySchema
};
