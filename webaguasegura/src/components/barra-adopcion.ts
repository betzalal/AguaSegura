/**
 * ============================================================================
 * ARCHIVO: src/components/barra-adopcion.ts
 * PROPOSITO: Componente de la Barra de Adopción ("Ground News del agua",
 *            Parte 1.3 y 2.4).
 *            - Niveles: 0 Sin acción (izq), 1 En análisis y 2 En piloto (centro),
 *              3 Implementado y 4 Referente (der).
 *            - Soporta modo mini (al pie de cada tarjeta de noticia) y modo
 *              completo con las 5 columnas de chips de países y fila Sin seguimiento.
 * ============================================================================
 */

import './barra-adopcion.css';
import { escaparTexto } from '../core/firebase';
import { obtenerAdopciones, obtenerIdeas, obtenerPaises } from '../core/db';
import { renderChipPais } from './chip-pais';
import { NivelAdopcion } from '../core/tipos';

export function renderMiniBarraAdopcion(ideaId: string): string {
  const ideas = obtenerIdeas();
  const idea = ideas.find((i) => i.id === ideaId) || ideas[0];
  if (!idea) return '';

  const { n0, n1, n2, n3, n4, total } = idea.espectro;
  const safeTotal = Math.max(1, total);
  const izqCount = n0;
  const centroCount = n1 + n2;
  const derCount = n3 + n4;

  const pctIzq = Math.round((izqCount / safeTotal) * 100);
  const pctCentro = Math.round((centroCount / safeTotal) * 100);
  const pctDer = Math.max(0, 100 - pctIzq - pctCentro);

  return `
    <div class="as-adoption-bar as-adoption-bar--mini" title="Adopción regional de ${escaparTexto(idea.nombre)}: ${pctIzq}% Sin acción · ${pctCentro}% En análisis/piloto · ${pctDer}% Implementado/Referente">
      <div class="as-adoption-bar__legend" style="margin-top:0; margin-bottom:0.25rem;">
        <span><strong>${escaparTexto(idea.icono)} ${escaparTexto(idea.nombre)}</strong></span>
        <span>${pctDer}% aplican · ${pctCentro}% prueban · ${pctIzq}% sin acción</span>
      </div>
      <div class="as-adoption-bar__track">
        <div class="as-adoption-bar__seg as-adoption-bar__seg--left" style="flex:${Math.max(1, izqCount)}"></div>
        <div class="as-adoption-bar__seg as-adoption-bar__seg--center" style="flex:${Math.max(1, centroCount)}"></div>
        <div class="as-adoption-bar__seg as-adoption-bar__seg--right" style="flex:${Math.max(1, derCount)}"></div>
      </div>
    </div>
  `;
}

export function renderPanelAdopcionCompleto(
  ideaIdActiva: string,
  opciones: { mostrarSelectorIdeas?: boolean; paisDestacadoIso?: string } = {}
): string {
  const { mostrarSelectorIdeas = true, paisDestacadoIso } = opciones;
  const ideas = obtenerIdeas();
  const idea = ideas.find((i) => i.id === ideaIdActiva) || ideas[0];
  const todosPaises = obtenerPaises();
  const adopcionesIdea = obtenerAdopciones(idea.id);

  const { n0, n1, n2, n3, n4, total } = idea.espectro;
  const safeTotal = Math.max(1, total);
  const izqCount = n0;
  const centroCount = n1 + n2;
  const derCount = n3 + n4;

  const pctIzq = Math.round((izqCount / safeTotal) * 100);
  const pctCentro = Math.round((centroCount / safeTotal) * 100);
  const pctDer = Math.max(0, 100 - pctIzq - pctCentro);

  const nivelesDef: { nivel: NivelAdopcion; titulo: string; subtitulo: string }[] = [
    { nivel: 0, titulo: 'Nivel 0 (-5 a -3)', subtitulo: 'Sin acción' },
    { nivel: 1, titulo: 'Nivel 1 (0)', subtitulo: 'En análisis' },
    { nivel: 2, titulo: 'Nivel 2 (+1 a +2)', subtitulo: 'En piloto' },
    { nivel: 3, titulo: 'Nivel 3 (+3 a +4)', subtitulo: 'Implementado' },
    { nivel: 4, titulo: 'Nivel 4 (+5)', subtitulo: 'Referente' }
  ];

  const columnasHtml = nivelesDef
    .map((def) => {
      const registros = adopcionesIdea.filter((a) => a.nivel === def.nivel);
      const chips = registros
        .map((r) =>
          renderChipPais({
            iso2: r.paisIso,
            activo: paisDestacadoIso?.toUpperCase() === r.paisIso.toUpperCase(),
            href: `/mapa.html?pais=${r.paisIso}&idea=${idea.id}`
          })
        )
        .join('');

      return `
        <div class="as-level-col as-level-col--${def.nivel}">
          <span class="as-level-col__num">${def.titulo}</span>
          <span class="as-level-col__label">${def.subtitulo}</span>
          <div class="as-level-col__chips">
            ${chips || '<span style="font-size:0.75rem;color:var(--color-texto-secundario);">—</span>'}
          </div>
        </div>
      `;
    })
    .join('');

  const isosConSeguimiento = new Set(adopcionesIdea.map((a) => a.paisIso.toUpperCase()));
  const paisesSinSeguimiento = todosPaises.filter(
    (p) => !isosConSeguimiento.has(p.iso2.toUpperCase()) || p.cobertura === 'sin_datos'
  );

  const selectorHtml = mostrarSelectorIdeas
    ? `
      <div class="as-idea-chips" role="tablist" aria-label="Selector de idea">
        ${ideas
          .map(
            (item) => `
          <button
            type="button"
            class="as-idea-chip ${item.id === idea.id ? 'is-active' : ''}"
            data-select-idea="${escaparTexto(item.id)}"
          >
            ${escaparTexto(item.icono)} ${escaparTexto(item.nombre)}
          </button>
        `
          )
          .join('')}
      </div>
    `
    : '';

  return `
    <div class="as-adoption-widget" data-active-idea="${escaparTexto(idea.id)}">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
        <span class="as-eyebrow" style="margin-bottom:0;">ADOPCIÓN REGIONAL</span>
        <span style="font-size:0.75rem;color:var(--color-texto-secundario);">Estilo Ground News</span>
      </div>
      ${selectorHtml}
      <h3 style="font-size:1.15rem;margin-bottom:0.65rem;">
        ${escaparTexto(idea.nombre)}: dónde está cada país
      </h3>

      <div class="as-adoption-bar">
        <div class="as-adoption-bar__track">
          <div class="as-adoption-bar__seg as-adoption-bar__seg--left" style="flex:${Math.max(1, izqCount)}">
            ${pctIzq}% Sin acción
          </div>
          <div class="as-adoption-bar__seg as-adoption-bar__seg--center" style="flex:${Math.max(1, centroCount)}">
            ${pctCentro}% En prueba
          </div>
          <div class="as-adoption-bar__seg as-adoption-bar__seg--right" style="flex:${Math.max(1, derCount)}">
            ${pctDer}% Aplican
          </div>
        </div>
      </div>

      <p style="font-size:0.8rem;color:var(--color-texto-secundario);margin-top:0.55rem;">
        Izquierda: países que todavía no la aplican ni la analizan. Centro: la están analizando o probando. Derecha: la aplican o ya la mejoraron.
      </p>

      <div class="as-levels-columns">
        ${columnasHtml}
      </div>

      <div style="margin-top:0.9rem;padding-top:0.75rem;border-top:1px solid var(--color-borde);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.5rem;">
        <span style="font-size:0.78rem;font-weight:700;color:var(--color-texto-secundario);">
          Sin seguimiento (${paisesSinSeguimiento.length}):
        </span>
        <div style="display:flex;flex-wrap:wrap;gap:0.35rem;">
          ${paisesSinSeguimiento
            .map((p) => renderChipPais({ iso2: p.iso2, href: `/mapa.html?pais=${p.iso2}` }))
            .join('')}
        </div>
      </div>

      <div style="margin-top:0.85rem;padding-top:0.75rem;border-top:1px dashed var(--color-borde);text-align:center;">
        <a href="/paises.html" style="font-size:0.84rem;font-weight:700;color:var(--color-verde-agua);text-decoration:none;">
          🌎 Ver diagnóstico completo en Países + Soluciones IA →
        </a>
      </div>
    </div>
  `;
}

