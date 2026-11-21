/**
 * ============================================================================
 * ARCHIVO: src/public/js/ranking-ui.js
 * PROPOSITO: Interfaz del Comparador Regional (-5 a +5) estilo Ground News
 *            (ranking.html).
 *            - Se alimenta 100% de los Proyectos y Politicas de la base de datos
 *              a traves de GET /api/v1/ranking.
 *            - Permite alternar entre "Proyectos + Politicas", "Solo Proyectos"
 *              y "Solo Politicas", ademas de filtrar por Idea Tematica.
 *            - Listo para incrustarse solo en la App Web (Vue iframe) o App
 *              Celular (Flutter WebView) con ?embed=1 (y ?solo_tabla=1 si se
 *              desea ocultar el selector superior).
 * ============================================================================
 */

(function initRankingUi(global) {
  const Bridge = global.AguaSeguraBridge;
  const Api = global.AguaSeguraApi;
  const MapCfg = global.AguaSeguraMapConfig;

  const state = {
    idea: 'general',
    capa: 'todas',
    selectedCountryIso: null,
    ideas: [],
    rankingData: null,
    lang: 'es',
    embed: false,
    soloTabla: false
  };

  async function bootstrap() {
    const params = Bridge.getUrlParams();
    const rawParams = new URLSearchParams(global.location.search);

    state.idea = params.idea || 'general';
    state.capa = params.capa || 'todas';
    state.selectedCountryIso = params.pais || null;
    state.lang = params.lang || 'es';
    state.embed = Bridge.applyEmbedMode();
    state.soloTabla =
      rawParams.get('solo_tabla') === '1' || rawParams.get('compacto') === '1';

    if (state.soloTabla && global.document?.body) {
      global.document.body.classList.add('is-compact-ranking');
    }

    try {
      const [, mapConfig, ideasRes] = await Promise.all([
        Api.loadLocale(state.lang),
        Api.getMapConfig(),
        Api.getIdeas()
      ]);

      Bridge.setFlutterChannelName(mapConfig.flutterChannelName);
      state.ideas = ideasRes.items || [];

      renderCapaSwitch();
      renderIdeaSelector();
      bindEvents();
      registerBridgeCommands();
      await loadAndRenderRanking();
    } catch (err) {
      Bridge.notificarError('ERROR_RANKING', err.message);
    }
  }

  function renderCapaSwitch() {
    document.querySelectorAll('#ranking-capa-tabs [data-capa]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-capa') === state.capa);
    });
  }

  function renderIdeaSelector() {
    const container = document.getElementById('ranking-idea-pills');
    if (!container) return;

    const generalPill = `
      <button type="button" class="as-idea-pill ${state.idea === 'general' ? 'is-active' : ''}" data-idea="general">
        🌐 Todas las Ideas (Índice General)
      </button>
    `;

    const ideaPills = state.ideas
      .map((idea) => {
        const active = state.idea === idea.slug ? 'is-active' : '';
        return `
          <button type="button" class="as-idea-pill ${active}" data-idea="${idea.slug}">
            ${MapCfg.escapeHtml(idea.nombre)}
          </button>
        `;
      })
      .join('');

    container.innerHTML = generalPill + ideaPills;
  }

  async function loadAndRenderRanking() {
    const data = await Api.getRanking(state.idea, state.capa);
    state.rankingData = data;

    const ideaTitleEl = document.getElementById('ranking-active-idea-title');
    const ideaDescEl = document.getElementById('ranking-active-idea-desc');
    const countersEl = document.getElementById('ranking-db-counters');

    if (ideaTitleEl) {
      const suffix =
        data.filtro_capa && data.filtro_capa.slug !== 'todas'
          ? ` · (${data.filtro_capa.nombre})`
          : ' · (Proyectos + Políticas)';
      ideaTitleEl.textContent = `${data.idea?.nombre || ''}${suffix}`;
    }
    if (ideaDescEl) {
      ideaDescEl.textContent = data.idea?.descripcion || '';
    }
    if (countersEl && data.totales_base_datos) {
      countersEl.innerHTML = `
        <span class="as-db-pill is-pry">💧 <strong>${data.totales_base_datos.proyectos}</strong> Proyectos en BD</span>
        <span class="as-db-pill is-pol">⚖️ <strong>${data.totales_base_datos.politicas}</strong> Políticas en BD</span>
      `;
    }

    renderGroundNewsBar(data);
    renderScoreSlotsGrid(data.paises_evaluados || []);
    renderSinDatosRow(data.paises_sin_datos || []);

    const targetCountry =
      (state.selectedCountryIso &&
        [...(data.paises_evaluados || []), ...(data.paises_sin_datos || [])].find(
          (c) => c.iso === state.selectedCountryIso
        )) ||
      (data.paises_evaluados && data.paises_evaluados[0]);

    if (targetCountry) {
      selectCountryForDetail(targetCountry.iso, { emitBridge: false });
    }
  }

  /**
   * Renderiza la barra porcentual superior de 3 tramos estilo Ground News:
   * Izquierda (-5 a -3), Centro (-2 a +2), Derecha (+3 a +5).
   */
  function renderGroundNewsBar(data) {
    const barEl = document.getElementById('ground-news-summary-bar');
    if (!barEl) return;

    const counts = data.resumen_tramos || { izquierda: 0, centro: 0, derecha: 0 };
    const total = Math.max(1, counts.izquierda + counts.centro + counts.derecha);
    const pctLeft = Math.round((counts.izquierda / total) * 100);
    const pctCenter = Math.round((counts.centro / total) * 100);
    const pctRight = Math.max(0, 100 - pctLeft - pctCenter);

    barEl.innerHTML = `
      <div class="as-gn-bar-track">
        <div class="as-gn-segment is-left" style="flex:${Math.max(1, counts.izquierda)}">
          <span>Rezago (-5 a -3): <strong>${counts.izquierda} países</strong> (${pctLeft}%)</span>
        </div>
        <div class="as-gn-segment is-center" style="flex:${Math.max(1, counts.centro)}">
          <span>En transición (-2 a +2): <strong>${counts.centro} países</strong> (${pctCenter}%)</span>
        </div>
        <div class="as-gn-segment is-right" style="flex:${Math.max(1, counts.derecha)}">
          <span>Liderazgo (+3 a +5): <strong>${counts.derecha} países</strong> (${pctRight}%)</span>
        </div>
      </div>
    `;
  }

  /**
   * Renderiza los 11 casilleros de -5 a +5 con las banderas circulares de los paises
   * y su conteo rapido de Proyectos (P) y Politicas (Pol).
   */
  function renderScoreSlotsGrid(paisesEvaluados) {
    const scaleContainer = document.getElementById('ranking-scale-slots');
    if (!scaleContainer) return;

    const scores = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];

    scaleContainer.innerHTML = scores
      .map((score) => {
        const countriesInSlot = paisesEvaluados.filter((c) => c.puntaje === score);
        const tramoClass =
          score <= -3 ? 'slot-left' : score <= 2 ? 'slot-center' : 'slot-right';
        const scoreLabel = score > 0 ? `+${score}` : String(score);

        const flagsHtml = countriesInSlot
          .map(
            (c) => `
              <button
                type="button"
                class="as-flag-bubble ${state.selectedCountryIso === c.iso ? 'is-selected' : ''}"
                data-country-iso="${c.iso}"
                title="${MapCfg.escapeHtml(c.nombre)} (${scoreLabel}) · ${c.conteo_proyectos} proyectos, ${c.conteo_politicas} políticas"
              >
                <img src="${c.bandera_url}" alt="${MapCfg.escapeHtml(c.nombre)}" class="as-flag-img" />
                <span class="as-flag-iso">${c.iso}</span>
                <span class="as-flag-counts">${c.conteo_proyectos}P · ${c.conteo_politicas}L</span>
              </button>
            `
          )
          .join('');

        return `
          <div class="as-score-column ${tramoClass}" data-score="${score}">
            <div class="as-score-header">${scoreLabel}</div>
            <div class="as-score-flags">
              ${flagsHtml || '<span class="as-slot-empty">·</span>'}
            </div>
          </div>
        `;
      })
      .join('');
  }

  /**
   * Renderiza la fila gris separada para los paises con cobertura "sin_datos".
   */
  function renderSinDatosRow(paisesSinDatos) {
    const container = document.getElementById('ranking-sin-datos-list');
    if (!container) return;

    if (!paisesSinDatos || paisesSinDatos.length === 0) {
      container.innerHTML = '<span>Todos los países cuentan con relevamiento activo.</span>';
      return;
    }

    container.innerHTML = paisesSinDatos
      .map(
        (c) => `
          <button
            type="button"
            class="as-flag-bubble is-nodata ${state.selectedCountryIso === c.iso ? 'is-selected' : ''}"
            data-country-iso="${c.iso}"
            title="${MapCfg.escapeHtml(c.nombre)} (Sin datos)"
          >
            <img src="${c.bandera_url}" alt="${MapCfg.escapeHtml(c.nombre)}" class="as-flag-img" />
            <span class="as-flag-iso">${c.iso}</span>
            <span class="as-nodata-tag">Sin datos</span>
          </button>
        `
      )
      .join('');
  }

  function renderRecordCard(pt) {
    const isPol = pt.capa === 'politicas';
    const badgeColor = isPol ? '#2563eb' : '#0d9488';
    const badgeLabel = isPol ? 'POLÍTICA' : 'PROYECTO';

    return `
      <article class="as-evidence-card">
        <img src="${pt.thumb_url || '/public/mock/img-cosecha-1.svg'}" alt="" class="as-evidence-thumb" />
        <div class="as-evidence-info">
          <div class="as-evidence-meta">
            <span class="as-evidence-type-badge" style="background:${badgeColor}">${badgeLabel}</span>
            <span class="as-evidence-code">${MapCfg.escapeHtml(pt.codigo)}</span>
            <span>· ${MapCfg.escapeHtml(pt.ciudad)}</span>
            ${pt.resultados_verificados ? '<span class="as-verified-pill">✓ Verificado</span>' : ''}
          </div>
          <h4>${MapCfg.escapeHtml(pt.titulo)}</h4>
          <p>Promotor: <strong>${MapCfg.escapeHtml(pt.promotor)}</strong> · Alcance: <strong>${MapCfg.escapeHtml(pt.alcance)}</strong> · Estado: <strong>${MapCfg.escapeHtml(pt.estado)}</strong></p>
        </div>
        <button
          type="button"
          class="as-evidence-btn"
          data-action="abrir-historia"
          data-id="${MapCfg.escapeHtml(pt.id)}"
          data-slug="${MapCfg.escapeHtml(pt.noticia_slug)}"
        >
          Ver detalle →
        </button>
      </article>
    `;
  }

  /**
   * Muestra el desglose de Proyectos y Politicas de la base de datos que
   * sostienen el puntaje del pais seleccionado.
   */
  function selectCountryForDetail(iso, { emitBridge = true } = {}) {
    if (!state.rankingData) return;
    state.selectedCountryIso = iso;

    document.querySelectorAll('[data-country-iso]').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.getAttribute('data-country-iso') === iso);
    });

    const allCountries = [
      ...(state.rankingData.paises_evaluados || []),
      ...(state.rankingData.paises_sin_datos || [])
    ];
    const countryData = allCountries.find((c) => c.iso === iso);
    const panel = document.getElementById('ranking-evidence-panel');
    if (!panel || !countryData) return;

    if (emitBridge) {
      Bridge.paisElegido(countryData.iso, {
        puntaje: countryData.puntaje,
        idea_id: countryData.idea_id,
        conteo_proyectos: countryData.conteo_proyectos,
        conteo_politicas: countryData.conteo_politicas
      });
    }

    const scoreBadgeText =
      countryData.puntaje === null
        ? 'SIN DATOS'
        : countryData.puntaje > 0
          ? `+${countryData.puntaje}`
          : String(countryData.puntaje);

    const badgeClass =
      countryData.puntaje === null
        ? 'badge-nodata'
        : countryData.puntaje <= -3
          ? 'badge-left'
          : countryData.puntaje <= 2
            ? 'badge-center'
            : 'badge-right';

    const proyectos = countryData.proyectos_sustento || [];
    const politicas = countryData.politicas_sustento || [];

    panel.innerHTML = `
      <div class="as-evidence-header">
        <div class="as-evidence-country">
          <img src="${countryData.bandera_url}" alt="${MapCfg.escapeHtml(countryData.nombre)}" class="as-evidence-flag" />
          <div>
            <h3>${MapCfg.escapeHtml(countryData.nombre)} (${countryData.iso})</h3>
            <p>${MapCfg.escapeHtml(countryData.resumen_explicacion)}</p>
          </div>
        </div>
        <div class="as-evidence-score-box">
          <div class="as-country-breakdown-pills">
            <span class="as-db-pill is-pry">💧 ${countryData.conteo_proyectos} Proyectos</span>
            <span class="as-db-pill is-pol">⚖️ ${countryData.conteo_politicas} Políticas</span>
          </div>
          <span class="as-score-badge ${badgeClass}">${scoreBadgeText}</span>
          <a href="/map.html?pais=${countryData.iso}&idea=${state.idea === 'general' ? '' : state.idea}${state.embed ? '&embed=1' : ''}" class="as-link-map">
            🗺️ ${Api.t('ranking_ver_en_mapa', 'Explorar país en el mapa')}
          </a>
        </div>
      </div>

      <div class="as-evidence-columns">
        <div class="as-evidence-col">
          <h4 class="as-col-heading is-pry">💧 Proyectos Registrados (${proyectos.length})</h4>
          <div class="as-evidence-list">
            ${
              proyectos.map(renderRecordCard).join('') ||
              `<div class="as-empty-evidence">Sin proyectos publicados para este filtro en ${MapCfg.escapeHtml(countryData.nombre)}.</div>`
            }
          </div>
        </div>

        <div class="as-evidence-col">
          <h4 class="as-col-heading is-pol">⚖️ Políticas Públicas Registradas (${politicas.length})</h4>
          <div class="as-evidence-list">
            ${
              politicas.map(renderRecordCard).join('') ||
              `<div class="as-empty-evidence">Sin políticas publicadas para este filtro en ${MapCfg.escapeHtml(countryData.nombre)}.</div>`
            }
          </div>
        </div>
      </div>
    `;
  }

  function bindEvents() {
    const capaTabs = document.getElementById('ranking-capa-tabs');
    if (capaTabs) {
      capaTabs.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-capa]');
        if (!btn) return;
        state.capa = btn.getAttribute('data-capa') || 'todas';
        renderCapaSwitch();
        loadAndRenderRanking();
      });
    }

    const pillsContainer = document.getElementById('ranking-idea-pills');
    if (pillsContainer) {
      pillsContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-idea]');
        if (!btn) return;
        state.idea = btn.getAttribute('data-idea');
        pillsContainer
          .querySelectorAll('.as-idea-pill')
          .forEach((el) => el.classList.toggle('is-active', el === btn));
        loadAndRenderRanking();
      });
    }

    document.addEventListener('click', (e) => {
      const flagBtn = e.target.closest('[data-country-iso]');
      if (flagBtn) {
        selectCountryForDetail(flagBtn.getAttribute('data-country-iso'), {
          emitBridge: true
        });
      }

      const storyBtn = e.target.closest('[data-action="abrir-historia"]');
      if (storyBtn) {
        const id = storyBtn.getAttribute('data-id');
        const slug = storyBtn.getAttribute('data-slug');
        Bridge.abrirHistoria(id, slug);
        if (!state.embed) {
          global.location.href = `/map.html?pais=${encodeURIComponent(state.selectedCountryIso || '')}`;
        }
      }
    });
  }

  function registerBridgeCommands() {
    Bridge.onCommand('set_idea', ({ slug }) => {
      state.idea = slug || 'general';
      renderIdeaSelector();
      loadAndRenderRanking();
    });

    Bridge.onCommand('set_capa', ({ slug }) => {
      state.capa = slug || 'todas';
      renderCapaSwitch();
      loadAndRenderRanking();
    });

    Bridge.onCommand('set_pais', ({ iso }) => {
      if (iso) {
        selectCountryForDetail(iso.toUpperCase(), { emitBridge: false });
      }
    });
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
})(window);
