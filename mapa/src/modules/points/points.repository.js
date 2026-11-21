/**
 * ============================================================================
 * ARCHIVO: src/modules/points/points.repository.js
 * PROPOSITO: Capa de acceso a datos para Puntos del mapa (Proyectos, Politicas,
 *            Crisis, etc.).
 *            Interfaz unica: listar, obtenerPorId, crear, actualizar,
 *            generarSiguienteCodigo.
 * GUIA DE CAMBIOS:
 *   - Al migrar a PostgreSQL + PostGIS, cambia la lectura de points.json por
 *     queries SQL (usando ST_MakeEnvelope para bbox) sin tocar el servicio.
 * ============================================================================
 */

const { readCollection, writeCollection } = require('../../utils/jsonStore');
const { isPointInBbox } = require('../../utils/geo');

const FILE_NAME = 'points.json';

/**
 * Lista puntos aplicando filtros opcionales.
 * Por defecto solo devuelve los que tienen estado_publicacion === 'publicado'.
 */
async function listar(filtros = {}) {
  const items = readCollection(FILE_NAME);

  const {
    incluirNoPublicados = false,
    estado_publicacion,
    capa,
    idea,
    pais,
    estado,
    anio,
    bbox,
    texto
  } = filtros;

  return items.filter((pt) => {
    // 1. Filtro de estado de publicacion (por seguridad: solo 'publicado' en GET publicos)
    if (estado_publicacion) {
      if (pt.estado_publicacion !== estado_publicacion) return false;
    } else if (!incluirNoPublicados && pt.estado_publicacion !== 'publicado') {
      return false;
    }

    // 2. Filtro por capa / categoria
    if (capa && pt.capa !== capa) return false;

    // 3. Filtro por idea / eje tematico
    if (idea && pt.idea_id !== idea) return false;

    // 4. Filtro por pais ISO (ej. BO, PE, CL)
    if (pais && pt.pais_iso.toUpperCase() !== String(pais).toUpperCase()) return false;

    // 5. Filtro por estado operativo del punto (vigente, en_ejecucion, finalizado, etc.)
    if (estado && pt.estado !== estado) return false;

    // 6. Filtro por anio de fecha_inicio
    if (anio) {
      const ptYear = pt.fecha_inicio ? String(pt.fecha_inicio).slice(0, 4) : '';
      if (ptYear !== String(anio)) return false;
    }

    // 7. Filtro por bounding box [minLng, minLat, maxLng, maxLat]
    if (bbox && Array.isArray(bbox) && bbox.length === 4) {
      if (!isPointInBbox(pt.lat, pt.lng, bbox)) return false;
    }

    // 8. Busqueda de texto libre en titulo, resumen, ciudad o codigo
    if (texto && String(texto).trim() !== '') {
      const q = String(texto).trim().toLowerCase();
      const haystack = [pt.titulo, pt.resumen, pt.descripcion, pt.ciudad, pt.codigo]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

/**
 * Obtiene un punto por su ID, codigo legible (ej. PRY-BO-0001) o noticia_slug.
 */
async function obtenerPorId(idOrCodigo, { incluirNoPublicados = false } = {}) {
  const items = readCollection(FILE_NAME);
  const needle = String(idOrCodigo);
  const found = items.find(
    (pt) => pt.id === needle || pt.codigo === needle || pt.noticia_slug === needle
  );
  if (!found) return null;
  if (!incluirNoPublicados && found.estado_publicacion !== 'publicado') {
    return null;
  }
  return found;
}

/**
 * Genera un codigo legible correlativo como PRY-BO-0006 o POL-PE-0002.
 */
async function generarSiguienteCodigo(prefijoCapa = 'PRY', paisIso = 'BO') {
  const items = readCollection(FILE_NAME);
  const iso = String(paisIso).toUpperCase();
  const prefix = `${String(prefijoCapa).toUpperCase()}-${iso}-`;
  const existentes = items.filter((pt) => pt.codigo && pt.codigo.startsWith(prefix));
  const siguienteNum = existentes.length + 1;
  return `${prefix}${String(siguienteNum).padStart(4, '0')}`;
}

/**
 * Crea un nuevo punto en el almacen.
 */
async function crear(nuevoPunto) {
  const items = readCollection(FILE_NAME);
  items.push(nuevoPunto);
  writeCollection(FILE_NAME, items);
  return nuevoPunto;
}

/**
 * Actualiza un punto existente por id o codigo.
 */
async function actualizar(idOrCodigo, cambios) {
  const items = readCollection(FILE_NAME);
  const idx = items.findIndex((pt) => pt.id === idOrCodigo || pt.codigo === idOrCodigo);
  if (idx === -1) return null;
  items[idx] = { ...items[idx], ...cambios };
  writeCollection(FILE_NAME, items);
  return items[idx];
}

module.exports = {
  listar,
  obtenerPorId,
  generarSiguienteCodigo,
  crear,
  actualizar
};
