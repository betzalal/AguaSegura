/**
 * ============================================================================
 * ARCHIVO: src/config/env.js
 * PROPOSITO: Cargar y validar las variables de entorno al iniciar la aplicacion.
 *            Si falta una variable critica o tiene formato invalido, detiene
 *            el arranque mostrando un mensaje claro en consola.
 * GUIA DE CAMBIOS:
 *   - Si agregas una nueva variable en .env, registrala en "envSchema" abajo
 *     y exponla en el objeto "config" exportado al final.
 * ============================================================================
 */

const path = require('path');
const dotenv = require('dotenv');
const { z } = require('zod');

// Cargar archivo .env desde la raiz del proyecto
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  APP_NAME: z.string().min(1).default('agua-segura-mapa'),
  API_PREFIX: z.string().startsWith('/').default('/api/v1'),

  CORS_ORIGINS: z.string().min(1).default('*'),
  FRAME_ANCESTORS: z.string().min(1).default("'self' *"),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  BODY_LIMIT: z.string().min(1).default('2mb'),

  TILE_PROVIDER: z.string().min(1).default('design_escapes_google'),
  TILE_URL: z
    .string()
    .min(1)
    .default('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&hl=es'),
  TILE_ATTRIBUTION: z
    .string()
    .min(1)
    .default('Datos del mapa &copy;2026 Google, INEGI'),
  TILE_API_KEY: z.string().optional().default(''),

  NOMINATIM_USER_AGENT: z
    .string()
    .min(5)
    .default('AguaSeguraObservatorio/1.0 (contacto@aguasegura.org)'),

  FLUTTER_CHANNEL_NAME: z.string().min(1).default('AguaSeguraChannel'),

  DJANGO_API_URL: z.string().url().default('http://127.0.0.1:8000/api'),

  AUTH_MODE: z.enum(['mock', 'firebase']).default('mock'),
  MOCK_USER_ID: z.string().default('usr-dev-01'),
  MOCK_USER_EMAIL: z.string().default('colaborador@aguasegura.org'),
  MOCK_USER_ROLE: z
    .enum(['visitante', 'colaborador_pais', 'editor', 'admin'])
    .default('colaborador_pais'),
  MOCK_USER_COUNTRIES: z.string().default('BO,PE,CL')
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ [CONFIG ERROR] Configuracion de entorno invalida en .env:');
  parsed.error.issues.forEach((issue) => {
    console.error(`   - ${issue.path.join('.')}: ${issue.message}`);
  });
  process.exit(1);
}

const env = parsed.data;

const config = Object.freeze({
  nodeEnv: env.NODE_ENV,
  isDev: env.NODE_ENV === 'development',
  isProd: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',
  port: env.PORT,
  appName: env.APP_NAME,
  apiPrefix: env.API_PREFIX,

  corsOrigins: env.CORS_ORIGINS.split(',').map((item) => item.trim()).filter(Boolean),
  frameAncestors: env.FRAME_ANCESTORS.split(/\s+/).map((item) => item.trim()).filter(Boolean),

  rateLimit: {
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.RATE_LIMIT_MAX
  },
  bodyLimit: env.BODY_LIMIT,

  tiles: {
    provider: env.TILE_PROVIDER,
    url: env.TILE_URL,
    attribution: env.TILE_ATTRIBUTION,
    apiKey: env.TILE_API_KEY
  },

  nominatimUserAgent: env.NOMINATIM_USER_AGENT,
  flutterChannelName: env.FLUTTER_CHANNEL_NAME,
  djangoApiUrl: env.DJANGO_API_URL,

  auth: {
    mode: env.AUTH_MODE,
    mockUser: {
      id: env.MOCK_USER_ID,
      email: env.MOCK_USER_EMAIL,
      role: env.MOCK_USER_ROLE,
      countries: env.MOCK_USER_COUNTRIES.split(',')
        .map((iso) => iso.trim().toUpperCase())
        .filter(Boolean)
    }
  }
});

module.exports = config;

