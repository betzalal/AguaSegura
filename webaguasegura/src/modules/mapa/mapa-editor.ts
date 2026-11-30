/**
 * ============================================================================
 * ARCHIVO: src/modules/mapa/mapa-editor.ts
 * PROPOSITO: Modo Editor del Mapa (Parte 2.2) con tiles OpenStreetMap libres
 *            de API Key y pin SVG personalizado de Agua Segura.
 * ============================================================================
 */

import { obtenerInfoPais } from '../../core/geo-ip';

declare const L: any;

function crearIconoPinAguaSegura() {
  return L.divIcon({
    className: 'as-custom-pin-editor',
    html: `
      <div style="width:34px;height:34px;background:#0284c7;border:3px solid #ffffff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 6px 16px rgba(2,132,199,0.45);display:flex;align-items:center;justify-content:center;">
        <span style="transform:rotate(45deg);font-size:15px;line-height:1;">💧</span>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 34]
  });
}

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

  const paisInicial = obtenerInfoPais(opciones.paisIsoInicial || 'BO');
  const map = L.map(el).setView([paisInicial.lat, paisInicial.lng], paisInicial.zoom || 6);

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(map);

  const marker = L.marker([paisInicial.lat, paisInicial.lng], {
    draggable: true,
    icon: crearIconoPinAguaSegura()
  }).addTo(map);

  setTimeout(() => {
    map.invalidateSize();
  }, 120);

  opciones.onCoordenadasSeleccionadas(
    Number(paisInicial.lat.toFixed(5)),
    Number(paisInicial.lng.toFixed(5))
  );

  map.on('click', (e: any) => {
    const lat = Number(e.latlng.lat.toFixed(5));
    const lng = Number(e.latlng.lng.toFixed(5));
    marker.setLatLng([lat, lng]);
    opciones.onCoordenadasSeleccionadas(lat, lng);
  });

  marker.on('dragend', () => {
    const pos = marker.getLatLng();
    opciones.onCoordenadasSeleccionadas(
      Number(pos.lat.toFixed(5)),
      Number(pos.lng.toFixed(5))
    );
  });

  return {
    centrarEnPais: (iso: string) => {
      const p = obtenerInfoPais(iso);
      map.flyTo([p.lat, p.lng], p.zoom || 6, { duration: 0.7 });
      marker.setLatLng([p.lat, p.lng]);
      opciones.onCoordenadasSeleccionadas(
        Number(p.lat.toFixed(5)),
        Number(p.lng.toFixed(5))
      );
    }
  };
}
