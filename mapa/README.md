# Agua Segura · Observatorio Hídrico (Mapa, Comparador -5 a +5 y API REST)

Servicio unificado en **Node.js + Express** diseñado para alojarse en una **VPS Ubuntu con PM2** y servir simultáneamente a la **Web en Vue** (vía `iframe` + API REST) y a la **App en Flutter** (vía `webview_flutter` + API REST).

---

## 1. Arquitectura Modular (Cero Archivos Monstruo)

Cada dominio vive aislado en `src/modules/<dominio>/` con su propio `routes`, `controller`, `service`, `repository` y `schema`. Hoy los repositorios leen los JSON de `src/data/`; cuando se conecte **PostgreSQL + PostGIS** solo se reemplaza la capa `.repository.js` sin tocar servicios ni controladores.

```text
mapa/
├── ecosystem.config.js          # Configuración PM2 para VPS Ubuntu
├── nginx.conf.example           # Configuración Nginx Reverse Proxy + HTTPS + Gzip
├── package.json
├── .env.example
├── .nvmrc
├── .gitignore
├── .gitattributes               # Fuerza saltos de línea LF entre Windows y Linux
├── src/
│   ├── server.js                # Arranque HTTP y cierre ordenado (graceful shutdown)
│   ├── app.js                   # Configuración Express (< 85 líneas)
│   ├── config/
│   │   ├── env.js               # Validación estricta de variables de entorno al arrancar
│   │   └── security.js          # Helmet (frame-ancestors para iframe) y CORS
│   ├── middlewares/             # auth, roles, validate, rateLimit, cacheControl, errorHandler
│   ├── modules/
│   │   ├── health/              # GET /health
│   │   ├── categories/          # Capas dinámicas (proyectos, politicas, crisis, X)
│   │   ├── ideas/               # Ejes temáticos del ranking
│   │   ├── countries/           # Países, conteos, polígonos GeoJSON y geocodificador Nominatim
│   │   ├── points/              # Puntos geoespaciales, filtros, GeoJSON y creación en borrador
│   │   ├── ranking/             # Motor de cálculo (-5 a +5) con explicación y cobertura
│   │   ├── uploads/             # Esqueleto de subida de imágenes y documentos
│   │   └── views/               # Rutas de vistas HTML y contrato OpenAPI
│   ├── data/                    # Datos mock (categories, ideas, countries, points, polygons)
│   ├── docs/openapi.yaml        # Contrato OpenAPI 3.0 (fuente de verdad Vue / Flutter)
│   ├── utils/                   # geo.js ([lng,lat] <-> [lat,lng]), jsonStore.js, appError.js
│   └── public/
│       ├── views/               # map.html, picker.html, ranking.html
│       ├── css/                 # map.css, ranking.css
│       ├── js/                  # bridge.js, api-client.js, map-config.js, map-viewer.js, map-picker.js, ranking-ui.js
│       ├── vendor/              # Leaflet 1.9.4 y MarkerCluster 1.5.3 locales (sin CDN)
│       ├── locales/             # es.json, pt.json, en.json
│       └── mock/                # Ilustraciones SVG de ejemplo
└── tests/
    ├── ranking.test.js          # Pruebas unitarias de las 3 anclas (+5, -2, -5) y cobertura
    └── api.test.js              # Pruebas de integración Supertest de endpoints y permisos
```

---

## 2. Cómo Arrancar en Desarrollo Local

1. **Instalar dependencias:**
   ```bash
   npm install
   ```
2. **Verificar variables de entorno:**
   El proyecto incluye `.env.example` y un `.env` preconfigurado para desarrollo local en el puerto `3000`.
3. **Iniciar el servidor en modo desarrollo:**
   ```bash
   npm run dev
   ```
4. **Rutas disponibles en el navegador:**
   * **Visor del Mapa Interactivo:** `http://localhost:3000/map.html`
   * **Modo Incrustado (para iframe / WebView):** `http://localhost:3000/map.html?embed=1&capa=proyectos&pais=BO`
   * **Selector de Coordenadas (Picker):** `http://localhost:3000/picker.html?pais=BO` (o `http://localhost:3000/map.html?modo=ubicar&pais=BO`)
   * **Comparador Estilo Ground News (-5 a +5):** `http://localhost:3000/ranking.html?idea=cosecha_lluvia`
   * **Salud del Servidor:** `http://localhost:3000/health`
   * **Contrato OpenAPI 3.0:** `http://localhost:3000/api/docs`

---

## 3. Puente de Mensajes (`bridge.js`) para Vue y Flutter

* **Mensajes del visor hacia afuera** (`window.parent.postMessage` en Web y `AguaSeguraChannel.postMessage` en Flutter):
  * `punto_tocado`: `{ id, codigo, capa, idea_id, pais_iso, lat, lng }`
  * `abrir_historia`: `{ id, codigo, noticia_slug }`
  * `pais_elegido`: `{ iso }`
  * `coordenadas_elegidas`: `{ lat, lng, pais_iso }`
  * `error`: `{ codigo, mensaje }`
* **Órdenes desde afuera hacia el visor:**
  * `set_capa`: `{ slug: "politicas" }`
  * `set_pais`: `{ iso: "BO" }`
  * `set_idea`: `{ slug: "cosecha_lluvia" }`
  * `set_modo`: `{ modo: "lectura" | "ubicar" | "hero" }`

---

## 4. Ejecutar Pruebas Automatizadas

```bash
npm test
```

---

## 5. Despliegue en VPS Ubuntu con PM2 y Nginx

1. Clonar el repositorio en la VPS Ubuntu y crear el archivo `.env` a partir de `.env.example` ajustando `NODE_ENV=production`, `CORS_ORIGINS` y `FRAME_ANCESTORS` con tus dominios reales.
2. Instalar dependencias de producción:
   ```bash
   npm ci --omit=dev
   ```
3. Iniciar con PM2:
   ```bash
   pm2 start ecosystem.config.js --env production
   pm2 save
   pm2 startup
   ```
4. Configurar Nginx usando como plantilla `nginx.conf.example`.
