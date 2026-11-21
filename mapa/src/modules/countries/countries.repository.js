/**
 * ============================================================================
 * ARCHIVO: src/modules/countries/countries.repository.js
 * PROPOSITO: Capa de acceso a datos para Paises y sus poligonos GeoJSON.
 *            Interfaz unica: listar, obtenerPorId, crear, actualizar,
 *            obtenerPoligonosGeoJson.
 * GUIA DE CAMBIOS:
 *   - Al migrar a PostgreSQL + PostGIS, este repositorio consultara la tabla
 *     de paises y sus geometrias PostGIS manteniendo la misma firma.
 * ============================================================================
 */

const { readCollection, writeCollection } = require('../../utils/jsonStore');

const FILE_NAME = 'countries.json';
const POLYGONS_FILE = 'countries_polygons.geojson';

async function listar() {
  return readCollection(FILE_NAME);
}

async function obtenerPorId(iso) {
  if (!iso) return null;
  const isoUpper = String(iso).toUpperCase();
  const items = readCollection(FILE_NAME);
  return items.find((c) => c.iso.toUpperCase() === isoUpper) || null;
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
