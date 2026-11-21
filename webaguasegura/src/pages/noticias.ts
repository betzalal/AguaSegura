/**
 * ============================================================================
 * ARCHIVO: src/pages/noticias.ts
 * PROPOSITO: Página Noticias (Parte 1.6 del Documento Maestro):
 *            - Cabecera: "Noticias del agua" + subtítulo.
 *            - Filtros: País · Tipo (Proyecto, Política, Avance, Opinión) ·
 *              Idea · Año · Buscador.
 *            - Rejilla de tarjetas (la primera destacada y grande) + Paginación
 *              con "Cargar más".
 *            - Estado vacío con enlace a contar tu historia.
 * ============================================================================
 */

import '../styles/compartido.css';
import './noticias.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
import { renderTarjetaNoticia } from '../components/tarjeta-noticia';
import { renderChipPais } from '../components/chip-pais';
import { obtenerNoticias, obtenerPaises, obtenerIdeas } from '../core/db';
import { escaparTexto } from '../core/firebase';

function inicializarNoticias(): void {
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
  let limiteVisible = 7;

  const paises = obtenerPaises();
  const ideas = obtenerIdeas();

  mainEl.innerHTML = `
    <section class="as-section as-section--white" style="padding-bottom:2rem;">
      <div class="as-container">
        <span class="as-eyebrow">PERIODISMO DE SOLUCIONES Y EVIDENCIA</span>
        <h1>Noticias del agua</h1>
        <p class="as-section-subtitle">
          Cada proyecto y cada política tiene su historia. Aquí están todas.
        </p>

        <!-- Barra de filtros (Parte 1.6) -->
        <div class="as-card" style="margin-top:2rem;padding:1.15rem;">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:0.75rem;">
            <select id="news-filter-pais" class="as-select" aria-label="Filtrar por país">
              <option value="">🌎 País: Todos</option>
              ${paises
                .map(
                  (p) =>
                    `<option value="${p.iso2}" ${filtroPais === p.iso2 ? 'selected' : ''}>${escaparTexto(p.nombre)}</option>`
                )
                .join('')}
            </select>

            <select id="news-filter-tipo" class="as-select" aria-label="Filtrar por tipo">
              <option value="">🏷️ Tipo: Todos</option>
              <option value="proyecto" ${filtroTipo === 'proyecto' ? 'selected' : ''}>💧 Proyecto</option>
              <option value="politica" ${filtroTipo === 'politica' ? 'selected' : ''}>⚖️ Política</option>
              <option value="avance" ${filtroTipo === 'avance' ? 'selected' : ''}>✨ Avance</option>
              <option value="opinion" ${filtroTipo === 'opinion' ? 'selected' : ''}>💬 Opinión</option>
            </select>

            <select id="news-filter-idea" class="as-select" aria-label="Filtrar por idea">
              <option value="">💡 Idea: Todas</option>
              ${ideas
                .map(
                  (i) =>
                    `<option value="${i.id}" ${filtroIdea === i.id ? 'selected' : ''}>${escaparTexto(i.icono)} ${escaparTexto(i.nombre)}</option>`
                )
                .join('')}
            </select>

            <select id="news-filter-anio" class="as-select" aria-label="Filtrar por año">
              <option value="">📅 Año: Todos</option>
              <option value="2026" ${filtroAnio === 2026 ? 'selected' : ''}>2026</option>
              <option value="2025" ${filtroAnio === 2025 ? 'selected' : ''}>2025</option>
            </select>

            <input
              type="search"
              id="news-filter-search"
              class="as-input"
              placeholder="🔍 Buscar por título, lugar, palabra clave..."
              value="${escaparTexto(filtroBusqueda)}"
            />
          </div>
        </div>
      </div>
    </section>

    <section class="as-section" style="padding-top:2rem;">
      <div class="as-container">
        <div id="noticias-results-container"></div>
      </div>
    </section>
  `;

  const resultsContainer = document.getElementById('noticias-results-container');

  const renderizarListado = () => {
    if (!resultsContainer) return;
    const todas = obtenerNoticias({
      paisIso: filtroPais || undefined,
      tipo: filtroTipo || undefined,
      ideaId: filtroIdea || undefined,
      anio: filtroAnio,
      busqueda: filtroBusqueda || undefined
    });

    if (todas.length === 0) {
      resultsContainer.innerHTML = `
        <div class="as-card" style="text-align:center;padding:3.5rem 1.5rem;">
          <h3>Aún no hay historias con estos filtros. Prueba otros o cuéntanos la tuya.</h3>
          <div style="margin-top:1.25rem;display:flex;justify-content:center;gap:1rem;">
            <button type="button" id="news-clear-filters" class="as-btn as-btn--secondary as-btn--sm">Limpiar filtros</button>
            <a href="/nosotros.html#contar-historia" class="as-btn as-btn--primary as-btn--sm">Contar mi historia</a>
          </div>
        </div>
      `;
      document.getElementById('news-clear-filters')?.addEventListener('click', () => {
        filtroPais = '';
        filtroTipo = '';
        filtroIdea = '';
        filtroAnio = undefined;
        filtroBusqueda = '';
        (document.getElementById('news-filter-pais') as HTMLSelectElement).value = '';
        (document.getElementById('news-filter-tipo') as HTMLSelectElement).value = '';
        (document.getElementById('news-filter-idea') as HTMLSelectElement).value = '';
        (document.getElementById('news-filter-anio') as HTMLSelectElement).value = '';
        (document.getElementById('news-filter-search') as HTMLInputElement).value = '';
        renderizarListado();
      });
      return;
    }

    const visibles = todas.slice(0, limiteVisible);
    const primera = visibles[0];
    const resto = visibles.slice(1);

    const destacadaHtml = `
      <article class="as-card" style="padding:0;overflow:hidden;margin-bottom:2rem;display:grid;grid-template-columns:1.2fr 1fr;">
        <div style="background:var(--color-azul-profundo);min-height:290px;">
          <a href="/noticia.html?slug=${encodeURIComponent(primera.slug)}">
            <img src="${escaparTexto(primera.portada)}" alt="${escaparTexto(primera.titulo)}" style="width:100%;height:100%;object-fit:cover;" />
          </a>
        </div>
        <div style="padding:2rem;display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            <div style="display:flex;align-items:center;gap:0.6rem;margin-bottom:0.85rem;">
              <span class="as-badge ${primera.tipo === 'politica' ? 'as-badge--politica' : 'as-badge--proyecto'}">
                ${primera.tipo === 'politica' ? '⚖️ Política destacada' : '💧 Proyecto destacado'}
              </span>
              ${renderChipPais({ iso2: primera.paisIso, mostrarNombre: true, href: `/mapa.html?pais=${primera.paisIso}` })}
            </div>
            <h2 style="font-size:1.65rem;margin-bottom:0.75rem;">
              <a href="/noticia.html?slug=${encodeURIComponent(primera.slug)}" style="color:var(--color-azul-profundo);">
                ${escaparTexto(primera.titulo)}
              </a>
            </h2>
            <p style="color:var(--color-texto-secundario);margin-bottom:1.25rem;">
              ${escaparTexto(primera.bajada)}
            </p>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--color-borde);padding-top:1rem;">
            <time datetime="${escaparTexto(primera.publicadoEn)}" style="font-size:0.86rem;color:var(--color-texto-secundario);">
              ${new Date(primera.publicadoEn).toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' })}
            </time>
            <a href="/noticia.html?slug=${encodeURIComponent(primera.slug)}" class="as-btn as-btn--primary as-btn--sm">
              Leer la historia completa →
            </a>
          </div>
        </div>
      </article>
    `;

    const rejillaHtml =
      resto.length > 0
        ? `
        <div class="as-grid-3">
          ${resto.map((n) => renderTarjetaNoticia(n, { mostrarBarraAdopcion: true })).join('')}
        </div>
      `
        : '';

    const cargarMasHtml =
      todas.length > limiteVisible
        ? `
        <div style="text-align:center;margin-top:2.5rem;">
          <button type="button" id="news-load-more" class="as-btn as-btn--secondary">
            Cargar más historias (${todas.length - limiteVisible} restantes)
          </button>
        </div>
      `
        : '';

    resultsContainer.innerHTML = destacadaHtml + rejillaHtml + cargarMasHtml;

    document.getElementById('news-load-more')?.addEventListener('click', () => {
      limiteVisible += 6;
      renderizarListado();
    });
  };

  renderizarListado();

  document.getElementById('news-filter-pais')?.addEventListener('change', (e) => {
    filtroPais = (e.target as HTMLSelectElement).value;
    renderizarListado();
  });
  document.getElementById('news-filter-tipo')?.addEventListener('change', (e) => {
    filtroTipo = (e.target as HTMLSelectElement).value;
    renderizarListado();
  });
  document.getElementById('news-filter-idea')?.addEventListener('change', (e) => {
    filtroIdea = (e.target as HTMLSelectElement).value;
    renderizarListado();
  });
  document.getElementById('news-filter-anio')?.addEventListener('change', (e) => {
    const val = (e.target as HTMLSelectElement).value;
    filtroAnio = val ? Number(val) : undefined;
    renderizarListado();
  });
  document.getElementById('news-filter-search')?.addEventListener('input', (e) => {
    filtroBusqueda = (e.target as HTMLInputElement).value.trim();
    renderizarListado();
  });
}

document.addEventListener('DOMContentLoaded', inicializarNoticias);

