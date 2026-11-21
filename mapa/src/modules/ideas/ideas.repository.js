/**
 * ============================================================================
 * ARCHIVO: src/modules/ideas/ideas.repository.js
 * PROPOSITO: Capa de acceso a datos para Ideas / Ejes Tematicos del ranking.
 *            Interfaz unica: listar, obtenerPorId, crear, actualizar.
 * GUIA DE CAMBIOS:
 *   - Al migrar a PostgreSQL, reemplaza el uso de jsonStore por queries SQL
 *     en este archivo sin tocar el servicio ni el controlador.
 * ============================================================================
 */

const { readCollection, writeCollection } = require('../../utils/jsonStore');

const FILE_NAME = 'ideas.json';

async function listar({ soloActivas = true } = {}) {
  const items = readCollection(FILE_NAME);
  const filtradas = soloActivas ? items.filter((i) => i.activo !== false) : items;
  return filtradas.sort((a, b) => (a.orden || 99) - (b.orden || 99));
}

async function obtenerPorId(idOrSlug) {
  const items = readCollection(FILE_NAME);
  return (
    items.find((i) => i.id === idOrSlug || i.slug === idOrSlug) || null
  );
}

async function crear(nuevaIdea) {
  const items = readCollection(FILE_NAME);
  items.push(nuevaIdea);
  writeCollection(FILE_NAME, items);
  return nuevaIdea;
}

async function actualizar(idOrSlug, cambios) {
  const items = readCollection(FILE_NAME);
  const idx = items.findIndex((i) => i.id === idOrSlug || i.slug === idOrSlug);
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
