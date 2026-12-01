# Agua Segura — plan de parche completo (para ejecutar en orden)
Generado el 2026-11-30 desde la copia `/workspace/aguasegura`. Todo verificado en código y base reales.

Reglas para quien ejecute: una tarea por commit, no cambiar diseño ni textos visibles, no tocar
producción hasta cerrar la sección E. Cada tarea tiene su forma de comprobar.

---

## A. Backend — autenticación y permisos (bloqueantes)

**A1. `backend/usuarios/models.py` — propiedades de autenticación**
Agregar dentro de `class Usuario`:
```python
@property
def is_authenticated(self): return True
@property
def is_anonymous(self): return False
```
Comprobar: en shell, `Usuario.objects.first().is_authenticated` devuelve `True`.

**A2. `backend/usuarios/authentication.py` — quitar el fallback inseguro**
Borrar el bloque que decodifica el JWT en base64 cuando `verify_id_token` falla.
Si la verificación falla: `raise exceptions.AuthenticationFailed('Token inválido')` (401).
Nunca aceptar un token sin firma verificada.
Comprobar: token inventado (`eyJhbGciOiJub25lIn0.eyJlbWFpbCI6InhvcGhlcmFAZ21haWwuY29tIn0.`) devuelve 401.

**A3. `backend/usuarios/authentication.py` — alta automática de usuario**
Al verificar un token válido, `get_or_create` por `firebase_uid`; si es nuevo, `rol='visitante'`.
Guardar email, nombre y foto. No otorgar permisos por email en ningún caso.
Comprobar: primer login crea fila en `usuarios_usuario` con rol `visitante`.

**A4. `backend/permissions.py` — permisos por rol (sin correos)**
Reescribir `EsAdminOSoloLectura`:
- `SAFE_METHODS` → `True`.
- Sin usuario autenticado → `False`.
- Escritura permitida si `rol` ∈ {`admin`, `editor`, `colaborador_pais`} o `is_superuser`.
- `colaborador_pais`: solo si el país del objeto (o `request.data['pais']`) está en
  `paises_asignados` o coincide con `pais_origen_iso`; si no, `False`.
- Publicar (`estado='publicado'`) solo `admin` y `editor`; lo demás queda en `borrador`.
- **Eliminar** la condición `email == 'xophera@gmail.com'`.
Comprobar: matriz de pruebas de A11.

**A5. `backend/usuarios/models.py` + migración — cuenta de servicio / API key**
Nuevo modelo `ApiKey`: `nombre`, `hash_clave`, `rol` (default `editor`), `activo`,
`creado_en`, `ultimo_uso`. La clave se guarda hasheada (SHA-256 con sal del proyecto).
Nueva clase `ApiKeyAuthentication` en `usuarios/authentication.py`: lee `X-API-Key`,
busca por hash, devuelve el usuario de servicio; actualiza `ultimo_uso`.
Registrar en `usuarios/admin.py` y agregar a `DEFAULT_AUTHENTICATION_CLASSES`.
Comprobar: `POST` con `X-API-Key` válida → 201; clave inválida → 401.

**A6. `backend/config/settings.py` — seguridad y estáticos**
- `DEBUG = os.environ.get('DEBUG', 'False') == 'True'` (por defecto **False**).
- `ALLOWED_HOSTS`: quitar `'*'`.
- `CORS_ALLOW_ALL_ORIGINS = False` y `CORS_ALLOWED_ORIGINS = ['https://aguasegura.org',
  'https://www.aguasegura.org', 'https://mapa.aguasegura.org', 'http://144.91.118.73']`.
- `CORS_ALLOW_HEADERS` incluir `authorization` y `x-api-key`.
- SQLite: `'OPTIONS': {'timeout': 60}` y activar WAL al iniciar (o `PRAGMA journal_mode=WAL`).
Comprobar: `GET /api/` sigue en 200 desde el dominio público; `DEBUG=False` no rompe estáticos.

**A7. `backend/config/urls.py` + nginx — servir `/media/` en producción**
En nginx (bloque de `api.aguasegura.org`): `location /media/ { alias /ruta/backend/media/; }`
y `location /static/ { alias /ruta/backend/staticfiles/; }`. Ejecutar `collectstatic`.
Comprobar: subir una foto y abrir su URL `/media/noticias/...jpg` → 200.

**A8. `backend/iniciativas/views.py` y `backend/editorial/views.py`**
Aplicar `EsAdminOSoloLectura` a `IdeaViewSet`, `IniciativaViewSet`, `NoticiaViewSet` y
`DocumentoBibliotecaViewSet`. En los de escritura declarar
`parser_classes = [MultiPartParser, FormParser, JSONParser]`.
Comprobar: `OPTIONS /api/noticias/` muestra `allow: GET, HEAD, OPTIONS, POST, PUT, PATCH, DELETE`.

**A9. Serializers de escritura (`backend/editorial/serializers.py`)**
Crear `NoticiaWriteSerializer` que acepte en un solo POST: campos de la noticia + `imagenes[]`
(archivo, pie, etapa, orden), `audios[]`, `videos[]` (url o archivo), `fuentes[]` y `puntos[]`.
Guardar anidados en transacción (`transaction.atomic`); si un archivo falla, no dejar la noticia a medias.
Comprobar: un POST con 3 imágenes crea 1 noticia + 3 filas en `editorial_imagennoticia`.

---

## B. Backend — esquema que falta (migraciones nuevas)

**B1. `Noticia.resumen_tarjeta`** — `CharField(max_length=90)`, ayuda «máximo 90 caracteres para la tarjeta».
**B2. `ImagenNoticia.etapa`** — `PositiveSmallIntegerField` con choices 1 Inicio/portada, 2 Medio, 3 Siguientes, 4 Cierre; y `orden`.
**B3. `NoticiaPunto`** — `noticia`, `nombre`, `tipo` (planta/pozo/ciudad/otro), `latitud`, `longitud`, `orden`.
**B4. `NoticiaFuente`** — `noticia`, `nombre`, `url`, `orden` (reemplaza el uso de `url_fuente` única).
**B5. `Noticia.entidad_responsable`** — `CharField(200, blank=True)`.
**B6. Código autogenerado** — utilidad `generar_codigo(capa, pais_iso)` → `POL-BO-00001` / `PRY-BO-00001`,
con secuencia por prefijo y país, y reintento si choca. Aplicar en `save()` de `Noticia`, `Iniciativa`
y `DocumentoBiblioteca`.
**B7. Admin** — inlines de `NoticiaPunto`, `NoticiaFuente`, y `etapa` visible en la galería.
Comprobar: `POST` sin `codigo` devuelve uno asignado y único; dos noticias del mismo país no repiten.

---

## C. Backend — datos de arranque

**C1. `backend/sembrar_base_produccion.py`** (ya iniciado por Antigravity): 12 países, 7 ideas,
categorías y escala −5 a +5, idempotente (`get_or_create`). Revisar que las 7 ideas y las
categorías coincidan con `mapa/src/data/ideas.json` y `categories.json`.
**C2. Usuarios semilla**: un `admin`, un `editor` y la cuenta de servicio (con su `ApiKey`).
**C3. Verificar `media/`**: el documento de biblioteca existente apunta a
`biblioteca/documentos/expediente_tunari_2026.pdf`, que **no está en `media/`**. Subir el archivo
o corregir la ruta; si no, la biblioteca pública muestra un 404.
Comprobar: `GET /api/documentos-biblioteca/` devuelve el documento y su `archivo` abre en 200.

---

## D. Frontend (Vue)

**D1. `src/core/api.ts`** — URL base por entorno (`VITE_API_URL`), `Authorization: Bearer <idToken>`,
manejo de 401 (pedir login de nuevo) y 403 (mensaje «sin permiso para publicar»).
**D2. `src/services/post-editor-service.ts`** — reemplazar el guardado en `localStorage` por
`POST multipart` a `/api/noticias/` con todos los campos y archivos. Nunca mostrar éxito si la
respuesta no es 201.
**D3. Borrar el uso de `aguasegura_db_v1_noticias` y `_biblioteca`** como fuente de datos. El
`localStorage` queda solo para borradores sin guardar y preferencias.
**D4. Migración asistida**: botón «subir mis noticias locales» → recorre lo que haya en
`localStorage`, hace POST de cada una, y solo borra la clave cuando todas devolvieron 201.
**D5. Formulario**: contador visible de 90 en `resumen_tarjeta`; selector de etapa por imagen;
lista de puntos GPS (añadir/eliminar); lista de fuentes (nombre + URL); campo entidad responsable.
**D6. Build y verificación**: `npm run build` y comprobar que el bundle publicado contiene
`/api/noticias` y **no** contiene `aguasegura_db_v1_noticias`.
Comprobar: cargar una noticia en incógnito aparece en `GET /api/noticias/` desde otro dispositivo.

---

## E. Pruebas antes de tocar el VPS

**E1.** `docker-compose up` en local con la misma configuración.
**E2.** Matriz de permisos (DRF `APITestCase`):
| Petición | Esperado |
|---|---|
| GET anónimo | 200 |
| POST anónimo | 401 |
| POST con token inválido | 401 |
| POST `visitante` | 403 |
| POST `colaborador_pais` (su país) | 201, estado `borrador` |
| POST `colaborador_pais` (otro país) | 403 |
| POST `editor` | 201 |
| POST `editor` con `estado=publicado` | 201 publicado |
| POST `X-API-Key` servicio | 201 |
| POST `X-API-Key` inválida | 401 |
**E3.** Subida real: 1 noticia + 3 imágenes + 1 PDF + 1 video de YouTube; verificar que las
imágenes abren en `/media/`, el PDF queda en biblioteca y el video muestra su miniatura.
**E4.** Reintento del mismo POST no duplica (slug/código único).

---

## F. Despliegue en el VPS (solo cuando E pase)

**F1.** Backup de `db.sqlite3` y de `media/` antes de migrar.
**F2.** `git pull`, `pip install -r requirements.txt`, `python manage.py migrate`, `collectstatic`, reinicio del servicio.
**F3.** Publicar el `dist` nuevo y confirmar el nombre del bundle.
**F4.** Verificación en producción, con estas respuestas esperadas:
- `OPTIONS https://api.aguasegura.org/api/noticias/` → incluye `POST`
- `POST` anónimo → **401** (no 405)
- `GET https://api.aguasegura.org/api/noticias/` → la noticia cargada
- abrir la web en incógnito → la noticia aparece
**F5.** `firebase-credentials.json` montado como secreto y **fuera del repo**.

---

## G. Después (no bloquea)

- `DEBUG=False` definitivo y revisión de logs de 500.
- Copia de seguridad programada de `db.sqlite3` y `media/`.
- Pasar de SQLite a Postgres si la carga crece.
- Paginación en el admin y en los listados del editor.
