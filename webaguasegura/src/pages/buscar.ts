/**
 * ============================================================================
 * ARCHIVO: src/pages/buscar.ts
 * PROPOSITO: Buscador analítico con 3 componentes estadísticos superiores y
 *            2 columnas verticales elegantes para Proyectos y Políticas.
 * ============================================================================
 */

import '../styles/compartido.css';
import './buscar.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
import { renderChipPais } from '../components/chip-pais';
import { renderPanelAnaliticasIniciativas } from '../components/panel-analiticas-iniciativas';
import { obtenerNoticias } from '../core/db';
import { escaparTexto } from '../core/firebase';
import { Noticia } from '../core/tipos';

function renderItemElegante(not: Noticia): string {
  const esPolitica = not.tipo === 'politica';
  const tipoLabel = esPolitica ? '⚖️ Política' : '💧 Proyecto';
  const badgeClass = esPolitica ? 'as-badge--politica' : 'as-badge--proyecto';
  const tipoAbrev = esPolitica ? 'POL' : 'PRY';
  const urlHistoria = `/noticia.html?slug=${encodeURIComponent(not.slug)}`;

  const fechaLegible = new Date(not.publicadoEn).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  return `
    <a href="${urlHistoria}" class="as-search-item-card">
      <div class="as-search-item-card__meta-row">
        <span class="as-search-item-card__country">
          ${renderChipPais({ iso2: not.paisIso, mostrarNombre: true })}
        </span>
        <span class="as-badge as-badge--sm ${badgeClass}">
          ${tipoLabel}
        </span>
        <span class="as-search-item-card__slug-hint" title="Clave de búsqueda: ${escaparTexto(not.paisIso)} - ${tipoAbrev} - ${escaparTexto(not.slug)}">
          ${escaparTexto(not.paisIso)} - ${tipoAbrev} - ${escaparTexto(not.slug)}
        </span>
      </div>

      <h3 class="as-search-item-card__title">
        ${escaparTexto(not.titulo)}
      </h3>

      <p class="as-search-item-card__summary">
        ${escaparTexto(not.bajada)}
      </p>

      <div class="as-search-item-card__footer">
        <span>📅 Publicado: ${fechaLegible}</span>
        <span class="as-search-item-card__link">Leer historia →</span>
      </div>
    </a>
  `;
}

function inicializarBuscador(): void {
  montarHeader('buscar');
  montarFooter({ mostrarBandaSuscripcion: true });

  const mainEl = document.getElementById('app-main');
  if (!mainEl) return;

  const urlParams = new URLSearchParams(window.location.search);
  let terminoBusqueda = urlParams.get('q') || '';

  mainEl.innerHTML = `
    <!-- CABECERA Y BUSCADOR PRINCIPAL -->
    <section class="as-search-hero">
      <div class="as-container">
        <span class="as-eyebrow">CENTRO DE BÚSQUEDA Y MONITOREO HÍDRICO</span>
        <h1>Buscador de Soluciones y Políticas</h1>
        <p class="as-section-subtitle">
          Encuentra cualquier proyecto o ley en Sudamérica mediante nuestra fórmula rápida o por palabras clave.
        </p>

        <!-- Barra de búsqueda principal -->
        <div class="as-search-bar-wrap">
          <input
            type="search"
            id="search-main-input"
            class="as-search-input-lg"
            placeholder="🔍 Escribe país, tipo o palabras clave (ej: BO POL cabeceras, o BR PRY cisternas)..."
            value="${escaparTexto(terminoBusqueda)}"
            aria-label="Buscar en la base de datos de Agua Segura"
          />
          <button type="button" id="btn-limpiar-busqueda" class="as-btn as-btn--secondary">
            Limpiar
          </button>
        </div>

        <!-- Banner Método de Búsqueda Rápida Guiada -->
        <div class="as-search-formula-banner">
          <div class="as-search-formula-banner__header">
            💡 FÓRMULA DE BÚSQUEDA RÁPIDA: <code>[PAÍS] - [TIPO: PRY / POL] - [SLUG RESUMEN]</code>
          </div>
          <p style="font-size:0.83rem;color:var(--color-gris-pizarra);margin:0;">
            Usa la combinación exacta de país, tipo y tema para filtrar al instante.
          </p>
          <div class="as-search-formula-examples">
            <span style="font-size:0.75rem;font-weight:700;color:var(--color-texto-secundario);align-self:center;">Probar ejemplos:</span>
            <button type="button" class="as-formula-chip" data-query="BO POL cabeceras">⚡ BO - POL - cabeceras</button>
            <button type="button" class="as-formula-chip" data-query="PE PRY qochas">⚡ PE - PRY - qochas</button>
            <button type="button" class="as-formula-chip" data-query="BR PRY cisternas">⚡ BR - PRY - cisternas</button>
            <button type="button" class="as-formula-chip" data-query="CO POL paramos">⚡ CO - POL - paramos</button>
            <button type="button" class="as-formula-chip" data-query="CL POL aguas-grises">⚡ CL - POL - aguas-grises</button>
            <button type="button" class="as-formula-chip" data-query="AR POL riego">⚡ AR - POL - riego</button>
          </div>
        </div>
      </div>
    </section>

    <div class="as-container">
      <!-- 3 COMPONENTES ANALÍTICOS (Widgets estilo Dashboard Sesh) -->
      ${renderPanelAnaliticasIniciativas()}

      <!-- SECCIÓN: 2 COLUMNAS VERTICALES ELEGANTES -->
      <section class="as-search-columns-layout" aria-label="Iniciativas hídricas clasificadas">
        <!-- Columna 1: Proyectos en Terreno -->
        <div class="as-search-column-panel">
          <div class="as-search-column-panel__header">
            <h2 class="as-search-column-panel__title">
              💧 Proyectos en Terreno
            </h2>
            <span class="as-badge as-badge--sm as-badge--proyecto" id="badge-count-proyectos">
              0 proyectos
            </span>
          </div>
          <p class="as-search-column-panel__desc">
            Sistemas de captación, siembra de agua, riego tecnificado e infraestructura comunitaria.
          </p>
          <div class="as-search-cards-list" id="columna-proyectos-list"></div>
        </div>

        <!-- Columna 2: Políticas y Leyes -->
        <div class="as-search-column-panel">
          <div class="as-search-column-panel__header">
            <h2 class="as-search-column-panel__title">
              ⚖️ Políticas y Marcos Normativos
            </h2>
            <span class="as-badge as-badge--sm as-badge--politica" id="badge-count-politicas">
              0 políticas
            </span>
          </div>
          <p class="as-search-column-panel__desc">
            Leyes nacionales, reglamentos departamentales y ordenanzas de seguridad hídrica.
          </p>
          <div class="as-search-cards-list" id="columna-politicas-list"></div>
        </div>
      </section>
    </div>
  `;

  const inputEl = document.getElementById('search-main-input') as HTMLInputElement | null;
  const btnLimpiar = document.getElementById('btn-limpiar-busqueda');
  const colProyectos = document.getElementById('columna-proyectos-list');
  const colPoliticas = document.getElementById('columna-politicas-list');
  const badgeProyectos = document.getElementById('badge-count-proyectos');
  const badgePoliticas = document.getElementById('badge-count-politicas');

  const ejecutarBusqueda = (q: string) => {
    terminoBusqueda = q;
    if (inputEl) inputEl.value = q;

    const resultados = obtenerNoticias({ busqueda: q, soloPublicadas: true });

    // Separamos en proyectos y políticas
    const listaProyectos = resultados.filter((n) => n.tipo === 'proyecto');
    const listaPoliticas = resultados.filter((n) => n.tipo === 'politica');

    // Actualizamos contadores
    if (badgeProyectos) {
      badgeProyectos.textContent = `${listaProyectos.length} proyecto${listaProyectos.length === 1 ? '' : 's'}`;
    }
    if (badgePoliticas) {
      badgePoliticas.textContent = `${listaPoliticas.length} política${listaPoliticas.length === 1 ? '' : 's'}`;
    }

    // Renderizamos Columna de Proyectos
    if (colProyectos) {
      if (listaProyectos.length === 0) {
        colProyectos.innerHTML = `
          <div class="as-search-empty-col">
            No encontramos proyectos con "${escaparTexto(q)}".
          </div>
        `;
      } else {
        colProyectos.innerHTML = listaProyectos.map((n) => renderItemElegante(n)).join('');
      }
    }

    // Renderizamos Columna de Políticas
    if (colPoliticas) {
      if (listaPoliticas.length === 0) {
        colPoliticas.innerHTML = `
          <div class="as-search-empty-col">
            No encontramos políticas con "${escaparTexto(q)}".
          </div>
        `;
      } else {
        colPoliticas.innerHTML = listaPoliticas.map((n) => renderItemElegante(n)).join('');
      }
    }
  };

  // Escuchar entrada en tiempo real
  inputEl?.addEventListener('input', (e) => {
    const val = (e.target as HTMLInputElement).value;
    ejecutarBusqueda(val);
  });

  // Botón Limpiar
  btnLimpiar?.addEventListener('click', () => {
    ejecutarBusqueda('');
    inputEl?.focus();
  });

  // Escuchar clics en los chips de ejemplos de fórmula
  document.querySelectorAll<HTMLButtonElement>('.as-formula-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = btn.getAttribute('data-query') || '';
      ejecutarBusqueda(q);
      const targetPanel = document.querySelector('.as-search-columns-layout');
      targetPanel?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // Ejecución inicial
  ejecutarBusqueda(terminoBusqueda);
}

document.addEventListener('DOMContentLoaded', inicializarBuscador);
