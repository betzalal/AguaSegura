/**
 * ============================================================================
 * ARCHIVO: src/core/api.ts
 * PROPOSITO: Cliente HTTP tipado hacia Django REST Framework (VITE_API_BASE_URL)
 *            y el microservicio del Mapa (VITE_MAPA_API_URL).
 *            - Adjunta automáticamente el Firebase ID Token (Authorization: Bearer <token>)
 *            - Soporta respuestas paginadas DRF ({ results: [...] }) o arrays directos
 *            - Resuelve URLs de medios (/media/...) al origen del backend
 *            - Timeout rápido y manejo resiliente para fallback limpio a datos locales
 * ============================================================================
 */

export const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api'
).replace(/\/$/, '');

export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api$/, '');

export const MAPA_API_BASE_URL = (
  import.meta.env?.VITE_MAPA_API_URL || 'http://localhost:3000/api/v1'
).replace(/\/$/, '');

const FIREBASE_TOKEN_KEY = 'aguasegura_firebase_id_token';

// ============================================================================
// GESTIÓN DE TOKEN FIREBASE
// ============================================================================

export function getFirebaseIdToken(): string | null {
  try {
    return (
      localStorage.getItem(FIREBASE_TOKEN_KEY) ||
      sessionStorage.getItem(FIREBASE_TOKEN_KEY) ||
      null
    );
  } catch {
    return null;
  }
}

export function setFirebaseIdToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(FIREBASE_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(FIREBASE_TOKEN_KEY);
      sessionStorage.removeItem(FIREBASE_TOKEN_KEY);
    }
  } catch {
    // Ignorar errores de almacenamiento en modo privado
  }
}

// ============================================================================
// TIPOS EXACTOS DE SERIALIZERS DJANGO REST FRAMEWORK
// ============================================================================

export interface PaginatedResponse<T> {
  count?: number;
  next?: string | null;
  previous?: string | null;
  results: T[];
}

export interface PuntoMapaDjango {
  id: number;
  nombre_lugar: string;
  latitud: number | string;
  longitud: number | string;
  iniciativa_id: number;
  titulo: string;
  slug: string;
  capa: 'PROYECTO' | 'POLITICA' | string;
  color_capa: string;
  tipo_especifico: string;
  resumen: string;
  pais_codigo: string;
  pais_nombre: string;
  bandera_url: string | null;
  foto_portada: string | null;
  estado_ejecucion: string;
}

export interface ImagenIniciativaDjango {
  id: number;
  imagen_url: string;
  titulo_foto: string;
  es_portada: boolean;
}

export interface UbicacionIniciativaDjango {
  id: number;
  nombre_lugar: string;
  latitud: number | string;
  longitud: number | string;
}

export interface IniciativaDetalleDjango {
  id: number;
  titulo: string;
  slug: string;
  codigo: string;
  capa: 'PROYECTO' | 'POLITICA' | string;
  tipo_nombre: string;
  resumen_tarjeta: string;
  datos_completos: string;
  lugar: string;
  entidad_responsable: string;
  enlaces_fuentes: string;
  estado_ejecucion: string;
  pais: number;
  pais_nombre: string;
  pais_bandera: string | null;
  idea: number | null;
  idea_nombre: string | null;
  imagenes: ImagenIniciativaDjango[];
  ubicaciones: UbicacionIniciativaDjango[];
  fecha_creacion: string;
}

export interface AudioNoticiaDjango {
  id: number;
  titulo: string;
  archivo_url: string | null;
  idioma: string;
  duracion_segundos: number;
  duracion_legible: string;
  tamano_legible: string;
  generado_ia: boolean;
  voz_utilizada: string;
  es_principal: boolean;
}

export interface VideoNoticiaDjango {
  id: number;
  titulo: string;
  tipo: string;
  tipo_display: string;
  url_video: string | null;
  archivo_url: string | null;
  video_url_final: string | null;
  embed_url: string | null;
  youtube_id: string | null;
  thumbnail_url: string | null;
  duracion_segundos: number;
  duracion_legible: string;
  es_principal: boolean;
  fecha_creacion: string;
}

export interface ImagenNoticiaDjango {
  id: number;
  archivo_url: string | null;
  pie_foto: string;
  es_portada: boolean;
}

export interface ComentarioRespuestaDjango {
  id: number;
  padre: number;
  autor_nombre: string;
  autor_avatar: string;
  contenido: string;
  imagen_url: string | null;
  likes: number;
  creado_en: string;
}

export interface ComentarioListDjango {
  id: number;
  noticia: number;
  autor_nombre: string;
  autor_avatar: string;
  contenido: string;
  imagen_url: string | null;
  likes: number;
  respuestas: ComentarioRespuestaDjango[];
  creado_en: string;
}

export interface NoticiaListDjango {
  id: number;
  codigo: string;
  tipo_noticia?: 'normal' | 'alerta';
  severidad_alerta?: 'alta' | 'critica';
  nombre_lugar?: string | null;
  latitud?: number | string | null;
  longitud?: number | string | null;
  titulo: string;
  slug: string;
  bajada_resumen: string;
  contenido: string;
  foto_portada_url: string | null;
  pais_codigo: string | null;
  pais_nombre: string | null;
  bandera_url: string | null;
  autor_nombre: string | null;
  destacada: boolean;
  tiene_audio: boolean;
  audio_principal_url: string | null;
  tiene_video: boolean;
  video_principal: VideoNoticiaDjango | null;
  total_comentarios: number;
  fecha_publicacion: string;
}

export interface NoticiaDetalleDjango {
  id: number;
  codigo: string;
  titulo: string;
  slug: string;
  bajada_resumen: string;
  contenido: string;
  foto_portada_url: string | null;
  pie_foto: string | null;
  pais_codigo: string | null;
  pais_nombre: string | null;
  bandera_url: string | null;
  autor_nombre: string | null;
  autor_foto: string | null;
  nombre_fuente: string | null;
  url_fuente: string | null;
  audio_principal_url: string | null;
  audios: AudioNoticiaDjango[];
  tiene_video: boolean;
  video_principal: VideoNoticiaDjango | null;
  videos: VideoNoticiaDjango[];
  iniciativa_slug: string | null;
  iniciativa_titulo: string | null;
  destacada: boolean;
  imagenes: ImagenNoticiaDjango[];
  total_comentarios: number;
  fecha_publicacion: string;
  fecha_actualizacion: string;
}

export interface HitoProyectoBibliotecaDjango {
  id: number;
  periodo: string;
  titulo_etapa: string;
  contexto: string;
  orden: number;
}

export interface DocumentoBibliotecaDjango {
  id: number;
  codigo: string;
  titulo: string;
  slug: string;
  descripcion: string;
  tipo: string;
  tipo_display: string;
  archivo_url: string | null;
  formato: string | null;
  tamano_legible: string | null;
  periodo_anos: string | null;
  contexto_general: string | null;
  hitos: HitoProyectoBibliotecaDjango[];
  subido_por_nombre: string | null;
  subido_por_email: string | null;
  pais_codigo: string | null;
  pais_nombre: string | null;
  bandera_url: string | null;
  noticia_id: number | null;
  noticia_slug: string | null;
  noticia_titulo: string | null;
  iniciativa_id: number | null;
  iniciativa_slug: string | null;
  iniciativa_titulo: string | null;
  organizacion_nombre: string | null;
  organizacion_logo: string | null;
  autor_institucion: string | null;
  fecha_publicacion_original: string | null;
  destacado: boolean;
  creado_en: string;
}

export interface PaisDjango {
  codigo_iso: string;
  nombre: string;
  latitud: number | string;
  longitud: number | string;
  zoom: number;
  bandera_url: string | null;
}

export interface AdopcionActualDjango {
  id: number;
  pais_codigo: string;
  pais_nombre: string;
  bandera_url: string | null;
  idea_slug: string;
  idea_nombre: string;
  nivel: number;
  segmento: string;
  fecha_actualizacion: string;
}

export interface EscalaPuntajeDjango {
  id: number;
  valor: number;
  nombre: string;
  descripcion: string;
}

export interface OrganizacionDjango {
  id: number;
  nombre: string;
  tipo: string;
  tipo_nombre: string;
  pais_iso: string;
  bandera_url: string | null;
  logo_url: string | null;
  descripcion: string;
  web: string | null;
  contacto_correo: string | null;
}

export interface UsuarioPerfilDjango {
  id: number;
  firebase_uid?: string;
  email: string;
  nombre_completo: string;
  foto_perfil_url?: string | null;
  rol: string;
  rol_nombre: string;
  paises_autorizados: string[];
  pais_origen_iso?: string | null;
  fecha_creacion?: string;
}

export interface MapaRankingPais {
  iso: string;
  nombre: string;
  bandera_url: string | null;
  cobertura: string;
  idea_id: string;
  idea_nombre: string;
  puntaje: number | null;
  puntaje_decimal: number | null;
  tramo: 'izquierda' | 'centro' | 'derecha' | 'sin_datos';
  etiqueta: string;
  resumen_explicacion: string;
  conteo_puntos: number;
  conteo_proyectos: number;
  conteo_politicas: number;
}

export interface MapaRankingResponse {
  ok?: boolean;
  paises_evaluados?: MapaRankingPais[];
  paises_sin_datos?: MapaRankingPais[];
  ranking?: MapaRankingPais[];
  paises?: MapaRankingPais[];
  data?: MapaRankingPais[];
}

// ============================================================================
// HELPERS HTTP Y UTILIDADES
// ============================================================================

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:')) {
    return trimmed;
  }
  if (trimmed.startsWith('/media/') || trimmed.startsWith('/static/')) {
    return `${BACKEND_ORIGIN}${trimmed}`;
  }
  return trimmed;
}

export function unwrapPaginated<T>(payload: T[] | PaginatedResponse<T> | null | undefined): T[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.results)) return payload.results;
  return [];
}

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

async function requestJson<T>(
  url: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<ApiResult<T>> {
  const { timeoutMs = 3500, headers: customHeaders, ...rest } = options;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const headers = new Headers(customHeaders);
  if (!(rest.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getFirebaseIdToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  try {
    const res = await fetch(url, {
      ...rest,
      headers,
      signal: controller.signal
    });
    window.clearTimeout(timer);

    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const errBody = await res.json();
        msg = errBody?.detail || errBody?.error || msg;
      } catch {
        // Sin cuerpo JSON
      }
      return { ok: false, status: res.status, error: msg };
    }

    if (res.status === 204) {
      return { ok: true, status: 204, data: undefined as T };
    }

    const data = (await res.json()) as T;
    return { ok: true, status: res.status, data };
  } catch (err) {
    window.clearTimeout(timer);
    const msg = err instanceof Error ? err.message : 'Error de red';
    return { ok: false, status: 0, error: msg };
  }
}

export function apiGet<T>(path: string, timeoutMs = 3500): Promise<ApiResult<T>> {
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  return requestJson<T>(url, { method: 'GET', timeoutMs });
}

export function apiPost<T>(
  path: string,
  body: unknown,
  timeoutMs = 30000
): Promise<ApiResult<T>> {
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  return requestJson<T>(url, {
    method: 'POST',
    body: body instanceof FormData ? body : JSON.stringify(body),
    timeoutMs
  });
}

// ============================================================================
// ENDPOINTS ESPECÍFICOS DE LA PLATAFORMA
// ============================================================================

export async function fetchPuntosMapa(params?: {
  pais?: string;
  capa?: string;
  escoger?: string;
}): Promise<PuntoMapaDjango[] | null> {
  const qs = new URLSearchParams();
  if (params?.pais) qs.set('pais', params.pais);
  if (params?.capa) qs.set('capa', params.capa);
  if (params?.escoger) qs.set('escoger', params.escoger);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const res = await apiGet<PuntoMapaDjango[] | PaginatedResponse<PuntoMapaDjango>>(`/mapa/puntos/${query}`);
  if (!res.ok) return null;
  return unwrapPaginated(res.data);
}

export async function fetchIniciativas(): Promise<IniciativaDetalleDjango[] | null> {
  const res = await apiGet<IniciativaDetalleDjango[] | PaginatedResponse<IniciativaDetalleDjango>>('/iniciativas/');
  if (!res.ok) return null;
  return unwrapPaginated(res.data);
}

export async function fetchIniciativaPorSlug(slug: string): Promise<IniciativaDetalleDjango | null> {
  const res = await apiGet<IniciativaDetalleDjango>(`/iniciativas/${encodeURIComponent(slug)}/`);
  if (!res.ok || !res.data) return null;
  return res.data;
}

export async function fetchNoticias(params?: {
  pais?: string;
  destacada?: boolean;
  tipo_noticia?: 'normal' | 'alerta';
}): Promise<NoticiaListDjango[] | null> {
  const qs = new URLSearchParams();
  if (params?.pais) qs.set('pais', params.pais);
  if (params?.destacada !== undefined) qs.set('destacada', String(params.destacada));
  if (params?.tipo_noticia) qs.set('tipo_noticia', params.tipo_noticia);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const res = await apiGet<NoticiaListDjango[] | PaginatedResponse<NoticiaListDjango>>(`/noticias/${query}`);
  if (!res.ok) return null;
  return unwrapPaginated(res.data);
}

export async function fetchAlertasNoticias(): Promise<NoticiaListDjango[] | null> {
  const res = await apiGet<NoticiaListDjango[] | PaginatedResponse<NoticiaListDjango>>(
    '/noticias/alertas/'
  );
  if (res.ok) return unwrapPaginated(res.data);
  return fetchNoticias({ tipo_noticia: 'alerta' });
}

export async function fetchNoticiaDetalle(slug: string): Promise<NoticiaDetalleDjango | null> {
  const res = await apiGet<NoticiaDetalleDjango>(`/noticias/${encodeURIComponent(slug)}/`);
  if (!res.ok || !res.data) return null;
  return res.data;
}

export async function fetchAudiosNoticia(noticiaSlug?: string): Promise<AudioNoticiaDjango[] | null> {
  const query = noticiaSlug ? `?noticia=${encodeURIComponent(noticiaSlug)}` : '';
  const res = await apiGet<AudioNoticiaDjango[] | PaginatedResponse<AudioNoticiaDjango>>(`/audios/${query}`);
  if (!res.ok) return null;
  return unwrapPaginated(res.data);
}

export async function fetchVideosNoticia(noticiaSlug?: string): Promise<VideoNoticiaDjango[] | null> {
  const query = noticiaSlug ? `?noticia=${encodeURIComponent(noticiaSlug)}` : '';
  const res = await apiGet<VideoNoticiaDjango[] | PaginatedResponse<VideoNoticiaDjango>>(`/videos/${query}`);
  if (!res.ok) return null;
  return unwrapPaginated(res.data);
}

export async function fetchComentariosNoticia(noticiaSlug: string): Promise<ComentarioListDjango[] | null> {
  const res = await apiGet<ComentarioListDjango[] | PaginatedResponse<ComentarioListDjango>>(
    `/comentarios/?noticia=${encodeURIComponent(noticiaSlug)}`
  );
  if (!res.ok) return null;
  return unwrapPaginated(res.data);
}

export async function postComentarioNoticia(payload: {
  noticia: number;
  nombre_autor?: string;
  avatar_url?: string;
  contenido: string;
  padre?: number | null;
  imagen?: File | null;
}): Promise<ApiResult<ComentarioListDjango>> {
  if (payload.imagen) {
    const fd = new FormData();
    fd.append('noticia', String(payload.noticia));
    fd.append('contenido', payload.contenido);
    if (payload.nombre_autor) fd.append('nombre_autor', payload.nombre_autor);
    if (payload.avatar_url) fd.append('avatar_url', payload.avatar_url);
    if (payload.padre) fd.append('padre', String(payload.padre));
    fd.append('imagen', payload.imagen);
    return apiPost<ComentarioListDjango>('/comentarios/', fd);
  }
  return apiPost<ComentarioListDjango>('/comentarios/', {
    noticia: payload.noticia,
    nombre_autor: payload.nombre_autor,
    avatar_url: payload.avatar_url,
    contenido: payload.contenido,
    padre: payload.padre ?? null
  });
}

export async function likeComentarioNoticia(id: number): Promise<ApiResult<{ id: number; likes: number }>> {
  return apiPost<{ id: number; likes: number }>(`/comentarios/${id}/like/`, {});
}

export async function fetchDocumentosBiblioteca(params?: {
  pais?: string;
  tipo?: string;
  q?: string;
}): Promise<DocumentoBibliotecaDjango[] | null> {
  const qs = new URLSearchParams();
  if (params?.pais) qs.set('pais', params.pais);
  if (params?.tipo) qs.set('tipo', params.tipo);
  if (params?.q) qs.set('q', params.q);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const res = await apiGet<DocumentoBibliotecaDjango[] | PaginatedResponse<DocumentoBibliotecaDjango>>(
    `/biblioteca/${query}`
  );
  if (!res.ok) return null;
  return unwrapPaginated(res.data);
}

export async function fetchPaisesDjango(): Promise<PaisDjango[] | null> {
  const res = await apiGet<PaisDjango[] | PaginatedResponse<PaisDjango>>('/paises/');
  if (!res.ok) return null;
  return unwrapPaginated(res.data);
}

export async function fetchAdopcionActual(params?: {
  pais?: string;
  idea?: string;
}): Promise<AdopcionActualDjango[] | null> {
  const qs = new URLSearchParams();
  if (params?.pais) qs.set('pais', params.pais);
  if (params?.idea) qs.set('idea', params.idea);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const res = await apiGet<AdopcionActualDjango[] | PaginatedResponse<AdopcionActualDjango>>(
    `/adopcion/actual/${query}`
  );
  if (!res.ok) return null;
  return unwrapPaginated(res.data);
}

export async function fetchEscalaPuntaje(): Promise<EscalaPuntajeDjango[] | null> {
  const res = await apiGet<EscalaPuntajeDjango[] | PaginatedResponse<EscalaPuntajeDjango>>('/escalapuntaje/');
  if (!res.ok) return null;
  return unwrapPaginated(res.data);
}

export async function fetchOrganizaciones(params?: {
  pais?: string;
  tipo?: string;
}): Promise<OrganizacionDjango[] | null> {
  const qs = new URLSearchParams();
  if (params?.pais) qs.set('pais', params.pais);
  if (params?.tipo) qs.set('tipo', params.tipo);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const res = await apiGet<OrganizacionDjango[] | PaginatedResponse<OrganizacionDjango>>(
    `/organizaciones/${query}`
  );
  if (!res.ok) return null;
  return unwrapPaginated(res.data);
}

export async function fetchUsuarioPerfil(): Promise<UsuarioPerfilDjango | null> {
  const token = getFirebaseIdToken();
  if (!token) return null;
  const res = await apiGet<UsuarioPerfilDjango>('/usuarios/perfil/');
  if (!res.ok || !res.data) return null;
  return res.data;
}

export async function fetchMapaRanking(idea?: string): Promise<MapaRankingPais[] | null> {
  const query = idea ? `?idea=${encodeURIComponent(idea)}` : '';
  const res = await apiGet<MapaRankingResponse | MapaRankingPais[]>(
    `${MAPA_API_BASE_URL}/ranking${query}`,
    2500
  );
  if (!res.ok || !res.data) return null;
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.data.paises_evaluados) || Array.isArray(res.data.paises_sin_datos)) {
    return [
      ...(res.data.paises_evaluados || []),
      ...(res.data.paises_sin_datos || [])
    ];
  }
  return res.data.ranking || res.data.paises || res.data.data || null;
}
