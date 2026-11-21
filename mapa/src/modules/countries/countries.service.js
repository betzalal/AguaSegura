/**
 * ============================================================================
 * ARCHIVO: src/modules/countries/countries.service.js
 * PROPOSITO: Logica de negocio para Paises:
 *            - Resumen con conteos de proyectos/politicas por pais (summary)
 *            - Ficha completa de pais con cobertura y puntajes por idea (:iso)
 *            - Poligonos GeoJSON para el selector de coordenadas y modo hero
 *            - Validacion de coordenada dentro del pais seleccionado
 *            - Busqueda de direcciones con Nominatim (User-Agent propio y cache)
 * ============================================================================
 */

const countriesRepo = require('./countries.repository');
const categoriesRepo = require('../categories/categories.repository');
const pointsRepo = require('../points/points.repository');
const rankingService = require('../ranking/ranking.service');
const { isCoordinateInsideCountry } = require('../../utils/geo');
const config = require('../../config/env');
const AppError = require('../../utils/appError');

const geocodeCache = new Map();

async function listarPaises() {
  return countriesRepo.listar();
}

/**
 * Devuelve el conteo de puntos por pais y por categoria (proyectos, politicas, etc.)
 * para mostrar los circulos con numero a nivel continental.
 */
async function obtenerResumenPaises({ capa = null, idea = null } = {}) {
  const [paises, categorias, puntos] = await Promise.all([
    countriesRepo.listar(),
    categoriesRepo.listar({ soloActivas: true }),
    pointsRepo.listar({
      incluirNoPublicados: false,
      capa: capa || undefined,
      idea: idea || undefined
    })
  ]);

  const items = paises.map((pais) => {
    const ptsPais = puntos.filter(
      (pt) => pt.pais_iso.toUpperCase() === pais.iso.toUpperCase()
    );

    const conteosPorCapa = {};
    for (const cat of categorias) {
      conteosPorCapa[cat.slug] = ptsPais.filter((pt) => pt.capa === cat.slug).length;
    }

    return {
      iso: pais.iso,
      nombre: pais.nombre,
      bandera_url: pais.bandera_url,
      cobertura: pais.cobertura,
      centro: pais.centro,
      zoom_inicial: pais.zoom_inicial,
      total_puntos: ptsPais.length,
      proyectos: conteosPorCapa.proyectos || 0,
      politicas: conteosPorCapa.politicas || 0,
      por_capa: conteosPorCapa
    };
  });

  return {
    total_paises: items.length,
    total_puntos_globales: puntos.length,
    items
  };
}

/**
 * Ficha detallada de un pais con su cobertura, conteos y puntajes por cada idea.
 * @param {string} iso
 */
async function obtenerFichaPais(iso) {
  const desglose = await rankingService.obtenerDesglosePorPais(iso);
  const puntosPais = await pointsRepo.listar({
    pais: desglose.pais.iso,
    incluirNoPublicados: false
  });

  return {
    ...desglose.pais,
    total_puntos: puntosPais.length,
    conteo_proyectos: puntosPais.filter((p) => p.capa === 'proyectos').length,
    conteo_politicas: puntosPais.filter((p) => p.capa === 'politicas').length,
    puntajes_por_idea: desglose.puntajes_por_idea
  };
}

/**
 * Obtiene el FeatureCollection GeoJSON con los poligonos de los paises.
 */
async function obtenerPoligonos() {
  return countriesRepo.obtenerPoligonosGeoJson();
}

/**
 * Verifica si un punto (lat, lng) cae dentro del pais indicado.
 */
async function validarCoordenadaEnPais({ iso, lat, lng }) {
  const pais = await countriesRepo.obtenerPorId(iso);
  if (!pais) {
    throw new AppError('PAIS_NO_ENCONTRADO', `No existe el pais con codigo ISO "${iso}".`, 404);
  }

  const poligonos = await countriesRepo.obtenerPoligonosGeoJson();
  const dentro = isCoordinateInsideCountry(lat, lng, pais.iso, poligonos, pais.bbox);

  return {
    valido: dentro,
    pais_iso: pais.iso,
    pais_nombre: pais.nombre,
    lat: Number(lat),
    lng: Number(lng),
    mensaje: dentro
      ? `Las coordenadas corresponden al territorio de ${pais.nombre}.`
      : `El punto seleccionado (${lat}, ${lng}) está fuera de los límites de ${pais.nombre}.`
  };
}

/**
 * Busca direcciones usando Nominatim enviando el User-Agent configurado en .env
 * y guardando en cache en memoria para no abusar del servicio gratuito.
 */
async function buscarDireccionNominatim({ q, pais = null }) {
  const cacheKey = `${String(pais || '').toLowerCase()}:${String(q).toLowerCase()}`;
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey);
  }

  const params = new URLSearchParams({
    q,
    format: 'json',
    limit: '5',
    addressdetails: '1'
  });

  if (pais) {
    params.set('countrycodes', String(pais).toLowerCase());
  }

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?${params.toString()}`,
      {
        headers: {
          'User-Agent': config.nominatimUserAgent,
          'Accept-Language': 'es'
        }
      }
    );

    if (!response.ok) {
      throw new Error(`Nominatim HTTP ${response.status}`);
    }

    const raw = await response.json();
    const resultados = (Array.isArray(raw) ? raw : []).map((item) => ({
      nombre: item.display_name,
      lat: Number(item.lat),
      lng: Number(item.lon),
      pais_iso: item.address?.country_code
        ? String(item.address.country_code).toUpperCase()
        : null
    }));

    geocodeCache.set(cacheKey, resultados);
    return resultados;
  } catch (err) {
    // Fallback local con ciudades y puntos conocidos si no hay internet o Nominatim falla
    const puntos = await pointsRepo.listar({ incluirNoPublicados: false });
    const needle = String(q).toLowerCase();
    return puntos
      .filter(
        (pt) =>
          (!pais || pt.pais_iso.toUpperCase() === String(pais).toUpperCase()) &&
          (pt.ciudad.toLowerCase().includes(needle) || pt.titulo.toLowerCase().includes(needle))
      )
      .slice(0, 5)
      .map((pt) => ({
        nombre: `${pt.ciudad} (${pt.pais_iso}) - ${pt.titulo}`,
        lat: pt.lat,
        lng: pt.lng,
        pais_iso: pt.pais_iso
      }));
  }
}

module.exports = {
  listarPaises,
  obtenerResumenPaises,
  obtenerFichaPais,
  obtenerPoligonos,
  validarCoordenadaEnPais,
  buscarDireccionNominatim
};
