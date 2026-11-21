/**
 * ============================================================================
 * ARCHIVO: src/modules/mapa/mapa-editor.ts
 * PROPOSITO: Modo Editor del Mapa (Parte 2.2):
 *            En el Panel del Colaborador, permite hacer clic en el mapa o
 *            elegir un país para rellenar automáticamente Latitud y Longitud.
 * ============================================================================
 */

import { obtenerPaisPorIso } from '../../core/db';

declare const L: any;

export function montarMapaEditor(
  contenedorId: string,
  opciones: {
    paisIsoInicial: string;
    onCoordenadasSeleccionadas: (lat: number, lng: number) => void;
  }
): { centrarEnPais: (iso: string) => void } {
  const el = document.getElementById(contenedorId);
  if (!el || typeof L === 'undefined') {
    return { centrarEnPais: () => {} };
  }

  const paisInicial = obtenerPaisPorIso(opciones.paisIsoInicial) || obtenerPaisPorIso('BO')!;
  const map = L.map(el).setView([paisInicial.centro.lat, paisInicial.centro.lng], paisInicial.zoom);

  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    maxZoom: 18
  }).addTo(map);

  let marker = L.marker([paisInicial.centro.lat, paisInicial.centro.lng], {
    draggable: true
  }).addTo(map);

  opciones.onCoordenadasSeleccionadas(
    Number(paisInicial.centro.lat.toFixed(4)),
    Number(paisInicial.centro.lng.toFixed(4))
  );

  map.on('click', (e: any) => {
    const lat = Number(e.latlng.lat.toFixed(4));
    const lng = Number(e.latlng.lng.toFixed(4));
    marker.setLatLng([lat, lng]);
    opciones.onCoordenadasSeleccionadas(lat, lng);
  });

  marker.on('dragend', () => {
    const pos = marker.getLatLng();
    opciones.onCoordenadasSeleccionadas(
      Number(pos.lat.toFixed(4)),
      Number(pos.lng.toFixed(4))
    );
  });

  return {
    centrarEnPais: (iso: string) => {
      const p = obtenerPaisPorIso(iso);
      if (!p) return;
      map.flyTo([p.centro.lat, p.centro.lng], p.zoom, { duration: 0.7 });
      marker.setLatLng([p.centro.lat, p.centro.lng]);
      opciones.onCoordenadasSeleccionadas(
        Number(p.centro.lat.toFixed(4)),
        Number(p.centro.lng.toFixed(4))
      );
    }
  };
}

