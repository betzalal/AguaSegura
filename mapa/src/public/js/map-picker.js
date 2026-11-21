/**
 * ============================================================================
 * ARCHIVO: src/public/js/map-picker.js
 * PROPOSITO: Selector interactivo de coordenadas (modo=ubicar / picker.html).
 *            - Coloca un pin temporal con clic o arrastrando
 *            - Valida en tiempo real que el punto caiga dentro del pais
 *              seleccionado (usando el GeoJSON de paises y el endpoint de API)
 *            - Al elegir un punto valido despliega sobre el pin el cuadro
 *              emergente con la opcion "Llenar datos en este lugar"
 *            - Envia coordenadas_elegidas { lat, lng, pais_iso } por bridge.js
 *              (y si se pasa ?redirect_url= redirige con ?lat=&lng=&pais=)
 * ============================================================================
 */

(function initMapPicker(global) {
  const Bridge = global.AguaSeguraBridge;
  const Api = global.AguaSeguraApi;
  const MapCfg = global.AguaSeguraMapConfig;
  const L = global.L;

  const state = {
    paisIso: 'BO',
    lat: null,
    lng: null,
    valido: false,
    countries: [],
    categories: [],
    ideas: [],
    geojson: null,
    lang: 'es',
    embed: false,
    redirectUrl: ''
  };

  let map = null;
  let tempMarker = null;
  let countryPolygonLayer = null;

  async function bootstrap() {
    const params = Bridge.getUrlParams();
    const rawParams = new URLSearchParams(global.location.search);
    state.paisIso = params.pais || 'BO';
    state.lang = params.lang || 'es';
    state.embed = Bridge.applyEmbedMode();
    state.redirectUrl = rawParams.get('redirect_url') || '';

    try {
      const [, mapConfig, countriesRes, catRes, ideasRes, geojson] = await Promise.all([
        Api.loadLocale(state.lang),
        Api.getMapConfig(),
        Api.getCountries(),
        Api.getCategories(),
        Api.getIdeas(),
        Api.getCountriesGeoJson()
      ]);

      Bridge.setFlutterChannelName(mapConfig.flutterChannelName);
      state.countries = countriesRes.items || [];
      state.categories = catRes.items || [];
      state.ideas = ideasRes.items || [];
      state.geojson = geojson;

      initMap(mapConfig);
      renderCountrySelect();
      populateQuickFormSelects();
      highlightSelectedCountry({ flyTo: true });
      bindPickerEvents();
      registerBridgeCommands();
    } catch (err) {
      Bridge.notificarError('ERROR_PICKER', err.message);
    }
  }

  function initMap(mapConfig) {
    const center = mapConfig.defaultCenter || { lat: -16.5, lng: -64.5 };
    map = L.map('picker-map-canvas', {
      center: [center.lat, center.lng],
      zoom: 6,
      zoomControl: false
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    const { streetLayer } = MapCfg.createTileLayers(L, mapConfig.tiles);
    streetLayer.addTo(map);

    map.on('click', (e) => {
      setCandidateCoordinates(e.latlng.lat, e.latlng.lng);
    });
  }

  function renderCountrySelect() {
    const select = document.getElementById('picker-country-select');
    if (!select) return;

    select.innerHTML = state.countries
      .map(
        (c) =>
          `<option value="${c.iso}" ${c.iso === state.paisIso ? 'selected' : ''}>${MapCfg.escapeHtml(c.nombre)} (${c.iso})</option>`
      )
      .join('');
  }

  function populateQuickFormSelects() {
    const capaSelect = document.getElementById('form-capa');
    const ideaSelect = document.getElementById('form-idea');

    if (capaSelect) {
      capaSelect.innerHTML = state.categories
        .map((c) => `<option value="${c.slug}">${MapCfg.escapeHtml(c.nombre)}</option>`)
        .join('');
    }
    if (ideaSelect) {
      ideaSelect.innerHTML = state.ideas
        .map((i) => `<option value="${i.slug}">${MapCfg.escapeHtml(i.nombre)}</option>`)
        .join('');
    }
  }

  /**
   * Dibuja en el mapa el poligono del pais seleccionado para guiar visualmente
   * al usuario al hacer clic.
   */
  function highlightSelectedCountry({ flyTo = false } = {}) {
    if (countryPolygonLayer && map.hasLayer(countryPolygonLayer)) {
      map.removeLayer(countryPolygonLayer);
    }

    if (state.geojson && Array.isArray(state.geojson.features)) {
      const feature = state.geojson.features.find(
        (f) => f.properties?.iso?.toUpperCase() === state.paisIso.toUpperCase()
      );

      if (feature) {
        countryPolygonLayer = L.geoJSON(feature, {
          style: {
            color: '#0d9488',
            weight: 2.5,
            dashArray: '6, 4',
            fillColor: '#14b8a6',
            fillOpacity: 0.08
          }
        }).addTo(map);
      }
    }

    if (flyTo) {
      const country = state.countries.find((c) => c.iso === state.paisIso);
      if (country && country.centro) {
        map.flyTo([country.centro.lat, country.centro.lng], country.zoom_inicial || 6, {
          animate: true,
          duration: 0.8
        });
      }
    }
  }

  /**
   * Coloca el pin temporal en (lat, lng), valida que caiga dentro del pais
   * elegido y abre un cuadro emergente sobre el pin con la opcion de llenado.
   */
  async function setCandidateCoordinates(lat, lng) {
    const roundedLat = Number(Number(lat).toFixed(6));
    const roundedLng = Number(Number(lng).toFixed(6));

    state.lat = roundedLat;
    state.lng = roundedLng;

    if (!tempMarker) {
      tempMarker = L.marker([roundedLat, roundedLng], {
        draggable: true,
        icon: MapCfg.createPinIcon(L, '#0d9488')
      }).addTo(map);

      tempMarker.on('dragend', () => {
        const pos = tempMarker.getLatLng();
        setCandidateCoordinates(pos.lat, pos.lng);
      });
    } else {
      tempMarker.setLatLng([roundedLat, roundedLng]);
    }

    document.getElementById('picker-lat-display').textContent = roundedLat.toFixed(6);
    document.getElementById('picker-lng-display').textContent = roundedLng.toFixed(6);

    try {
      const validation = await Api.validateCoordinate(state.paisIso, roundedLat, roundedLng);
      state.valido = Boolean(validation.valido);
      updateValidationUi(state.valido, validation.mensaje);

      const pinColor = state.valido ? '#0d9488' : '#e11d48';
      tempMarker.setIcon(MapCfg.createPinIcon(L, pinColor));

      if (state.valido) {
        Bridge.coordenadasElegidas(roundedLat, roundedLng, state.paisIso);

        const popupHtml = `
          <div class="as-popup-body" style="padding:14px">
            <div class="as-popup-kicker" style="color:#0d9488">
              ✓ UBICACIÓN VÁLIDA · ${MapCfg.escapeHtml(validation.pais_nombre)} (${state.paisIso})
            </div>
            <p class="as-popup-summary" style="margin:6px 0 10px;font-family:monospace;font-size:12.5px">
              Lat: <strong>${roundedLat}</strong> · Lng: <strong>${roundedLng}</strong>
            </p>
            <button
              type="button"
              class="as-popup-btn"
              style="background:#0d9488"
              data-action="open-fill-form"
            >
              Llenar datos de este lugar →
            </button>
          </div>
        `;
        tempMarker
          .bindPopup(popupHtml, { className: 'as-clean-popup', minWidth: 250 })
          .openPopup();
      } else {
        tempMarker
          .bindPopup(
            `<div class="as-popup-body" style="padding:12px"><strong style="color:#e11d48">⚠️ Fuera de ${state.paisIso}</strong><p style="font-size:12px;margin-top:4px">${MapCfg.escapeHtml(validation.mensaje)}</p></div>`,
            { className: 'as-clean-popup' }
          )
          .openPopup();
        Bridge.notificarError('COORDENADA_FUERA_DE_PAIS', validation.mensaje);
      }
    } catch (err) {
      updateValidationUi(false, err.message);
    }
  }

  function updateValidationUi(isValid, message) {
    const feedback = document.getElementById('picker-validation-msg');
    const confirmBtn = document.getElementById('picker-confirm-btn');

    if (feedback) {
      feedback.className = `as-picker-feedback ${isValid ? 'is-valid' : 'is-invalid'}`;
      feedback.textContent = isValid ? `✓ ${message}` : `⚠️ ${message}`;
    }

    if (confirmBtn) {
      confirmBtn.disabled = !isValid;
    }
  }

  /**
   * Accion cuando el usuario confirma el punto elegido:
   * 1. Emite coordenadas_elegidas { lat, lng, pais_iso, confirmado: true } a Vue/Flutter.
   * 2. Si hay ?redirect_url= en la URL, redirige a esa pagina con ?lat=&lng=&pais_iso=.
   * 3. Si se esta probando directo en el navegador, abre el formulario lateral con lat/lng precargados.
   */
  function triggerFillDataFlow() {
    if (!state.valido || state.lat === null || state.lng === null) return;

    Bridge.coordenadasElegidas(state.lat, state.lng, state.paisIso, {
      confirmado: true
    });

    if (state.redirectUrl) {
      const sep = state.redirectUrl.includes('?') ? '&' : '?';
      global.location.href = `${state.redirectUrl}${sep}lat=${state.lat}&lng=${state.lng}&pais_iso=${state.paisIso}`;
      return;
    }

    const notice = document.getElementById('picker-sent-notice');
    if (notice) {
      notice.textContent = `✓ Coordenadas (${state.lat}, ${state.lng}) en ${state.paisIso} listas para llenado.`;
      notice.classList.remove('is-hidden');
    }

    const drawer = document.getElementById('picker-form-drawer');
    if (drawer) {
      document.getElementById('form-lat-preview').textContent = `${state.paisIso} · ${state.lat}`;
      document.getElementById('form-lng-preview').textContent = `${state.lng}`;
      drawer.classList.add('is-open');
    }
  }

  function bindPickerEvents() {
    const select = document.getElementById('picker-country-select');
    if (select) {
      select.addEventListener('change', () => {
        state.paisIso = select.value;
        Bridge.paisElegido(state.paisIso);
        highlightSelectedCountry({ flyTo: true });
        if (state.lat !== null && state.lng !== null) {
          setCandidateCoordinates(state.lat, state.lng);
        }
      });
    }

    // Buscador de direcciones (Nominatim con User-Agent via backend)
    const searchForm = document.getElementById('picker-search-form');
    const searchInput = document.getElementById('picker-search-input');
    const resultsList = document.getElementById('picker-search-results');

    if (searchForm && searchInput && resultsList) {
      searchForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const q = searchInput.value.trim();
        if (q.length < 2) return;

        resultsList.innerHTML = `<li class="as-geocode-item">Buscando "${MapCfg.escapeHtml(q)}"...</li>`;
        try {
          const res = await Api.geocode(q, state.paisIso);
          const items = res.items || [];
          if (items.length === 0) {
            resultsList.innerHTML = `<li class="as-geocode-item">Sin resultados en ${state.paisIso}.</li>`;
            return;
          }

          resultsList.innerHTML = items
            .map(
              (item) => `
                <li>
                  <button type="button" class="as-geocode-btn" data-lat="${item.lat}" data-lng="${item.lng}">
                    📍 ${MapCfg.escapeHtml(item.nombre)}
                  </button>
                </li>
              `
            )
            .join('');
        } catch (err) {
          resultsList.innerHTML = `<li class="as-geocode-item">${MapCfg.escapeHtml(err.message)}</li>`;
        }
      });

      resultsList.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-lat]');
        if (!btn) return;
        const lat = Number(btn.getAttribute('data-lat'));
        const lng = Number(btn.getAttribute('data-lng'));
        resultsList.innerHTML = '';
        map.flyTo([lat, lng], 13, { animate: true, duration: 0.8 });
        setCandidateCoordinates(lat, lng);
      });
    }

    // Boton "Mi ubicacion"
    const locateBtn = document.getElementById('picker-locate-btn');
    if (locateBtn) {
      locateBtn.addEventListener('click', () => {
        if (!navigator.geolocation) {
          updateValidationUi(false, 'Tu navegador o dispositivo no soporta geolocalización.');
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords;
            map.flyTo([latitude, longitude], 14, { animate: true, duration: 0.8 });
            setCandidateCoordinates(latitude, longitude);
          },
          () => {
            updateValidationUi(
              false,
              'No se pudo obtener tu ubicación. Verifica los permisos de GPS.'
            );
          },
          { enableHighAccuracy: true, timeout: 8000 }
        );
      });
    }

    // Boton confirmar ubicacion en barra lateral o dentro del popup del pin
    const confirmBtn = document.getElementById('picker-confirm-btn');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', triggerFillDataFlow);
    }

    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="open-fill-form"]')) {
        triggerFillDataFlow();
      }
    });

    const closeFormBtn = document.getElementById('close-picker-form');
    if (closeFormBtn) {
      closeFormBtn.addEventListener('click', () => {
        document.getElementById('picker-form-drawer')?.classList.remove('is-open');
      });
    }

    // Envio del formulario de prueba hacia POST /api/v1/points
    const createForm = document.getElementById('point-create-form');
    const saveResult = document.getElementById('form-save-result');
    if (createForm && saveResult) {
      createForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        saveResult.classList.remove('is-hidden');
        saveResult.className = 'as-picker-feedback';
        saveResult.textContent = 'Guardando registro...';

        try {
          const payload = {
            capa: document.getElementById('form-capa').value,
            idea_id: document.getElementById('form-idea').value,
            pais_iso: state.paisIso,
            ciudad: document.getElementById('form-ciudad').value.trim(),
            lat: state.lat,
            lng: state.lng,
            titulo: document.getElementById('form-titulo').value.trim(),
            resumen: document.getElementById('form-resumen').value.trim(),
            promotor: document.getElementById('form-promotor').value,
            alcance: document.getElementById('form-alcance').value,
            estado: document.getElementById('form-estado').value,
            fecha_inicio: document.getElementById('form-fecha').value,
            resultados_verificados: false
          };

          const response = await Api.createPoint(payload, {
            'X-Mock-Role': 'admin'
          });

          saveResult.className = 'as-picker-feedback is-valid';
          saveResult.innerHTML = `
            ✓ <strong>¡Guardado con éxito!</strong><br/>
            Código asignado: <code>${MapCfg.escapeHtml(response.punto.codigo)}</code><br/>
            Estado: <code>${MapCfg.escapeHtml(response.punto.estado_publicacion)}</code>
          `;
          createForm.reset();
        } catch (err) {
          saveResult.className = 'as-picker-feedback is-invalid';
          saveResult.textContent = `❌ ${err.message}`;
        }
      });
    }
  }

  function registerBridgeCommands() {
    Bridge.onCommand('set_pais', ({ iso }) => {
      if (!iso) return;
      state.paisIso = iso.toUpperCase();
      renderCountrySelect();
      highlightSelectedCountry({ flyTo: true });
    });
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
})(window);
