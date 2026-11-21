/**
 * ============================================================================
 * ARCHIVO: tests/ranking.test.js
 * PROPOSITO: Pruebas unitarias del motor de Ranking (-5 a +5) y de las
 *            conversiones geoespaciales (GeoJSON [lng, lat] vs Leaflet [lat, lng]).
 *            Verifica obligatoriamente las TRES ANCLAS:
 *              1. Cosecha de lluvia masiva (BR) = +5
 *              2. Solo ONGs en algunas comunidades (BO en cosecha_lluvia) = -2
 *              3. Ninguna noticia en un pais cubierto (PY en cosecha_lluvia) = -5
 *              4. Pais con cobertura "sin_datos" (VE) = null (gris, nunca -5)
 * ============================================================================
 */

const rankingService = require('../src/modules/ranking/ranking.service');
const {
  leafletToGeoJsonCoords,
  geoJsonToLeafletCoords,
  pointToGeoJsonFeature
} = require('../src/utils/geo');
const { resetStore } = require('../src/utils/jsonStore');

describe('Pruebas de Anclas del Ranking (-5 a +5) y Coordenadas', () => {
  beforeEach(() => {
    resetStore();
  });

  test('ANCLA 1 (+5): Cosecha de lluvia masiva con politica nacional y resultados medidos (Brasil) recibe +5', async () => {
    const ranking = await rankingService.obtenerRanking({ ideaSlug: 'cosecha_lluvia' });
    const brasil = ranking.paises_evaluados.find((p) => p.iso === 'BR');

    expect(brasil).toBeDefined();
    expect(brasil.puntaje).toBe(5);
    expect(brasil.tramo).toBe('derecha');
    expect(brasil.puntos_sustento.length).toBeGreaterThanOrEqual(2);
  });

  test('ANCLA 2 (-2): Solo ONGs o proyectos comunitarios en algunas comunidades (Bolivia en cosecha_lluvia) recibe -2', async () => {
    const ranking = await rankingService.obtenerRanking({ ideaSlug: 'cosecha_lluvia' });
    const bolivia = ranking.paises_evaluados.find((p) => p.iso === 'BO');

    expect(bolivia).toBeDefined();
    expect(bolivia.puntaje).toBe(-2);
    expect(bolivia.tramo).toBe('centro');
    expect(bolivia.puntos_sustento.every((pt) => pt.promotor === 'ong')).toBe(true);
  });

  test('ANCLA 3 (-5): Pais cubierto sin ningun registro en esa idea (Paraguay en cosecha_lluvia) recibe -5', async () => {
    const ranking = await rankingService.obtenerRanking({ ideaSlug: 'cosecha_lluvia' });
    const paraguay = ranking.paises_evaluados.find((p) => p.iso === 'PY');

    expect(paraguay).toBeDefined();
    expect(paraguay.cobertura).toBe('cubierto');
    expect(paraguay.puntaje).toBe(-5);
    expect(paraguay.tramo).toBe('izquierda');
    expect(paraguay.puntos_sustento).toHaveLength(0);
  });

  test('REGLA DE COBERTURA: Pais con cobertura "sin_datos" (Venezuela) NO recibe -5 y va a paises_sin_datos', async () => {
    const ranking = await rankingService.obtenerRanking({ ideaSlug: 'cosecha_lluvia' });
    const enEvaluados = ranking.paises_evaluados.find((p) => p.iso === 'VE');
    const venezuela = ranking.paises_sin_datos.find((p) => p.iso === 'VE');

    expect(enEvaluados).toBeUndefined();
    expect(venezuela).toBeDefined();
    expect(venezuela.cobertura).toBe('sin_datos');
    expect(venezuela.puntaje).toBeNull();
    expect(venezuela.tramo).toBe('sin_datos');
  });

  test('CONVERSION COORDENADAS: GeoJSON usa [longitud, latitud] y Leaflet usa [latitud, longitud]', () => {
    const lat = -16.4955;
    const lng = -68.1336;

    const geoJsonPair = leafletToGeoJsonCoords(lat, lng);
    expect(geoJsonPair).toEqual([-68.1336, -16.4955]);

    const backToLeaflet = geoJsonToLeafletCoords(geoJsonPair);
    expect(backToLeaflet).toEqual({ lat: -16.4955, lng: -68.1336 });

    const feature = pointToGeoJsonFeature({ id: 'test-1', lat, lng, titulo: 'La Paz' });
    expect(feature.geometry.type).toBe('Point');
    expect(feature.geometry.coordinates).toEqual([-68.1336, -16.4955]);
  });
});
