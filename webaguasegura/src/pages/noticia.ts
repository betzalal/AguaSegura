/**
 * ============================================================================
 * ARCHIVO: src/pages/noticia.ts
 * PROPOSITO: Plantilla individual de lectura de una Noticia / Historia
 *            conectada a Django REST Framework:
 *            - GET /api/noticias/{slug}/
 *            - GET /api/audios/?noticia={slug} (reproductor real de AudioNoticia)
 *            - GET /api/videos/?noticia={slug} (reproductor de VideoNoticia)
 *            - GET y POST /api/comentarios/ (con token Firebase, respuestas e imágenes)
 *            - Fallback resiliente a datos locales si Django está apagado.
 * ============================================================================
 */

import './noticia.css';

import { renderChipPais } from '../components/chip-pais';
import {
  obtenerNoticiaPorSlug,
  obtenerProyectos,
  obtenerPoliticas,
  obtenerNoticias,
  obtenerPaisPorIso,
  obtenerIdeas,
  obtenerComentariosNoticia,
  agregarComentarioNoticia,
  toggleNoticiaGuardada,
  esNoticiaGuardada,
  obtenerPaises,
  obtenerBiblioteca,
  crearDocumentoBiblioteca
} from '../core/db';
import { obtenerUsuarioActual } from '../core/auth';
import { puedeEditarContenido } from '../core/roles';
import { obtenerPdfBlobUrlDeIdb } from '../core/idb-storage';
import { escaparTexto, sanitizarHtml, sanitizarUrlSegura } from '../core/firebase';
import { ComentarioNoticia, Noticia } from '../core/tipos';
import {
  fetchNoticiaDetalle,
  fetchAudiosNoticia,
  fetchVideosNoticia,
  fetchComentariosNoticia,
  fetchNoticias,
  postComentarioNoticia,
  likeComentarioNoticia,
  resolveMediaUrl,
  type ComentarioListDjango,
  type NoticiaListDjango,
  type VideoNoticiaDjango
} from '../core/api';

function calcularMinutosLecturaDetalle(not: Noticia): number {
  const textoPlano = `${not.titulo} ${not.bajada} ${not.cuerpo.replace(/<[^>]+>/g, ' ')}`;
  const palabras = textoPlano.trim().split(/\s+/).length;
  return Math.max(4, Math.min(14, Math.round(palabras / 34) || 7));
}

function formatearFechaHoraEditorial(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '14 de marzo, 2026 · 09:43 am';
  const fechaStr = d.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  return `${fechaStr} · 09:43 am BOT`;
}

function mapearNoticiaListaApi(n: NoticiaListDjango): Noticia {
  const esPol = n.codigo?.startsWith('POL') || n.titulo.toLowerCase().includes('ley');
  return {
    id: String(n.id),
    codigo: n.codigo || `NOT-${n.id}`,
    titulo: n.titulo,
    slug: n.slug,
    bajada: n.bajada_resumen || '',
    cuerpo: n.contenido || '',
    portada: resolveMediaUrl(n.foto_portada_url) || '/mock/img-cosecha-1.svg',
    tipo: esPol ? 'politica' : 'proyecto',
    refTipo: esPol ? 'politica' : 'proyecto',
    paisIso: (n.pais_codigo || 'BO').toUpperCase(),
    ideaId: 'cosecha_lluvia',
    etiquetas: n.pais_nombre ? [n.pais_nombre] : [],
    autorUid: 'django',
    autorNombre: n.autor_nombre || 'Equipo Agua Segura',
    destacado: n.destacada,
    publicadoEn: n.fecha_publicacion || new Date().toISOString(),
    estadoPublicacion: 'publicado'
  };
}

function renderItemComentarioLocal(com: ComentarioNoticia): string {
  const inicial = com.autorNombre ? com.autorNombre.charAt(0).toUpperCase() : 'C';
  const fecha = new Date(com.creadoEn).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  return `
    <article class="as-article-comment-item">
      <div class="as-article-comment-item__avatar">${escaparTexto(inicial)}</div>
      <div class="as-article-comment-item__body">
        <div class="as-article-comment-item__head">
          <strong>${escaparTexto(com.autorNombre)}</strong>
          <span class="as-article-comment-item__inst">${escaparTexto(com.autorInstitucion)}</span>
          ${renderChipPais({ iso2: com.paisIso, mostrarNombre: false })}
          <time class="as-article-comment-item__date">${fecha}</time>
        </div>
        <p class="as-article-comment-item__text">${escaparTexto(com.texto)}</p>
      </div>
    </article>
  `;
}

function renderItemComentarioApi(com: ComentarioListDjango): string {
  const fecha = new Date(com.creado_en).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  const imgUrl = resolveMediaUrl(com.imagen_url);
  const avatarUrl = resolveMediaUrl(com.autor_avatar);

  const respuestasHtml = (com.respuestas || [])
    .map((resp) => {
      const respFecha = new Date(resp.creado_en).toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
      const respImg = resolveMediaUrl(resp.imagen_url);
      return `
        <article class="as-article-comment-item" style="margin-top:0.75rem;margin-left:1.5rem;padding-left:1rem;border-left:2px solid var(--color-borde);">
          <div class="as-article-comment-item__avatar">${escaparTexto((resp.autor_nombre || 'C').charAt(0).toUpperCase())}</div>
          <div class="as-article-comment-item__body">
            <div class="as-article-comment-item__head">
              <strong>${escaparTexto(resp.autor_nombre)}</strong>
              <time class="as-article-comment-item__date">${respFecha}</time>
            </div>
            <p class="as-article-comment-item__text">${escaparTexto(resp.contenido)}</p>
            ${respImg ? `<img src="${escaparTexto(respImg)}" alt="Adjunto" style="max-width:240px;border-radius:8px;margin-top:0.4rem;" loading="lazy" />` : ''}
          </div>
        </article>
      `;
    })
    .join('');

  return `
    <article class="as-article-comment-item" data-comment-id="${com.id}">
      <div class="as-article-comment-item__avatar">
        ${
          avatarUrl
            ? `<img src="${escaparTexto(avatarUrl)}" alt="${escaparTexto(com.autor_nombre)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />`
            : escaparTexto((com.autor_nombre || 'C').charAt(0).toUpperCase())
        }
      </div>
      <div class="as-article-comment-item__body">
        <div class="as-article-comment-item__head">
          <strong>${escaparTexto(com.autor_nombre)}</strong>
          <time class="as-article-comment-item__date">${fecha}</time>
        </div>
        <p class="as-article-comment-item__text">${escaparTexto(com.contenido)}</p>
        ${imgUrl ? `<img src="${escaparTexto(imgUrl)}" alt="Imagen del comentario" style="max-width:280px;border-radius:8px;margin-top:0.5rem;" loading="lazy" />` : ''}
        <div style="display:flex;gap:0.75rem;margin-top:0.5rem;align-items:center;">
          <button type="button" class="as-btn as-btn--secondary as-btn--sm" data-like-comment="${com.id}" style="padding:0.2rem 0.6rem;font-size:0.78rem;">
            👍 <span data-like-count="${com.id}">${com.likes || 0}</span>
          </button>
          <button type="button" class="as-btn as-btn--secondary as-btn--sm" data-reply-comment="${com.id}" data-reply-author="${escaparTexto(com.autor_nombre)}" style="padding:0.2rem 0.6rem;font-size:0.78rem;">
            ↩ Responder
          </button>
        </div>
        ${respuestasHtml}
      </div>
    </article>
  `;
}

function construirVideoDesdeUrlLocal(urlRaw?: string, tituloNoticia?: string): VideoNoticiaDjango | undefined {
  if (!urlRaw || !urlRaw.trim()) return undefined;
  const url = urlRaw.trim();
  const ytMatch = url.match(/(?:v=|\/|youtu\.be\/|embed\/|shorts\/)([0-9A-Za-z_-]{11})/);
  const vimeoMatch = url.match(/vimeo\.com\/([0-9]+)/);
  let embedUrl = '';
  if (ytMatch && ytMatch[1]) {
    embedUrl = `https://www.youtube.com/embed/${ytMatch[1]}`;
  } else if (vimeoMatch && vimeoMatch[1]) {
    embedUrl = `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  }
  return {
    id: 0,
    titulo: `Video: ${tituloNoticia || 'Registro audiovisual'}`,
    tipo: ytMatch ? 'youtube' : vimeoMatch ? 'vimeo' : 'enlace_externo',
    tipo_display: 'Video',
    url_video: url,
    archivo_url: null,
    video_url_final: url,
    embed_url: embedUrl,
    youtube_id: ytMatch ? ytMatch[1] : '',
    thumbnail_url: ytMatch ? `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg` : '',
    duracion_segundos: 0,
    duracion_legible: '',
    es_principal: true,
    fecha_creacion: new Date().toISOString()
  };
}

function renderVideoNoticia(video: VideoNoticiaDjango): string {
  const embedUrl = video.embed_url ? sanitizarUrlSegura(video.embed_url) : '';
  const rawUrl = resolveMediaUrl(video.video_url_final || video.archivo_url || video.url_video);
  const linkSeguro = sanitizarUrlSegura(video.url_video || rawUrl);
  const linkDirectoHtml =
    linkSeguro && linkSeguro !== '#'
      ? `<div style="margin-top:0.6rem;display:flex;justify-content:flex-end;">
           <a href="${linkSeguro}" target="_blank" rel="noopener noreferrer" class="as-btn as-btn--secondary as-btn--sm" style="font-size:0.78rem;">
             🎬 Abrir enlace directo al video ↗
           </a>
         </div>`
      : '';

  if (embedUrl && embedUrl !== '#') {
    return `
      <div class="as-editorial-video-box" style="margin:1.75rem 0;">
        <h3 class="as-editorial-subtitle">🎬 ${escaparTexto(video.titulo || 'Video documental')}</h3>
        <div style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:12px;background:#07192b;">
          <iframe
            src="${embedUrl}"
            title="${escaparTexto(video.titulo)}"
            style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          ></iframe>
        </div>
        ${linkDirectoHtml}
      </div>
    `;
  }
  if (rawUrl) {
    return `
      <div class="as-editorial-video-box" style="margin:1.75rem 0;">
        <h3 class="as-editorial-subtitle">🎬 ${escaparTexto(video.titulo || 'Video documental')}</h3>
        ${
          /\.(mp4|webm|ogg)(\?|$)/i.test(rawUrl)
            ? `<video controls style="width:100%;border-radius:12px;background:#07192b;" poster="${escaparTexto(video.thumbnail_url || '')}">
                 <source src="${escaparTexto(rawUrl)}" />
               </video>`
            : ''
        }
        ${linkDirectoHtml}
      </div>
    `;
  }
  return '';
}

function renderCuadroCarruselNoticia(item: Noticia): string {
  const url = `/noticia.html?slug=${encodeURIComponent(item.slug)}`;
  const fecha = new Date(item.publicadoEn).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  const minLectura = calcularMinutosLecturaDetalle(item);
  const comentariosCount = obtenerComentariosNoticia(item.slug).length;

  return `
    <article class="as-news-carousel-card">
      <a href="${url}" class="as-news-carousel-card__media">
        <img
          src="${escaparTexto(item.portada)}"
          alt="${escaparTexto(item.titulo)}"
          class="as-news-carousel-card__img"
          loading="lazy"
        />
        <span class="as-news-carousel-card__badge ${item.tipo === 'politica' ? 'is-politica' : 'is-proyecto'}">
          ${item.tipo === 'politica' ? '⚖️ Política' : '💧 Proyecto'} · ${escaparTexto(item.paisIso)}
        </span>
      </a>
      <div class="as-news-carousel-card__body">
        <div class="as-news-carousel-card__meta">
          <span>${escaparTexto(item.autorNombre)}</span>
          <span>·</span>
          <time>${fecha}</time>
        </div>
        <h3 class="as-news-carousel-card__title">
          <a href="${url}">${escaparTexto(item.titulo)}</a>
        </h3>
        <p class="as-news-carousel-card__excerpt">
          ${escaparTexto(item.bajada)}
        </p>
        <div class="as-news-carousel-card__footer">
          <div class="as-news-carousel-card__stats">
            <span>💬 ${comentariosCount}</span>
            <span>🕒 ${minLectura} min</span>
          </div>
          <a href="${url}" class="as-news-carousel-card__more">
            Leer →
          </a>
        </div>
      </div>
    </article>
  `;
}

export async function inicializarDetalleNoticia(mainEl: HTMLElement, slugParam?: string): Promise<void> {
  const params = new URLSearchParams(window.location.search);
  const slug = slugParam || params.get('slug') || '';

  const [detalleApi, audiosApi, videosApi, comentariosApi, noticiasListaApi] = await Promise.all([
    slug ? fetchNoticiaDetalle(slug) : Promise.resolve(null),
    slug ? fetchAudiosNoticia(slug) : Promise.resolve(null),
    slug ? fetchVideosNoticia(slug) : Promise.resolve(null),
    slug ? fetchComentariosNoticia(slug) : Promise.resolve(null),
    fetchNoticias()
  ]);

  const noticiaLocal = obtenerNoticiaPorSlug(slug);
  const noticia: Noticia | undefined = detalleApi
    ? {
        id: String(detalleApi.id),
        codigo: detalleApi.codigo || `NOT-${detalleApi.id}`,
        titulo: detalleApi.titulo,
        slug: detalleApi.slug,
        bajada: detalleApi.bajada_resumen || '',
        cuerpo: detalleApi.contenido || '',
        portada: resolveMediaUrl(detalleApi.foto_portada_url) || '/mock/img-cosecha-1.svg',
        tipo: detalleApi.codigo?.startsWith('POL') ? 'politica' : 'proyecto',
        refTipo: detalleApi.iniciativa_slug ? 'proyecto' : 'ninguno',
        paisIso: (detalleApi.pais_codigo || 'BO').toUpperCase(),
        ideaId: 'cosecha_lluvia',
        etiquetas: detalleApi.pais_nombre ? [detalleApi.pais_nombre] : [],
        autorUid: 'django',
        autorNombre: detalleApi.autor_nombre || 'Equipo Agua Segura',
        destacado: detalleApi.destacada,
        publicadoEn: detalleApi.fecha_publicacion || new Date().toISOString(),
        estadoPublicacion: 'publicado'
      }
    : noticiaLocal;

  if (!noticia) {
    mainEl.innerHTML = `
      <div class="as-container as-section">
        <div class="as-card" style="text-align:center;">
          <h2>No encontramos esta historia</h2>
          <a href="/noticias.html" class="as-btn as-btn--primary" style="margin-top:1rem;">Volver a Noticias</a>
        </div>
      </div>
    `;
    return;
  }

  document.title = `${noticia.titulo} | Agua Segura`;

  const pryRef =
    noticia.refTipo === 'proyecto'
      ? obtenerProyectos({ soloPublicados: false }).find((p) => p.id === noticia.refId)
      : undefined;
  const polRef =
    noticia.refTipo === 'politica'
      ? obtenerPoliticas({ soloPublicados: false }).find((p) => p.id === noticia.refId)
      : undefined;

  const paisObj = obtenerPaisPorIso(noticia.paisIso);
  const paisesLista = obtenerPaises();
  const ideas = obtenerIdeas();
  const ideaObj = ideas.find((i) => i.id === noticia.ideaId);
  const usuarioActual = obtenerUsuarioActual();
  const puedeEditarEstaNoticia = puedeEditarContenido(
    usuarioActual,
    pryRef?.creadoPor || polRef?.creadoPor || noticia.autorUid,
    noticia.autorNombre
  );

  const codigoIniciativa = pryRef?.codigo || polRef?.codigo || noticia.codigo;
  const lugarIniciativa =
    detalleApi?.pais_nombre ||
    pryRef?.ubicacion.lugar ||
    polRef?.ubicacion.lugar ||
    paisObj?.nombre ||
    noticia.paisIso;

  const institucionResponsable =
    detalleApi?.nombre_fuente ||
    pryRef?.entidadResponsable ||
    polRef?.organismo ||
    'Observatorio Regional Agua Segura';

  // Si la portada quedó con un SVG mock pero el cuerpo tiene una imagen subida, usarla de portada
  if (noticia.portada.startsWith('/mock/')) {
    const matchPrimeraImg = noticia.cuerpo.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (matchPrimeraImg && matchPrimeraImg[1]) {
      noticia.portada = matchPrimeraImg[1];
    }
  }

  const fuentes =
    noticia.fuentes && noticia.fuentes.length > 0
      ? noticia.fuentes
      : detalleApi?.url_fuente
        ? [{ titulo: detalleApi.nombre_fuente || 'Fuente oficial', url: detalleApi.url_fuente }]
        : pryRef?.fuentes || polRef?.fuentes || [];

  const docsBiblioteca = obtenerBiblioteca();
  let libroRelacionado = docsBiblioteca.find(
    (d) =>
      d.slug === noticia.slug ||
      d.slug === `${noticia.slug}-doc` ||
      d.etiquetas?.includes(noticia.slug) ||
      d.etiquetas?.includes(codigoIniciativa) ||
      d.relacionados?.some((r) => r.slug === noticia.slug || r.id === codigoIniciativa) ||
      d.titulo.toLowerCase() === noticia.titulo.toLowerCase() ||
      d.cuerpoLibro === noticia.cuerpo
  );

  // Si la noticia fue creada desde el editor y su libro aún no estaba en Biblioteca, lo registramos automáticamente
  if (!libroRelacionado && usuarioActual) {
    libroRelacionado = crearDocumentoBiblioteca(
      {
        titulo: noticia.titulo,
        tipo: noticia.tipo === 'politica' ? 'ley' : 'informe',
        paisIso: noticia.paisIso,
        anio: 2026,
        fechaExacta: noticia.publicadoEn.slice(0, 10),
        tema: 'metodos',
        resumen: noticia.bajada,
        archivoUrl: `idb://pdf/${noticia.slug}-doc`,
        fuente: institucionResponsable,
        etiquetas: [noticia.paisIso, noticia.slug, codigoIniciativa],
        relacionados: [
          {
            tipo: noticia.tipo === 'politica' ? 'politica' : 'proyecto',
            id: codigoIniciativa,
            titulo: noticia.titulo,
            slug: noticia.slug
          }
        ],
        imagenFondo: noticia.portada,
        detallesRectangulos: [
          {
            etiqueta: `2026 · ${codigoIniciativa}`,
            texto: noticia.bajada
          }
        ],
        cuerpoLibro: noticia.cuerpo
      },
      usuarioActual
    );
  }

  let urlDescargaPdfSidebar = libroRelacionado?.archivoUrl || '';
  if (libroRelacionado) {
    const idbRes =
      (await obtenerPdfBlobUrlDeIdb(libroRelacionado.archivoUrl || '')) ||
      (await obtenerPdfBlobUrlDeIdb(libroRelacionado.slug)) ||
      (await obtenerPdfBlobUrlDeIdb(`${noticia.slug}-doc`));
    if (idbRes) {
      urlDescargaPdfSidebar = idbRes.blobUrl;
    }
  }

  const categoriaProyectoLabel = ideaObj
    ? `${ideaObj.icono} ${ideaObj.nombre}`
    : pryRef
      ? `Proyecto (${pryRef.categoria})`
      : polRef
        ? `Política (${polRef.normativa})`
        : 'Seguridad Hídrica';

  const minutosLectura = calcularMinutosLecturaDetalle(noticia);

  // Audio real de AudioNoticia (/api/audios/ o detalleApi.audio_principal_url)
  const audioPrincipalObj =
    audiosApi?.find((a) => a.es_principal) ||
    audiosApi?.[0] ||
    detalleApi?.audios?.find((a) => a.es_principal) ||
    detalleApi?.audios?.[0];
  const audioRealUrl = resolveMediaUrl(
    audioPrincipalObj?.archivo_url || detalleApi?.audio_principal_url
  );
  const minutosAudioLabel = audioPrincipalObj?.duracion_legible
    ? audioPrincipalObj.duracion_legible
    : `${minutosLectura + 2} min`;

  // Video real de VideoNoticia (/api/videos/, detalleApi.video_principal o noticia.videoUrl local)
  const videoPrincipalObj =
    videosApi?.find((v) => v.es_principal) ||
    videosApi?.[0] ||
    detalleApi?.video_principal ||
    detalleApi?.videos?.[0] ||
    construirVideoDesdeUrlLocal(noticia.videoUrl, noticia.titulo);

  const galeriaApi = (detalleApi?.imagenes || [])
    .map((img) => resolveMediaUrl(img.archivo_url))
    .filter(Boolean);
  const galeriaImagenes = (
    galeriaApi.length > 0
      ? galeriaApi
      : pryRef && pryRef.galeria && pryRef.galeria.length > 0
        ? pryRef.galeria
        : []
  ).filter((imgUrl) => imgUrl && imgUrl !== noticia.portada && !noticia.cuerpo.includes(imgUrl));

  let comentariosLocal = obtenerComentariosNoticia(noticia.slug);
  let comentariosDjango: ComentarioListDjango[] | null = comentariosApi;
  const totalComentariosInicial = comentariosDjango ? comentariosDjango.length : comentariosLocal.length;

  let guardada = esNoticiaGuardada(noticia.slug);

  const otrasNoticiasCarrusel: Noticia[] =
    noticiasListaApi && noticiasListaApi.length > 0
      ? noticiasListaApi.map(mapearNoticiaListaApi).filter((n) => n.slug !== noticia.slug)
      : obtenerNoticias().filter((n) => n.id !== noticia.id);

  mainEl.innerHTML = `
    <article class="as-editorial-article">
      <div class="as-container">
        <div class="as-editorial-breadcrumb">
          <a href="/noticias.html">← Volver a Noticias</a>
          <span>/</span>
          <span>${escaparTexto(codigoIniciativa)}</span>
        </div>

        <div class="as-editorial-top-grid">
          <div class="as-editorial-main-col">
            <h1 class="as-editorial-title">
              ${escaparTexto(noticia.titulo)}
            </h1>

            <!-- Botón "Escuchar" conectado al audio real de AudioNoticia cuando existe -->
            <div class="as-editorial-listen-wrap">
              <button
                type="button"
                id="btn-listen-article"
                class="as-editorial-listen-btn"
                data-audio-src="${escaparTexto(audioRealUrl)}"
                aria-pressed="false"
              >
                <span class="as-editorial-listen-btn__icon" id="listen-btn-icon">▷</span>
                <span id="listen-btn-text">Escuchar (${escaparTexto(minutosAudioLabel)})</span>
              </button>
              <span class="as-editorial-listen-status" id="listen-status-badge" hidden>
                ${audioRealUrl ? '🔊 Reproduciendo audio oficial de la noticia...' : '🔊 Reproduciendo narración de la noticia...'}
              </span>
            </div>

            <div class="as-editorial-intro-paragraphs">
              <p>${escaparTexto(noticia.bajada)}</p>
            </div>

            <div class="as-editorial-actions-bar">
              <button type="button" class="as-editorial-action-btn" id="btn-share-article">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <polyline points="15 14 20 9 15 4"/>
                  <path d="M4 20v-7a4 4 0 0 1 4-4h12"/>
                </svg>
                <span id="share-btn-label">Compartir</span>
              </button>

              <button
                type="button"
                class="as-editorial-action-btn ${guardada ? 'is-active' : ''}"
                id="btn-bookmark-article"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="${guardada ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
                </svg>
                <span id="bookmark-btn-label">${guardada ? 'Guardado' : 'Guardar'}</span>
              </button>

              <span class="as-editorial-action-static">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10"/>
                  <polyline points="12 6 12 12 16 14"/>
                </svg>
                <span>${minutosLectura} min de lectura</span>
              </span>

              ${
                puedeEditarEstaNoticia
                  ? `
              <a
                href="/post-editor?edit=${encodeURIComponent(noticia.slug)}"
                class="as-editorial-action-btn"
                style="text-decoration:none;color:var(--color-azul-profundo);font-weight:700;"
              >
                ✏️ Editar en Post Editor
              </a>
              `
                  : ''
              }
            </div>

            <figure class="as-editorial-hero-figure">
              <img
                src="${escaparTexto(noticia.portada)}"
                alt="${escaparTexto(noticia.titulo)}"
                class="as-editorial-hero-img"
              />
              <figcaption class="as-editorial-hero-caption">
                📍 ${escaparTexto(detalleApi?.pie_foto || `${lugarIniciativa} (${noticia.paisIso}) · Código: ${codigoIniciativa} · Institución: ${institucionResponsable}`)}
              </figcaption>
            </figure>

            ${videoPrincipalObj ? renderVideoNoticia(videoPrincipalObj) : ''}

            <div class="as-story-body as-editorial-story-body">
              ${sanitizarHtml(noticia.cuerpo)}
            </div>

            ${
              galeriaImagenes.length > 0
                ? `
            <div class="as-editorial-extra-media">
              <h3 class="as-editorial-subtitle">Imágenes adicionales del registro</h3>
              <div class="as-editorial-gallery-grid">
                ${galeriaImagenes
                  .map(
                    (imgUrl) => `
                  <figure class="as-editorial-gallery-item">
                    <img src="${escaparTexto(imgUrl)}" alt="Detalle territorial ${escaparTexto(codigoIniciativa)}" />
                    <figcaption>Documentación visual · ${escaparTexto(paisObj?.nombre || noticia.paisIso)}</figcaption>
                  </figure>
                `
                  )
                  .join('')}
              </div>
            </div>
            `
                : ''
            }

            <div class="as-editorial-tech-box">
              <div class="as-editorial-tech-box__header">
                <div>
                  <span class="as-eyebrow" style="margin-bottom:0.2rem;">EXPEDIENTE TÉCNICO VERIFICADO</span>
                  <h4>${escaparTexto(codigoIniciativa)} · ${escaparTexto(institucionResponsable)}</h4>
                </div>
                <a
                  href="/mapa.html?capa=${noticia.tipo === 'politica' ? 'politicas' : 'proyectos'}&pais=${encodeURIComponent(noticia.paisIso)}${noticia.refId ? `&id=${encodeURIComponent(noticia.refId)}` : ''}"
                  class="as-btn as-btn--secondary as-btn--sm"
                >
                  🗺️ Ver punto en el mapa
                </a>
              </div>
              <div class="as-editorial-tech-box__grid">
                <div>
                  <strong>Ubicación:</strong> ${escaparTexto(lugarIniciativa)} (${escaparTexto(noticia.paisIso)})
                </div>
                <div>
                  <strong>Impacto / Vigencia:</strong> ${escaparTexto(pryRef?.beneficiarios || polRef?.normativa || 'Alcance regional')}
                </div>
                <div>
                  <strong>Fuentes de respaldo:</strong>
                  ${
                    fuentes.length > 0
                      ? fuentes
                          .map(
                            (f) =>
                              `<a href="${sanitizarUrlSegura(f.url)}" target="_blank" rel="noopener noreferrer">${escaparTexto(f.titulo)}</a>`
                          )
                          .join(', ')
                      : 'Archivo Documental Agua Segura'
                  }
                </div>
              </div>
            </div>

            <!-- SECCIÓN DE COMENTARIOS DEBAJO DE LA NOTICIA -->
            <section class="as-editorial-comments-section" id="comentarios" aria-label="Comentarios de la noticia">
              <div class="as-editorial-comments-header">
                <h3>Comentarios de la comunidad (<span id="comments-total-badge">${totalComentariosInicial}</span>)</h3>
                <p>Comparte datos técnicos, experiencias similares en tu municipio o preguntas sobre esta iniciativa.</p>
              </div>

              <form id="article-comment-form" class="as-editorial-comment-form">
                <div id="reply-banner" hidden style="margin-bottom:0.75rem;padding:0.5rem 0.75rem;background:var(--color-blanco-hueso);border-radius:8px;display:none;align-items:center;justify-content:space-between;">
                  <span style="font-size:0.85rem;">Respondiendo a <strong id="reply-author-name"></strong></span>
                  <button type="button" id="cancel-reply-btn" class="as-btn as-btn--secondary as-btn--sm">Cancelar</button>
                </div>

                <div class="as-grid-3" style="gap:0.75rem;">
                  <div class="as-form-group" style="margin-bottom:0;">
                    <label class="as-label" for="comment-author-input">Tu nombre *</label>
                    <input
                      type="text"
                      id="comment-author-input"
                      name="autorNombre"
                      class="as-input"
                      required
                      placeholder="Ej. Valeria Mendoza"
                      value="${usuarioActual ? escaparTexto(`${usuarioActual.nombre} ${usuarioActual.apellido}`) : ''}"
                    />
                  </div>
                  <div class="as-form-group" style="margin-bottom:0;">
                    <label class="as-label" for="comment-inst-input">Institución / Ciudad</label>
                    <input
                      type="text"
                      id="comment-inst-input"
                      name="autorInstitucion"
                      class="as-input"
                      placeholder="Ej. Cooperativa de Agua / Universidad"
                      value="${usuarioActual?.institucion ? escaparTexto(usuarioActual.institucion) : ''}"
                    />
                  </div>
                  <div class="as-form-group" style="margin-bottom:0;">
                    <label class="as-label" for="comment-pais-select">País *</label>
                    <select id="comment-pais-select" name="paisIso" class="as-select">
                      ${paisesLista
                        .map(
                          (p) =>
                            `<option value="${p.iso2}" ${(usuarioActual?.paisIso || noticia.paisIso) === p.iso2 ? 'selected' : ''}>${escaparTexto(p.nombre)} (${p.iso2})</option>`
                        )
                        .join('')}
                    </select>
                  </div>
                </div>

                <div class="as-form-group" style="margin:0.85rem 0;">
                  <label class="as-label" for="comment-text-input">Tu comentario o aporte técnico *</label>
                  <textarea
                    id="comment-text-input"
                    name="texto"
                    rows="3"
                    class="as-textarea"
                    required
                    placeholder="Escribe aquí tu comentario sobre esta noticia o proyecto..."
                  ></textarea>
                </div>

                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">
                  <label style="font-size:0.82rem;color:var(--color-texto-secundario);cursor:pointer;">
                    📷 Adjuntar imagen (opcional):
                    <input type="file" id="comment-image-input" name="imagen" accept="image/*" style="margin-left:0.4rem;" />
                  </label>
                  <button type="submit" class="as-btn as-btn--primary as-btn--sm">
                    💬 Publicar comentario
                  </button>
                </div>
              </form>

              <div class="as-editorial-comments-list" id="article-comments-list">
                ${
                  comentariosDjango
                    ? comentariosDjango.map((c) => renderItemComentarioApi(c)).join('')
                    : comentariosLocal.map((c) => renderItemComentarioLocal(c)).join('')
                }
              </div>
            </section>
          </div>

          <aside class="as-editorial-meta-sidebar" aria-label="Ficha de autoría y clasificación">
            <div class="as-editorial-meta-block">
              <div class="as-editorial-meta-block__title">
                ${escaparTexto(noticia.autorNombre)}
              </div>
              <div class="as-editorial-meta-block__sub">
                ${formatearFechaHoraEditorial(noticia.publicadoEn)}
              </div>
            </div>

            <div class="as-editorial-meta-block">
              <div class="as-editorial-meta-block__title">
                ${escaparTexto(institucionResponsable)}
              </div>
              <div class="as-editorial-meta-block__sub">
                Institución responsable
              </div>
            </div>

            <div class="as-editorial-meta-block">
              <a href="#comentarios" class="as-editorial-meta-block__link">
                <div class="as-editorial-meta-block__title">
                  <span id="sidebar-comments-count">${totalComentariosInicial}</span> comentarios
                </div>
                <div class="as-editorial-meta-block__sub">
                  Únete a la conversación →
                </div>
              </a>
            </div>

            <div class="as-editorial-meta-block">
              <div class="as-editorial-meta-block__title" style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.2rem;">
                ${renderChipPais({
                  iso2: noticia.paisIso,
                  mostrarNombre: true,
                  href: `/paises.html#pais-datos-${noticia.paisIso}`
                })}
              </div>
              <div class="as-editorial-meta-block__sub">
                País al que pertenece (${escaparTexto(lugarIniciativa)})
              </div>
            </div>

            <div class="as-editorial-meta-block">
              <a href="/noticias.html?idea=${encodeURIComponent(noticia.ideaId)}" class="as-editorial-meta-block__link">
                <div class="as-editorial-meta-block__title">
                  ${escaparTexto(categoriaProyectoLabel)}
                </div>
                <div class="as-editorial-meta-block__sub">
                  Categoría · ${noticia.tipo === 'politica' ? 'Marco Normativo' : 'Proyecto que abarca'} (${escaparTexto(codigoIniciativa)})
                </div>
              </a>
            </div>

            <!-- Bloque del Libro / Expediente en la barra derecha sticky que sigue al lector -->
            <div class="as-editorial-meta-block" style="background:var(--color-blanco-hueso);padding:0.95rem 1rem;border-radius:12px;border:1px solid var(--color-borde);margin-top:0.35rem;">
              <div style="font-size:0.7rem;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:var(--color-cian-proyectos);margin-bottom:0.25rem;">
                📚 BIBLIOTECA DEL AGUA
              </div>
              <div class="as-editorial-meta-block__title" style="font-size:0.92rem;line-height:1.3;margin-bottom:0.3rem;">
                ${escaparTexto(libroRelacionado ? libroRelacionado.titulo : noticia.titulo)}
              </div>
              <div class="as-editorial-meta-block__sub" style="margin-bottom:0.75rem;">
                Libro / Expediente técnico completo
              </div>
              <div style="display:flex;flex-direction:column;gap:0.45rem;">
                <a
                  href="/biblioteca?libro=${encodeURIComponent(libroRelacionado ? libroRelacionado.slug : noticia.slug)}"
                  class="as-btn as-btn--primary as-btn--sm"
                  style="width:100%;justify-content:center;text-decoration:none;font-size:0.78rem;"
                >
                  📖 Abrir Libro en Biblioteca →
                </a>
                ${
                  urlDescargaPdfSidebar
                    ? `
                <a
                  href="${escaparTexto(urlDescargaPdfSidebar)}"
                  download="${escaparTexto((libroRelacionado?.slug || noticia.slug || 'expediente') + '.pdf')}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="as-btn as-btn--secondary as-btn--sm"
                  style="width:100%;justify-content:center;text-decoration:none;font-size:0.76rem;"
                >
                  ⬇️ Descargar PDF
                </a>
                `
                    : ''
                }
              </div>
            </div>
          </aside>
        </div>
      </div>
    </article>

    <section class="as-news-carousel-section" aria-label="Carrusel de más noticias">
      <div class="as-container">
        <div class="as-news-carousel-header">
          <div>
            <span class="as-eyebrow" style="margin-bottom:0.25rem;">SEGUIR EXPLORANDO EN AGUA SEGURA</span>
            <h2>Más historias y soluciones hídricas</h2>
          </div>
          <div class="as-news-carousel-controls">
            <button type="button" class="as-carousel-nav-btn" id="carousel-prev-btn" aria-label="Anterior noticia">
              ←
            </button>
            <button type="button" class="as-carousel-nav-btn" id="carousel-next-btn" aria-label="Siguiente noticia">
              →
            </button>
          </div>
        </div>

        <div class="as-news-carousel-viewport" id="news-carousel-viewport">
          <div class="as-news-carousel-track">
            ${otrasNoticiasCarrusel.map((item) => renderCuadroCarruselNoticia(item)).join('')}
          </div>
        </div>
      </div>
    </section>
  `;

  // 1. Funcionalidad de "Escuchar" (AudioNoticia real cuando existe, o Web Speech API como fallback)
  const listenBtn = document.getElementById('btn-listen-article');
  const listenIcon = document.getElementById('listen-btn-icon');
  const listenText = document.getElementById('listen-btn-text');
  const listenStatus = document.getElementById('listen-status-badge');
  let reproduciendoAudio = false;
  let audioElement: HTMLAudioElement | null = audioRealUrl ? new Audio(audioRealUrl) : null;

  const restablecerBotonAudio = () => {
    reproduciendoAudio = false;
    listenBtn?.classList.remove('is-playing');
    listenBtn?.setAttribute('aria-pressed', 'false');
    if (listenIcon) listenIcon.textContent = '▷';
    if (listenText) listenText.textContent = `Escuchar (${minutosAudioLabel})`;
    if (listenStatus) listenStatus.hidden = true;
  };

  if (audioElement) {
    audioElement.addEventListener('ended', restablecerBotonAudio);
  }

  listenBtn?.addEventListener('click', () => {
    if (audioElement) {
      if (reproduciendoAudio) {
        audioElement.pause();
        audioElement.currentTime = 0;
        restablecerBotonAudio();
        return;
      }
      audioElement.play().catch(() => {
        audioElement = null;
      });
      reproduciendoAudio = true;
      listenBtn.classList.add('is-playing');
      listenBtn.setAttribute('aria-pressed', 'true');
      if (listenIcon) listenIcon.textContent = '❚❚';
      if (listenText) listenText.textContent = 'Detener audio';
      if (listenStatus) listenStatus.hidden = false;
      return;
    }

    if (!('speechSynthesis' in window)) return;

    if (reproduciendoAudio) {
      window.speechSynthesis.cancel();
      restablecerBotonAudio();
      return;
    }

    window.speechSynthesis.cancel();
    const cuerpoLimpio = noticia.cuerpo.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const textoNarracion = `${noticia.titulo}. ${noticia.bajada}. ${cuerpoLimpio}`;
    const utterance = new SpeechSynthesisUtterance(textoNarracion);
    utterance.lang = 'es-ES';
    utterance.rate = 1.0;
    utterance.onend = restablecerBotonAudio;

    window.speechSynthesis.speak(utterance);
    reproduciendoAudio = true;
    listenBtn.classList.add('is-playing');
    listenBtn.setAttribute('aria-pressed', 'true');
    if (listenIcon) listenIcon.textContent = '❚❚';
    if (listenText) listenText.textContent = 'Detener audio';
    if (listenStatus) listenStatus.hidden = false;
  });

  window.addEventListener('beforeunload', () => {
    if (audioElement) audioElement.pause();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  });

  // 2. Botón Compartir
  const shareBtn = document.getElementById('btn-share-article');
  const shareLabel = document.getElementById('share-btn-label');
  shareBtn?.addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: noticia.titulo,
          text: noticia.bajada,
          url: window.location.href
        });
        return;
      } catch {
        // Fallback a portapapeles
      }
    }
    navigator.clipboard?.writeText(window.location.href);
    if (shareLabel) {
      shareLabel.textContent = '¡Enlace copiado!';
      window.setTimeout(() => {
        shareLabel.textContent = 'Compartir';
      }, 2200);
    }
  });

  // 3. Botón Guardar
  const bookmarkBtn = document.getElementById('btn-bookmark-article');
  const bookmarkLabel = document.getElementById('bookmark-btn-label');
  bookmarkBtn?.addEventListener('click', () => {
    guardada = toggleNoticiaGuardada(noticia.slug);
    bookmarkBtn.classList.toggle('is-active', guardada);
    if (bookmarkLabel) {
      bookmarkLabel.textContent = guardada ? 'Guardado' : 'Guardar';
    }
  });

  // 4. Comentarios (POST /api/comentarios/ con token Firebase + respuestas + imágenes + likes)
  const commentForm = document.getElementById('article-comment-form') as HTMLFormElement | null;
  const commentsListEl = document.getElementById('article-comments-list');
  const totalBadgeEl = document.getElementById('comments-total-badge');
  const sidebarCountEl = document.getElementById('sidebar-comments-count');
  const replyBanner = document.getElementById('reply-banner');
  const replyAuthorName = document.getElementById('reply-author-name');
  const cancelReplyBtn = document.getElementById('cancel-reply-btn');
  let replyPadreId: number | null = null;

  cancelReplyBtn?.addEventListener('click', () => {
    replyPadreId = null;
    if (replyBanner) {
      replyBanner.hidden = true;
      replyBanner.style.display = 'none';
    }
  });

  commentsListEl?.addEventListener('click', async (e) => {
    const target = e.target as HTMLElement;
    const likeBtn = target.closest('[data-like-comment]') as HTMLElement | null;
    if (likeBtn) {
      const id = Number(likeBtn.getAttribute('data-like-comment'));
      if (!Number.isNaN(id)) {
        const res = await likeComentarioNoticia(id);
        if (res.ok && res.data) {
          const countEl = commentsListEl.querySelector(`[data-like-count="${id}"]`);
          if (countEl) countEl.textContent = String(res.data.likes);
        }
      }
      return;
    }

    const replyBtn = target.closest('[data-reply-comment]') as HTMLElement | null;
    if (replyBtn) {
      replyPadreId = Number(replyBtn.getAttribute('data-reply-comment'));
      const autor = replyBtn.getAttribute('data-reply-author') || 'usuario';
      if (replyBanner && replyAuthorName) {
        replyAuthorName.textContent = autor;
        replyBanner.hidden = false;
        replyBanner.style.display = 'flex';
      }
      document.getElementById('comment-text-input')?.focus();
    }
  });

  commentForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(commentForm);
    const texto = String(fd.get('texto') || '').trim();
    if (!texto) return;

    const autorNombre = String(fd.get('autorNombre') || 'Ciudadano Agua Segura').trim();
    const imgInput = document.getElementById('comment-image-input') as HTMLInputElement | null;
    const imagenFile = imgInput?.files?.[0] || null;

    if (detalleApi) {
      const postRes = await postComentarioNoticia({
        noticia: detalleApi.id,
        nombre_autor: autorNombre,
        avatar_url: usuarioActual?.fotoUrl,
        contenido: texto,
        padre: replyPadreId,
        imagen: imagenFile
      });
      if (postRes.ok) {
        const refreshed = await fetchComentariosNoticia(noticia.slug);
        if (refreshed) {
          comentariosDjango = refreshed;
          if (commentsListEl) {
            commentsListEl.innerHTML = comentariosDjango.map((c) => renderItemComentarioApi(c)).join('');
          }
          if (totalBadgeEl) totalBadgeEl.textContent = String(comentariosDjango.length);
          if (sidebarCountEl) sidebarCountEl.textContent = String(comentariosDjango.length);
        }
        replyPadreId = null;
        if (replyBanner) {
          replyBanner.hidden = true;
          replyBanner.style.display = 'none';
        }
        if (imgInput) imgInput.value = '';
        const textarea = document.getElementById('comment-text-input') as HTMLTextAreaElement | null;
        if (textarea) textarea.value = '';
        return;
      }
    }

    // Fallback local si Django está apagado
    agregarComentarioNoticia({
      noticiaSlug: noticia.slug,
      autorNombre,
      autorInstitucion: String(fd.get('autorInstitucion') || 'Comunidad Agua Segura'),
      paisIso: String(fd.get('paisIso') || noticia.paisIso),
      texto
    });

    comentariosLocal = obtenerComentariosNoticia(noticia.slug);
    if (commentsListEl) {
      commentsListEl.innerHTML = comentariosLocal.map((c) => renderItemComentarioLocal(c)).join('');
    }
    if (totalBadgeEl) totalBadgeEl.textContent = String(comentariosLocal.length);
    if (sidebarCountEl) sidebarCountEl.textContent = String(comentariosLocal.length);

    const textarea = document.getElementById('comment-text-input') as HTMLTextAreaElement | null;
    if (textarea) textarea.value = '';
  });

  // 5. Controles del Carrusel Inferior
  const viewport = document.getElementById('news-carousel-viewport');
  const prevBtn = document.getElementById('carousel-prev-btn');
  const nextBtn = document.getElementById('carousel-next-btn');

  prevBtn?.addEventListener('click', () => {
    viewport?.scrollBy({ left: -340, behavior: 'smooth' });
  });

  nextBtn?.addEventListener('click', () => {
    viewport?.scrollBy({ left: 340, behavior: 'smooth' });
  });
}
