# 🛰️ RADAR DE CONTROL Y AVANCE · AGUA SEGURA

> **Estado General:** Fases 1 y 2 COMPLETADAS AL 100% (+ Comentarios, Audios y Videos) · Fase 3 En Espera  
> **Servidores Locales:** Django `:8000` (Activo) | Mapa Node `:3000` (Activo) | Web Vite `:5173` (Activo)  
> **IP VPS Producción:** `144.91.118.73`  
> **Repositorio:** [github.com/betzalal/AguaSegura](https://github.com/betzalal/AguaSegura)  
> **Regla Global Activa:** `C:\Users\tu_to\.gemini\antigravity\rules\tablero_control.md`

---

## 📊 Progreso por Fases

### Fase 1: Base de Datos y Backend (Django REST API)
`[██████████] 100% · COMPLETADA (+ BIBLIOTECA, HITOS Y CRONOLOGÍA)`
- [x] Corregir `editorial/admin.py` y verificar radar al 100% (40/40 archivos).
- [x] Blindar `firebase-credentials.json` con `.gitignore` y crear plantilla de ejemplo.
- [x] Inicializar Git y vincular con GitHub privado.
- [x] Actualizar credenciales de superusuario (`admin` / `admin123`).
- [x] **NUEVO - Biblioteca Integral de Proyectos, Libros y Políticas (`DocumentoBiblioteca`):**
  - **Identificador inteligente (`codigo`):** Si proviene de una historia/noticia o iniciativa del mapa, adopta su ID de origen (`HST-...-DOC` o `INI-...-DOC`); si es un libro o proyecto independiente, autogenera un código único (`BIB-XXXXXXXX`).
  - **Compresión y optimización de PDFs (`pypdf`):** Si se sube un PDF pesado, el backend optimiza los streams de contenido, elimina duplicados y comprime imágenes internas automáticamente, calculando el tamaño legible.
  - **Cronología, Hitos y Fases del Proyecto (`HitoProyectoBiblioteca`):**
    - Soporte para rangos de años o periodos en CharField (`2026`, `2026 - 2030`, `2032`).
    - Contexto descriptivo detallado con más de 100 caracteres por hito o fase.
    - Soporte para múltiples hitos cronológicos estructurados y ordenados (ej: Inicio de obras 2026, Obra finalizada 2030, Entrega al público 2032).
  - **Conexión relacional bidireccional:** Vinculado con Noticias (`noticia_relacionada`), Iniciativas del Mapa (`iniciativa_relacionada`), Territorio (`pais`), Organizaciones emisoras y Usuario que lo sube (`subido_por`).
  - **Inlines en Django Admin:**
    - Carga directa de proyectos y libros desde el Admin de **Noticias** (`DocumentoBibliotecaNoticiaInline`).
    - Carga directa desde el Admin de **Iniciativas** del mapa (`DocumentoBibliotecaIniciativaInline`).
    - Gestión de hitos y fases en el formulario de la Biblioteca (`HitoProyectoBibliotecaInline`).
- [x] **Servicio de Audio para Noticias (`AudioNoticia`):**
  - Soporte para narraciones de voz (IA o grabada), duración y reproductor HTML5 en cabecera.
- [x] **Servicio de Videos para Noticias (`VideoNoticia`):**
  - Soporte para enlaces de **YouTube**, **Vimeo** o subida directa de archivos **MP4 / WebM**.
  - **Auto-detección y extracción de YouTube ID** con miniaturas y `embed_url` automático.
  - Previsualización interactiva con reproductor dentro de Django Admin.
- [x] **Sistema Comunitario de Comentarios (`ComentarioNoticia`):**
  - Soporte de emojis (UTF-8), respuestas en hilos, likes y compresión Pillow.
- [x] Migraciones `0001` a `0006_auto_20261122_1519` aplicadas con éxito en SQLite.

---

### Fase 2: Microservicio Mapa (Node.js) con Fallback Resiliente
`[██████████] 100% · COMPLETADA`
- [x] Servidor Node/Express verificado en `http://localhost:3000`.
- [x] 14 tests de Jest superados (`PASS`).
- [x] Modo híbrido activo con 23 puntos visibles en `http://localhost:3000/map`.

---

### Fase 3: Portal Web (Frontend Vite/TS)
`[PAUSADA POR DECISIÓN DE ARQUITECTURA · 0 ARCHIVOS TOCADOS]`
- [x] Servidor Vite verificado en `http://localhost:5173`.
- [ ] En espera de que el equipo entregue las mejoras / versión en Vue.
