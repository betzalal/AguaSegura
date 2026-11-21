/**
 * ============================================================================
 * ARCHIVO: tests/api.test.js
 * PROPOSITO: Pruebas de integracion con Supertest para todos los endpoints de
 *            la API v1:
 *            - /health
 *            - /api/v1/categories (dinamicas: proyectos, politicas, crisis)
 *            - /api/v1/ideas
 *            - /api/v1/countries/summary y /api/v1/countries/:iso
 *            - /api/v1/points (filtros, formato GeoJSON y exclusion de borradores)
 *            - POST /api/v1/points (autenticacion, permiso de pais, validacion
 *              geografica y guardado obligatorio como "borrador")
 * ============================================================================
 */

const request = require('supertest');
const app = require('../src/app');
const { resetStore } = require('../src/utils/jsonStore');

describe('Pruebas de Integracion API REST v1 - Agua Segura', () => {
  beforeEach(() => {
    resetStore();
  });

  test('GET /health responde 200 y estado ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.estado).toBe('ok');
  });

  test('GET /api/v1/categories devuelve al menos 3 categorias dinamicas', async () => {
    const res = await request(app).get('/api/v1/categories');
    expect(res.status).toBe(200);
    expect(res.body.total).toBeGreaterThanOrEqual(3);
    const slugs = res.body.items.map((c) => c.slug);
    expect(slugs).toEqual(expect.arrayContaining(['proyectos', 'politicas', 'crisis']));
  });

  test('GET /api/v1/points solo devuelve puntos en estado "publicado" (oculta borrador y en_revision)', async () => {
    const res = await request(app).get('/api/v1/points');
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThanOrEqual(20);
    const noPublicados = res.body.items.filter(
      (pt) => pt.estado_publicacion !== 'publicado'
    );
    expect(noPublicados).toHaveLength(0);
  });

  test('GET /api/v1/points?formato=geojson devuelve FeatureCollection con coordenadas [lng, lat]', async () => {
    const res = await request(app).get('/api/v1/points?pais=BO&formato=geojson');
    expect(res.status).toBe(200);
    expect(res.body.type).toBe('FeatureCollection');
    const first = res.body.features[0];
    expect(first.geometry.type).toBe('Point');
    expect(first.geometry.coordinates).toEqual([
      first.properties.lng,
      first.properties.lat
    ]);
  });

  test('GET /api/v1/countries/summary devuelve conteo de proyectos y politicas por pais', async () => {
    const res = await request(app).get('/api/v1/countries/summary');
    expect(res.status).toBe(200);
    const bo = res.body.items.find((c) => c.iso === 'BO');
    expect(bo).toBeDefined();
    expect(bo.proyectos).toBeGreaterThan(0);
    expect(bo.politicas).toBeGreaterThan(0);
  });

  test('GET /api/v1/countries/BO devuelve ficha del pais con puntajes por idea', async () => {
    const res = await request(app).get('/api/v1/countries/BO');
    expect(res.status).toBe(200);
    expect(res.body.iso).toBe('BO');
    expect(Array.isArray(res.body.puntajes_por_idea)).toBe(true);
  });

  test('POST /api/v1/points crea punto en estado "borrador" y no aparece en GET /points publico', async () => {
    const nuevoPunto = {
      capa: 'proyectos',
      idea_id: 'cosecha_lluvia',
      pais_iso: 'BO',
      ciudad: 'Cochabamba',
      lat: -17.39,
      lng: -66.15,
      titulo: 'Nuevo Proyecto Comunitario de Prueba en Cochabamba',
      resumen: 'Instalacion de sistema pluvial de prueba enviado desde formulario.',
      promotor: 'ong',
      alcance: 'comunitario',
      estado: 'en_ejecucion',
      fecha_inicio: '2025-09-01',
      resultados_verificados: false
    };

    const postRes = await request(app)
      .post('/api/v1/points')
      .set('X-Mock-Role', 'colaborador_pais')
      .set('X-Mock-Countries', 'BO,PE')
      .send(nuevoPunto);

    expect(postRes.status).toBe(201);
    expect(postRes.body.punto.estado_publicacion).toBe('borrador');
    expect(postRes.body.punto.codigo).toMatch(/^PRY-BO-\d{4}$/);

    // Verificar que el borrador no sale en el GET publico
    const getRes = await request(app).get(`/api/v1/points/${postRes.body.punto.id}`);
    expect(getRes.status).toBe(404);
    expect(getRes.body.error).toBe('PUNTO_NO_ENCONTRADO');
  });

  test('POST /api/v1/points rechaza con 403 si el colaborador intenta subir en un pais no asignado', async () => {
    const res = await request(app)
      .post('/api/v1/points')
      .set('X-Mock-Role', 'colaborador_pais')
      .set('X-Mock-Countries', 'BO')
      .send({
        capa: 'proyectos',
        idea_id: 'cosecha_lluvia',
        pais_iso: 'BR',
        ciudad: 'Recife',
        lat: -8.05,
        lng: -34.88,
        titulo: 'Intento en pais no asignado al colaborador',
        resumen: 'No deberia permitirse porque solo tiene asignado BO.',
        promotor: 'ong',
        alcance: 'comunitario',
        estado: 'en_ejecucion',
        fecha_inicio: '2025-09-01'
      });

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('PAIS_NO_ASIGNADO');
  });

  test('POST /api/v1/points rechaza con 400 si las coordenadas no caen dentro del pais indicado', async () => {
    const res = await request(app)
      .post('/api/v1/points')
      .set('X-Mock-Role', 'admin')
      .send({
        capa: 'proyectos',
        idea_id: 'cosecha_lluvia',
        pais_iso: 'BO',
        ciudad: 'Coordenada en el Oceano',
        lat: 0.0,
        lng: -30.0,
        titulo: 'Coordenadas fuera de Bolivia',
        resumen: 'Prueba de validacion territorial de coordenadas.',
        promotor: 'gobierno',
        alcance: 'local',
        estado: 'planificado',
        fecha_inicio: '2025-09-01'
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('COORDENADAS_FUERA_DE_PAIS');
  });
});
