/**
 * ============================================================================
 * ARCHIVO: src/public/js/map-config.js
 * PROPOSITO: Configuracion visual de Leaflet:
 *            - Capas de teselas (Mapa claro estilo Voyager/OSM y Satelite)
 *            - Generador de pines tipo gota con punto blanco central (Imagenes 2 y 4)
 *            - Generador de circulos de cluster blancos con borde coloreado y
 *              numero en negrita (Imagenes 1, 2 y 4)
 *            - Constructor del HTML de la tarjeta Popup (Imagenes 3 y 5)
 * GUIA DE CAMBIOS:
 *   - Los colores provienen dinamicamente de categories.json. No fijes colores
 *     por nombre de categoria aqui.
 * ============================================================================
 */

(function initMapVisualConfig(global) {
  const DEFAULT_COLOR = '#0d9488';

  /**
   * Crea las dos capas base: Mapa (configurable desde .env) y Satelite (Esri World Imagery)
   * para el selector "Map | Satélite" de la esquina superior izquierda.
   */
  function createTileLayers(L, serverTileConfig = {}) {
    const mapUrl =
      serverTileConfig.url ||
      'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&hl=es';
    const mapAttr =
      serverTileConfig.attribution ||
      'Datos del mapa &copy;2026 Google, INEGI';

    const streetLayer = L.tileLayer(mapUrl, {
      maxZoom: 20,
      attribution: mapAttr,
      className: 'as-design-escapes-tiles'
    });

    const satelliteLayer = L.tileLayer(
      'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}&hl=es',
      {
        maxZoom: 20,
        attribution: 'Imágenes &copy;2026 Google, Maxar Technologies'
      }
    );

    return { streetLayer, satelliteLayer };
  }

  /**
   * Crea el icono de pin individual (gota coloreada con circulo blanco en el centro,
   * identico a las Imagenes 2, 3, 4 y 5).
   */
  function createPinIcon(L, color = DEFAULT_COLOR) {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 44" width="34" height="42" class="as-pin-svg">
        <defs>
          <filter id="pinShadow" x="-20%" y="-10%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#0f172a" flood-opacity="0.28"/>
          </filter>
        </defs>
        <path filter="url(#pinShadow)" fill="${color}" stroke="#ffffff" stroke-width="2"
          d="M18 2C9.7 2 3 8.7 3 17c0 10.8 15 24.5 15 24.5S33 27.8 33 17c0-8.3-6.7-15-15-15z"/>
        <circle cx="18" cy="17" r="6" fill="#ffffff"/>
      </svg>
    `;

    return L.divIcon({
      html: svg,
      className: 'as-pin-marker',
      iconSize: [34, 42],
      iconAnchor: [17, 40],
      popupAnchor: [0, -38]
    });
  }

  /**
   * Crea el icono circular con numero para los clusters (fondo blanco, borde
   * del color de la categoria activa y numero centrado, identico a Imagenes 1 y 2).
   */
  function createClusterIcon(L, cluster, borderColor = DEFAULT_COLOR) {
    const count = cluster.getChildCount();
    const size = count < 10 ? 44 : count < 50 ? 50 : 56;

    return L.divIcon({
      html: `
        <div class="as-cluster-circle" style="width:${size}px;height:${size}px;border-color:${borderColor};">
          <span class="as-cluster-count">${count}</span>
        </div>
      `,
      className: 'as-cluster-wrapper',
      iconSize: L.point(size, size)
    });
  }

  /**
   * Construye el HTML de la tarjeta emergente (Popup) identica a las Imagenes 3 y 5:
   * - Imagen rectangular superior
   * - Subtitulo en mayusculas con color de categoria (CIUDAD · CATEGORIA)
   * - Titulo en negrita
   * - Resumen breve + metadatos
   * - Boton "Leer historia completa" que dispara abrir_historia por bridge.js
   */
  function buildPopupCardHtml(point, t) {
    const color = point.categoria_info?.color || DEFAULT_COLOR;
    const catName = point.categoria_info?.nombre_singular || point.capa || '';
    const cityAndCountry = `${point.ciudad || ''} · ${point.pais_iso || ''}`.toUpperCase();
    const imgUrl = point.thumb_url || point.portada_url || '/public/mock/img-cosecha-1.svg';
    const verifiedBadge = point.resultados_verificados
      ? `<span class="as-popup-verified">✓ ${t('popup_resultados_verificados', 'Resultados verificados')}</span>`
      : '';

    return `
      <article class="as-popup-card" data-point-id="${point.id}">
        <div class="as-popup-image-wrap">
          <img src="${imgUrl}" alt="${escapeHtml(point.titulo)}" class="as-popup-image" />
          <span class="as-popup-badge" style="background:${color}">${escapeHtml(catName)}</span>
        </div>
        <div class="as-popup-body">
          <div class="as-popup-kicker" style="color:${color}">
            ${escapeHtml(cityAndCountry)}
          </div>
          <h3 class="as-popup-title">${escapeHtml(point.titulo)}</h3>
          <p class="as-popup-summary">${escapeHtml(point.resumen)}</p>
          <div class="as-popup-meta">
            <span>${escapeHtml(point.codigo)}</span>
            ${verifiedBadge}
          </div>
          <button
            type="button"
            class="as-popup-btn"
            style="background:${color}"
            data-action="abrir-historia"
            data-id="${escapeHtml(point.id)}"
            data-codigo="${escapeHtml(point.codigo)}"
            data-slug="${escapeHtml(point.noticia_slug)}"
          >
            ${escapeHtml(t('popup_leer_historia', 'Leer historia completa'))} →
          </button>
        </div>
      </article>
    `;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  global.AguaSeguraMapConfig = {
    DEFAULT_COLOR,
    createTileLayers,
    createPinIcon,
    createClusterIcon,
    buildPopupCardHtml,
    escapeHtml
  };
})(window);
