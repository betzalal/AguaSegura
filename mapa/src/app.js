/**
 * ============================================================================
 * ARCHIVO: src/app.js
 * PROPOSITO: Configurar la aplicacion Express (middlewares globales, archivos
 *            estaticos, montaje de rutas de modulos y manejo de errores).
 *            Mantiene menos de 85 lineas delegando cada responsabilidad a su
 *            propio archivo en src/config/, src/middlewares/ y src/modules/.
 * GUIA DE CAMBIOS:
 *   - Para registrar un nuevo modulo de API, importa su router y montalo
 *     debajo de la seccion "Rutas de la API v1".
 * ============================================================================
 */

const path = require('path');
const express = require('express');
const compression = require('compression');

const config = require('./config/env');
const { buildHelmetMiddleware, buildCorsMiddleware } = require('./config/security');
const { httpLogger } = require('./utils/logger');
const { apiRateLimiter } = require('./middlewares/rateLimit');
const { notFoundHandler, globalErrorHandler } = require('./middlewares/errorHandler');

const healthRoutes = require('./modules/health/health.routes');
const categoriesRoutes = require('./modules/categories/categories.routes');
const ideasRoutes = require('./modules/ideas/ideas.routes');
const countriesRoutes = require('./modules/countries/countries.routes');
const pointsRoutes = require('./modules/points/points.routes');
const rankingRoutes = require('./modules/ranking/ranking.routes');
const uploadsRoutes = require('./modules/uploads/uploads.routes');
const viewsRoutes = require('./modules/views/views.routes');

const app = express();

// 1. Configuracion de ETag fuerte para cache en GET publicos y ocultacion de firma
app.set('etag', 'strong');
app.disable('x-powered-by');

// 2. Seguridad (Helmet con frame-ancestors para iframe/WebView y CORS)
app.use(buildHelmetMiddleware());
app.use(buildCorsMiddleware());

// 3. Compresion gzip, logs HTTP y limite de tamano de body
app.use(compression());
app.use(httpLogger);
app.use(express.json({ limit: config.bodyLimit }));
app.use(express.urlencoded({ extended: true, limit: config.bodyLimit }));

// 4. Archivos estaticos del visor (public/) usando path.join para Windows y Ubuntu
const publicDir = path.join(__dirname, 'public');
app.use('/public', express.static(publicDir, { maxAge: config.isProd ? '1d' : 0 }));

// 5. Endpoint de salud en raiz (/health) y bajo prefijo (/api/v1/health)
app.use('/health', healthRoutes);
app.use(`${config.apiPrefix}/health`, healthRoutes);

// 6. Limitador de peticiones para todas las rutas de la API
app.use(config.apiPrefix, apiRateLimiter);

// 7. Rutas de la API v1 por dominio
app.use(`${config.apiPrefix}/categories`, categoriesRoutes);
app.use(`${config.apiPrefix}/ideas`, ideasRoutes);
app.use(`${config.apiPrefix}/countries`, countriesRoutes);
app.use(`${config.apiPrefix}/points`, pointsRoutes);
app.use(`${config.apiPrefix}/ranking`, rankingRoutes);
app.use(`${config.apiPrefix}/uploads`, uploadsRoutes);

// 8. Vistas HTML (/map, /picker, /ranking) y documentacion OpenAPI (/api/docs)
app.use('/', viewsRoutes);

// 9. Manejador de rutas no encontradas (404) y manejador global de errores
app.use(notFoundHandler);
app.use(globalErrorHandler);

module.exports = app;
