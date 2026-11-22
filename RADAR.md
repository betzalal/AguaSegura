# 🛰️ RADAR DE CONTROL Y AVANCE · AGUA SEGURA

> **Estado General:** Fases 1 y 2 COMPLETADAS AL 100% · Fase 3 En Espera  
> **Servidores Locales:** Django `:8000` (Activo) | Mapa Node `:3000` (Activo) | Web Vite `:5173` (Activo)  
> **IP VPS Producción:** `144.91.118.73`  
> **Repositorio:** [github.com/betzalal/AguaSegura](https://github.com/betzalal/AguaSegura)  
> **Regla Global Activa:** `C:\Users\tu_to\.gemini\antigravity\rules\tablero_control.md`

---

## 📊 Progreso por Fases

### Fase 1: Base de Datos y Backend (Django REST API)
`[██████████] 100% · COMPLETADA`
- [x] Corregir `editorial/admin.py` y verificar radar al 100% (40/40 archivos).
- [x] Blindar `firebase-credentials.json` con `.gitignore` y crear plantilla de ejemplo.
- [x] Inicializar Git y subir primer commit a GitHub.
- [x] Actualizar credenciales de superusuario (`admin` / `admin123`).
- [x] Crear modelo `DocumentoBiblioteca` en Django (PDFs, leyes, informes, guías).
- [x] Generar serializadores, vistas, URLs y admin con enlaces de descarga de documentos.
- [x] Aplicar todas las migraciones pendientes (`categoria`, `organizaciones`, `escalapuntaje`, `usuarios`, `editorial`).
- [x] Configurar CORS (`CORS_ALLOW_ALL_ORIGINS`) y `ALLOWED_HOSTS` listos para `144.91.118.73`.
- [x] Endpoints probados y respondiendo HTTP 200:
  - `GET /api/biblioteca/` (Colección de documentos públicos)
  - `GET /api/mapa/puntos/` (Pins geoespaciales para el mapa)
  - `GET /api/paises/` (6 países con coordenadas y banderas)
  - `GET /api/iniciativas/` (Fichas completas de proyectos y políticas)

---

### Fase 2: Microservicio Mapa (Node.js) con Fallback Resiliente
`[██████████] 100% · COMPLETADA`
- [x] Servidor Node/Express levantado y verificado en `http://localhost:3000`.
- [x] Pruebas unitarias y de integración de Jest pasando al 100% (14 tests superados).
- [x] Variable de entorno `DJANGO_API_URL` integrada en `env.js`, `.env` y `.env.example`.
- [x] Repositorio de Puntos (`points.repository.js`) conectado a `GET /api/mapa/puntos/`.
- [x] Repositorio de Países (`countries.repository.js`) conectado a `GET /api/paises/`.
- [x] **Modo Híbrido Resiliente Implementado:** El mapa consulta la BD viva de Django y, si faltan datos o la BD está en mantenimiento, recurre automáticamente a los ejemplos de `src/data/` (23 puntos activos).
- [x] Endpoints probados y respondiendo HTTP 200:
  - `GET /api/v1/points` (23 puntos con fallback activo)
  - `GET /api/v1/countries` (Países enriquecidos con Django)
  - `GET /health` (Estado saludable)
  - Vistas: `/map`, `/ranking`, `/picker`

---

### Fase 3: Portal Web (Frontend Vite/TS)
`[PAUSADA POR DECISIÓN DE ARQUITECTURA · 0 ARCHIVOS TOCADOS]`
- [x] Servidor Vite levantado y verificado en `http://localhost:5173`.
- [ ] **EN ESPERA:** No tocar archivos de `webaguasegura` hasta que el equipo entregue la versión mejorada o migrada a Vue.
- [ ] Reemplazar contenido de `mapa.html` por la app completa del mapa (sin ranking regional).
- [ ] Conectar `src/core/db.ts` a la API de Django.

---

## 🧭 Registro de Decisiones de Arquitectura
1. **Regla de No Retrabajo:** La web quedó 100% intacta para no colisionar con el trabajo de diseño/Vue.
2. **Modo Resiliente en Mapa:** El mapa jamás se muestra en blanco; fusiona datos de la base de datos viva y datos semilla de respaldo.
3. **Biblioteca Desacoplada:** Los documentos (`DocumentoBiblioteca`) pueden asociarse opcionalmente a iniciativas, países u organizaciones, o subirse como documentos independientes.
4. **Regla Global Antigravity:** Registrada en el sistema para que cualquier conversación futura en el IDE mantenga el tablero de control.
