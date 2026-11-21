/**
 * ============================================================================
 * ARCHIVO: src/modules/mapa/mapa-completo.ts
 * PROPOSITO: Modo Completo del Mapa (Parte 1.4 y 2.2):
 *            - Usa Leaflet + MarkerCluster (cargado de /vendor/leaflet).
 *            - Vista inicial: Latinoamérica, con todo el mundo disponible.
 *            - Con mínimo zoom los círculos de Proyectos son cian (#3FB8D4) y
 *              los de Políticas ámbar (#F2A93B).
 *            - Sincroniza la URL (?capa=proyectos&pais=PE&id=...) y la lista
 *              lateral con los puntos visibles en pantalla.
 *            - Incluye además soporte para conectar con el microservicio VPS
 *              (C:\apps\aguasegura\mapa en PM2) vía postMessage (bridge.js).
 * ============================================================================
 */

import { obtenerPuntosMapa, obtenerPaisPorIso } from '../../core/db';
import { renderPopupMapa } from '../../components/popup-mapa';
import { PuntoMapa } from '../../core/tipos';
import { escaparTexto } from '../../core/firebase';

declare const L: any;

export interface MapaCompletoOpciones {
  capa?: 'proyectos' | 'politicas' | 'ambos';
  paisIso?: string;
  categoria?: string;
  estado?: string;
  anio?: number;
  busqueda?: string;
  puntoIdSeleccionado?: string;
  onVisiblePointsChange?: (puntosVisibles: PuntoMapa[]) => void;
}

export class ControladorMapaCompleto {
  private map: any = null;
  private clusterGroup: any = null;
  private markersById: Map<string, any> = new Map();
  private opcionesActuales: MapaCompletoOpciones = { capa: 'ambos' };

  public montar(contenedorId: string, opcionesIniciales: MapaCompletoOpciones = {}): void {
    this.opcionesActuales = { capa: 'ambos', ...opcionesIniciales };
    const el = document.getElementById(contenedorId);
    if (!el || typeof L === 'undefined') return;

    // Vista inicial: Latinoamérica, con todo el mundo disponible (Parte 1.4)
    let latInicial = -15.5;
    let lngInicial = -60.0;
    let zoomInicial = 4;

    if (this.opcionesActuales.paisIso) {
      const pais = obtenerPaisPorIso(this.opcionesActuales.paisIso);
      if (pais) {
        latInicial = pais.centro.lat;
        lngInicial = pais.centro.lng;
        zoomInicial = pais.zoom;
      }
    }

    this.map = L.map(el, {
      center: [latInicial, lngInicial],
      zoom: zoomInicial,
      minZoom: 2,
      maxZoom: 18
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19
    }).addTo(this.map);

    this.map.on('moveend', () => {
      this.notificarPuntosEnPantalla();
    });

    this.renderizarPuntos();
  }

  public actualizarFiltros(nuevasOpciones: Partial<MapaCompletoOpciones>): void {
    const cambioPais =
      nuevasOpciones.paisIso !== undefined &&
      nuevasOpciones.paisIso !== this.opcionesActuales.paisIso;

    this.opcionesActuales = { ...this.opcionesActuales, ...nuevasOpciones };

    if (cambioPais && this.map) {
      if (this.opcionesActuales.paisIso) {
        const pais = obtenerPaisPorIso(this.opcionesActuales.paisIso);
        if (pais) {
          this.map.flyTo([pais.centro.lat, pais.centro.lng], pais.zoom, { duration: 0.9 });
        }
      } else {
        this.map.flyTo([-15.5, -60.0], 4, { duration: 0.9 });
      }
    }

    this.renderizarPuntos();
  }

  public centrarEnMiUbicacion(): void {
    if (!navigator.geolocation || !this.map) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.map.flyTo([pos.coords.latitude, pos.coords.longitude], 10, { duration: 1.1 });
      },
      () => {
        alert('No pudimos obtener tu ubicación actual. Verifica los permisos del navegador.');
      }
    );
  }

  public abrirPuntoPorId(id: string): void {
    const marker = this.markersById.get(id);
    if (!marker || !this.map) return;

    if (this.clusterGroup && typeof this.clusterGroup.zoomToShowLayer === 'function') {
      this.clusterGroup.zoomToShowLayer(marker, () => {
        marker.openPopup();
      });
    } else {
      this.map.setView(marker.getLatLng(), 10);
      marker.openPopup();
    }
  }

  private renderizarPuntos(): void {
    if (!this.map) return;
    if (this.clusterGroup) {
      this.map.removeLayer(this.clusterGroup);
    }
    this.markersById.clear();

    const capaActiva = this.opcionesActuales.capa || 'ambos';
    const puntos = obtenerPuntosMapa({
      capa: capaActiva,
      paisIso: this.opcionesActuales.paisIso,
      categoria: this.opcionesActuales.categoria,
      estado: this.opcionesActuales.estado,
      anio: this.opcionesActuales.anio,
      busqueda: this.opcionesActuales.busqueda
    });

    const clusterFactory =
      typeof L.markerClusterGroup === 'function'
        ? L.markerClusterGroup({
            showCoverageOnHover: false,
            maxClusterRadius: 52,
            iconCreateFunction: (cluster: any) => {
              const children = cluster.getAllChildMarkers();
              const hasPry = children.some((m: any) => m.options.capaTipo === 'proyectos');
              const hasPol = children.some((m: any) => m.options.capaTipo === 'politicas');
              const cls =
                hasPry && hasPol
                  ? 'as-cluster-icon--ambos'
                  : hasPol
                    ? 'as-cluster-icon--politicas'
                    : 'as-cluster-icon--proyectos';

              return L.divIcon({
                html: `<div class="as-cluster-icon ${cls}" style="width:42px;height:42px;">${cluster.getChildCount()}</div>`,
                className: '',
                iconSize: L.point(42, 42)
              });
            }
          })
        : L.layerGroup();

    puntos.forEach((pt) => {
      const esPol = pt.capa === 'politicas';
      const iconHtml = `
        <div class="as-marker-pin ${esPol ? 'as-marker-pin--politica' : 'as-marker-pin--proyecto'}" title="${escaparTexto(pt.titulo)}">
          ${esPol ? '📄' : '💧'}
        </div>
      `;

      const icon = L.divIcon({
        html: iconHtml,
        className: '',
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        popupAnchor: [0, -16]
      });

      const marker = L.marker([pt.lat, pt.lng], {
        icon,
        capaTipo: pt.capa,
        puntoData: pt
      });

      marker.bindPopup(renderPopupMapa(pt), { maxWidth: 280 });
      marker.on('click', () => {
        const url = new URL(window.location.href);
        url.searchParams.set('id', pt.id);
        window.history.replaceState({}, '', url.toString());
      });

      this.markersById.set(pt.id, marker);
      clusterFactory.addLayer(marker);
    });

    this.clusterGroup = clusterFactory;
    this.map.addLayer(this.clusterGroup);

    if (this.opcionesActuales.puntoIdSeleccionado) {
      setTimeout(() => {
        this.abrirPuntoPorId(this.opcionesActuales.puntoIdSeleccionado!);
      }, 300);
    }

    this.notificarPuntosEnPantalla();
  }

  private notificarPuntosEnPantalla(): void {
    if (!this.map || !this.opcionesActuales.onVisiblePointsChange) return;
    const bounds = this.map.getBounds();
    const todos = obtenerPuntosMapa({
      capa: this.opcionesActuales.capa,
      paisIso: this.opcionesActuales.paisIso,
      categoria: this.opcionesActuales.categoria,
      estado: this.opcionesActuales.estado,
      anio: this.opcionesActuales.anio,
      busqueda: this.opcionesActuales.busqueda
    });

    const visibles = todos.filter((pt) => bounds.contains([pt.lat, pt.lng]));
    this.opcionesActuales.onVisiblePointsChange(visibles.length > 0 ? visibles : todos);
  }
}

