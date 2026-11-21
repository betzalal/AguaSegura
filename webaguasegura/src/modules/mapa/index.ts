/**
 * ============================================================================
 * ARCHIVO: src/modules/mapa/index.ts
 * PROPOSITO: Fachada unificada montarMapa(contenedor, { modo, capa, pais })
 *            según la Parte 2.2 del Documento Maestro.
 *            En Vue.js se envuelve en un componente <MapaAgua.vue> que llama
 *            a esta misma función.
 * ============================================================================
 */

import { montarMapaHero } from './mapa-hero';
import { ControladorMapaCompleto, MapaCompletoOpciones } from './mapa-completo';
import { montarMapaEditor } from './mapa-editor';

export interface MontarMapaConfig {
  modo: 'hero' | 'completo' | 'editor';
  capa?: 'proyectos' | 'politicas' | 'ambos';
  pais?: string;
  opcionesCompleto?: MapaCompletoOpciones;
  onCoordenadasEditor?: (lat: number, lng: number) => void;
}

export function montarMapa(
  contenedorOrId: HTMLElement | string,
  config: MontarMapaConfig
): { controladorCompleto?: ControladorMapaCompleto; centrarEnPais?: (iso: string) => void } {
  const el =
    typeof contenedorOrId === 'string'
      ? document.getElementById(contenedorOrId)
      : contenedorOrId;

  if (!el) return {};

  if (config.modo === 'hero') {
    montarMapaHero(el);
    return {};
  }

  if (config.modo === 'editor') {
    const id = el.id || 'as-editor-map-canvas';
    el.id = id;
    const editorCtrl = montarMapaEditor(id, {
      paisIsoInicial: config.pais || 'BO',
      onCoordenadasSeleccionadas: config.onCoordenadasEditor || (() => {})
    });
    return { centrarEnPais: editorCtrl.centrarEnPais };
  }

  const id = el.id || 'as-leaflet-map';
  el.id = id;
  const ctrl = new ControladorMapaCompleto();
  ctrl.montar(id, {
    capa: config.capa || 'ambos',
    paisIso: config.pais,
    ...config.opcionesCompleto
  });

  return { controladorCompleto: ctrl };
}

