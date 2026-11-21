/**
 * ============================================================================
 * ARCHIVO: src/modules/points/points.service.js
 * PROPOSITO: Logica de negocio para Puntos del mapa:
 *            - Listado filtrado, paginado y enriquecido con datos de categoria
 *              e idea (en formato JSON o GeoJSON estandar [lng, lat]).
 *            - Detalle completo del punto con su noticia enlazada.
 *            - Creacion validada (verifica que capa, idea y pais existan, que
 *              las coordenadas caigan en el pais y guarda como "borrador").
 * ============================================================================
 */

const pointsRepo = require('./points.repository');
const categoriesRepo = require('../categories/categories.repository');
const ideasRepo = require('../ideas/ideas.repository');
const countriesRepo = require('../countries/countries.repository');
const {
  pointsToGeoJsonCollection,
  pointToGeoJsonFeature,
  isCoordinateInsideCountry
} = require('../../utils/geo');
const AppError = require('../../utils/appError');

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Enriquecer un punto con metadatos visuales de su categoria, idea y pais.
 */
function enriquecerPunto(pt, categoriasMap, ideasMap, paisesMap) {
  const cat = categoriasMap.get(pt.capa) || null;
  const idea = ideasMap.get(pt.idea_id) || null;
  const pais = paisesMap.get(pt.pais_iso.toUpperCase()) || null;

  return {
    ...pt,
    coordenadas_leaflet: { lat: pt.lat, lng: pt.lng },
    coordenadas_geojson: [pt.lng, pt.lat],
    categoria_info: cat
      ? {
          slug: cat.slug,
          nombre: cat.nombre,
          nombre_singular: cat.nombre_singular,
          color: cat.color,
          color_claro: cat.color_claro,
          icono: cat.icono
        }
      : null,
    idea_info: idea
      ? {
          id: idea.id,
          slug: idea.slug,
          nombre: idea.nombre,
          peso: idea.peso
        }
      : null,
    pais_info: pais
      ? {
          iso: pais.iso,
          nombre: pais.nombre,
          bandera_url: pais.bandera_url
        }
      : null
  };
}

/**
 * Lista puntos publicos aplicando filtros, paginacion y formato (json o geojson).
 */
async function listarPuntos(query = {}) {
  const {
    capa,
    idea,
    pais,
    estado,
    anio,
    bbox,
    texto,
    formato = 'json',
    page = 1,
    limit = 100
  } = query;

  const parsedBbox = bbox ? bbox.split(',').map(Number) : null;

  const [puntosFiltrados, categorias, ideas, paises] = await Promise.all([
    pointsRepo.listar({
      incluirNoPublicados: false,
      capa,
      idea,
      pais,
      estado,
      anio,
      bbox: parsedBbox,
      texto
    }),
    categoriesRepo.listar({ soloActivas: false }),
    ideasRepo.listar({ soloActivas: false }),
    countriesRepo.listar()
  ]);

  const categoriasMap = new Map(categorias.map((c) => [c.slug, c]));
  const ideasMap = new Map(ideas.map((i) => [i.id, i]));
  const paisesMap = new Map(paises.map((p) => [p.iso.toUpperCase(), p]));

  const total = puntosFiltrados.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const offset = (page - 1) * limit;
  const paginados = puntosFiltrados
    .slice(offset, offset + limit)
    .map((pt) => enriquecerPunto(pt, categoriasMap, ideasMap, paisesMap));

  if (formato === 'geojson') {
    return {
      ...pointsToGeoJsonCollection(paginados),
      meta: {
        total,
        page,
        limit,
        total_pages: totalPages
      }
    };
  }

  return {
    total,
    page,
    limit,
    total_pages: totalPages,
    items: paginados
  };
}

/**
 * Obtiene el detalle completo de un punto publicado junto con su noticia enlazada.
 */
async function obtenerDetallePunto(idOrCodigo) {
  const [pt, categorias, ideas, paises] = await Promise.all([
    pointsRepo.obtenerPorId(idOrCodigo, { incluirNoPublicados: false }),
    categoriesRepo.listar({ soloActivas: false }),
    ideasRepo.listar({ soloActivas: false }),
    countriesRepo.listar()
  ]);

  if (!pt) {
    throw new AppError(
      'PUNTO_NO_ENCONTRADO',
      `No existe un punto publicado con el identificador "${idOrCodigo}".`,
      404
    );
  }

  const categoriasMap = new Map(categorias.map((c) => [c.slug, c]));
  const ideasMap = new Map(ideas.map((i) => [i.id, i]));
  const paisesMap = new Map(paises.map((p) => [p.iso.toUpperCase(), p]));

  const enriquecido = enriquecerPunto(pt, categoriasMap, ideasMap, paisesMap);

  return {
    ...enriquecido,
    geojson_feature: pointToGeoJsonFeature(pt),
    noticia_enlazada: {
      slug: pt.noticia_slug,
      titulo: pt.titulo,
      resumen: pt.resumen,
      url_relativa_web: `/historias/${pt.noticia_slug}`,
      accion_bridge: {
        evento: 'abrir_historia',
        payload: {
          id: pt.id,
          codigo: pt.codigo,
          noticia_slug: pt.noticia_slug
        }
      }
    }
  };
}

/**
 * Crea un nuevo punto en estado "borrador" verificando categoria, idea, pais
 * y que las coordenadas caigan dentro del pais indicado.
 */
async function crearPunto(datos, usuario = null) {
  const paisIso = datos.pais_iso.toUpperCase();

  const [categoria, idea, pais, poligonos] = await Promise.all([
    categoriesRepo.obtenerPorId(datos.capa),
    ideasRepo.obtenerPorId(datos.idea_id),
    countriesRepo.obtenerPorId(paisIso),
    countriesRepo.obtenerPoligonosGeoJson()
  ]);

  if (!categoria) {
    throw new AppError(
      'CATEGORIA_INVALIDA',
      `La capa o categoria "${datos.capa}" no existe.`,
      400
    );
  }

  if (!idea) {
    throw new AppError(
      'IDEA_INVALIDA',
      `La idea tematica "${datos.idea_id}" no existe.`,
      400
    );
  }

  if (!pais) {
    throw new AppError(
      'PAIS_INVALIDO',
      `El pais con codigo ISO "${paisIso}" no esta registrado.`,
      400
    );
  }

  const dentroDelPais = isCoordinateInsideCountry(
    datos.lat,
    datos.lng,
    pais.iso,
    poligonos,
    pais.bbox
  );

  if (!dentroDelPais) {
    throw new AppError(
      'COORDENADAS_FUERA_DE_PAIS',
      `Las coordenadas (${datos.lat}, ${datos.lng}) no corresponden al territorio de ${pais.nombre} (${pais.iso}).`,
      400,
      {
        pais_iso: pais.iso,
        lat: datos.lat,
        lng: datos.lng
      }
    );
  }

  const codigo = await pointsRepo.generarSiguienteCodigo(
    categoria.prefijo_codigo || 'PT',
    pais.iso
  );
  const id = `pt-${pais.iso.toLowerCase()}-${Date.now()}`;
  const noticiaSlug =
    datos.noticia_slug || `${slugify(datos.titulo)}-${pais.iso.toLowerCase()}`;

  const nuevoPunto = {
    id,
    codigo,
    capa: categoria.slug,
    idea_id: idea.id,
    pais_iso: pais.iso,
    ciudad: datos.ciudad,
    lat: Number(datos.lat),
    lng: Number(datos.lng),
    titulo: datos.titulo,
    resumen: datos.resumen,
    descripcion: datos.descripcion || datos.resumen,
    portada_url: datos.portada_url,
    thumb_url: datos.thumb_url,
    galeria: datos.galeria || [],
    documentos: datos.documentos || [],
    noticia_slug: noticiaSlug,
    promotor: datos.promotor,
    alcance: datos.alcance,
    estado: datos.estado,
    implementacion_masiva: Boolean(datos.implementacion_masiva),
    modelo_exportado: Boolean(datos.modelo_exportado),
    fecha_inicio: datos.fecha_inicio,
    resultados_verificados: Boolean(datos.resultados_verificados),
    fuentes: datos.fuentes || [],
    // Regla critica: Todo punto nuevo entra SIEMPRE como "borrador"
    estado_publicacion: 'borrador',
    creado_por: usuario ? usuario.id : 'sistema',
    mock: true,
    creado_en: new Date().toISOString()
  };

  return pointsRepo.crear(nuevoPunto);
}

module.exports = {
  listarPuntos,
  obtenerDetallePunto,
  crearPunto
};
