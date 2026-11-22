/**
 * ============================================================================
 * ARCHIVO: src/modules/countries/countries.repository.js
 * PROPOSITO: Capa de acceso a datos para Paises y sus poligonos GeoJSON.
 *            MODO HIBRIDO:
 *            1. Consulta paises activos en Django (/api/paises/).
 *            2. Fusiona con countries.json y poligonos GeoJSON locales.
 * ============================================================================
 */

const config = require('../../config/env');
const { readCollection, writeCollection } = require('../../utils/jsonStore');

const FILE_NAME = 'countries.json';
const POLYGONS_FILE = 'countries_polygons.geojson';

async function obtenerPaisesDjango() {
  try {
    const res = await fetch(`${config.djangoApiUrl}/paises/`, {
      signal: AbortSignal.timeout(2500)
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    return data;
  } catch {
    return [];
  }
}

async function listar() {
  const mockItems = readCollection(FILE_NAME);
  const djangoPaises = await obtenerPaisesDjango();
  if (!djangoPaises.length) return mockItems;

  return mockItems.map((pais) => {
    const dj = djangoPaises.find((p) => p.codigo_iso.toUpperCase() === pais.iso.toUpperCase());
    if (dj) {
      return {
        ...pais,
        nombre: dj.nombre || pais.nombre,
        centro: [Number(dj.latitud), Number(dj.longitud)],
        bandera: dj.bandera_url || pais.bandera
      };
    }
    return pais;
  });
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
