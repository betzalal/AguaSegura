/**
 * ============================================================================
 * ARCHIVO: src/pages/mapa.ts
 * PROPOSITO: Página Mapa (Parte 1.4 del Documento Maestro):
 *            - Cabecera clara y controles: Pestañas [Proyectos] [Políticas]
 *              [Ambos], buscador de país, filtros (categoría, estado, año) y
 *              botón Mi ubicación.
 *            - Sincroniza URL (?capa=proyectos&pais=PE&id=...) para compartir.
 *            - Lista lateral con los puntos visibles en pantalla.
 *            - Barra inferior de colaboradores ("Tienes permiso para agregar
 *              puntos en [país]. Agregar proyecto · Agregar política" o aviso
 *              de ingreso).
 *            - Bloques de texto inferiores conservados de las capturas 2 y 3.
 *            - Conmutador opcional para abrir el microservicio VPS PM2 en iframe
 *              (C:\apps\aguasegura\mapa) y escuchar eventos bridge.js.
 * ============================================================================
 */

import '../styles/compartido.css';
import './mapa.css';
import '../modules/mapa/estilos-mapa.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
import { montarMapa } from '../modules/mapa';
import { obtenerPaises, obtenerConfigSitio } from '../core/db';
import { obtenerUsuarioActual } from '../core/auth';
import { puedeAccederAlPanel } from '../core/roles';
import { PuntoMapa } from '../core/tipos';
import { escaparTexto } from '../core/firebase';

function inicializarPaginaMapa(): void {
  montarHeader('mapa');
  montarFooter({ mostrarBandaSuscripcion: true });

  const mainEl = document.getElementById('app-main');
  if (!mainEl) return;

  const params = new URLSearchParams(window.location.search);
  let capaActiva = (params.get('capa') as 'proyectos' | 'politicas' | 'ambos') || 'ambos';
  if (!['proyectos', 'politicas', 'ambos'].includes(capaActiva)) capaActiva = 'ambos';

  let paisActivo = (params.get('pais') || '').toUpperCase();
  let categoriaActiva = params.get('categoria') || '';
  let estadoActivo = params.get('estado') || '';
  let anioActivo = params.get('anio') ? Number(params.get('anio')) : undefined;
  let busquedaActiva = params.get('q') || '';
  const puntoIdInicial = params.get('id') || undefined;

  const paises = obtenerPaises();
  const usuario = obtenerUsuarioActual();
  const configSitio = obtenerConfigSitio();

  const barraColaboradorHtml =
    usuario && puedeAccederAlPanel(usuario)
      ? `
        <div class="as-collab-bottom-bar">
          <div>
            <strong>✅ Tienes permiso para agregar puntos en ${escaparTexto(usuario.paisesAsignados.join(', ') || 'la región')}.</strong>
            <span style="font-size:0.86rem;opacity:0.85;margin-left:0.5rem;">Cada punto publicado genera su historia completa.</span>
          </div>
          <div style="display:flex;gap:0.65rem;">
            <a href="/panel.html?tab=nuevo-proyecto" class="as-btn as-btn--primary as-btn--sm">💧 Agregar proyecto</a>
            <a href="/panel.html?tab=nueva-politica" class="as-btn as-btn--ghost-light as-btn--sm">⚖️ Agregar política</a>
          </div>
        </div>
      `
      : `
        <div class="as-collab-bottom-bar">
          <div>
            <strong>¿Tienes un proyecto o una política para compartir?</strong>
            <span style="font-size:0.88rem;opacity:0.85;margin-left:0.4rem;">Ayuda a que otros países conozcan las soluciones que funcionan en tu territorio.</span>
          </div>
          <a href="/ingresar.html" class="as-btn as-btn--primary as-btn--sm">Ingresa para agregarlo →</a>
        </div>
      `;

  mainEl.innerHTML = `
    <section class="as-section as-section--white" style="padding-bottom:2rem;">
      <div class="as-container">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:1.5rem;">
          <div style="max-width:760px;">
            <span class="as-eyebrow">OBSERVATORIO CARTOGRÁFICO INTERACTIVO</span>
            <h1>Explora el estado del agua en el mundo</h1>
            <p class="as-section-subtitle">
              En este mapa descubres cómo se enfrenta hoy el reto del agua. Hay dos capas: los proyectos que se están llevando a cabo y las políticas que los respaldan. Elige una, acércate a un país y encuentra soluciones que otras comunidades ya están probando.
            </p>
          </div>
        </div>
      </div>
    </section>

    <section class="as-section" style="padding-top:1.5rem;">
      <div class="as-container">
        <!-- Controles encima del mapa (Parte 1.4) -->
        <div class="as-map-controls-bar">
          <div class="as-layer-tabs" role="tablist" aria-label="Capas del mapa">
            <button type="button" class="as-layer-tab ${capaActiva === 'proyectos' ? 'is-active' : ''}" data-capa="proyectos">
              💧 Proyectos
            </button>
            <button type="button" class="as-layer-tab ${capaActiva === 'politicas' ? 'is-active' : ''}" data-capa="politicas">
              ⚖️ Políticas
            </button>
            <button type="button" class="as-layer-tab ${capaActiva === 'ambos' ? 'is-active' : ''}" data-capa="ambos">
              🌐 Ambos
            </button>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:0.6rem;flex:1;justify-content:flex-end;">
            <select id="map-filter-pais" class="as-select" style="width:auto;min-width:165px;" aria-label="Buscador de país">
              <option value="">🌎 Todos los países</option>
              ${paises
                .map(
                  (p) =>
                    `<option value="${p.iso2}" ${paisActivo === p.iso2 ? 'selected' : ''}>${escaparTexto(p.nombre)} (${p.totales.proyectos + p.totales.politicas})</option>`
                )
                .join('')}
            </select>

            <select id="map-filter-categoria" class="as-select" style="width:auto;min-width:155px;" aria-label="Categoría">
              <option value="">Categoría: Todas</option>
              <option value="lluvia" ${categoriaActiva === 'lluvia' ? 'selected' : ''}>Cosecha de lluvia</option>
              <option value="filtracion" ${categoriaActiva === 'filtracion' ? 'selected' : ''}>Filtración doméstica</option>
              <option value="riego" ${categoriaActiva === 'riego' ? 'selected' : ''}>Riego tecnificado</option>
              <option value="saneamiento" ${categoriaActiva === 'saneamiento' ? 'selected' : ''}>Saneamiento</option>
              <option value="reuso" ${categoriaActiva === 'reuso' ? 'selected' : ''}>Reúso de aguas</option>
              <option value="cuencas" ${categoriaActiva === 'cuencas' ? 'selected' : ''}>Cuencas y monitoreo</option>
            </select>

            <select id="map-filter-estado" class="as-select" style="width:auto;min-width:145px;" aria-label="Estado">
              <option value="">Estado: Todos</option>
              <option value="planificado" ${estadoActivo === 'planificado' ? 'selected' : ''}>Planificado</option>
              <option value="en_ejecucion" ${estadoActivo === 'en_ejecucion' ? 'selected' : ''}>En ejecución</option>
              <option value="finalizado" ${estadoActivo === 'finalizado' ? 'selected' : ''}>Finalizado</option>
              </select>

            <select id="map-filter-anio" class="as-select" style="width:auto;min-width:115px;" aria-label="Año">
              <option value="">Año: Todos</option>
              <option value="2026" ${anioActivo === 2026 ? 'selected' : ''}>2026</option>
              <option value="2025" ${anioActivo === 2025 ? 'selected' : ''}>2025</option>
              <option value="2024" ${anioActivo === 2024 ? 'selected' : ''}>2024</option>
            </select>

            <button type="button" id="map-my-location-btn" class="as-btn as-btn--secondary as-btn--sm">
              📍 Mi ubicación
            </button>
          </div>
        </div>

        <!-- Contenedor opcional del iframe VPS (PM2) -->
        <div id="vps-iframe-wrapper" style="display:none;margin-bottom:1.5rem;">
          <div class="as-alert as-alert--info" style="display:flex;justify-content:space-between;align-items:center;">
            <span>Conectado al servicio VPS por puente <code>bridge.js</code> (<code>${escaparTexto(configSitio.urlServicioMapaVps)}/map.html?embed=1</code>).</span>
            <a href="${escaparTexto(configSitio.urlServicioMapaVps)}/ranking.html" target="_blank" rel="noopener" style="font-weight:700;">Abrir Comparador -5 a +5 en pestaña →</a>
          </div>
          <iframe
            id="vps-map-iframe"
            src="about:blank"
            style="width:100%;height:600px;border:1px solid var(--color-borde);border-radius:var(--radius-md);background:#0B1F33;"
            title="Visor Mapa VPS Agua Segura"
          ></iframe>
        </div>

        <!-- Espacio de trabajo: Mapa Leaflet + Lista lateral sincronizada -->
        <div class="as-map-workspace" id="native-map-workspace">
          <div class="as-map-canvas-container">
            <div id="as-leaflet-map"></div>
          </div>

          <aside class="as-map-sidebar" aria-label="Puntos visibles en pantalla">
            <div class="as-map-sidebar__head">
              <span>Puntos en esta vista</span>
              <span id="sidebar-points-count" class="as-badge as-badge--avance">0</span>
            </div>
            <div class="as-map-sidebar__list" id="map-visible-list"></div>
          </aside>
        </div>

        <!-- Barra inferior para colaboradores (Parte 1.4) -->
        ${barraColaboradorHtml}
      </div>
    </section>

    <!-- Bloques de texto debajo del mapa (Parte 1.4, conservando la estructura de las capturas 2 y 3) -->
    <section class="as-section as-section--white">
      <div class="as-container">
        <div class="as-grid-2">
          <article class="as-card" style="border-top:4px solid var(--color-ambar-politicas);">
            <span class="as-eyebrow" style="color:#9c6109;">MARCOS REGULATORIOS EN LA REGIÓN</span>
            <h2>Políticas integrales de gestión del agua en América</h2>
            <p style="margin-top:0.85rem;color:var(--color-gris-pizarra);">
              En América, la gestión de los recursos hídricos incluye la conservación de cuencas hidrográficas y el desarrollo de infraestructura de agua potable y saneamiento. Bolivia, México, Brasil, Argentina, Perú, Chile y Colombia, entre otros, han implementado políticas que priorizan la sostenibilidad, la resiliencia y la participación comunitaria. Estas políticas buscan garantizar el acceso equitativo al agua potable y enfrentar los desafíos del cambio climático.
            </p>
            <div style="margin-top:1.25rem;">
              <a href="/noticias.html?tipo=politica" class="as-btn as-btn--secondary as-btn--sm">
                Explorar todas las políticas →
              </a>
            </div>
          </article>

          <article class="as-card" style="border-top:4px solid var(--color-cian-proyectos);">
            <span class="as-eyebrow">ACCIONES CONCRETAS EN TERRITORIO</span>
            <h2>Proyectos de agua en América</h2>
            <p style="margin-top:0.85rem;color:var(--color-gris-pizarra);">
              En toda América, los países implementan proyectos innovadores para mejorar la gestión del agua, garantizar el acceso a agua potable y promover la salud. Abarcan desde la construcción de infraestructura para el saneamiento hasta la potabilización y la conservación de cuencas. Cada proyecto responde a las necesidades de su territorio y enfrenta desafíos como la escasez, la contaminación y el cambio climático.
            </p>
            <div style="margin-top:1.25rem;">
              <a href="/noticias.html?tipo=proyecto" class="as-btn as-btn--secondary as-btn--sm">
                Explorar todos los proyectos →
              </a>
            </div>
          </article>
        </div>
      </div>
    </section>
  `;

  const listEl = document.getElementById('map-visible-list');
  const countEl = document.getElementById('sidebar-points-count');

  const pintarListaLateral = (puntos: PuntoMapa[]) => {
    if (!listEl || !countEl) return;
    countEl.textContent = String(puntos.length);

    if (puntos.length === 0) {
      listEl.innerHTML = `<div style="padding:1rem;color:var(--color-texto-secundario);font-size:0.88rem;">No hay puntos con estos filtros en esta zona. Prueba ampliar el mapa o cambiar de capa.</div>`;
      return;
    }

    listEl.innerHTML = puntos
      .map(
        (pt) => `
        <div class="as-map-point-item" data-point-id="${escaparTexto(pt.id)}">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.3rem;">
            <span class="as-badge ${pt.capa === 'politicas' ? 'as-badge--politica' : 'as-badge--proyecto'}">
              ${pt.capa === 'politicas' ? '⚖️ Política' : '💧 Proyecto'}
            </span>
            <span style="font-size:0.74rem;font-weight:700;color:var(--color-texto-secundario);">
              ${escaparTexto(pt.paisIso)} · ${escaparTexto(pt.codigo)}
            </span>
          </div>
          <h4 style="font-size:0.95rem;margin-bottom:0.25rem;">${escaparTexto(pt.titulo)}</h4>
          <div style="font-size:0.78rem;color:var(--color-texto-secundario);margin-bottom:0.45rem;">
            📍 ${escaparTexto(pt.lugar)}
          </div>
          <a href="/noticia.html?slug=${encodeURIComponent(pt.noticiaSlug)}" style="font-size:0.8rem;font-weight:700;">
            Leer la historia →
          </a>
        </div>
      `
      )
      .join('');
  };

  // Montar el módulo del mapa en modo completo (Parte 2.2)
  const { controladorCompleto } = montarMapa('as-leaflet-map', {
    modo: 'completo',
    capa: capaActiva,
    pais: paisActivo,
    opcionesCompleto: {
      categoria: categoriaActiva || undefined,
      estado: estadoActivo || undefined,
      anio: anioActivo,
      busqueda: busquedaActiva || undefined,
      puntoIdSeleccionado: puntoIdInicial,
      onVisiblePointsChange: pintarListaLateral
    }
  });

  const sincronizarUrl = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('capa', capaActiva);
    if (paisActivo) url.searchParams.set('pais', paisActivo);
    else url.searchParams.delete('pais');
    if (categoriaActiva) url.searchParams.set('categoria', categoriaActiva);
    else url.searchParams.delete('categoria');
    if (estadoActivo) url.searchParams.set('estado', estadoActivo);
    else url.searchParams.delete('estado');
    if (anioActivo) url.searchParams.set('anio', String(anioActivo));
    else url.searchParams.delete('anio');

    window.history.replaceState({}, '', url.toString());

    controladorCompleto?.actualizarFiltros({
      capa: capaActiva,
      paisIso: paisActivo || undefined,
      categoria: categoriaActiva || undefined,
      estado: estadoActivo || undefined,
      anio: anioActivo
    });

    // Si el iframe VPS está activo, enviar comando postMessage (bridge.js)
    const iframe = document.getElementById('vps-map-iframe') as HTMLIFrameElement | null;
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.postMessage(
        { type: 'set_capa', payload: { slug: capaActiva === 'ambos' ? '' : capaActiva } },
        '*'
      );
      if (paisActivo) {
        iframe.contentWindow.postMessage({ type: 'set_pais', payload: { iso: paisActivo } }, '*');
      }
    }
  };

  // Eventos de controles
  document.querySelectorAll('.as-layer-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.as-layer-tab').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      capaActiva = (btn.getAttribute('data-capa') as 'proyectos' | 'politicas' | 'ambos') || 'ambos';
      sincronizarUrl();
    });
  });

  document.getElementById('map-filter-pais')?.addEventListener('change', (e) => {
    paisActivo = (e.target as HTMLSelectElement).value;
    sincronizarUrl();
  });

  document.getElementById('map-filter-categoria')?.addEventListener('change', (e) => {
    categoriaActiva = (e.target as HTMLSelectElement).value;
    sincronizarUrl();
  });

  document.getElementById('map-filter-estado')?.addEventListener('change', (e) => {
    estadoActivo = (e.target as HTMLSelectElement).value;
    sincronizarUrl();
  });

  document.getElementById('map-filter-anio')?.addEventListener('change', (e) => {
    const val = (e.target as HTMLSelectElement).value;
    anioActivo = val ? Number(val) : undefined;
    sincronizarUrl();
  });

  document.getElementById('map-my-location-btn')?.addEventListener('click', () => {
    controladorCompleto?.centrarEnMiUbicacion();
  });

  listEl?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target.tagName.toLowerCase() === 'a') return;
    const item = target.closest('[data-point-id]');
    if (!item) return;
    const id = item.getAttribute('data-point-id');
    if (id) controladorCompleto?.abrirPuntoPorId(id);
  });

  // Conmutador opcional con el microservicio VPS en C:\apps\aguasegura\mapa
  const toggleVpsBtn = document.getElementById('toggle-vps-iframe-btn');
  const vpsWrapper = document.getElementById('vps-iframe-wrapper');
  const nativeWorkspace = document.getElementById('native-map-workspace');
  const vpsIframe = document.getElementById('vps-map-iframe') as HTMLIFrameElement | null;
  let vpsAbierto = false;

  toggleVpsBtn?.addEventListener('click', () => {
    vpsAbierto = !vpsAbierto;
    if (vpsWrapper && nativeWorkspace && vpsIframe) {
      vpsWrapper.style.display = vpsAbierto ? 'block' : 'none';
      nativeWorkspace.style.display = vpsAbierto ? 'none' : 'grid';
      if (vpsAbierto) {
        const capaParam = capaActiva === 'ambos' ? '' : capaActiva;
        vpsIframe.src = `${configSitio.urlServicioMapaVps}/map.html?embed=1&filtros=1&capa=${capaParam}&pais=${paisActivo}`;
      }
    }
  });

  // Escuchar eventos salientes de bridge.js desde el iframe VPS (abrir_historia) con validación de origen
  window.addEventListener('message', (event) => {
    try {
      const vpsOrigin = new URL(configSitio.urlServicioMapaVps).origin;
      if (event.origin !== window.location.origin && event.origin !== vpsOrigin) return;
    } catch {
      if (event.origin !== window.location.origin) return;
    }
    const msg = event.data;
    if (!msg || msg.source !== 'agua-segura-visor') return;
    if (msg.type === 'abrir_historia' && typeof msg.payload?.noticia_slug === 'string') {
      window.location.href = `/noticia.html?slug=${encodeURIComponent(msg.payload.noticia_slug)}`;
    }
  });
}

document.addEventListener('DOMContentLoaded', inicializarPaginaMapa);

