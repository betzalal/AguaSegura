/**
 * ============================================================================
 * ARCHIVO: src/components/tarjeta-noticia.ts
 * PROPOSITO: Tarjeta de historia/noticia reutilizable (Parte 1.1, 1.3 y 1.6).
 *            Incluye imagen 16:9, etiqueta (Proyecto/Política/Avance), país
 *            con bandera, título, bajada de 2 líneas, fecha, enlace "Leer la
 *            historia" y mini barra de adopción al pie.
 * ============================================================================
 */

import './tarjeta-noticia.css';
import { Noticia } from '../core/tipos';
import { escaparTexto } from '../core/firebase';
import { renderChipPais } from './chip-pais';

export function renderTarjetaNoticia(
  noticia: Noticia,
  opciones: { destacada?: boolean; mostrarBarraAdopcion?: boolean } = {}
): string {
  const { destacada = false } = opciones;

  const badgeClass =
    noticia.tipo === 'alerta'
      ? 'as-badge--alerta'
      : noticia.tipo === 'politica'
        ? 'as-badge--politica'
        : noticia.tipo === 'proyecto'
          ? 'as-badge--proyecto'
          : 'as-badge--avance';

  const badgeLabel =
    noticia.tipo === 'alerta'
      ? '🚨 Alerta'
      : noticia.tipo === 'politica'
        ? '⚖️ Política'
        : noticia.tipo === 'proyecto'
          ? '💧 Proyecto'
          : '✨ Avance';

  const fechaLegible = new Date(noticia.publicadoEn).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  const urlHistoria = `/noticia.html?slug=${encodeURIComponent(noticia.slug)}`;

  const portadaFinal =
    noticia.portada && noticia.portada.trim().length > 5 && !noticia.portada.startsWith('/mock/')
      ? noticia.portada
      : (noticia.cuerpo?.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1] ||
         noticia.portada ||
         (noticia.tipo === 'politica' ? '/mock/img-politica-1.svg' : '/mock/img-cosecha-1.svg'));

  return `
    <article class="as-news-card ${destacada ? 'as-news-card--featured' : ''}">
      <div class="as-news-card__media">
        <a href="${urlHistoria}">
          <img
            src="${escaparTexto(portadaFinal)}"
            alt="${escaparTexto(noticia.titulo)}"
            class="as-news-card__img"
            loading="lazy"
          />
        </a>
        <div class="as-news-card__top-tags">
          <span class="as-badge ${badgeClass}">${badgeLabel}</span>
          ${renderChipPais({ iso2: noticia.paisIso, mostrarNombre: true, href: `/mapa.html?pais=${noticia.paisIso}` })}
        </div>
      </div>

      <div class="as-news-card__body">
        <div class="as-news-card__meta">
          <time datetime="${escaparTexto(noticia.publicadoEn)}">${fechaLegible}</time>
        </div>

        <h3 class="as-news-card__title">
          <a href="${urlHistoria}">${escaparTexto(noticia.titulo)}</a>
        </h3>

        <p class="as-news-card__excerpt">
          ${escaparTexto(noticia.bajada)}
        </p>

        <div class="as-news-card__footer">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <a href="${urlHistoria}" class="as-news-card__link">
              Leer la historia <span>→</span>
            </a>
            <a href="/mapa.html?pais=${escaparTexto(noticia.paisIso)}&capa=${noticia.tipo === 'politica' ? 'politicas' : 'proyectos'}" style="font-size:0.78rem;color:var(--color-texto-secundario);">
              📍 Ver en mapa
            </a>
          </div>
        </div>
      </div>
    </article>
  `;
}

