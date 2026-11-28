/**
 * ============================================================================
 * ARCHIVO: tests/djangoIntegration.test.js
 * PROPOSITO: Pruebas de integracion del conector Django + Fallback resiliente
 *            y verificacion de headers de embebido (Helmet/CORS) para Vue.
 * ============================================================================
 */

const request = require('supertest');
const app = require('../src/app');
const { resetStore } = require('../src/utils/jsonStore');
const { clearDjangoCache } = require('../src/utils/djangoClient');

describe('Integracion Django API + Fallback Resiliente + Embed Vue', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    resetStore();
    clearDjangoCache();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('Mapea datos vivos de Django en /api/v1/points, /countries, /categories y /ranking', async () => {
    global.fetch = jest.fn(async (url) => {
      const target = String(url);

      if (target.includes('/mapa/puntos/')) {
        return {
          ok: true,
          json: async () => [
            {
              id: 901,
              nombre_lugar: 'El Alto',
              latitud: -16.51,
              longitud: -68.16,
              iniciativa_id: 99,
              titulo: 'Proyecto Vivo Django Pluvial',
              slug: 'proyecto-vivo-django-pluvial',
              capa: 'PROYECTO',
              color_capa: '#3FB8D4',
              tipo_especifico: 'Cosecha de agua de lluvia',
              resumen: 'Resumen vivo desde Django.',
              pais_codigo: 'BO',
              pais_nombre: 'Bolivia',
              bandera_url: 'https://flagcdn.com/w80/bo.png',
              foto_portada: 'https://ejemplo.org/foto.jpg',
              estado_ejecucion: 'en_ejecucion'
            }
          ]
        };
      }

      if (target.includes('/iniciativas/')) {
        return {
          ok: true,
          json: async () => [
            {
              id: 99,
              slug: 'proyecto-vivo-django-pluvial',
              codigo: 'PRY-BO-0901',
              capa: 'PROYECTO',
              idea_nombre: 'Cosecha de agua de lluvia',
              datos_completos: 'Descripcion extendida desde Django.',
              entidad_responsable: 'Ministerio de Agua',
              enlaces_fuentes: 'https://ejemplo.org/fuente-django',
              fecha_creacion: '2026-01-15T00:00:00Z',
              imagenes: [{ imagen_url: 'https://ejemplo.org/foto.jpg' }]
            }
          ]
        };
      }

      if (target.includes('/paises/')) {
        return {
          ok: true,
          json: async () => [
            {
              codigo_iso: 'BO',
              nombre: 'Bolivia (Vivo)',
              latitud: -16.5,
              longitud: -64.5,
              zoom: 6,
              bandera_url: 'https://flagcdn.com/w80/bo.png'
            }
          ]
        };
      }

      if (target.includes('/categorias/')) {
        return {
          ok: true,
          json: async () => [
            {
              id: 1,
              slug: 'proyectos',
              nombre: 'Proyectos',
              capa: 'PROYECTO',
              descripcion: 'Proyectos vivos',
              color: '#3FB8D4',
              icono: 'droplet',
              prefijo_codigo: 'PRY',
              orden: 1,
              activa: true
            }
          ]
        };
      }

      if (target.includes('/adopcion/actual/')) {
        return {
          ok: true,
          json: async () => [
            {
              pais_codigo: 'BO',
              idea_slug: 'cosecha_lluvia',
              idea_nombre: 'Cosecha de agua de lluvia',
              nivel: 3
            }
          ]
        };
      }

      if (target.includes('/escalapuntaje/')) {
        return {
          ok: true,
          json: async () => [
            {
              valor: 3,
              nombre: 'Implementacion Activa',
              descripcion: 'Politica vigente y proyectos en marcha'
            }
          ]
        };
      }

      return { ok: false, status: 404, json: async () => ({}) };
    });

    const pointsRes = await request(app).get('/api/v1/points?pais=BO');
    expect(pointsRes.status).toBe(200);
    const djangoPt = pointsRes.body.items.find(
      (pt) => pt.noticia_slug === 'proyecto-vivo-django-pluvial'
    );
    expect(djangoPt).toBeDefined();
    expect(djangoPt.capa).toBe('proyectos');
    expect(djangoPt.codigo).toBe('PRY-BO-0901');
    expect(djangoPt.idea_id).toBe('cosecha_lluvia');
    expect(djangoPt.mock).toBe(false);

    const countriesRes = await request(app).get('/api/v1/countries');
    expect(countriesRes.status).toBe(200);
    const bo = countriesRes.body.items.find((c) => c.iso === 'BO');
    expect(bo.nombre).toBe('Bolivia (Vivo)');
    expect(bo.centro).toEqual({ lat: -16.5, lng: -64.5 });

    const rankingRes = await request(app).get('/api/v1/ranking?idea=cosecha_lluvia');
    expect(rankingRes.status).toBe(200);
    const boRank = rankingRes.body.paises_evaluados.find((p) => p.iso === 'BO');
    expect(boRank.puntaje).toBe(3);
    expect(boRank.fuente_puntaje).toBe('django_adopcion');
  });

  test('Cae elegantemente a JSON locales cuando Django no responde (ECONNREFUSED)', async () => {
    global.fetch = jest.fn(async () => {
      throw new Error('connect ECONNREFUSED 127.0.0.1:8000');
    });

    const [ptsRes, countriesRes, catRes, ideasRes, rankRes] = await Promise.all([
      request(app).get('/api/v1/points'),
      request(app).get('/api/v1/countries'),
      request(app).get('/api/v1/categories'),
      request(app).get('/api/v1/ideas'),
      request(app).get('/api/v1/ranking?idea=cosecha_lluvia')
    ]);

    expect(ptsRes.status).toBe(200);
    expect(ptsRes.body.items.length).toBeGreaterThanOrEqual(20);
    expect(countriesRes.status).toBe(200);
    expect(catRes.status).toBe(200);
    expect(ideasRes.status).toBe(200);
    expect(rankRes.status).toBe(200);
  });

  test('GET /map.html?embed=1 y /ranking.html?embed=1 permiten iframe y CORS desde Vue (http://localhost:5173)', async () => {
    const mapRes = await request(app)
      .get('/map.html?embed=1')
      .set('Origin', 'http://localhost:5173');

    expect(mapRes.status).toBe(200);
    expect(mapRes.headers['x-frame-options']).toBeUndefined();
    expect(mapRes.headers['content-security-policy']).toContain('frame-ancestors');
    expect(mapRes.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    const rankRes = await request(app)
      .get('/ranking.html?embed=1')
      .set('Origin', 'http://localhost:5173');

    expect(rankRes.status).toBe(200);
    expect(rankRes.headers['x-frame-options']).toBeUndefined();
    expect(rankRes.headers['content-security-policy']).toContain('frame-ancestors');
    expect(rankRes.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });
});
