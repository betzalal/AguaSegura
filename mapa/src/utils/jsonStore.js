/**
 * ============================================================================
 * ARCHIVO: src/utils/jsonStore.js
 * PROPOSITO: Cargador y almacen en memoria para los archivos JSON de src/data/.
 *            Permite leer copias profundas (para no mutar accidentalmente el
 *            estado) y crear/actualizar registros en memoria durante la etapa
 *            mock (sin corromper los archivos semilla durante las pruebas).
 * GUIA DE CAMBIOS:
 *   - Cuando se reemplace por PostgreSQL en los repositorios, este archivo
 *     solo se usara para cargar semillas (seeds) o pruebas unitarias.
 * ============================================================================
 */

const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
const memoryCache = new Map();

/**
 * Carga un archivo JSON de src/data/ y lo guarda en cache en memoria.
 * @param {string} filename - Nombre del archivo en src/data/ (ej: 'points.json')
 */
function readCollection(filename) {
  if (!memoryCache.has(filename)) {
    const filePath = path.join(dataDir, filename);
    const raw = fs.readFileSync(filePath, 'utf8');
    memoryCache.set(filename, JSON.parse(raw));
  }
  return structuredClone(memoryCache.get(filename));
}

/**
 * Reemplaza la coleccion en memoria (para operaciones crear/actualizar en modo mock).
 * @param {string} filename
 * @param {any} data
 */
function writeCollection(filename, data) {
  memoryCache.set(filename, structuredClone(data));
  return structuredClone(data);
}

/**
 * Recarga desde el disco limpiando cualquier modificacion en memoria (util en tests).
 * @param {string} [filename]
 */
function resetStore(filename = null) {
  if (filename) {
    memoryCache.delete(filename);
  } else {
    memoryCache.clear();
  }
}

module.exports = {
  readCollection,
  writeCollection,
  resetStore
};
