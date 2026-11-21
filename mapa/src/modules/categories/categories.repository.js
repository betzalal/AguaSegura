/**
 * ============================================================================
 * ARCHIVO: src/modules/categories/categories.repository.js
 * PROPOSITO: Capa de acceso a datos para Categorias / Capas del mapa.
 *            Expone la interfaz estandar: listar, obtenerPorId, obtenerPorSlug,
 *            crear, actualizar.
 *            Hoy lee desde src/data/categories.json; cuando se migre a
 *            PostgreSQL solo se modifica este archivo.
 * GUIA DE CAMBIOS:
 *   - Para cambiar a PostgreSQL, reemplaza las llamadas a jsonStore por
 *     consultas SQL mantendo exactamente los mismos nombres de funciones.
 * ============================================================================
 */

const { readCollection, writeCollection } = require('../../utils/jsonStore');

const FILE_NAME = 'categories.json';

async function listar({ soloActivas = true } = {}) {
  const items = readCollection(FILE_NAME);
  const filtradas = soloActivas ? items.filter((c) => c.activo !== false) : items;
  return filtradas.sort((a, b) => (a.orden || 99) - (b.orden || 99));
}

async function obtenerPorId(idOrSlug) {
  const items = readCollection(FILE_NAME);
  return (
    items.find((c) => c.id === idOrSlug || c.slug === idOrSlug) || null
  );
}

async function crear(nuevaCategoria) {
  const items = readCollection(FILE_NAME);
  items.push(nuevaCategoria);
  writeCollection(FILE_NAME, items);
  return nuevaCategoria;
}

async function actualizar(idOrSlug, cambios) {
  const items = readCollection(FILE_NAME);
  const idx = items.findIndex((c) => c.id === idOrSlug || c.slug === idOrSlug);
  if (idx === -1) return null;
  items[idx] = { ...items[idx], ...cambios };
  writeCollection(FILE_NAME, items);
  return items[idx];
}

module.exports = {
  listar,
  obtenerPorId,
  crear,
  actualizar
};
