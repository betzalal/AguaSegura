/**
 * ============================================================================
 * ARCHIVO: src/components/popup-mapa.ts
 * PROPOSITO: Genera el HTML del popup interactivo cuando se hace clic en un
 *            punto del mapa (Parte 1.4): imagen, categoría, código, título y
 *            botón "Leer la historia" que lleva a la noticia completa.
 * ============================================================================
 */

import { PuntoMapa } from '../core/tipos';
import { escaparTexto } from '../core/firebase';

export function renderPopupMapa(punto: PuntoMapa): string {
  const esPol = punto.capa === 'politicas';
  const badgeColor = esPol ? '#F2A93B' : '#3FB8D4';
  const badgeText = esPol ? '⚖️ Política' : '💧 Proyecto';
  const urlNoticia = `/noticia.html?slug=${encodeURIComponent(punto.noticiaSlug)}`;

  return `
    <div class="as-map-popup" style="width:260px;font-family:var(--font-ui);">
      <div style="position:relative;aspect-ratio:16/9;border-radius:8px;overflow:hidden;margin-bottom:0.65rem;background:#0B1F33;">
        <img
          src="${escaparTexto(punto.thumbUrl)}"
          alt="${escaparTexto(punto.titulo)}"
          style="width:100%;height:100%;object-fit:cover;"
        />
        <span style="position:absolute;top:8px;left:8px;background:${badgeColor};color:#0B1F33;font-weight:800;font-size:0.7rem;padding:2px 8px;border-radius:99px;text-transform:uppercase;">
          ${badgeText}
        </span>
      </div>
      <div style="font-size:0.74rem;color:#526370;margin-bottom:0.25rem;">
        <strong>${escaparTexto(punto.codigo)}</strong> · ${escaparTexto(punto.lugar)} (${escaparTexto(punto.paisIso)})
      </div>
      <h4 style="font-family:var(--font-titulos);font-size:1rem;color:#0B1F33;margin:0 0 0.45rem;line-height:1.25;">
        ${escaparTexto(punto.titulo)}
      </h4>
      <p style="font-size:0.8rem;color:#526370;margin:0 0 0.75rem;line-height:1.4;">
        ${escaparTexto(punto.resumen.slice(0, 110))}...
      </p>
      <a
        href="${urlNoticia}"
        class="as-btn as-btn--primary as-btn--sm"
        style="width:100%;color:#ffffff;text-decoration:none;"
      >
        Leer la historia →
      </a>
    </div>
  `;
}

