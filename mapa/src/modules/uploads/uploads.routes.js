/**
 * ============================================================================
 * ARCHIVO: src/modules/uploads/uploads.routes.js
 * PROPOSITO: Esqueleto del modulo de carga de imagenes y archivos PDF
 *            (/api/v1/uploads). Preparado para recibir archivos, validar
 *            tamano, convertir imagenes a WebP y generar miniatura (thumb)
 *            para el popup del mapa.
 * GUIA DE CAMBIOS:
 *   - Cuando se active el almacenamiento definitivo en la VPS o S3/Cloudflare R2,
 *     conecta multer + sharp en este modulo.
 * ============================================================================
 */

const express = require('express');
const { requireAuth } = require('../../middlewares/auth');
const { requireRole } = require('../../middlewares/roles');

const router = express.Router();

router.post(
  '/mock',
  requireAuth,
  requireRole(['colaborador_pais', 'editor', 'admin']),
  (req, res) => {
    res.status(200).json({
      estado: 'mock_ok',
      mensaje:
        'Endpoint de subida en modo simulacion. En produccion convierte a WebP y genera miniatura.',
      archivos: {
        portada_url: '/public/mock/img-cosecha-1.svg',
        thumb_url: '/public/mock/img-cosecha-1.svg'
      }
    });
  }
);

module.exports = router;
