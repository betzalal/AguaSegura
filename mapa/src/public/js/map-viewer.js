/**
 * ============================================================================
 * ARCHIVO: src/public/js/map-viewer.js
 * PROPOSITO: Controlador principal del Visor del Mapa Interactivo (map.html).
 *            - Soporta ?capa=&idea=&pais=&modo=lectura|ubicar|hero&embed=1&lang=es
 *            - Renderiza clusters circulares con numeros (Imagenes 1, 2 y 4)
 *            - Al hacer clic en un cluster acerca con animacion suave
 *            - Al hacer clic en un pin individual acomoda el mapa y despliega
 *              la tarjeta flotante con imagen, titulo, resumen y boton
 *              "Leer historia" (Imagenes 3 y 5)
 *            - Escucha ordenes entrantes por bridge.js (set_capa, set_pais,
 *              set_idea, set_modo)
 * ============================================================================
 */

(function initMapViewer(global) {
  const Bridge = global.AguaSeguraBridge;
  const Api = global.AguaSeguraApi;
  const MapCfg = global.AguaSeguraMapConfig;
  const L = global.L;

  const state = {
    capa: '',
    idea: '',
    pais: '',
    texto: '',
    modo: 'lectura',
    embed: false,
    lang: 'es',
    categories: [],
    ideas: [],
    countries: [],
    points: [],
    activeColor: MapCfg.DEFAULT_COLOR
  };

  let map = null;
  let tileLayers = null;
  let clusterGroup = null;
  let heroLayer = null;

  async function bootstrap() {
    const params = Bridge.getUrlParams();
    if (params.modo === 'ubicar') {
      global.location.replace(`/picker.html${global.location.search}`);
      return;
    }

    state.capa = params.capa;
    state.idea = params.idea;
    state.pais = params.pais;
    state.modo = params.modo || 'lectura';
    state.embed = Bridge.applyEmbedMode();
    state.lang = params.lang || 'es';

    setupOfflineListeners();
    setStatusBanner('cargando', true);

    try {
      const [, mapConfig, catRes, ideasRes, countriesRes] = await Promise.all([
        Api.loadLocale(state.lang),
        Api.getMapConfig(),
        Api.getCategories(),
        Api.getIdeas(),
        Api.getCountries()
      ]);

      Bridge.setFlutterChannelName(mapConfig.flutterChannelName);
      state.categories = catRes.items || [];
      state.ideas = ideasRes.items || [];
      state.countries = countriesRes.items || [];

      initLeafletMap(mapConfig);
      renderFilterControls();
      bindUiEvents();
      registerBridgeCommands();

      await refreshMapData({ flyToSelection: Boolean(state.pais) });
    } catch (err) {
      handleViewerError(err);
    }
  }

  function initLeafletMap(mapConfig) {
    const center = mapConfig.defaultCenter || { lat: -16.5, lng: -64.5 };
    const zoom = mapConfig.defaultZoom || 4;

    map = L.map('map-canvas', {
      center: [center.lat, center.lng],
      zoom,
      zoomControl: false,
      minZoom: 2,
      maxZoom: 19
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    tileLayers = MapCfg.createTileLayers(L, mapConfig.tiles);
    tileLayers.streetLayer.addTo(map);

    // Al abrir cualquier tarjeta emergente (popup), acomodar el mapa para que
    // TODA la tarjeta (imagen, titulo, resumen y boton) + el pin queden 100% visibles y centrados
    map.on('popupopen', (e) => {
      centerMapOnPopup(e.popup);
    });
  }

  /**
   * Calcula la posicion exacta en pixeles de la tarjeta emergente y desplaza
   * suavemente el mapa para que tanto la imagen superior como el texto y el
   * pin inferior queden centrados en la pantalla (igual a Imagenes 3 y 5).
   */
  function centerMapOnPopup(popup) {
    if (!map || !popup) return;
    const latlng = popup.getLatLng();
    if (!latlng) return;

    requestAnimationFrame(() => {
      const container = popup.getElement ? popup.getElement() : popup._container;
      const popupHeight = container ? container.offsetHeight : 360;
      const currentZoom = map.getZoom();

      // Proyectar coordenadas del pin a pixeles del nivel de zoom actual
      const pointPx = map.project(latlng, currentZoom);

      // Desplazar el centro de la camara hacia arriba la mitad de la altura de la tarjeta
      // mas el alto del pin para que la tarjeta completa quede encuadrada al centro
      pointPx.y -= Math.round(popupHeight / 2 + 28);

      const targetCenter = map.unproject(pointPx, currentZoom);
      map.panTo(targetCenter, {
        animate: true,
        duration: 0.45,
        easeLinearity: 0.25
      });
    });
  }

  /**
   * Construye las pestañas dinamicas de categorias (Proyectos, Politicas, Crisis, X)
   * y los selectores de Idea y Pais a partir de los JSON del servidor.
   */
  function renderFilterControls() {
    const tabsContainer = document.getElementById('category-tabs');
    const ideaSelect = document.getElementById('filter-idea');
    const countrySelect = document.getElementById('filter-country');

    if (tabsContainer) {
      const allBtn = `
        <button type="button" class="as-cat-pill ${!state.capa ? 'is-active' : ''}" data-capa="">
          <span class="as-cat-dot" style="background:${MapCfg.DEFAULT_COLOR}"></span>
          <span>${Api.t('filtro_todas_capas', 'Todas las capas')}</span>
        </button>
      `;
      const catBtns = state.categories
        .map((cat) => {
          const active = state.capa === cat.slug ? 'is-active' : '';
          return `
            <button type="button" class="as-cat-pill ${active}" data-capa="${cat.slug}" style="--cat-color:${cat.color}">
              <span class="as-cat-dot" style="background:${cat.color}"></span>
              <span>${MapCfg.escapeHtml(cat.nombre)}</span>
              <span class="as-cat-count">${cat.total_puntos ?? 0}</span>
            </button>
          `;
        })
        .join('');
      tabsContainer.innerHTML = allBtn + catBtns;
    }

    if (ideaSelect) {
      ideaSelect.innerHTML =
        `<option value="">${Api.t('filtro_todas_ideas', 'Todas las ideas temáticas')}</option>` +
        state.ideas
          .map(
            (i) =>
              `<option value="${i.slug}" ${state.idea === i.slug ? 'selected' : ''}>${MapCfg.escapeHtml(i.nombre)}</option>`
          )
          .join('');
    }

    if (countrySelect) {
      countrySelect.innerHTML =
        `<option value="">${Api.t('filtro_todos_paises', 'Todos los países')}</option>` +
        state.countries
          .map(
            (c) =>
              `<option value="${c.iso}" ${state.pais === c.iso ? 'selected' : ''}>${MapCfg.escapeHtml(c.nombre)} (${c.iso})</option>`
          )
          .join('');
    }

    updateActiveCategoryColor();
  }

  function updateActiveCategoryColor() {
    const found = state.categories.find((c) => c.slug === state.capa);
    state.activeColor = found ? found.color : MapCfg.DEFAULT_COLOR;
  }

  /**
   * Carga y pinta los puntos o el modo hero segun el estado actual.
   */
  async function refreshMapData({ flyToSelection = false } = {}) {
    setStatusBanner('cargando', true);

    try {
      updateActiveCategoryColor();

      if (state.modo === 'hero') {
        await renderHeroPolygonsMode();
        setStatusBanner(null, false);
        return;
      }

      if (heroLayer && map.hasLayer(heroLayer)) {
        map.removeLayer(heroLayer);
      }

      const response = await Api.getPoints({
        capa: state.capa,
        idea: state.idea,
        pais: state.pais,
        texto: state.texto,
        limit: 500
      });

      state.points = response.items || [];
      renderClusteredMarkers(state.points);

      if (state.points.length === 0) {
        setStatusBanner('sin_resultados', true);
      } else {
        setStatusBanner(null, false);
      }

      if (flyToSelection) {
        flyToCurrentScope();
      }
    } catch (err) {
      handleViewerError(err);
    }
  }

  /**
   * Renderiza los puntos usando leaflet.markercluster con el diseno exacto de
   * las 5 capturas de referencia.
   */
  function renderClusteredMarkers(points) {
    if (clusterGroup && map.hasLayer(clusterGroup)) {
      map.removeLayer(clusterGroup);
    }

    clusterGroup = L.markerClusterGroup({
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
      spiderfyOnMaxZoom: true,
      maxClusterRadius: 52,
      iconCreateFunction: (cluster) =>
        MapCfg.createClusterIcon(L, cluster, state.activeColor)
    });

    points.forEach((pt) => {
      const pinColor = pt.categoria_info?.color || state.activeColor;
      const marker = L.marker([pt.lat, pt.lng], {
        icon: MapCfg.createPinIcon(L, pinColor),
        title: pt.titulo
      });

      const popupHtml = MapCfg.buildPopupCardHtml(pt, Api.t);
      marker.bindPopup(popupHtml, {
        maxWidth: 320,
        minWidth: 280,
        className: 'as-clean-popup',
        // Desactivamos el autoPan basico de Leaflet porque centerMapOnPopup()
        // encuadra la tarjeta completa al centro de la vista
        autoPan: false
      });

      marker.on('click', () => {
        Bridge.puntoTocado(pt.id, {
          codigo: pt.codigo,
          capa: pt.capa,
          idea_id: pt.idea_id,
          pais_iso: pt.pais_iso,
          lat: pt.lat,
          lng: pt.lng
        });
      });

      clusterGroup.addLayer(marker);
    });

    map.addLayer(clusterGroup);
  }

  /**
   * Modo "hero": version liviana con poligonos de Sudamerica y conteos por pais.
   */
  async function renderHeroPolygonsMode() {
    if (clusterGroup && map.hasLayer(clusterGroup)) {
      map.removeLayer(clusterGroup);
    }
    if (heroLayer && map.hasLayer(heroLayer)) {
      map.removeLayer(heroLayer);
    }

    const [geojson, summary] = await Promise.all([
      Api.getCountriesGeoJson(),
      Api.getCountriesSummary({ capa: state.capa, idea: state.idea })
    ]);

    const countsByIso = new Map(
      (summary.items || []).map((item) => [item.iso.toUpperCase(), item])
    );

    heroLayer = L.geoJSON(geojson, {
      style: (feature) => {
        const info = countsByIso.get(feature.properties?.iso?.toUpperCase());
        const hasPoints = info && info.total_puntos > 0;
        return {
          color: state.activeColor,
          weight: 1.5,
          fillColor: hasPoints ? state.activeColor : '#94a3b8',
          fillOpacity: hasPoints ? 0.25 : 0.08
        };
      },
      onEachFeature: (feature, layer) => {
        const iso = feature.properties?.iso;
        const info = countsByIso.get(String(iso).toUpperCase());
        layer.on('click', () => {
          Bridge.paisElegido(iso, { total_puntos: info?.total_puntos || 0 });
          state.modo = 'lectura';
          state.pais = iso;
          refreshMapData({ flyToSelection: true });
        });
      }
    }).addTo(map);
  }

  function flyToCurrentScope() {
    if (state.pais) {
      const country = state.countries.find(
        (c) => c.iso.toUpperCase() === state.pais.toUpperCase()
      );
      if (country && country.centro) {
        map.flyTo(
          [country.centro.lat, country.centro.lng],
          country.zoom_inicial || 6,
          { animate: true, duration: 0.9 }
        );
        return;
      }
    }

    if (state.points.length > 0 && clusterGroup) {
      const bounds = clusterGroup.getBounds();
      if (bounds.isValid()) {
        map.flyToBounds(bounds.pad(0.18), { animate: true, duration: 0.9, maxZoom: 11 });
      }
    }
  }

  function bindUiEvents() {
    // Selector "Map | Satélite" identico a las capturas 1-5
    document.querySelectorAll('[data-map-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.getAttribute('data-map-type');
        document
          .querySelectorAll('[data-map-type]')
          .forEach((b) => b.classList.toggle('is-active', b === btn));

        if (type === 'satellite') {
          if (map.hasLayer(tileLayers.streetLayer)) map.removeLayer(tileLayers.streetLayer);
          tileLayers.satelliteLayer.addTo(map);
        } else {
          if (map.hasLayer(tileLayers.satelliteLayer)) map.removeLayer(tileLayers.satelliteLayer);
          tileLayers.streetLayer.addTo(map);
        }
      });
    });

    // Click en pestañas de categoria
    const tabsContainer = document.getElementById('category-tabs');
    if (tabsContainer) {
      tabsContainer.addEventListener('click', (e) => {
        const pill = e.target.closest('[data-capa]');
        if (!pill) return;
        state.capa = pill.getAttribute('data-capa') || '';
        tabsContainer
          .querySelectorAll('.as-cat-pill')
          .forEach((el) => el.classList.toggle('is-active', el === pill));
        refreshMapData({ flyToSelection: false });
      });
    }

    // Selector de Idea
    const ideaSelect = document.getElementById('filter-idea');
    if (ideaSelect) {
      ideaSelect.addEventListener('change', () => {
        state.idea = ideaSelect.value;
        refreshMapData({ flyToSelection: false });
      });
    }

    // Selector de Pais
    const countrySelect = document.getElementById('filter-country');
    if (countrySelect) {
      countrySelect.addEventListener('change', () => {
        state.pais = countrySelect.value;
        if (state.pais) {
          Bridge.paisElegido(state.pais);
        }
        refreshMapData({ flyToSelection: true });
      });
    }

    // Buscador de texto con debounce
    const searchInput = document.getElementById('filter-search');
    if (searchInput) {
      let timer = null;
      searchInput.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          state.texto = searchInput.value.trim();
          refreshMapData({ flyToSelection: false });
        }, 300);
      });
    }

    // Delegacion para boton "Leer historia completa" dentro del popup de Leaflet
    document.addEventListener('click', async (e) => {
      const storyBtn = e.target.closest('[data-action="abrir-historia"]');
      if (storyBtn) {
        e.preventDefault();
        const id = storyBtn.getAttribute('data-id');
        const codigo = storyBtn.getAttribute('data-codigo');
        const noticiaSlug = storyBtn.getAttribute('data-slug');

        // 1. Regla de oro: enviar mensaje por bridge.js (no navegar por cuenta propia)
        Bridge.abrirHistoria(id, noticiaSlug, { codigo });

        // 2. Si no esta embebido en iframe, mostrar modal de vista previa de la historia
        if (!state.embed) {
          await openStoryPreviewDrawer(id);
        }
      }

      const resetBtn = e.target.closest('[data-action="reset-filters"]');
      if (resetBtn) {
        state.capa = '';
        state.idea = '';
        state.pais = '';
        state.texto = '';
        if (searchInput) searchInput.value = '';
        renderFilterControls();
        refreshMapData({ flyToSelection: true });
      }

      const retryBtn = e.target.closest('[data-action="retry-load"]');
      if (retryBtn) {
        refreshMapData({ flyToSelection: false });
      }
    });

    const closeDrawerBtn = document.getElementById('close-story-drawer');
    if (closeDrawerBtn) {
      closeDrawerBtn.addEventListener('click', () => {
        document.getElementById('story-drawer')?.classList.remove('is-open');
      });
    }
  }

  /**
   * Escucha ordenes desde la Web (Vue) o App (Flutter) a traves de bridge.js:
   * set_capa, set_pais, set_idea, set_modo
   */
  function registerBridgeCommands() {
    Bridge.onCommand('set_capa', ({ slug }) => {
      state.capa = slug || '';
      renderFilterControls();
      refreshMapData({ flyToSelection: false });
    });

    Bridge.onCommand('set_pais', ({ iso }) => {
      state.pais = (iso || '').toUpperCase();
      renderFilterControls();
      refreshMapData({ flyToSelection: true });
    });

    Bridge.onCommand('set_idea', ({ slug }) => {
      state.idea = slug || '';
      renderFilterControls();
      refreshMapData({ flyToSelection: false });
    });

    Bridge.onCommand('set_modo', ({ modo }) => {
      if (modo === 'ubicar') {
        global.location.href = `/picker.html?pais=${encodeURIComponent(state.pais)}&embed=${state.embed ? '1' : '0'}&lang=${state.lang}`;
        return;
      }
      state.modo = modo || 'lectura';
      refreshMapData({ flyToSelection: false });
    });
  }

  /**
   * Cuando se prueba el visor de forma independiente en el navegador (embed=0),
   * muestra un panel lateral con toda la ficha recibida desde GET /api/v1/points/:id.
   */
  async function openStoryPreviewDrawer(pointId) {
    const drawer = document.getElementById('story-drawer');
    const content = document.getElementById('story-drawer-content');
    if (!drawer || !content) return;

    drawer.classList.add('is-open');
    content.innerHTML = `<p class="as-drawer-loading">${Api.t('estado_cargando')}</p>`;

    try {
      const detail = await Api.getPointDetail(pointId);
      const color = detail.categoria_info?.color || MapCfg.DEFAULT_COLOR;
      const docsHtml = (detail.documentos || [])
        .map(
          (d) =>
            `<li><a href="${MapCfg.escapeHtml(d.url)}" target="_blank" rel="noopener">📄 ${MapCfg.escapeHtml(d.titulo)}</a></li>`
        )
        .join('');
      const sourcesHtml = (detail.fuentes || [])
        .map(
          (f) =>
            `<li><a href="${MapCfg.escapeHtml(f.url)}" target="_blank" rel="noopener">🔗 ${MapCfg.escapeHtml(f.nombre)}</a></li>`
        )
        .join('');

      content.innerHTML = `
        <img src="${detail.portada_url}" alt="${MapCfg.escapeHtml(detail.titulo)}" class="as-drawer-cover" />
        <div class="as-drawer-kicker" style="color:${color}">
          ${MapCfg.escapeHtml(detail.ciudad)} (${MapCfg.escapeHtml(detail.pais_iso)}) · ${MapCfg.escapeHtml(detail.codigo)}
        </div>
        <h2 class="as-drawer-title">${MapCfg.escapeHtml(detail.titulo)}</h2>
        <div class="as-drawer-tags">
          <span class="as-tag" style="background:${color};color:#fff">${MapCfg.escapeHtml(detail.categoria_info?.nombre || detail.capa)}</span>
          <span class="as-tag">${MapCfg.escapeHtml(detail.idea_info?.nombre || detail.idea_id)}</span>
          <span class="as-tag">${Api.t('popup_promotor')}: ${MapCfg.escapeHtml(detail.promotor)}</span>
          <span class="as-tag">${Api.t('popup_alcance')}: ${MapCfg.escapeHtml(detail.alcance)}</span>
        </div>
        <p class="as-drawer-desc">${MapCfg.escapeHtml(detail.descripcion || detail.resumen)}</p>
        ${docsHtml ? `<h4>Documentos y Estudios</h4><ul class="as-drawer-list">${docsHtml}</ul>` : ''}
        ${sourcesHtml ? `<h4>Fuentes Oficiales</h4><ul class="as-drawer-list">${sourcesHtml}</ul>` : ''}
        <div class="as-bridge-notice">
          <strong>Evento Bridge emitido:</strong> <code>abrir_historia</code> → <code>${MapCfg.escapeHtml(detail.noticia_slug)}</code>
        </div>
      `;
    } catch (err) {
      content.innerHTML = `<p>${MapCfg.escapeHtml(err.message)}</p>`;
    }
  }

  /**
   * Gestiona los 4 estados de pantalla requeridos:
   * cargando, sin_resultados, error_red, sin_conexion.
   */
  function setStatusBanner(stateType, visible, customMessage = '') {
    const overlay = document.getElementById('map-status-overlay');
    if (!overlay) return;

    if (!visible || !stateType) {
      overlay.classList.add('is-hidden');
      overlay.innerHTML = '';
      return;
    }

    overlay.classList.remove('is-hidden');

    if (stateType === 'cargando') {
      overlay.innerHTML = `
        <div class="as-status-box">
          <div class="as-spinner"></div>
          <p>${Api.t('estado_cargando', 'Cargando datos del observatorio...')}</p>
        </div>
      `;
    } else if (stateType === 'sin_resultados') {
      overlay.innerHTML = `
        <div class="as-status-box">
          <p>${Api.t('estado_sin_resultados', 'No se encontraron registros para los filtros seleccionados.')}</p>
          <button type="button" class="as-btn-secondary" data-action="reset-filters">
            ${Api.t('btn_limpiar_filtros', 'Restablecer filtros')}
          </button>
        </div>
      `;
    } else if (stateType === 'sin_conexion') {
      overlay.innerHTML = `
        <div class="as-status-box is-warning">
          <p>⚠️ ${Api.t('estado_sin_conexion', 'Estás sin conexión a internet.')}</p>
          <button type="button" class="as-btn-secondary" data-action="retry-load">
            ${Api.t('btn_reintentar', 'Reintentar')}
          </button>
        </div>
      `;
    } else {
      overlay.innerHTML = `
        <div class="as-status-box is-error">
          <p>❌ ${MapCfg.escapeHtml(customMessage || Api.t('estado_error_red', 'Error de red al cargar datos.'))}</p>
          <button type="button" class="as-btn-secondary" data-action="retry-load">
            ${Api.t('btn_reintentar', 'Reintentar')}
          </button>
        </div>
      `;
    }
  }

  function handleViewerError(err) {
    const isOffline = err.code === 'SIN_CONEXION' || navigator.onLine === false;
    setStatusBanner(isOffline ? 'sin_conexion' : 'error_red', true, err.message);
    Bridge.notificarError(err.code || 'ERROR_VISOR', err.message || 'Error cargando visor');
  }

  function setupOfflineListeners() {
    global.addEventListener('offline', () => {
      setStatusBanner('sin_conexion', true);
      Bridge.notificarError('SIN_CONEXION', 'Conexión a internet perdida');
    });
    global.addEventListener('online', () => {
      refreshMapData({ flyToSelection: false });
    });
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
})(window);
