/**
 * ============================================================================
 * ARCHIVO: src/pages/noticia.ts
 * PROPOSITO: Plantilla individual de lectura de una Noticia / Historia
 *            (/noticia.html?slug=...) con el diseño editorial limpio de la
 *            Imagen 2:
 *            - Columna central de lectura:
 *              * Título grande en serif.
 *              * Botón píldora "▷ Escuchar (X min)" (conectado a campo de audio
 *                de la BD para cuando se migre a Vue.js + síntesis de voz real
 *                en el navegador para probarlo de inmediato).
 *              * Introducción / bajada en párrafos.
 *              * Barra de acciones: Share (Compartir), Bookmark (Guardar),
 *                X min read (Tiempo de lectura).
 *              * Imagen principal amplia + Cuerpo completo de la noticia +
 *                Galería de imágenes y ficha de respaldo.
 *              * Sección inferior de Comentarios para que la comunidad pueda
 *                leer y dejar sus comentarios.
 *            - Columna lateral derecha de metadatos editoriales:
 *              * Quién lo escribió (Autor) + fecha y hora.
 *              * Qué institución es (Entidad / Organismo responsable).
 *              * Cuántos comentarios se dejaron ("X comentarios · Únete a la
 *                conversación").
 *              * Al país que pertenece (Bandera + Nombre del país).
 *              * La categoría / proyecto o idea hídrica que abarca.
 *            - Parte inferior completa:
 *              * Carrusel horizontal interactivo de cuadros con las demás
 *                noticias de la base de datos para seguir explorando.
 * ============================================================================
 */

import '../styles/compartido.css';
import './noticia.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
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
  obtenerPaises
} from '../core/db';
import { obtenerUsuarioActual } from '../core/auth';
import { escaparTexto, sanitizarHtml, sanitizarUrlSegura } from '../core/firebase';
import { ComentarioNoticia, Noticia } from '../core/tipos';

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

function renderItemComentario(com: ComentarioNoticia): string {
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

function inicializarDetalleNoticia(): void {
  montarHeader('noticias');
  montarFooter({ mostrarBandaSuscripcion: true });

  const mainEl = document.getElementById('app-main');
  if (!mainEl) return;

  const params = new URLSearchParams(window.location.search);
  const slug = params.get('slug') || '';
  const noticia = obtenerNoticiaPorSlug(slug);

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

  const institucionResponsable =
    pryRef?.entidadResponsable ||
    polRef?.organismo ||
    'Observatorio Regional Agua Segura';

  const codigoIniciativa = pryRef?.codigo || polRef?.codigo || noticia.codigo;
  const lugarIniciativa =
    pryRef?.ubicacion.lugar || polRef?.ubicacion.lugar || paisObj?.nombre || noticia.paisIso;

  const categoriaProyectoLabel = ideaObj
    ? `${ideaObj.icono} ${ideaObj.nombre}`
    : pryRef
      ? `Proyecto (${pryRef.categoria})`
      : polRef
        ? `Política (${polRef.normativa})`
        : 'Seguridad Hídrica';

  const minutosLectura = calcularMinutosLecturaDetalle(noticia);
  const minutosAudio = minutosLectura + 2;
  const descripcionExtra =
    pryRef?.descripcion ||
    polRef?.descripcion ||
    'Iniciativa documentada y verificada por el equipo editorial de Agua Segura con respaldo técnico y fuentes abiertas para su replicación en Sudamérica.';

  const galeriaImagenes =
    pryRef && pryRef.galeria && pryRef.galeria.length > 0
      ? pryRef.galeria
      : ['/mock/img-cuenca-1.svg', '/mock/img-riego-1.svg'];

  const fuentes = pryRef?.fuentes || polRef?.fuentes || [];
  let comentarios = obtenerComentariosNoticia(noticia.slug);
  let guardada = esNoticiaGuardada(noticia.slug);

  // Otras noticias de la base de datos para el carrusel inferior de cuadros
  const otrasNoticiasCarrusel = obtenerNoticias().filter((n) => n.id !== noticia.id);

  mainEl.innerHTML = `
    <article class="as-editorial-article">
      <div class="as-container">
        <!-- Migas de pan discretas -->
        <div class="as-editorial-breadcrumb">
          <a href="/noticias.html">← Volver a Noticias</a>
          <span>/</span>
          <span>${escaparTexto(codigoIniciativa)}</span>
        </div>

        <!-- LAYOUT DE 2 COLUMNAS ESTILO IMAGEN 2 (Centro lectura + Derecha metadatos) -->
        <div class="as-editorial-top-grid">
          <!-- COLUMNA PRINCIPAL DE LECTURA -->
          <div class="as-editorial-main-col">
            <h1 class="as-editorial-title">
              ${escaparTexto(noticia.titulo)}
            </h1>

            <!-- Botón "Listen / Escuchar (X min)" conectado al atributo data-audio-url de la BD -->
            <div class="as-editorial-listen-wrap">
              <button
                type="button"
                id="btn-listen-article"
                class="as-editorial-listen-btn"
                data-audio-src="/api/v1/audio/${escaparTexto(noticia.slug)}.mp3"
                aria-pressed="false"
              >
                <span class="as-editorial-listen-btn__icon" id="listen-btn-icon">▷</span>
                <span id="listen-btn-text">Escuchar (${minutosAudio} min)</span>
              </button>
              <span class="as-editorial-listen-status" id="listen-status-badge" hidden>
                🔊 Reproduciendo narración de la noticia...
              </span>
            </div>

            <!-- Descripción inicial / Lead de la noticia -->
            <div class="as-editorial-intro-paragraphs">
              <p>${escaparTexto(noticia.bajada)}</p>
              <p>${escaparTexto(descripcionExtra)}</p>
            </div>

            <!-- Barra de acciones: Share · Bookmark · Tiempo de lectura -->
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
            </div>

            <!-- Imagen principal debajo de la barra Share/Bookmark (como en la Imagen 2) -->
            <figure class="as-editorial-hero-figure">
              <img
                src="${escaparTexto(noticia.portada)}"
                alt="${escaparTexto(noticia.titulo)}"
                class="as-editorial-hero-img"
              />
              <figcaption class="as-editorial-hero-caption">
                📍 ${escaparTexto(lugarIniciativa)} (${escaparTexto(noticia.paisIso)}) · Código de registro: <strong>${escaparTexto(codigoIniciativa)}</strong> · Institución: ${escaparTexto(institucionResponsable)}
              </figcaption>
            </figure>

            <!-- Cuerpo completo de la noticia -->
            <div class="as-story-body as-editorial-story-body">
              ${sanitizarHtml(noticia.cuerpo)}
            </div>

            <!-- Imágenes adicionales y ficha técnica verificada -->
            <div class="as-editorial-extra-media">
              <h3 class="as-editorial-subtitle">Imágenes y documentación visual del registro</h3>
              <div class="as-editorial-gallery-grid">
                <figure class="as-editorial-gallery-item">
                  <img src="${escaparTexto(noticia.portada)}" alt="Vista principal ${escaparTexto(noticia.titulo)}" />
                  <figcaption>Registro principal · ${escaparTexto(lugarIniciativa)}</figcaption>
                </figure>
                <figure class="as-editorial-gallery-item">
                  <img src="${escaparTexto(galeriaImagenes[0] || '/mock/img-cuenca-1.svg')}" alt="Detalle territorial ${escaparTexto(codigoIniciativa)}" />
                  <figcaption>Esquema técnico y monitoreo en ${escaparTexto(paisObj?.nombre || noticia.paisIso)}</figcaption>
                </figure>
              </div>
            </div>

            <!-- Resumen técnico y fuentes oficiales -->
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
                <h3>Comentarios de la comunidad (<span id="comments-total-badge">${comentarios.length}</span>)</h3>
                <p>Comparte datos técnicos, experiencias similares en tu municipio o preguntas sobre esta iniciativa.</p>
              </div>

              <form id="article-comment-form" class="as-editorial-comment-form">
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

                <div style="display:flex;justify-content:flex-end;">
                  <button type="submit" class="as-btn as-btn--primary as-btn--sm">
                    💬 Publicar comentario
                  </button>
                </div>
              </form>

              <div class="as-editorial-comments-list" id="article-comments-list">
                ${comentarios.map((c) => renderItemComentario(c)).join('')}
              </div>
            </section>
          </div>

          <!-- COLUMNA LATERAL DERECHA: METADATOS ESTILO IMAGEN 2 -->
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
                  <span id="sidebar-comments-count">${comentarios.length}</span> comentarios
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
          </aside>
        </div>
      </div>
    </article>

    <!-- PARTE INFERIOR: CARRUSEL DE CUADROS CON LAS OTRAS NOTICIAS -->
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

  // 1. Funcionalidad de "Escuchar (X min)" (preparado para audio de la BD y con Web Speech API en vivo)
  const listenBtn = document.getElementById('btn-listen-article');
  const listenIcon = document.getElementById('listen-btn-icon');
  const listenText = document.getElementById('listen-btn-text');
  const listenStatus = document.getElementById('listen-status-badge');
  let reproduciendoAudio = false;

  listenBtn?.addEventListener('click', () => {
    if (!('speechSynthesis' in window)) {
      alert('El reproductor de audio se conectará al archivo de voz de la base de datos al migrar a Vue.js.');
      return;
    }

    if (reproduciendoAudio) {
      window.speechSynthesis.cancel();
      reproduciendoAudio = false;
      listenBtn.classList.remove('is-playing');
      listenBtn.setAttribute('aria-pressed', 'false');
      if (listenIcon) listenIcon.textContent = '▷';
      if (listenText) listenText.textContent = `Escuchar (${minutosAudio} min)`;
      if (listenStatus) listenStatus.hidden = true;
      return;
    }

    window.speechSynthesis.cancel();
    const cuerpoLimpio = noticia.cuerpo.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const textoNarracion = `${noticia.titulo}. ${noticia.bajada}. ${descripcionExtra}. ${cuerpoLimpio}`;
    const utterance = new SpeechSynthesisUtterance(textoNarracion);
    utterance.lang = 'es-ES';
    utterance.rate = 1.0;

    utterance.onend = () => {
      reproduciendoAudio = false;
      listenBtn.classList.remove('is-playing');
      listenBtn.setAttribute('aria-pressed', 'false');
      if (listenIcon) listenIcon.textContent = '▷';
      if (listenText) listenText.textContent = `Escuchar (${minutosAudio} min)`;
      if (listenStatus) listenStatus.hidden = true;
    };

    window.speechSynthesis.speak(utterance);
    reproduciendoAudio = true;
    listenBtn.classList.add('is-playing');
    listenBtn.setAttribute('aria-pressed', 'true');
    if (listenIcon) listenIcon.textContent = '❚❚';
    if (listenText) listenText.textContent = 'Detener audio';
    if (listenStatus) listenStatus.hidden = false;
  });

  window.addEventListener('beforeunload', () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  });

  // 2. Botón Compartir (Share)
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

  // 3. Botón Guardar (Bookmark)
  const bookmarkBtn = document.getElementById('btn-bookmark-article');
  const bookmarkLabel = document.getElementById('bookmark-btn-label');
  bookmarkBtn?.addEventListener('click', () => {
    guardada = toggleNoticiaGuardada(noticia.slug);
    bookmarkBtn.classList.toggle('is-active', guardada);
    if (bookmarkLabel) {
      bookmarkLabel.textContent = guardada ? 'Guardado' : 'Guardar';
    }
  });

  // 4. Formulario de Comentarios
  const commentForm = document.getElementById('article-comment-form') as HTMLFormElement | null;
  const commentsListEl = document.getElementById('article-comments-list');
  const totalBadgeEl = document.getElementById('comments-total-badge');
  const sidebarCountEl = document.getElementById('sidebar-comments-count');

  commentForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(commentForm);
    const texto = String(fd.get('texto') || '').trim();
    if (!texto) return;

    agregarComentarioNoticia({
      noticiaSlug: noticia.slug,
      autorNombre: String(fd.get('autorNombre') || 'Ciudadano Agua Segura'),
      autorInstitucion: String(fd.get('autorInstitucion') || 'Comunidad Agua Segura'),
      paisIso: String(fd.get('paisIso') || noticia.paisIso),
      texto
    });

    comentarios = obtenerComentariosNoticia(noticia.slug);
    if (commentsListEl) {
      commentsListEl.innerHTML = comentarios.map((c) => renderItemComentario(c)).join('');
    }
    if (totalBadgeEl) totalBadgeEl.textContent = String(comentarios.length);
    if (sidebarCountEl) sidebarCountEl.textContent = String(comentarios.length);

    const textarea = document.getElementById('comment-text-input') as HTMLTextAreaElement | null;
    if (textarea) textarea.value = '';
  });

  // 5. Controles del Carrusel Inferior de Cuadros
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

document.addEventListener('DOMContentLoaded', inicializarDetalleNoticia);
