/**
 * ============================================================================
 * ARCHIVO: src/pages/noticias-plus.ts
 * PROPOSITO: Página dedicada "Noticias+" (/noticias-plus.html y /noticias+)
 *            que entra directo al menú de filtros, buscador y todas las
 *            noticias verificadas de la base de datos.
 *            Separado en su propio .html, .ts y .css para pasar limpio a Vue.js
 *            y al VPS.
 * ============================================================================
 */

import '../styles/compartido.css';
import './noticias-plus.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
import { renderTarjetaNoticia } from '../components/tarjeta-noticia';
import { obtenerNoticias, obtenerPaises, obtenerIdeas } from '../core/db';
import { escaparTexto } from '../core/firebase';

function inicializarNoticiasPlus(): void {
  montarHeader('noticias');
  montarFooter({ mostrarBandaSuscripcion: true });

  const mainEl = document.getElementById('app-main');
  if (!mainEl) return;

  const params = new URLSearchParams(window.location.search);
  let filtroPais = (params.get('pais') || '').toUpperCase();
  let filtroTipo = params.get('tipo') || '';
  let filtroIdea = params.get('idea') || '';
  let filtroAnio = params.get('anio') ? Number(params.get('anio')) : undefined;
  let filtroBusqueda = params.get('q') || '';

  const paises = obtenerPaises();
  const ideas = obtenerIdeas();
  const totalBase = obtenerNoticias().length;

  mainEl.innerHTML = `
    <section class="as-nplus-hero">
      <div class="as-container">
        <div class="as-nplus-top-bar">
          <div>
            <a href="/noticias.html" class="as-nplus-back-link">← Volver a la portada de Noticias</a>
            <div style="display:flex;align-items:center;gap:0.65rem;margin-top:0.45rem;">
              <span class="as-eyebrow" style="margin:0;">NOTICIAS+ · EXPLORADOR DE HISTORIAS VERIFICADAS</span>
              <span id="nplus-total-badge" class="as-badge as-badge--avance">${totalBase} historias</span>
            </div>
            <h1 class="as-nplus-title">Explorador y Buscador de Noticias</h1>
          </div>
        </div>

        <!-- Menú directo de filtros y buscador -->
        <div class="as-nplus-filter-box">
          <div class="as-nplus-filter-grid">
            <select id="nplus-filter-pais" class="as-select" aria-label="Filtrar por país">
              <option value="">🌎 País: Todos</option>
              ${paises
                .map(
                  (p) =>
                    `<option value="${p.iso2}" ${filtroPais === p.iso2 ? 'selected' : ''}>${escaparTexto(p.nombre)} (${p.iso2})</option>`
                )
                .join('')}
            </select>

            <select id="nplus-filter-tipo" class="as-select" aria-label="Filtrar por tipo">
              <option value="">🏷️ Tipo: Todos</option>
              <option value="proyecto" ${filtroTipo === 'proyecto' ? 'selected' : ''}>💧 Proyecto</option>
              <option value="politica" ${filtroTipo === 'politica' ? 'selected' : ''}>⚖️ Política</option>
              <option value="avance" ${filtroTipo === 'avance' ? 'selected' : ''}>✨ Avance</option>
              <option value="opinion" ${filtroTipo === 'opinion' ? 'selected' : ''}>💬 Opinión</option>
            </select>

            <select id="nplus-filter-idea" class="as-select" aria-label="Filtrar por idea">
              <option value="">💡 Idea: Todas</option>
              ${ideas
                .map(
                  (i) =>
                    `<option value="${i.id}" ${filtroIdea === i.id ? 'selected' : ''}>${escaparTexto(i.icono)} ${escaparTexto(i.nombre)}</option>`
                )
                .join('')}
            </select>

            <select id="nplus-filter-anio" class="as-select" aria-label="Filtrar por año">
              <option value="">📅 Año: Todos</option>
              <option value="2026" ${filtroAnio === 2026 ? 'selected' : ''}>2026</option>
              <option value="2025" ${filtroAnio === 2025 ? 'selected' : ''}>2025</option>
            </select>

            <input
              type="search"
              id="nplus-filter-search"
              class="as-input"
              placeholder="🔍 Buscar noticia específica por título, lugar, código..."
              value="${escaparTexto(filtroBusqueda)}"
            />
          </div>
        </div>
      </div>
    </section>

    <section class="as-nplus-results-section">
      <div class="as-container">
        <div id="nplus-results-container"></div>
      </div>
    </section>
  `;

  const resultsContainer = document.getElementById('nplus-results-container');
  const totalBadge = document.getElementById('nplus-total-badge');

  const pintarNoticiasPlus = () => {
    if (!resultsContainer) return;
    const resultados = obtenerNoticias({
      paisIso: filtroPais || undefined,
      tipo: filtroTipo || undefined,
      ideaId: filtroIdea || undefined,
      anio: filtroAnio,
      busqueda: filtroBusqueda || undefined
    });

    if (totalBadge) {
      totalBadge.textContent = `${resultados.length} historia${resultados.length === 1 ? '' : 's'} encontrada${resultados.length === 1 ? '' : 's'}`;
    }

    if (resultados.length === 0) {
      resultsContainer.innerHTML = `
        <div class="as-nplus-empty">
          <h3>No encontramos noticias con estos filtros.</h3>
          <p>Prueba limpiar la búsqueda o seleccionar otro país.</p>
          <button type="button" id="nplus-clear-btn" class="as-btn as-btn--primary as-btn--sm" style="margin-top:1rem;">
            Mostrar todas las noticias
          </button>
        </div>
      `;
      document.getElementById('nplus-clear-btn')?.addEventListener('click', () => {
        filtroPais = '';
        filtroTipo = '';
        filtroIdea = '';
        filtroAnio = undefined;
        filtroBusqueda = '';
        (document.getElementById('nplus-filter-pais') as HTMLSelectElement).value = '';
        (document.getElementById('nplus-filter-tipo') as HTMLSelectElement).value = '';
        (document.getElementById('nplus-filter-idea') as HTMLSelectElement).value = '';
        (document.getElementById('nplus-filter-anio') as HTMLSelectElement).value = '';
        (document.getElementById('nplus-filter-search') as HTMLInputElement).value = '';
        pintarNoticiasPlus();
      });
      return;
    }

    resultsContainer.innerHTML = `
      <div class="as-grid-3">
        ${resultados.map((n) => renderTarjetaNoticia(n, { mostrarBarraAdopcion: true })).join('')}
      </div>
    `;
  };

  pintarNoticiasPlus();

  document.getElementById('nplus-filter-pais')?.addEventListener('change', (e) => {
    filtroPais = (e.target as HTMLSelectElement).value;
    pintarNoticiasPlus();
  });
  document.getElementById('nplus-filter-tipo')?.addEventListener('change', (e) => {
    filtroTipo = (e.target as HTMLSelectElement).value;
    pintarNoticiasPlus();
  });
  document.getElementById('nplus-filter-idea')?.addEventListener('change', (e) => {
    filtroIdea = (e.target as HTMLSelectElement).value;
    pintarNoticiasPlus();
  });
  document.getElementById('nplus-filter-anio')?.addEventListener('change', (e) => {
    const val = (e.target as HTMLSelectElement).value;
    filtroAnio = val ? Number(val) : undefined;
    pintarNoticiasPlus();
  });
  document.getElementById('nplus-filter-search')?.addEventListener('input', (e) => {
    filtroBusqueda = (e.target as HTMLInputElement).value.trim();
    pintarNoticiasPlus();
  });
}

document.addEventListener('DOMContentLoaded', inicializarNoticiasPlus);
