/**
 * ============================================================================
 * ARCHIVO: src/utils/djangoClient.js
 * PROPOSITO: Cliente HTTP liviano y resiliente para consultar la API REST de
 *            Django (config.djangoApiUrl).
 *            - Aplica timeout corto (AbortSignal.timeout) para no bloquear
 *              el mapa ni el ranking si Django no esta levantado.
 *            - Normaliza respuestas directas ([...]) y paginadas DRF ({ results }).
 *            - Usa cache corta en memoria (desactivada en NODE_ENV=test).
 * ============================================================================
 */

const config = require('../config/env');

const DEFAULT_TIMEOUT_MS = 2500;
const DEFAULT_CACHE_TTL_MS = 10000;

const responseCache = new Map();

function buildDjangoUrl(endpointPath) {
  const base = String(config.djangoApiUrl || 'http://127.0.0.1:8000/api').replace(/\/+$/, '');
  const suffix = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  return `${base}${suffix}`;
}

/**
 * Normaliza los nombres de capa de Django ('PROYECTO', 'POLITICA') a los slugs
 * del visor y del motor de ranking ('proyectos', 'politicas', 'crisis').
 * @param {string} rawCapa
 */
function normalizeCapaSlug(rawCapa) {
  const clean = String(rawCapa || '').trim().toLowerCase();
  if (clean === 'proyecto' || clean === 'proyectos') return 'proyectos';
  if (clean === 'politica' || clean === 'politicas') return 'politicas';
  if (clean === 'crisis' || clean === 'alerta' || clean === 'alertas') return 'crisis';
  return clean || 'proyectos';
}

/**
 * Consulta un endpoint GET de Django y devuelve el arreglo de resultados o null
 * si Django no responde, da timeout o retorna un error HTTP.
 * @param {string} endpointPath
 * @param {{ timeoutMs?: number, cacheTtlMs?: number }} [options]
 * @returns {Promise<Array|null>}
 */
async function fetchDjangoList(endpointPath, options = {}) {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, cacheTtlMs = DEFAULT_CACHE_TTL_MS } = options;
  const url = buildDjangoUrl(endpointPath);
  const useCache = !config.isTest && cacheTtlMs > 0;

  if (useCache && responseCache.has(url)) {
    const cached = responseCache.get(url);
    if (Date.now() < cached.expiresAt) {
      return cached.data;
    }
    responseCache.delete(url);
  }

  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs)
    });

    if (!res.ok) {
      return null;
    }

    const payload = await res.json();
    const list = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.results)
        ? payload.results
        : null;

    if (!list) {
      return null;
    }

    if (useCache) {
      responseCache.set(url, {
        data: list,
        expiresAt: Date.now() + cacheTtlMs
      });
    }

    return list;
  } catch {
    return null;
  }
}

function clearDjangoCache() {
  responseCache.clear();
}

module.exports = {
  buildDjangoUrl,
  normalizeCapaSlug,
  fetchDjangoList,
  clearDjangoCache
};
