/**
 * ============================================================================
 * ARCHIVO: src/modules/health/health.routes.js
 * PROPOSITO: Endpoint de estado de salud (/health y /api/v1/health) para
 *            monitoreo de PM2, Nginx, balanceadores y pruebas de arranque.
 * GUIA DE CAMBIOS:
 *   - Cuando se conecte PostgreSQL en el futuro, agrega aqui la verificacion
 *     de ping a la base de datos dentro del controlador de salud.
 * ============================================================================
 */

const express = require('express');
const config = require('../../config/env');

const router = express.Router();

router.get('/', (req, res) => {
  res.status(200).json({
    estado: 'ok',
    servicio: config.appName,
    entorno: config.nodeEnv,
    modoDatos: 'mock_json',
    modoAuth: config.auth.mode,
    uptimeSegundos: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

module.exports = router;

