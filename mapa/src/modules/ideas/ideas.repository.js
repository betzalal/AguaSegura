/**
 * ============================================================================
 * ARCHIVO: src/modules/ideas/ideas.repository.js
 * PROPOSITO: Capa de acceso a datos para Ideas / Ejes Tematicos del ranking.
 *            MODO HIBRIDO RESILIENTE:
 *            1. Consulta ideas en Django (/api/ideas/ o /api/adopcion/actual/).
 *            2. Fusiona con src/data/ideas.json o cae a local si Django no
 *               responde.
 * ============================================================================
 */

const { readCollection, writeCollection } = require('../../utils/jsonStore');
const { fetchDjangoList } = require('../../utils/djangoClient');

const FILE_NAME = 'ideas.json';

function normalizeIdeaKey(slug) {
  return String(slug || '').trim().toLowerCase().replace(/-/g, '_');
}

async function listar({ soloActivas = true } = {}) {
  const localItems = readCollection(FILE_NAME);
  const [djangoIdeas, djangoAdopcion, djangoIniciativas] = await Promise.all([
    fetchDjangoList('/ideas/'),
    fetchDjangoList('/adopcion/actual/'),
    fetchDjangoList('/iniciativas/')
  ]);

  let items = [...localItems];
  const bySlug = new Map(items.map((item) => [normalizeIdeaKey(item.slug || item.id), item]));

  if (djangoIdeas && djangoIdeas.length > 0) {
    for (const dj of djangoIdeas) {
      const key = normalizeIdeaKey(dj.slug || dj.id);
      if (!key) continue;
      const existing = bySlug.get(key);
      if (existing) {
        existing.nombre = dj.nombre || existing.nombre;
        existing.descripcion = dj.descripcion_corta || dj.descripcion || existing.descripcion;
        existing.icono = dj.icono || existing.icono;
        if (dj.activa !== undefined) existing.activo = Boolean(dj.activa);
      } else {
        const created = {
          id: key,
          slug: dj.slug || key,
          nombre: dj.nombre || key,
          descripcion: dj.descripcion_corta || dj.descripcion || '',
          peso: Number(dj.peso) || 1,
          icono: dj.icono || 'droplet',
          orden: dj.orden ?? 99,
          activo: dj.activa !== undefined ? Boolean(dj.activa) : true
        };
        items.push(created);
        bySlug.set(key, created);
      }
    }
  } else if (djangoAdopcion && djangoAdopcion.length > 0) {
    for (const adj of djangoAdopcion) {
      const key = normalizeIdeaKey(adj.idea_slug);
      if (!key) continue;
      const existing = bySlug.get(key);
      if (existing) {
        if (adj.idea_nombre) existing.nombre = adj.idea_nombre;
      } else {
        const created = {
          id: key,
          slug: adj.idea_slug || key,
          nombre: adj.idea_nombre || key,
          descripcion: '',
          peso: 1,
          icono: 'droplet',
          orden: 99,
          activo: true
        };
        items.push(created);
        bySlug.set(key, created);
      }
    }
  }

  if (djangoIniciativas && djangoIniciativas.length > 0) {
    for (const ini of djangoIniciativas) {
      const key = normalizeIdeaKey(ini.idea_slug || ini.idea?.slug || ini.idea);
      if (!key) continue;
      const existing = bySlug.get(key);
      const nombre = ini.idea_nombre || ini.idea?.nombre || key;
      if (existing) {
        if (nombre && nombre !== key) existing.nombre = nombre;
      } else {
        const created = {
          id: key,
          slug: ini.idea_slug || ini.idea?.slug || key,
          nombre,
          descripcion: '',
          peso: 1,
          icono: 'droplet',
          orden: 99,
          activo: true
        };
        items.push(created);
        bySlug.set(key, created);
      }
    }
  }

  const filtradas = soloActivas ? items.filter((i) => i.activo !== false) : items;
  return filtradas.sort((a, b) => (a.orden || 99) - (b.orden || 99));
}

async function obtenerPorId(idOrSlug) {
  const items = await listar({ soloActivas: false });
  const needle = normalizeIdeaKey(idOrSlug);
  return (
    items.find(
      (i) =>
        i.id === idOrSlug ||
        i.slug === idOrSlug ||
        normalizeIdeaKey(i.id) === needle ||
        normalizeIdeaKey(i.slug) === needle
    ) || null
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
