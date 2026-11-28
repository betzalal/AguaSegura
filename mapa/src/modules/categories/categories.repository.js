/**
 * ============================================================================
 * ARCHIVO: src/modules/categories/categories.repository.js
 * PROPOSITO: Capa de acceso a datos para Categorias / Capas del mapa.
 *            MODO HIBRIDO RESILIENTE:
 *            1. Consulta la API viva de Django (/api/categorias/).
 *            2. Fusiona o cae elegantemente a src/data/categories.json si
 *               Django no responde o esta en modo offline.
 * ============================================================================
 */

const { readCollection, writeCollection } = require('../../utils/jsonStore');
const { fetchDjangoList, normalizeCapaSlug } = require('../../utils/djangoClient');

const FILE_NAME = 'categories.json';

function mapDjangoCategory(dj, fallbackMap) {
  const slug = normalizeCapaSlug(dj.slug || dj.capa);
  const local = fallbackMap.get(slug) || {};

  return {
    id: local.id || (dj.id != null ? `cat-${slug}` : slug),
    slug,
    nombre: dj.nombre || local.nombre || slug,
    nombre_singular: local.nombre_singular || dj.nombre || slug,
    prefijo_codigo: dj.prefijo_codigo || local.prefijo_codigo || 'PT',
    descripcion: dj.descripcion || local.descripcion || '',
    color: dj.color || local.color || '#0d9488',
    color_claro: local.color_claro || '#ccfbf1',
    icono: dj.icono || local.icono || 'droplet',
    orden: dj.orden ?? local.orden ?? 99,
    activo: dj.activa !== undefined ? Boolean(dj.activa) : true
  };
}

async function listar({ soloActivas = true } = {}) {
  const localItems = readCollection(FILE_NAME);
  const djangoItems = await fetchDjangoList('/categorias/');

  let items = localItems;
  if (djangoItems && djangoItems.length > 0) {
    const localBySlug = new Map(localItems.map((c) => [c.slug, c]));
    const mapped = djangoItems.map((dj) => mapDjangoCategory(dj, localBySlug));
    const djangoSlugs = new Set(mapped.map((c) => c.slug));
    const missingLocal = localItems.filter((c) => !djangoSlugs.has(c.slug));
    items = [...mapped, ...missingLocal];
  }

  const filtradas = soloActivas ? items.filter((c) => c.activo !== false) : items;
  return filtradas.sort((a, b) => (a.orden || 99) - (b.orden || 99));
}

async function obtenerPorId(idOrSlug) {
  const items = await listar({ soloActivas: false });
  return items.find((c) => c.id === idOrSlug || c.slug === idOrSlug) || null;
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
