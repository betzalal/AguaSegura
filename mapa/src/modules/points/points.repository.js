/**
 * ============================================================================
 * ARCHIVO: src/modules/points/points.repository.js
 * PROPOSITO: Capa de acceso a datos para Puntos del mapa (Proyectos, Politicas).
 *            MODO HIBRIDO RESILIENTE:
 *            1. Consulta la API viva de Django (/api/mapa/puntos/ y /api/iniciativas/).
 *            2. Fusiona con el archivo points.json de respaldo para garantizar
 *               que el mapa siempre tenga datos visibles de prueba (fallback).
 * ============================================================================
 */

const { readCollection, writeCollection } = require('../../utils/jsonStore');
const { isPointInBbox } = require('../../utils/geo');
const { fetchDjangoList, normalizeCapaSlug } = require('../../utils/djangoClient');

const FILE_NAME = 'points.json';

function inferIdeaId(punto, iniciativa) {
  const raw = iniciativa?.idea_nombre || punto.tipo_especifico || '';
  const normalized = String(raw)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (normalized.includes('lluvia') || normalized.includes('cosecha')) return 'cosecha_lluvia';
  if (normalized.includes('riego') || normalized.includes('goteo')) return 'riego_goteo';
  if (normalized.includes('desalin') || normalized.includes('desala')) return 'desalinizacion';
  if (normalized.includes('filtra') || normalized.includes('potabili')) return 'filtracion_domestica';
  if (normalized.includes('saneamiento')) return 'saneamiento_comunitario';
  if (normalized.includes('reuso') || normalized.includes('tratamiento')) return 'reuso_aguas';
  if (normalized.includes('cuenca') || normalized.includes('vertiente')) return 'gestion_cuencas';
  return 'general';
}

function inferPromotor(entidadResponsable) {
  const txt = String(entidadResponsable || '').toLowerCase();
  if (!txt) return 'gobierno';
  if (txt.includes('ministerio') || txt.includes('alcaldia') || txt.includes('estado') || txt.includes('municipio')) {
    return 'gobierno';
  }
  if (txt.includes('universidad') || txt.includes('instituto')) return 'academia';
  if (txt.includes('ong') || txt.includes('fundacion')) return 'ong';
  return 'mixto';
}

function parseFuentes(enlacesRaw, entidadResponsable) {
  if (!enlacesRaw) return [];
  return String(enlacesRaw)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((url) => ({
      nombre: entidadResponsable || 'Fuente oficial',
      url
    }));
}

/**
 * Consulta los puntos geolocalizados de iniciativas en Django con timeout seguro
 * y los enriquece con /api/iniciativas/ si esta disponible.
 */
async function obtenerPuntosDjango() {
  const [puntosRaw, iniciativasRaw, alertasRaw] = await Promise.all([
    fetchDjangoList('/mapa/puntos/'),
    fetchDjangoList('/iniciativas/'),
    fetchDjangoList('/noticias/alertas/')
  ]);

  const iniciativasBySlug = new Map();
  const iniciativasById = new Map();
  if (Array.isArray(iniciativasRaw)) {
    for (const ini of iniciativasRaw) {
      if (ini.slug) iniciativasBySlug.set(ini.slug, ini);
      if (ini.id != null) iniciativasById.set(ini.id, ini);
    }
  }

  const puntosMapeados = Array.isArray(puntosRaw)
    ? puntosRaw.map((d) => {
        const ini =
          iniciativasBySlug.get(d.slug) || iniciativasById.get(d.iniciativa_id) || null;
        const capa = normalizeCapaSlug(d.capa || ini?.capa);
        const paisIso = String(d.pais_codigo || '').toUpperCase();
        const prefijo = capa === 'politicas' ? 'POL' : capa === 'crisis' ? 'CRI' : 'PRY';
        const galeria = Array.isArray(ini?.imagenes)
          ? ini.imagenes.map((img) => img.imagen_url).filter(Boolean)
          : d.foto_portada
            ? [d.foto_portada]
            : [];

        return {
          id: `pt-django-${d.id}`,
          codigo: ini?.codigo || `${prefijo}-${paisIso}-${String(d.id).padStart(4, '0')}`,
          capa,
          idea_id: inferIdeaId(d, ini),
          pais_iso: paisIso,
          ciudad: d.nombre_lugar || ini?.lugar || '',
          lat: Number(d.latitud),
          lng: Number(d.longitud),
          titulo: d.titulo,
          resumen: d.resumen || ini?.resumen_tarjeta || '',
          descripcion: ini?.datos_completos || d.resumen || '',
          portada_url: d.foto_portada || galeria[0] || '',
          thumb_url: d.foto_portada || galeria[0] || '',
          galeria,
          documentos: [],
          noticia_slug: d.slug,
          promotor: inferPromotor(ini?.entidad_responsable),
          alcance: 'regional',
          estado: d.estado_ejecucion || ini?.estado_ejecucion || 'en_ejecucion',
          fecha_inicio: ini?.fecha_creacion
            ? String(ini.fecha_creacion).slice(0, 10)
            : new Date().toISOString().slice(0, 10),
          resultados_verificados: false,
          fuentes: parseFuentes(ini?.enlaces_fuentes, ini?.entidad_responsable),
          estado_publicacion: 'publicado',
          destacado_home: true,
          modelo_exportado: false,
          implementacion_masiva: false,
          mock: false,
          creado_en: ini?.fecha_creacion || new Date().toISOString()
        };
      })
    : [];

  const alertasMapeadas = Array.isArray(alertasRaw)
    ? alertasRaw
        .filter((a) => a.latitud !== null && a.latitud !== undefined && a.longitud !== null && a.longitud !== undefined)
        .map((a) => {
          const paisIso = String(a.pais_codigo || 'BO').toUpperCase();
          return {
            id: `alerta-django-${a.id}`,
            codigo: a.codigo || `CRI-${paisIso}-${String(a.id).padStart(4, '0')}`,
            capa: 'crisis',
            idea_id: 'gestion_cuencas',
            pais_iso: paisIso,
            ciudad: a.nombre_lugar || a.pais_nombre || 'Sudamérica',
            lat: Number(a.latitud),
            lng: Number(a.longitud),
            titulo: a.titulo,
            resumen: a.bajada_resumen || '',
            descripcion: a.contenido || a.bajada_resumen || '',
            portada_url: a.foto_portada_url || '',
            thumb_url: a.foto_portada_url || '',
            galeria: a.foto_portada_url ? [a.foto_portada_url] : [],
            documentos: [],
            noticia_slug: a.slug,
            promotor: 'gobierno',
            alcance: 'regional',
            estado: a.severidad_alerta === 'alta' ? 'en_discusion' : 'en_ejecucion',
            fecha_inicio: a.fecha_publicacion
              ? String(a.fecha_publicacion).slice(0, 10)
              : new Date().toISOString().slice(0, 10),
            resultados_verificados: false,
            fuentes: [],
            estado_publicacion: 'publicado',
            destacado_home: true,
            modelo_exportado: false,
            implementacion_masiva: false,
            mock: false,
            creado_en: a.fecha_publicacion || new Date().toISOString()
          };
        })
        .filter((pt) => !Number.isNaN(pt.lat) && !Number.isNaN(pt.lng))
    : [];

  return [...puntosMapeados, ...alertasMapeadas];
}

/**
 * Lista puntos aplicando filtros opcionales.
 * Por defecto solo devuelve los que tienen estado_publicacion === 'publicado'.
 */
async function listar(filtros = {}) {
  const mockItems = readCollection(FILE_NAME);
  const djangoItems = await obtenerPuntosDjango();

  // Fusionamos: puntos reales de Django tienen prioridad, mas los ejemplos de fallback
  const slugsDjango = new Set(djangoItems.map((p) => p.noticia_slug));
  const fallbackMocks = mockItems.filter((p) => !slugsDjango.has(p.noticia_slug));
  const items = [...djangoItems, ...fallbackMocks];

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
    if (estado_publicacion) {
      if (pt.estado_publicacion !== estado_publicacion) return false;
    } else if (!incluirNoPublicados && pt.estado_publicacion !== 'publicado') {
      return false;
    }

    if (capa && pt.capa !== capa) return false;
    if (idea && pt.idea_id !== idea) return false;
    if (pais && pt.pais_iso.toUpperCase() !== String(pais).toUpperCase()) return false;
    if (estado && pt.estado !== estado) return false;

    if (anio) {
      const ptYear = pt.fecha_inicio ? String(pt.fecha_inicio).slice(0, 4) : '';
      if (ptYear !== String(anio)) return false;
    }

    if (bbox && Array.isArray(bbox) && bbox.length === 4) {
      if (!isPointInBbox(pt.lat, pt.lng, bbox)) return false;
    }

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
 * Obtiene un punto por su ID, codigo legible o noticia_slug.
 */
async function obtenerPorId(idOrCodigo, { incluirNoPublicados = false } = {}) {
  const needle = String(idOrCodigo);
  const djangoItems = await obtenerPuntosDjango();
  let found = djangoItems.find(
    (pt) => pt.id === needle || pt.codigo === needle || pt.noticia_slug === needle
  );

  if (!found) {
    const mockItems = readCollection(FILE_NAME);
    found = mockItems.find(
      (pt) => pt.id === needle || pt.codigo === needle || pt.noticia_slug === needle
    );
  }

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
 * Crea un nuevo punto en el almacen local de respaldo.
 */
async function crear(nuevoPunto) {
  const items = readCollection(FILE_NAME);
  items.push(nuevoPunto);
  writeCollection(FILE_NAME, items);
  return nuevoPunto;
}

/**
 * Actualiza un punto existente en el almacen local de respaldo.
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
