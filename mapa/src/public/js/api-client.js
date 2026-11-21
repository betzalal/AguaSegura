/**
 * ============================================================================
 * ARCHIVO: src/public/js/api-client.js
 * PROPOSITO: Cliente HTTP ligero para consumir los endpoints /api/v1/* y los
 *            archivos de idioma (/public/locales/*.json).
 * GUIA DE CAMBIOS:
 *   - Si agregas un nuevo endpoint en el backend, agrega su metodo aqui para
 *     que las vistas no hagan fetch() directo con URLs dispersas.
 * ============================================================================
 */

(function initApiClient(global) {
  const API_BASE = '/api/v1';
  let currentDictionary = {};

  async function requestJson(url, options = {}) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      const offlineErr = new Error('Sin conexión a internet');
      offlineErr.code = 'SIN_CONEXION';
      throw offlineErr;
    }

    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        ...(options.headers || {})
      },
      ...options
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const err = new Error(
        (data && data.mensaje) || `Error HTTP ${response.status}`
      );
      err.code = (data && data.error) || 'ERROR_HTTP';
      err.detail = data && data.detalle;
      err.status = response.status;
      throw err;
    }

    return data;
  }

  /**
   * Carga el archivo de idioma (es, pt, en) y traduce los elementos con data-i18n.
   */
  async function loadLocale(lang = 'es') {
    const safeLang = ['es', 'pt', 'en'].includes(lang) ? lang : 'es';
    try {
      currentDictionary = await requestJson(`/public/locales/${safeLang}.json`);
    } catch (_) {
      if (safeLang !== 'es') {
        currentDictionary = await requestJson('/public/locales/es.json').catch(() => ({}));
      }
    }
    applyTranslationsToDom();
    return currentDictionary;
  }

  function t(key, fallback = '') {
    return currentDictionary[key] || fallback || key;
  }

  function applyTranslationsToDom() {
    if (!global.document) return;
    global.document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (currentDictionary[key]) {
        el.textContent = currentDictionary[key];
      }
    });
    global.document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (currentDictionary[key]) {
        el.setAttribute('placeholder', currentDictionary[key]);
      }
    });
  }

  global.AguaSeguraApi = {
    loadLocale,
    t,
    applyTranslationsToDom,
    getMapConfig: () => requestJson(`${API_BASE}/map-config`),
    getCategories: () => requestJson(`${API_BASE}/categories`),
    getIdeas: () => requestJson(`${API_BASE}/ideas`),
    getCountries: () => requestJson(`${API_BASE}/countries`),
    getCountriesSummary: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return requestJson(`${API_BASE}/countries/summary${qs ? `?${qs}` : ''}`);
    },
    getCountriesGeoJson: () => requestJson(`${API_BASE}/countries/geojson`),
    getCountryDetail: (iso) => requestJson(`${API_BASE}/countries/${encodeURIComponent(iso)}`),
    validateCoordinate: (iso, lat, lng) => {
      const qs = new URLSearchParams({ iso, lat, lng }).toString();
      return requestJson(`${API_BASE}/countries/validate-coordinate?${qs}`);
    },
    geocode: (q, pais = '') => {
      const qs = new URLSearchParams({ q, ...(pais ? { pais } : {}) }).toString();
      return requestJson(`${API_BASE}/countries/geocode?${qs}`);
    },
    getPoints: (filters = {}) => {
      const clean = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') clean[k] = v;
      });
      const qs = new URLSearchParams(clean).toString();
      return requestJson(`${API_BASE}/points${qs ? `?${qs}` : ''}`);
    },
    getPointDetail: (id) => requestJson(`${API_BASE}/points/${encodeURIComponent(id)}`),
    createPoint: (payload, headers = {}) =>
      requestJson(`${API_BASE}/points`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(payload)
      }),
    getRanking: (idea = '', capa = '') => {
      const clean = {};
      if (idea && idea !== 'general') clean.idea = idea;
      if (capa && capa !== 'todas') clean.capa = capa;
      const qs = new URLSearchParams(clean).toString();
      return requestJson(`${API_BASE}/ranking${qs ? `?${qs}` : ''}`);
    }
  };
})(window);
