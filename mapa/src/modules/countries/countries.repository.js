/**
 * ============================================================================
 * ARCHIVO: src/modules/countries/countries.repository.js
 * PROPOSITO: Capa de acceso a datos para Paises y sus poligonos GeoJSON.
 *            MODO HIBRIDO RESILIENTE:
 *            1. Consulta paises activos en Django (/api/paises/).
 *            2. Fusiona con countries.json y poligonos GeoJSON locales.
 * ============================================================================
 */

const { readCollection, writeCollection } = require('../../utils/jsonStore');
const { fetchDjangoList } = require('../../utils/djangoClient');

const FILE_NAME = 'countries.json';
const POLYGONS_FILE = 'countries_polygons.geojson';

function mapDjangoCountry(dj, localCountry = null) {
  const iso = String(dj.codigo_iso || localCountry?.iso || '').toUpperCase();
  const lat = Number(dj.latitud);
  const lng = Number(dj.longitud);
  const hasValidCenter = Number.isFinite(lat) && Number.isFinite(lng);

  return {
    ...(localCountry || {}),
    iso,
    nombre: dj.nombre || localCountry?.nombre || iso,
    region: localCountry?.region || 'Sudamérica',
    bandera_url: dj.bandera_url || localCountry?.bandera_url || '',
    cobertura: localCountry?.cobertura || 'en_carga',
    centro: hasValidCenter
      ? { lat, lng }
      : localCountry?.centro || { lat: -15, lng: -60 },
    zoom_inicial: Number(dj.zoom) || localCountry?.zoom_inicial || 5,
    bbox: localCountry?.bbox || null
  };
}

async function listar() {
  const mockItems = readCollection(FILE_NAME);
  const djangoPaises = await fetchDjangoList('/paises/');
  if (!djangoPaises || djangoPaises.length === 0) return mockItems;

  const djangoByIso = new Map(
    djangoPaises
      .filter((p) => p.codigo_iso)
      .map((p) => [String(p.codigo_iso).toUpperCase(), p])
  );

  const merged = mockItems.map((pais) => {
    const dj = djangoByIso.get(pais.iso.toUpperCase());
    return dj ? mapDjangoCountry(dj, pais) : pais;
  });

  const localIsos = new Set(mockItems.map((p) => p.iso.toUpperCase()));
  for (const dj of djangoPaises) {
    const iso = String(dj.codigo_iso || '').toUpperCase();
    if (iso && !localIsos.has(iso)) {
      merged.push(mapDjangoCountry(dj, null));
    }
  }

  return merged;
}

async function obtenerPorId(iso) {
  if (!iso) return null;
  const isoUpper = String(iso).toUpperCase();
  const todos = await listar();
  return todos.find((c) => c.iso.toUpperCase() === isoUpper) || null;
}

async function crear(nuevoPais) {
  const items = readCollection(FILE_NAME);
  items.push(nuevoPais);
  writeCollection(FILE_NAME, items);
  return nuevoPais;
}

async function actualizar(iso, cambios) {
  const isoUpper = String(iso).toUpperCase();
  const items = readCollection(FILE_NAME);
  const idx = items.findIndex((c) => c.iso.toUpperCase() === isoUpper);
  if (idx === -1) return null;
  items[idx] = { ...items[idx], ...cambios };
  writeCollection(FILE_NAME, items);
  return items[idx];
}

async function obtenerPoligonosGeoJson() {
  return readCollection(POLYGONS_FILE);
}

module.exports = {
  listar,
  obtenerPorId,
  crear,
  actualizar,
  obtenerPoligonosGeoJson
};
