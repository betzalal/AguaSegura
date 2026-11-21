/**
 * ============================================================================
 * ARCHIVO: src/pages/biblioteca.ts
 * PROPOSITO: Página Biblioteca del Agua (Parte 1.7 del Documento Maestro):
 *            - Filtros: tipo (documento, ley/política, informe, estudio, hito
 *              histórico), país, tema (Métodos, Familia, Comunidad, Ciudad,
 *              Trabajo), año y buscador.
 *            - Vistas conmutables: Lista | Línea de tiempo.
 *            - Cada ficha muestra título, tipo, país, año, resumen, archivo o
 *              enlace y los proyectos o noticias relacionados.
 * ============================================================================
 */

import '../styles/compartido.css';
import './biblioteca.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
import { renderChipPais } from '../components/chip-pais';
import { obtenerBiblioteca, obtenerPaises } from '../core/db';
import { obtenerUsuarioActual } from '../core/auth';
import { puedeAccederAlPanel } from '../core/roles';
import { escaparTexto } from '../core/firebase';

function inicializarBiblioteca(): void {
  montarHeader('biblioteca');
  montarFooter({ mostrarBandaSuscripcion: true });

  const mainEl = document.getElementById('app-main');
  if (!mainEl) return;

  const params = new URLSearchParams(window.location.search);
  let filtroTipo = params.get('tipo') || '';
  let filtroPais = (params.get('pais') || '').toUpperCase();
  let filtroTema = params.get('tema') || '';
  let filtroAnio = params.get('anio') ? Number(params.get('anio')) : undefined;
  let filtroBusqueda = params.get('q') || '';
  let vistaActiva: 'lista' | 'timeline' =
    params.get('vista') === 'timeline' ? 'timeline' : 'lista';

  const paises = obtenerPaises();
  const usuario = obtenerUsuarioActual();

  mainEl.innerHTML = `
    <section class="as-section as-section--white" style="padding-bottom:2rem;">
      <div class="as-container">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:1.5rem;">
          <div>
            <span class="as-eyebrow">MEMORIA Y RECURSOS TÉCNICOS</span>
            <h1>Biblioteca del agua</h1>
            <p class="as-section-subtitle">
              La memoria de lo que se ha hecho: proyectos, leyes, informes y hechos históricos sobre el agua, todo en un solo lugar.
            </p>
          </div>
          <div style="display:flex;gap:0.5rem;">
            <button type="button" id="view-lista-btn" class="as-btn ${vistaActiva === 'lista' ? 'as-btn--primary' : 'as-btn--secondary'} as-btn--sm">
              📋 Vista Lista
            </button>
            <button type="button" id="view-timeline-btn" class="as-btn ${vistaActiva === 'timeline' ? 'as-btn--primary' : 'as-btn--secondary'} as-btn--sm">
              ⏳ Línea de tiempo
            </button>
            ${
              usuario && puedeAccederAlPanel(usuario)
                ? `<a href="/panel.html?tab=biblioteca" class="as-btn as-btn--secondary as-btn--sm">➕ Subir documento</a>`
                : ''
            }
          </div>
        </div>

        <!-- Filtros de la Biblioteca -->
        <div class="as-card" style="margin-top:2rem;padding:1.15rem;">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:0.75rem;">
            <select id="bib-filter-tipo" class="as-select" aria-label="Tipo de documento">
              <option value="">📄 Tipo: Todos</option>
              <option value="documento" ${filtroTipo === 'documento' ? 'selected' : ''}>Documento / Manual</option>
              <option value="ley" ${filtroTipo === 'ley' ? 'selected' : ''}>Ley / Política</option>
              <option value="informe" ${filtroTipo === 'informe' ? 'selected' : ''}>Informe técnico</option>
              <option value="estudio" ${filtroTipo === 'estudio' ? 'selected' : ''}>Estudio</option>
              <option value="hito" ${filtroTipo === 'hito' ? 'selected' : ''}>Hito histórico</option>
            </select>

            <select id="bib-filter-tema" class="as-select" aria-label="Tema o ámbito">
              <option value="">🎯 Tema: Todos</option>
              <option value="metodos" ${filtroTema === 'metodos' ? 'selected' : ''}>Métodos de purificación y ahorro</option>
              <option value="familia" ${filtroTema === 'familia' ? 'selected' : ''}>Para mi familia</option>
              <option value="comunidad" ${filtroTema === 'comunidad' ? 'selected' : ''}>Para mi comunidad</option>
              <option value="ciudad" ${filtroTema === 'ciudad' ? 'selected' : ''}>Para mi ciudad</option>
              <option value="trabajo" ${filtroTema === 'trabajo' ? 'selected' : ''}>Para mi lugar de trabajo</option>
            </select>

            <select id="bib-filter-pais" class="as-select" aria-label="País">
              <option value="">🌎 País: Todos</option>
              ${paises
                .map(
                  (p) =>
                    `<option value="${p.iso2}" ${filtroPais === p.iso2 ? 'selected' : ''}>${escaparTexto(p.nombre)}</option>`
                )
                .join('')}
            </select>

            <select id="bib-filter-anio" class="as-select" aria-label="Año">
              <option value="">📅 Año: Todos</option>
              <option value="2026" ${filtroAnio === 2026 ? 'selected' : ''}>2026</option>
              <option value="2025" ${filtroAnio === 2025 ? 'selected' : ''}>2025</option>
              <option value="2013" ${filtroAnio === 2013 ? 'selected' : ''}>2013</option>
              <option value="2000" ${filtroAnio === 2000 ? 'selected' : ''}>2000</option>
            </select>

            <input
              type="search"
              id="bib-filter-search"
              class="as-input"
              placeholder="🔍 Buscar en biblioteca..."
              value="${escaparTexto(filtroBusqueda)}"
            />
          </div>
        </div>
      </div>
    </section>

    <section class="as-section" style="padding-top:2rem;">
      <div class="as-container">
        <div id="biblioteca-results-container"></div>
      </div>
    </section>
  `;

  const resultsContainer = document.getElementById('biblioteca-results-container');

  const pintarResultados = () => {
    if (!resultsContainer) return;
    const docs = obtenerBiblioteca({
      tipo: filtroTipo || undefined,
      paisIso: filtroPais || undefined,
      tema: filtroTema || undefined,
      anio: filtroAnio,
      busqueda: filtroBusqueda || undefined
    });

    if (docs.length === 0) {
      resultsContainer.innerHTML = `
        <div class="as-card" style="text-align:center;padding:3rem;">
          <h3>Todavía no hay documentos con estos filtros.</h3>
          <button type="button" id="bib-reset-btn" class="as-btn as-btn--secondary as-btn--sm" style="margin-top:1rem;">
            Ver todos los documentos
          </button>
        </div>
      `;
      document.getElementById('bib-reset-btn')?.addEventListener('click', () => {
        filtroTipo = '';
        filtroPais = '';
        filtroTema = '';
        filtroAnio = undefined;
        filtroBusqueda = '';
        (document.getElementById('bib-filter-tipo') as HTMLSelectElement).value = '';
        (document.getElementById('bib-filter-tema') as HTMLSelectElement).value = '';
        (document.getElementById('bib-filter-pais') as HTMLSelectElement).value = '';
        (document.getElementById('bib-filter-anio') as HTMLSelectElement).value = '';
        (document.getElementById('bib-filter-search') as HTMLInputElement).value = '';
        pintarResultados();
      });
      return;
    }

    if (vistaActiva === 'timeline') {
      const ordenadosFecha = [...docs].sort(
        (a, b) => Date.parse(a.fechaExacta) - Date.parse(b.fechaExacta)
      );

      resultsContainer.innerHTML = `
        <div class="as-timeline">
          ${ordenadosFecha
            .map(
              (d) => `
            <div class="as-timeline__item">
              <span class="as-timeline__dot"></span>
              <article class="as-card">
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.65rem;margin-bottom:0.5rem;">
                  <span class="as-badge as-badge--politica">${d.anio} · ${escaparTexto(d.fechaExacta)}</span>
                  <span class="as-badge as-badge--avance">${escaparTexto(d.tipo.toUpperCase())}</span>
                  ${renderChipPais({ iso2: d.paisIso, mostrarNombre: true, href: `/mapa.html?pais=${d.paisIso}` })}
                </div>
                <h3>${escaparTexto(d.titulo)}</h3>
                <p style="margin:0.55rem 0;color:var(--color-texto-secundario);">${escaparTexto(d.resumen)}</p>
                <div style="font-size:0.82rem;color:var(--color-texto-secundario);">
                  Fuente: <strong>${escaparTexto(d.fuente)}</strong>
                </div>
              </article>
            </div>
          `
            )
            .join('')}
        </div>
      `;
      return;
    }

    // Vista Lista
    resultsContainer.innerHTML = `
      <div class="as-grid-2">
        ${docs
          .map(
            (d) => `
          <article class="as-card" style="display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.75rem;">
                <span class="as-badge ${d.tipo === 'ley' ? 'as-badge--politica' : d.tipo === 'hito' ? 'as-badge--avance' : 'as-badge--proyecto'}">
                  ${escaparTexto(d.tipo.toUpperCase())} · ${d.anio}
                </span>
                ${renderChipPais({ iso2: d.paisIso, mostrarNombre: true, href: `/mapa.html?pais=${d.paisIso}` })}
              </div>
              <h3 style="margin-bottom:0.55rem;">${escaparTexto(d.titulo)}</h3>
              <p style="color:var(--color-texto-secundario);font-size:0.93rem;margin-bottom:1rem;">
                ${escaparTexto(d.resumen)}
              </p>
              <div style="font-size:0.82rem;color:var(--color-texto-secundario);margin-bottom:0.85rem;">
                Fuente: <strong>${escaparTexto(d.fuente)}</strong> · Tema: <strong>${escaparTexto(d.tema)}</strong>
              </div>
            </div>

            <div style="border-top:1px solid var(--color-borde);padding-top:0.85rem;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.75rem;">
              <div>
                ${
                  d.relacionados.length > 0
                    ? d.relacionados
                        .map(
                          (rel) =>
                            `<a href="/noticia.html?slug=${encodeURIComponent(rel.slug)}" style="font-size:0.8rem;font-weight:600;">🔗 Relacionado: ${escaparTexto(rel.titulo.slice(0, 38))}...</a>`
                        )
                        .join('')
                    : '<span style="font-size:0.78rem;color:var(--color-texto-secundario);">Archivo documental regional</span>'
                }
              </div>
              ${
                d.archivoUrl
                  ? `<a href="${escaparTexto(d.archivoUrl)}" target="_blank" rel="noopener" class="as-btn as-btn--secondary as-btn--sm">📥 Ver documento</a>`
                  : ''
              }
            </div>
          </article>
        `
          )
          .join('')}
      </div>
    `;
  };

  pintarResultados();

  const btnLista = document.getElementById('view-lista-btn');
  const btnTimeline = document.getElementById('view-timeline-btn');

  btnLista?.addEventListener('click', () => {
    vistaActiva = 'lista';
    btnLista.className = 'as-btn as-btn--primary as-btn--sm';
    if (btnTimeline) btnTimeline.className = 'as-btn as-btn--secondary as-btn--sm';
    pintarResultados();
  });

  btnTimeline?.addEventListener('click', () => {
    vistaActiva = 'timeline';
    btnTimeline.className = 'as-btn as-btn--primary as-btn--sm';
    if (btnLista) btnLista.className = 'as-btn as-btn--secondary as-btn--sm';
    pintarResultados();
  });

  document.getElementById('bib-filter-tipo')?.addEventListener('change', (e) => {
    filtroTipo = (e.target as HTMLSelectElement).value;
    pintarResultados();
  });
  document.getElementById('bib-filter-tema')?.addEventListener('change', (e) => {
    filtroTema = (e.target as HTMLSelectElement).value;
    pintarResultados();
  });
  document.getElementById('bib-filter-pais')?.addEventListener('change', (e) => {
    filtroPais = (e.target as HTMLSelectElement).value;
    pintarResultados();
  });
  document.getElementById('bib-filter-anio')?.addEventListener('change', (e) => {
    const val = (e.target as HTMLSelectElement).value;
    filtroAnio = val ? Number(val) : undefined;
    pintarResultados();
  });
  document.getElementById('bib-filter-search')?.addEventListener('input', (e) => {
    filtroBusqueda = (e.target as HTMLInputElement).value.trim();
    pintarResultados();
  });
}

document.addEventListener('DOMContentLoaded', inicializarBiblioteca);

