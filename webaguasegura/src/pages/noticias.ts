/**
 * ============================================================================
 * ARCHIVO: src/pages/noticias.ts
 * PROPOSITO: Página Editorial de Noticias (/noticias.html) con flujo progresivo:
 *            1. Sin separación entre el menú y las noticias.
 *            2. Sin líneas divisorias entre bloques (la separación se entiende
 *               únicamente por el espacio en blanco).
 *            3. El bloque inferior derecho bajo los indicadores de países lleva
 *               directo a Noticias+ (/noticias-plus.html) donde vive el buscador
 *               y explorador completo.
 *            4. Carga progresiva al hacer scroll siguiendo el ritmo editorial:
 *               - Etapa 0 (Inicio): Portada Bento (Grande a la izquierda +
 *                 Medianas a la derecha).
 *               - Etapa 1: 2 líneas de 3 noticias (6 noticias).
 *               - Etapa 2: Bloque tipo inicio pero AL REVÉS (Grande a la derecha
 *                 + Medianas a la izquierda).
 *               - Etapa 3: Otras 2 líneas de 3 noticias (6 noticias).
 *               - Etapa 4 (Fin del ciclo automático): Se repite la forma del
 *                 principio (Grande a la izquierda + Medianas a la derecha) con
 *                 noticias distintas, y antes del footer aparecen los 2 botones:
 *                 [Ver más noticias] y [¿O deseas buscar una noticia en específico? -> Noticias+].
 * ============================================================================
 */

import './noticias.css';

import { renderTarjetaNoticia } from '../components/tarjeta-noticia';
import {
  obtenerNoticias,
  obtenerPaises,
  obtenerProyectos,
  obtenerPoliticas,
  obtenerUsuarios,
  obtenerOrganizaciones
} from '../core/db';
import { Noticia, Pais } from '../core/tipos';
import { escaparTexto } from '../core/firebase';
import {
  fetchNoticias,
  fetchOrganizaciones,
  resolveMediaUrl,
  type NoticiaListDjango
} from '../core/api';

function mapearNoticiaApi(n: NoticiaListDjango): Noticia {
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

const ICON_COMMENT = `
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
  </svg>
`;

const ICON_CLOCK = `
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10"/>
    <polyline points="12 6 12 12 16 14"/>
  </svg>
`;

const ICON_ARROW_UP_RIGHT = `
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <line x1="7" y1="17" x2="17" y2="7"/>
    <polyline points="7 7 17 7 17 17"/>
  </svg>
`;

const ICON_ARROW_RIGHT = `
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <line x1="5" y1="12" x2="19" y2="12"/>
    <polyline points="12 5 19 12 12 19"/>
  </svg>
`;

function renderBanderaBlancaSvg(iso2: string): string {
  return `
    <span class="as-white-flag-badge" title="Bandera ${escaparTexto(iso2)} (Dato de BD)">
      <svg width="18" height="14" viewBox="0 0 20 15" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M3 1.5V13.5" stroke="#4A5A67" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M3.5 2.2H16.2C16.7 2.2 17 2.6 16.8 3.1L15.4 5.8L16.8 8.5C17 9 16.7 9.4 16.2 9.4H3.5V2.2Z" fill="#FFFFFF" stroke="#8FA3AD" stroke-width="1.2"/>
      </svg>
      <span class="as-white-flag-badge__iso">${escaparTexto(iso2)}</span>
    </span>
  `;
}

function formatearFechaEditorial(isoDate: string): string {
  const fecha = new Date(isoDate);
  if (Number.isNaN(fecha.getTime())) return '14 de marzo, 2026';
  return fecha.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

function calcularMinutosLectura(not: Noticia, fallback = 6): number {
  const texto = `${not.titulo} ${not.bajada} ${not.cuerpo.replace(/<[^>]+>/g, ' ')}`;
  const palabras = texto.trim().split(/\s+/).length;
  return Math.max(3, Math.min(12, Math.round(palabras / 38) || fallback));
}

function limpiarTextoDeHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<figure[\s\S]*?<\/figure>/gi, ' ')
    .replace(/<figcaption[\s\S]*?<\/figcaption>/gi, ' ')
    .replace(/<img[^>]*>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function resolverPortadaNoticia(not: Noticia): string {
  if (not.portada && not.portada.trim() && !not.portada.startsWith('/mock/')) {
    return not.portada;
  }
  // Si la portada es mock o vacía, buscar si hay una imagen real en el cuerpo HTML
  const matchImg = not.cuerpo ? not.cuerpo.match(/<img[^>]+src=["']([^"']+)["']/i) : null;
  if (matchImg && matchImg[1]) {
    return matchImg[1];
  }
  // Buscar en la política o proyecto asociado
  if (not.refTipo === 'politica') {
    const pol = obtenerPoliticas({ soloPublicados: false }).find((p) => p.id === not.refId);
    if (pol?.imagenPortada && !pol.imagenPortada.startsWith('/mock/')) return pol.imagenPortada;
    const matchPol = pol?.descripcion ? pol.descripcion.match(/<img[^>]+src=["']([^"']+)["']/i) : null;
    if (matchPol && matchPol[1]) return matchPol[1];
  } else if (not.refTipo === 'proyecto') {
    const pry = obtenerProyectos({ soloPublicados: false }).find((p) => p.id === not.refId);
    if (pry?.imagenPortada && !pry.imagenPortada.startsWith('/mock/')) return pry.imagenPortada;
    const matchPry = pry?.descripcion ? pry.descripcion.match(/<img[^>]+src=["']([^"']+)["']/i) : null;
    if (matchPry && matchPry[1]) return matchPry[1];
  }
  return not.portada || (not.tipo === 'politica' ? '/mock/img-politica-1.svg' : '/mock/img-cosecha-1.svg');
}

function obtenerDescripcionExtendida(not: Noticia): string {
  const pry =
    not.refTipo === 'proyecto'
      ? obtenerProyectos({ soloPublicados: false }).find((p) => p.id === not.refId)
      : undefined;
  const pol =
    not.refTipo === 'politica'
      ? obtenerPoliticas({ soloPublicados: false }).find((p) => p.id === not.refId)
      : undefined;

  const fuenteCruda = pry?.descripcion || pol?.descripcion || not.cuerpo || '';
  const textoLimpio = limpiarTextoDeHtml(fuenteCruda);
  const bajadaLimpia = (not.bajada || '').trim();

  if (!textoLimpio || textoLimpio === bajadaLimpia) {
    return 'En Agua Segura documentamos cada intervención con coordenadas verificadas, entidad responsable y fuentes técnicas abiertas para que municipios y comunidades vecinas puedan replicar la solución.';
  }

  let resultado = textoLimpio;
  if (bajadaLimpia.length > 20 && resultado.startsWith(bajadaLimpia)) {
    resultado = resultado.slice(bajadaLimpia.length).trim();
  }

  if (resultado.length > 220) {
    const corte = resultado.slice(0, 220);
    const ultimoEspacio = corte.lastIndexOf(' ');
    resultado = (ultimoEspacio > 140 ? corte.slice(0, ultimoEspacio) : corte) + '...';
  }

  return (
    resultado ||
    'En Agua Segura documentamos cada intervención con coordenadas verificadas, entidad responsable y fuentes técnicas abiertas.'
  );
}

function resaltarPalabraEnTitulo(titulo: string, claseMarca: string, indicePreferido = 2): string {
  const palabras = titulo.trim().split(/\s+/);
  if (palabras.length === 0) return escaparTexto(titulo);

  let idxElegido = Math.min(indicePreferido, palabras.length - 1);
  for (let i = Math.min(1, palabras.length - 1); i < palabras.length; i++) {
    const limpia = palabras[i].replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ]/g, '');
    if (limpia.length >= 6) {
      idxElegido = i;
      if (i >= indicePreferido) break;
    }
  }

  return palabras
    .map((pal, idx) => {
      if (idx === idxElegido) {
        return `<span class="${claseMarca}">${escaparTexto(pal)}</span>`;
      }
      return escaparTexto(pal);
    })
    .join(' ');
}

function obtenerNoticiaCiclica(lista: Noticia[], index: number): Noticia {
  return lista[index % lista.length];
}

/**
 * Renderiza el Bento Principal de Inicio (3 Objetos: Grande a la izquierda,
 * Columna Media al centro, Columna Derecha con Países y botón a Noticias+).
 */
function renderizarBentoPortada(
  noticias: Noticia[],
  paises: Pais[],
  totalArticulos: number,
  totalAutores: number
): string {
  const principal = obtenerNoticiaCiclica(noticias, 0);
  const secundaria = obtenerNoticiaCiclica(noticias, 1);
  const rapida = obtenerNoticiaCiclica(noticias, 2);
  const comentadaBlog = obtenerNoticiaCiclica(noticias, 3);

  const urlPrincipal = `/noticia.html?slug=${encodeURIComponent(principal.slug)}`;
  const urlSecundaria = `/noticia.html?slug=${encodeURIComponent(secundaria.slug)}`;
  const urlRapida = `/noticia.html?slug=${encodeURIComponent(rapida.slug)}`;
  const urlComentada = `/noticia.html?slug=${encodeURIComponent(comentadaBlog.slug)}`;

  const minPrincipal = calcularMinutosLectura(principal, 7);
  const minSecundaria = calcularMinutosLectura(secundaria, 4);
  const minRapida = calcularMinutosLectura(rapida, 5);

  const parrafoExtraPrincipal = obtenerDescripcionExtendida(principal);
  const parrafoExtraRapida = obtenerDescripcionExtendida(rapida);

  const paisesDestacados = ['BR', 'BO', 'PE', 'CL'].map((iso, idx) => {
    const p = paises.find((item) => item.iso2 === iso) || paises[idx] || paises[0];
    const totalIniciativas = p ? p.totales.proyectos + p.totales.politicas : 4;
    const configuraciones = [
      { numero: Math.max(18, totalIniciativas * 9), sub: `+${totalIniciativas} nuevos`, tendencia: 'up' as const, tono: 'normal' as const },
      { numero: Math.max(24, totalIniciativas * 6), sub: `+${totalIniciativas} activos`, tendencia: 'up' as const, tono: 'normal' as const },
      { numero: Math.max(14, totalIniciativas * 7), sub: '-2 en pausa', tendencia: 'down' as const, tono: 'alert' as const },
      { numero: Math.max(19, totalIniciativas * 8), sub: `+${totalIniciativas} vigentes`, tendencia: 'up' as const, tono: 'normal' as const }
    ];
    const cfg = configuraciones[idx % configuraciones.length];
    return {
      iso2: p.iso2,
      nombre: p.nombre,
      numero: cfg.numero,
      sub: cfg.sub,
      tendencia: cfg.tendencia,
      tono: cfg.tono
    };
  });

  const inicialRapida = rapida.autorNombre ? rapida.autorNombre.charAt(0).toUpperCase() : 'A';

  return `
    <div class="as-news-magazine-grid">
      <!-- a) OBJETO 1 (IZQUIERDA): NOTICIA PRINCIPAL GRANDE -->
      <article class="as-mag-main-card">
        <div>
          <div class="as-mag-meta-top">
            <span class="as-mag-author">${escaparTexto(principal.autorNombre)}</span>
            <time class="as-mag-date" datetime="${escaparTexto(principal.publicadoEn)}">
              ${formatearFechaEditorial(principal.publicadoEn)}
            </time>
          </div>

          <a href="${urlPrincipal}" class="as-mag-main-media" aria-label="${escaparTexto(principal.titulo)}">
            <img
              src="${escaparTexto(resolverPortadaNoticia(principal))}"
              alt="${escaparTexto(principal.titulo)}"
              class="as-mag-main-img"
            />
          </a>

          <h1 class="as-mag-main-title">
            <a href="${urlPrincipal}">
              ${resaltarPalabraEnTitulo(principal.titulo, 'as-mag-highlight-red', 1)}
            </a>
          </h1>

          <div class="as-mag-main-desc">
            <p>${escaparTexto(principal.bajada)}</p>
            <p>${escaparTexto(parrafoExtraPrincipal)}</p>
          </div>
        </div>

        <div class="as-mag-card-footer">
          <div class="as-mag-metrics">
            <a href="${urlPrincipal}#comentarios" class="as-mag-metric" title="Ver comentarios">
              ${ICON_COMMENT}
              <span>38</span>
            </a>
            <span class="as-mag-metric" title="Tiempo estimado de lectura">
              ${ICON_CLOCK}
              <span>${minPrincipal} min lectura</span>
            </span>
          </div>

          <a href="${urlPrincipal}" class="as-mag-read-more">
            <span>Seguir leyendo</span>
            <span class="as-mag-read-more__icon">${ICON_ARROW_RIGHT}</span>
          </a>
        </div>
      </article>

      <!-- b) OBJETO 2 (CENTRO): NOTICIA MEDIA + CORRIENTE + REDES + DEBATE 28 RESPUESTAS -->
      <div class="as-mag-middle-col">
        <article class="as-mag-mid-news-card">
          <div class="as-mag-meta-top">
            <span class="as-mag-author">${escaparTexto(secundaria.autorNombre)}</span>
            <time class="as-mag-date" datetime="${escaparTexto(secundaria.publicadoEn)}">
              ${formatearFechaEditorial(secundaria.publicadoEn)}
            </time>
          </div>

          <a href="${urlSecundaria}" class="as-mag-mid-media">
            <img
              src="${escaparTexto(resolverPortadaNoticia(secundaria))}"
              alt="${escaparTexto(secundaria.titulo)}"
              class="as-mag-mid-img"
            />
          </a>

          <h2 class="as-mag-mid-title">
            <a href="${urlSecundaria}">${escaparTexto(secundaria.titulo)}</a>
          </h2>

          <div class="as-mag-card-footer">
            <div class="as-mag-metrics">
              <a href="${urlSecundaria}#comentarios" class="as-mag-metric">
                ${ICON_COMMENT}
                <span>17</span>
              </a>
              <span class="as-mag-metric">
                ${ICON_CLOCK}
                <span>${minSecundaria} min lectura</span>
              </span>
            </div>

            <a href="${urlSecundaria}" class="as-mag-read-more as-mag-read-more--compact">
              <span>Seguir leyendo</span>
              <span class="as-mag-read-more__icon">${ICON_ARROW_RIGHT}</span>
            </a>
          </div>
        </article>

        <div class="as-mag-thoughts-box">
          <h3 class="as-mag-thoughts-box__title">Corriente de Soluciones</h3>
          <p class="as-mag-thoughts-box__desc">
            Explora las columnas técnicas, análisis comparativos y crónicas de nuestros corresponsales hídricos en Sudamérica.
          </p>
          <div class="as-mag-thoughts-box__stats">
            <a href="/noticias-plus.html" class="as-mag-thought-stat">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <rect x="4" y="4" width="16" height="16" rx="2"/>
                <line x1="8" y1="9" x2="16" y2="9"/>
                <line x1="8" y1="13" x2="16" y2="13"/>
                <line x1="8" y1="17" x2="12" y2="17"/>
              </svg>
              <span><strong>${totalArticulos}</strong> artículos</span>
            </a>
            <a href="/quienes-son-parte.html" class="as-mag-thought-stat">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
              <span><strong>${totalAutores}</strong> autores</span>
            </a>
          </div>
        </div>

        <div class="as-mag-socials-row" aria-label="Redes sociales de Agua Segura">
          <a href="https://t.me" target="_blank" rel="noopener" class="as-mag-social-tile as-mag-social-tile--tg" title="Canal de Telegram Agua Segura">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M21.9 4.4 2.9 11.7c-1.3.5-1.3 1.2-.2 1.6l4.9 1.5 11.3-7.1c.5-.3 1-.1.6.2l-9.2 8.3-.3 4.8c.5 0 .7-.2 1-.5l2.4-2.3 5 3.7c.9.5 1.6.2 1.8-.9L23.4 5.8c.3-1.3-.5-1.9-1.5-1.4z"/>
            </svg>
          </a>
          <a href="https://youtube.com" target="_blank" rel="noopener" class="as-mag-social-tile as-mag-social-tile--yt" title="YouTube Agua Segura">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/>
            </svg>
          </a>
          <a href="https://facebook.com" target="_blank" rel="noopener" class="as-mag-social-tile as-mag-social-tile--fb" title="Facebook Agua Segura">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2.04c-5.5 0-10 4.49-10 10.02 0 5 3.66 9.15 8.44 9.9v-7H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.23.19 2.23.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33v7a10 10 0 0 0 8.44-9.9c0-5.53-4.5-10.02-10-10.02z"/>
            </svg>
          </a>
          <a href="https://x.com" target="_blank" rel="noopener" class="as-mag-social-tile as-mag-social-tile--x" title="X / Twitter Agua Segura">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
          </a>
        </div>

        <a href="${urlComentada}#comentarios" class="as-mag-dark-discussion-card">
          <div class="as-mag-dark-discussion-card__top">
            <span class="as-mag-dark-stat">▶ 32:13</span>
            <span class="as-mag-dark-stat">👁 98,076</span>
            <span class="as-mag-dark-tag">DEBATE COMUNITARIO</span>
          </div>

          <div class="as-mag-dark-discussion-card__wave" aria-hidden="true"></div>

          <div class="as-mag-dark-discussion-card__bottom">
            <h3 class="as-mag-dark-discussion-card__title">
              ${escaparTexto(comentadaBlog.titulo)}
            </h3>
            <span class="as-mag-dark-replies" title="28 respuestas de la comunidad">
              ${ICON_COMMENT}
              <strong>28 respuestas</strong>
            </span>
          </div>
        </a>
      </div>

      <!-- c) OBJETO 3 (DERECHA): NOTICIA RÁPIDA SIN IMAGEN + PAÍSES 2x2 + BOTÓN A NOTICIAS+ -->
      <div class="as-mag-right-col">
        <article class="as-mag-quick-card">
          <div class="as-mag-quick-card__head">
            <div class="as-mag-quick-author">
              <span class="as-mag-quick-avatar">${escaparTexto(inicialRapida)}</span>
              <span class="as-mag-author">${escaparTexto(rapida.autorNombre)}</span>
            </div>
            <div class="as-mag-quick-icons">
              <span class="as-mag-flame-badge" title="Noticia rápida en tendencia">🔥</span>
              <a href="${urlRapida}" class="as-mag-circle-icon-link" title="Abrir noticia rápida">
                ${ICON_ARROW_UP_RIGHT}
              </a>
            </div>
          </div>

          <h2 class="as-mag-quick-title">
            <a href="${urlRapida}">
              ${resaltarPalabraEnTitulo(rapida.titulo, 'as-mag-highlight-peach', 2)}
            </a>
          </h2>

          <div class="as-mag-quick-data">
            <p>${escaparTexto(rapida.bajada)}</p>
            <p>${escaparTexto(parrafoExtraRapida.slice(0, 145))}...</p>
          </div>

          <div class="as-mag-card-footer">
            <div class="as-mag-metrics">
              <a href="${urlRapida}#comentarios" class="as-mag-metric">
                ${ICON_COMMENT}
                <span>32</span>
              </a>
              <span class="as-mag-metric">
                ${ICON_CLOCK}
                <span>${minRapida} min lectura</span>
              </span>
            </div>

            <a href="${urlRapida}" class="as-mag-read-more as-mag-read-more--compact">
              <span>Seguir leyendo</span>
              <span class="as-mag-read-more__icon">${ICON_ARROW_RIGHT}</span>
            </a>
          </div>
        </article>

        <div class="as-mag-countries-grid" aria-label="Indicadores por país desde la base de datos">
          ${paisesDestacados
            .map((item, idx) => {
              const esSubida = item.tendencia === 'up';
              const sparkPath =
                idx % 2 === 0
                  ? 'M2 16 C 10 8, 16 18, 24 11 C 32 5, 38 14, 46 6 C 52 3, 58 9, 64 4'
                  : 'M2 14 C 12 18, 18 7, 28 12 C 36 16, 44 6, 52 10 C 58 12, 61 6, 64 5';

              return `
                <a
                  href="/noticias-plus.html?pais=${encodeURIComponent(item.iso2)}"
                  class="as-mag-country-metric-card ${item.tono === 'alert' ? 'as-mag-country-metric-card--alert' : ''}"
                  title="Ver todas las noticias de ${escaparTexto(item.nombre)} en Noticias+"
                >
                  <div class="as-mag-country-metric-card__top">
                    <svg class="as-mag-sparkline" viewBox="0 0 66 22" fill="none" aria-hidden="true">
                      <path
                        d="${sparkPath}"
                        stroke="${esSubida ? '#1d2b36' : '#8f321e'}"
                        stroke-width="1.6"
                        stroke-linecap="round"
                      />
                    </svg>
                    <span
                      class="as-mag-trend-pill ${esSubida ? 'as-mag-trend-pill--up' : 'as-mag-trend-pill--down'}"
                      title="${esSubida ? 'Tendencia positiva (+)' : 'Variación negativa (-)'}"
                    >
                      <span class="as-mag-trend-pill__sign">${esSubida ? '+' : '−'}</span>
                      <span class="as-mag-trend-pill__arrow">${esSubida ? '↑' : '↓'}</span>
                    </span>
                  </div>

                  <div class="as-mag-country-metric-card__numbers">
                    <strong class="as-mag-country-metric-card__value">${item.numero}</strong>
                    <span class="as-mag-country-metric-card__sub">${escaparTexto(item.sub)}</span>
                  </div>

                  <div class="as-mag-country-metric-card__country">
                    ${renderBanderaBlancaSvg(item.iso2)}
                    <span class="as-mag-country-metric-card__name">${escaparTexto(item.nombre)}</span>
                  </div>
                </a>
              `;
            })
            .join('')}
        </div>

        <!-- c.3) ESTE BOTÓN AHORA ES EL ACCESO DIRECTO A NOTICIAS+ (EXPLORADOR Y BUSCADOR) -->
        <a href="/noticias-plus.html" class="as-mag-more-details-box" title="Ir al buscador y explorador Noticias+">
          <div>
            <h3 class="as-mag-more-details-box__title">Explorador de Historias · Noticias+</h3>
            <p class="as-mag-more-details-box__sub">
              Buscador avanzado, filtros por país, tipo, idea y todas las noticias
            </p>
          </div>
          <span class="as-mag-black-circle-btn" aria-hidden="true">
            ${ICON_ARROW_UP_RIGHT}
          </span>
        </a>
      </div>
    </div>
  `;
}

/**
 * Renderiza un bloque de 2 líneas de 3 noticias (6 tarjetas en total).
 */
function renderizarDosFilasDeTres(noticias: Noticia[], startIndex: number): string {
  const seleccion: Noticia[] = [];
  for (let i = 0; i < 6; i++) {
    seleccion.push(obtenerNoticiaCiclica(noticias, startIndex + i));
  }

  return `
    <div class="as-news-feed-stage as-news-feed-3x2">
      ${seleccion.map((n) => renderTarjetaNoticia(n)).join('')}
    </div>
  `;
}

/**
 * Renderiza un bloque con la MISMA FORMA del inicio (1 noticia grande +
 * 2 columnas de noticias medianas/rápidas), permitiendo elegir si la noticia
 * grande va a la DERECHA (al revés del inicio) o a la IZQUIERDA (como al inicio).
 */
function renderizarBloqueEditorialRepetido(
  noticias: Noticia[],
  startIndex: number,
  orientacion: 'invertido-derecha' | 'normal-izquierda'
): string {
  const nGrande = obtenerNoticiaCiclica(noticias, startIndex);
  const nMediana1 = obtenerNoticiaCiclica(noticias, startIndex + 1);
  const nMediana2 = obtenerNoticiaCiclica(noticias, startIndex + 2);
  const nRapida = obtenerNoticiaCiclica(noticias, startIndex + 3);
  const nDebate = obtenerNoticiaCiclica(noticias, startIndex + 4);

  const urlGrande = `/noticia.html?slug=${encodeURIComponent(nGrande.slug)}`;
  const urlMed1 = `/noticia.html?slug=${encodeURIComponent(nMediana1.slug)}`;
  const urlMed2 = `/noticia.html?slug=${encodeURIComponent(nMediana2.slug)}`;
  const urlRapida = `/noticia.html?slug=${encodeURIComponent(nRapida.slug)}`;
  const urlDebate = `/noticia.html?slug=${encodeURIComponent(nDebate.slug)}`;

  const descGrande = obtenerDescripcionExtendida(nGrande);
  const descRapida = obtenerDescripcionExtendida(nRapida);
  const inicialRapida = nRapida.autorNombre ? nRapida.autorNombre.charAt(0).toUpperCase() : 'A';

  const colGrandeHtml = `
    <article class="as-mag-main-card">
      <div>
        <div class="as-mag-meta-top">
          <span class="as-mag-author">${escaparTexto(nGrande.autorNombre)}</span>
          <time class="as-mag-date">${formatearFechaEditorial(nGrande.publicadoEn)}</time>
        </div>

        <a href="${urlGrande}" class="as-mag-main-media">
          <img src="${escaparTexto(resolverPortadaNoticia(nGrande))}" alt="${escaparTexto(nGrande.titulo)}" class="as-mag-main-img" loading="lazy" />
        </a>

        <h2 class="as-mag-main-title">
          <a href="${urlGrande}">
            ${resaltarPalabraEnTitulo(nGrande.titulo, 'as-mag-highlight-red', 1)}
          </a>
        </h2>

        <div class="as-mag-main-desc">
          <p>${escaparTexto(nGrande.bajada)}</p>
          <p>${escaparTexto(descGrande)}</p>
        </div>
      </div>

      <div class="as-mag-card-footer">
        <div class="as-mag-metrics">
          <a href="${urlGrande}#comentarios" class="as-mag-metric">
            ${ICON_COMMENT}
            <span>24</span>
          </a>
          <span class="as-mag-metric">
            ${ICON_CLOCK}
            <span>${calcularMinutosLectura(nGrande, 6)} min lectura</span>
          </span>
        </div>

        <a href="${urlGrande}" class="as-mag-read-more">
          <span>Seguir leyendo</span>
          <span class="as-mag-read-more__icon">${ICON_ARROW_RIGHT}</span>
        </a>
      </div>
    </article>
  `;

  const colMedianaA = `
    <div class="as-mag-middle-col">
      <article class="as-mag-mid-news-card">
        <div class="as-mag-meta-top">
          <span class="as-mag-author">${escaparTexto(nMediana1.autorNombre)}</span>
          <time class="as-mag-date">${formatearFechaEditorial(nMediana1.publicadoEn)}</time>
        </div>
        <a href="${urlMed1}" class="as-mag-mid-media">
          <img src="${escaparTexto(resolverPortadaNoticia(nMediana1))}" alt="${escaparTexto(nMediana1.titulo)}" class="as-mag-mid-img" loading="lazy" />
        </a>
        <h3 class="as-mag-mid-title">
          <a href="${urlMed1}">${escaparTexto(nMediana1.titulo)}</a>
        </h3>
        <div class="as-mag-card-footer">
          <div class="as-mag-metrics">
            <a href="${urlMed1}#comentarios" class="as-mag-metric">${ICON_COMMENT}<span>19</span></a>
            <span class="as-mag-metric">${ICON_CLOCK}<span>${calcularMinutosLectura(nMediana1, 4)} min</span></span>
          </div>
          <a href="${urlMed1}" class="as-mag-read-more as-mag-read-more--compact">
            <span>Seguir leyendo</span>
            <span class="as-mag-read-more__icon">${ICON_ARROW_RIGHT}</span>
          </a>
        </div>
      </article>

      <article class="as-mag-mid-news-card">
        <div class="as-mag-meta-top">
          <span class="as-mag-author">${escaparTexto(nMediana2.autorNombre)}</span>
          <time class="as-mag-date">${formatearFechaEditorial(nMediana2.publicadoEn)}</time>
        </div>
        <a href="${urlMed2}" class="as-mag-mid-media">
          <img src="${escaparTexto(resolverPortadaNoticia(nMediana2))}" alt="${escaparTexto(nMediana2.titulo)}" class="as-mag-mid-img" loading="lazy" />
        </a>
        <h3 class="as-mag-mid-title">
          <a href="${urlMed2}">${escaparTexto(nMediana2.titulo)}</a>
        </h3>
        <div class="as-mag-card-footer">
          <div class="as-mag-metrics">
            <a href="${urlMed2}#comentarios" class="as-mag-metric">${ICON_COMMENT}<span>15</span></a>
            <span class="as-mag-metric">${ICON_CLOCK}<span>${calcularMinutosLectura(nMediana2, 5)} min</span></span>
          </div>
          <a href="${urlMed2}" class="as-mag-read-more as-mag-read-more--compact">
            <span>Seguir leyendo</span>
            <span class="as-mag-read-more__icon">${ICON_ARROW_RIGHT}</span>
          </a>
        </div>
      </article>
    </div>
  `;

  const colMedianaB = `
    <div class="as-mag-right-col">
      <article class="as-mag-quick-card">
        <div class="as-mag-quick-card__head">
          <div class="as-mag-quick-author">
            <span class="as-mag-quick-avatar">${escaparTexto(inicialRapida)}</span>
            <span class="as-mag-author">${escaparTexto(nRapida.autorNombre)}</span>
          </div>
          <div class="as-mag-quick-icons">
            <span class="as-mag-flame-badge">🔥</span>
            <a href="${urlRapida}" class="as-mag-circle-icon-link">${ICON_ARROW_UP_RIGHT}</a>
          </div>
        </div>

        <h3 class="as-mag-quick-title">
          <a href="${urlRapida}">
            ${resaltarPalabraEnTitulo(nRapida.titulo, 'as-mag-highlight-peach', 2)}
          </a>
        </h3>

        <div class="as-mag-quick-data">
          <p>${escaparTexto(nRapida.bajada)}</p>
          <p>${escaparTexto(descRapida.slice(0, 140))}...</p>
        </div>

        <div class="as-mag-card-footer">
          <div class="as-mag-metrics">
            <a href="${urlRapida}#comentarios" class="as-mag-metric">${ICON_COMMENT}<span>21</span></a>
            <span class="as-mag-metric">${ICON_CLOCK}<span>${calcularMinutosLectura(nRapida, 5)} min</span></span>
          </div>
          <a href="${urlRapida}" class="as-mag-read-more as-mag-read-more--compact">
            <span>Seguir leyendo</span>
            <span class="as-mag-read-more__icon">${ICON_ARROW_RIGHT}</span>
          </a>
        </div>
      </article>

      <a href="${urlDebate}#comentarios" class="as-mag-dark-discussion-card">
        <div class="as-mag-dark-discussion-card__top">
          <span class="as-mag-dark-stat">▶ 24:10</span>
          <span class="as-mag-dark-stat">👁 64,310</span>
          <span class="as-mag-dark-tag">ANÁLISIS EN COMUNIDAD</span>
        </div>
        <div class="as-mag-dark-discussion-card__wave" aria-hidden="true"></div>
        <div class="as-mag-dark-discussion-card__bottom">
          <h3 class="as-mag-dark-discussion-card__title">${escaparTexto(nDebate.titulo)}</h3>
          <span class="as-mag-dark-replies">${ICON_COMMENT}<strong>28 respuestas</strong></span>
        </div>
      </a>

      <a href="/noticias-plus.html" class="as-mag-more-details-box">
        <div>
          <h3 class="as-mag-more-details-box__title">Ir a Noticias+</h3>
          <p class="as-mag-more-details-box__sub">Filtra y busca cualquier historia verificada</p>
        </div>
        <span class="as-mag-black-circle-btn">${ICON_ARROW_UP_RIGHT}</span>
      </a>
    </div>
  `;

  if (orientacion === 'invertido-derecha') {
    // Al revés del inicio: las 2 columnas medianas a la izquierda y la noticia grande a la derecha
    return `
      <div class="as-news-feed-stage as-news-magazine-grid as-news-magazine-grid--reversed">
        ${colMedianaA}
        ${colMedianaB}
        ${colGrandeHtml}
      </div>
    `;
  }

  // Como al principio: noticia grande a la izquierda y medianas a la derecha
  return `
    <div class="as-news-feed-stage as-news-magazine-grid">
      ${colGrandeHtml}
      ${colMedianaA}
      ${colMedianaB}
    </div>
  `;
}

export async function inicializarNoticias(mainEl: HTMLElement): Promise<void> {
  const paises = obtenerPaises();
  const [noticiasApi, orgsApi] = await Promise.all([
    fetchNoticias(),
    fetchOrganizaciones()
  ]);

  const noticiasLocales = obtenerNoticias().filter((n) => n.estadoPublicacion === 'publicado');
  let todasLasNoticias: Noticia[] = [];
  if (noticiasApi && noticiasApi.length > 0) {
    const apiMapeadas = noticiasApi.map(mapearNoticiaApi);
    const slugsApi = new Set(apiMapeadas.map((n) => n.slug));
    const localesNuevas = noticiasLocales.filter((n) => !slugsApi.has(n.slug));
    todasLasNoticias = [...localesNuevas, ...apiMapeadas];
  } else {
    todasLasNoticias = noticiasLocales;
  }
  const totalArticulosBD = todasLasNoticias.length;
  const totalAutoresBD =
    obtenerUsuarios().length +
    (orgsApi && orgsApi.length > 0
      ? orgsApi.length
      : obtenerOrganizaciones({ soloAprobadas: true }).length);

  mainEl.innerHTML = `
    <section class="as-news-magazine-section">
      <div class="as-container">
        <!-- ETAPA 0 (INICIO): Portada 3 Objetos (Grande a la izquierda, Medianas a la derecha) -->
        <div id="noticias-magazine-hero">
          ${renderizarBentoPortada(todasLasNoticias, paises, totalArticulosBD, totalAutoresBD)}
        </div>

        <!-- FLUJO PROGRESIVO QUE VA CARGANDO AL BAJAR -->
        <div id="noticias-progressive-stream" class="as-news-progressive-stream"></div>

        <!-- Centinela invisible de IntersectionObserver para cargar cada etapa al bajar -->
        <div id="noticias-scroll-sentinel" class="as-news-scroll-sentinel" aria-hidden="true"></div>

        <!-- BLOQUE DE ACCIÓN FINAL ANTES DEL FOOTER (aparece al llegar al bloque donde se repite el inicio) -->
        <div id="noticias-bottom-cta" class="as-news-bottom-cta" hidden>
          <button type="button" id="btn-ver-mas-noticias" class="as-btn as-btn--primary">
            📰 Ver más noticias
          </button>
          <a href="/noticias-plus.html" class="as-btn as-btn--secondary">
            🔍 ¿O deseas buscar una noticia en específico? Ir a Noticias+ →
          </a>
        </div>
      </div>
    </section>
  `;

  const streamEl = document.getElementById('noticias-progressive-stream');
  const sentinelEl = document.getElementById('noticias-scroll-sentinel');
  const bottomCtaEl = document.getElementById('noticias-bottom-cta');
  const btnVerMas = document.getElementById('btn-ver-mas-noticias');

  if (!streamEl || !sentinelEl || todasLasNoticias.length === 0) return;

  /**
   * Secuencia exacta pedida por el usuario al ir bajando:
   * - etapa 1: 2 bloques/líneas de 3 noticias (índices 4..9)
   * - etapa 2: Bloque como el inicio pero AL REVÉS (Grande a la derecha y medianas a su izquierda, índices 10..14)
   * - etapa 3: Otras 2 líneas de 3 noticias (índices 15..20)
   * - etapa 4: Se repite la forma del principio (Grande a la izquierda y medianas a la derecha, índices 21..25)
   *            y al llegar aquí se detiene la carga automática, se ve el footer y antes del footer aparecen
   *            los dos botones: "Ver más noticias" y "¿O deseas buscar una noticia en específico?".
   */
  let etapaActual = 0;
  let cursorNoticias = 4;

  const cargarSiguienteEtapa = () => {
    etapaActual++;

    if (etapaActual === 1) {
      streamEl.insertAdjacentHTML(
        'beforeend',
        renderizarDosFilasDeTres(todasLasNoticias, cursorNoticias)
      );
      cursorNoticias += 6;
    } else if (etapaActual === 2) {
      streamEl.insertAdjacentHTML(
        'beforeend',
        renderizarBloqueEditorialRepetido(todasLasNoticias, cursorNoticias, 'invertido-derecha')
      );
      cursorNoticias += 5;
    } else if (etapaActual === 3) {
      streamEl.insertAdjacentHTML(
        'beforeend',
        renderizarDosFilasDeTres(todasLasNoticias, cursorNoticias)
      );
      cursorNoticias += 6;
    } else if (etapaActual === 4) {
      streamEl.insertAdjacentHTML(
        'beforeend',
        renderizarBloqueEditorialRepetido(todasLasNoticias, cursorNoticias, 'normal-izquierda')
      );
      cursorNoticias += 5;

      // Hemos llegado al bloque donde se repite la forma del inicio:
      // mostramos los dos botones antes del footer y pausamos el observer automático
      if (bottomCtaEl) bottomCtaEl.hidden = false;
      sentinelEl.style.display = 'none';
      observer.disconnect();
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && etapaActual < 4) {
          cargarSiguienteEtapa();
        }
      });
    },
    { rootMargin: '260px 0px' }
  );

  observer.observe(sentinelEl);

  // Si el usuario hace clic en "Ver más noticias" antes del footer,
  // agrega nuevas filas de 3 noticias a demanda
  btnVerMas?.addEventListener('click', () => {
    streamEl.insertAdjacentHTML(
      'beforeend',
      renderizarDosFilasDeTres(todasLasNoticias, cursorNoticias)
    );
    cursorNoticias += 6;
  });
}
