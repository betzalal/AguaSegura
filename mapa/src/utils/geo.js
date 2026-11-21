/**
 * ============================================================================
 * ARCHIVO: src/utils/geo.js
 * PROPOSITO: Utilidades geoespaciales estandarizadas.
 *            REGLA CRITICA DE COORDENADAS:
 *              - GeoJSON (RFC 7946) y PostGIS usan orden: [longitud, latitud]
 *              - Leaflet en el navegador usa orden:       [latitud, longitud]
 *            Todas las conversiones pasan por este archivo para evitar errores
 *            de inversion de coordenadas.
 * GUIA DE CAMBIOS:
 *   - Si en el futuro migras la validacion de poligonos a PostGIS (ST_Contains),
 *     puedes mantener estas funciones como validacion rapida en memoria.
 * ============================================================================
 */

/**
 * Convierte coordenadas de Leaflet (lat, lng) al par de GeoJSON [lng, lat].
 * @param {number} lat - Latitud (-90 a 90)
 * @param {number} lng - Longitud (-180 a 180)
 * @returns {[number, number]} [longitud, latitud]
 */
function leafletToGeoJsonCoords(lat, lng) {
  return [Number(lng), Number(lat)];
}

/**
 * Convierte un par de coordenadas GeoJSON [lng, lat] al objeto { lat, lng } de Leaflet.
 * @param {[number, number]} coords - Arreglo [longitud, latitud]
 * @returns {{ lat: number, lng: number }}
 */
function geoJsonToLeafletCoords(coords) {
  if (!Array.isArray(coords) || coords.length < 2) {
    throw new Error('Coordenadas GeoJSON invalidas: se esperaba [longitud, latitud]');
  }
  return {
    lat: Number(coords[1]),
    lng: Number(coords[0])
  };
}

/**
 * Convierte un punto del dominio a un Feature GeoJSON estandar.
 * @param {object} point
 */
function pointToGeoJsonFeature(point) {
  return {
    type: 'Feature',
    id: point.id,
    geometry: {
      type: 'Point',
      coordinates: leafletToGeoJsonCoords(point.lat, point.lng)
    },
    properties: { ...point }
  };
}

/**
 * Convierte una lista de puntos a un FeatureCollection GeoJSON.
 * @param {Array<object>} points
 */
function pointsToGeoJsonCollection(points) {
  return {
    type: 'FeatureCollection',
    features: points.map(pointToGeoJsonFeature)
  };
}

/**
 * Verifica si un punto (lat, lng) cae dentro de un bounding box [minLng, minLat, maxLng, maxLat].
 * @param {number} lat
 * @param {number} lng
 * @param {[number, number, number, number]} bbox
 */
function isPointInBbox(lat, lng, bbox) {
  if (!Array.isArray(bbox) || bbox.length !== 4) return true;
  const [minLng, minLat, maxLng, maxLat] = bbox.map(Number);
  return lng >= minLng && lng <= maxLng && lat >= minLat && lat <= maxLat;
}

/**
 * Algoritmo Ray-Casting para determinar si (lat, lng) cae dentro de un anillo
 * de poligono GeoJSON (cuyos vertices vienen en orden [lng, lat]).
 * @param {number} lat
 * @param {number} lng
 * @param {Array<[number, number]>} ring
 */
function isPointInPolygonRing(lat, lng, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];

    const intersect =
      yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Valida si un par (lat, lng) cae dentro del poligono o bbox del pais indicado.
 * @param {number} lat
 * @param {number} lng
 * @param {string} countryIso
 * @param {object} countriesGeoJson - FeatureCollection de paises
 * @param {Array<number>} [fallbackBbox] - Bbox [minLng, minLat, maxLng, maxLat]
 * @returns {boolean}
 */
function isCoordinateInsideCountry(lat, lng, countryIso, countriesGeoJson, fallbackBbox = null) {
  const isoUpper = String(countryIso || '').toUpperCase();

  if (countriesGeoJson && Array.isArray(countriesGeoJson.features)) {
    const feature = countriesGeoJson.features.find(
      (f) => f.properties && String(f.properties.iso).toUpperCase() === isoUpper
    );

    if (feature && feature.geometry) {
      const { type, coordinates } = feature.geometry;
      if (type === 'Polygon' && Array.isArray(coordinates[0])) {
        if (isPointInPolygonRing(lat, lng, coordinates[0])) {
          return true;
        }
      } else if (type === 'MultiPolygon') {
        for (const poly of coordinates) {
          if (Array.isArray(poly[0]) && isPointInPolygonRing(lat, lng, poly[0])) {
            return true;
          }
        }
      }
    }
  }

  if (fallbackBbox && isPointInBbox(lat, lng, fallbackBbox)) {
    return true;
  }

  return false;
}

module.exports = {
  leafletToGeoJsonCoords,
  geoJsonToLeafletCoords,
  pointToGeoJsonFeature,
  pointsToGeoJsonCollection,
  isPointInBbox,
  isPointInPolygonRing,
  isCoordinateInsideCountry
};
