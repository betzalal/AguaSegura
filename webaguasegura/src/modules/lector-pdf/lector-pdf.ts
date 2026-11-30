/**
 * ============================================================================
 * ARCHIVO: src/modules/lector-pdf/lector-pdf.ts
 * PROPOSITO: Lector PDF Minimalista y Nativo (Renderizado directo en Canvas).
 *            - Sin cuadros negros ni barras feas de Acrobat.
 *            - Páginas continuas para bajar con el scroll principal.
 *            - Cuadro simpático en la izquierda para seleccionar páginas.
 *            - Buscador de palabras con contador y salto entre páginas coincidentes.
 * ============================================================================
 */

import './lector-pdf.css';
import * as pdfjsLib from 'pdfjs-dist';

// Configuración del worker de PDF.js
pdfjsLib.GlobalWorkerOptions.workerSrc =
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

export interface LectorPdfOpciones {
  url: string;
  titulo: string;
  nombreArchivoDescarga?: string;
  onCambiarArchivo?: (file: File) => void;
}

export async function montarLectorPdfMinimalista(
  contenedor: HTMLElement,
  opciones: LectorPdfOpciones
): Promise<{ destruir: () => void }> {
  contenedor.innerHTML = `
    <div class="as-pdf-loading-box">
      <div class="as-pdf-spinner"></div>
      <div style="font-size:0.88rem;font-weight:700;">Abriendo documento «${opciones.titulo}»...</div>
      <div style="font-size:0.76rem;color:#64748b;">Renderizando páginas en alta resolución...</div>
    </div>
  `;

  let pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
  let zoomActual = 1.35;
  let paginaActual = 1;
  let sidebarAbierto = true;
  let observer: IntersectionObserver | null = null;

  // Estado del buscador de palabras
  interface CoincidenciaBusqueda {
    numPagina: number;
    extracto: string;
  }
  let textoPaginas: { num: number; texto: string }[] = [];
  let coincidenciasBusqueda: CoincidenciaBusqueda[] = [];
  let indiceCoincidenciaActual = 0;

  try {
    const loadingTask = pdfjsLib.getDocument(opciones.url);
    pdfDoc = await loadingTask.promise;
  } catch (err: any) {
    contenedor.innerHTML = `
      <div style="border:2px dashed #cbd5e1;border-radius:16px;padding:3rem 2rem;text-align:center;background:#ffffff;">
        <div style="font-size:2rem;margin-bottom:0.5rem;">⚠️</div>
        <h4 style="color:#0f2738;margin:0 0 0.5rem;">No se pudo cargar el archivo PDF</h4>
        <p style="font-size:0.84rem;color:#64748b;max-width:480px;margin:0 auto 1.25rem;">
          ${err.message || 'El documento no está disponible o el enlace ha caducado.'}
        </p>
        <label class="as-btn as-btn--primary as-btn--sm" style="cursor:pointer;">
          📄 Seleccionar otro archivo PDF
          <input type="file" id="pdf-fallback-input" accept=".pdf" style="display:none;" />
        </label>
      </div>
    `;
    contenedor.querySelector('#pdf-fallback-input')?.addEventListener('change', (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file && opciones.onCambiarArchivo) {
        opciones.onCambiarArchivo(file);
      }
    });
    return { destruir: () => {} };
  }

  const totalPaginas = pdfDoc.numPages;

  contenedor.innerHTML = `
    <div class="as-pdf-reader" id="as-pdf-reader-root">
      <!-- 1. Cuadro simpático a la izquierda (Drawer de navegación de páginas) -->
      <aside class="as-pdf-sidebar" id="pdf-sidebar">
        <div class="as-pdf-sidebar__header">
          <span class="as-pdf-sidebar__title">📑 Páginas (${totalPaginas})</span>
          <button type="button" class="as-pdf-sidebar__close" id="pdf-sidebar-close" title="Ocultar cuadro">✕</button>
        </div>
        <div class="as-pdf-sidebar__list" id="pdf-sidebar-pages-list">
          ${Array.from({ length: totalPaginas }, (_, i) => i + 1)
            .map(
              (p) => `
              <button type="button" class="as-pdf-sidebar__item ${p === 1 ? 'is-active' : ''}" data-nav-page="${p}">
                <span>📄 Página ${p}</span>
                <span style="font-size:0.72rem;opacity:0.8;">#${p}</span>
              </button>
            `
            )
            .join('')}
        </div>
      </aside>

      <!-- 2. Barra de herramientas flotante / sticky -->
      <div class="as-pdf-toolbar">
        <!-- Grupo Izquierdo: Botón para abrir el cuadro simpático -->
        <div class="as-pdf-toolbar__group">
          <button type="button" class="as-pdf-toggle-sidebar-btn" id="pdf-toggle-sidebar-btn" title="Abrir cuadro de páginas">
            📑 <span>Páginas (${totalPaginas})</span>
          </button>
        </div>

        <!-- Grupo Centro: Buscador de palabras en el documento -->
        <div class="as-pdf-toolbar__group">
          <div class="as-pdf-search">
            <span style="font-size:0.8rem;">🔍</span>
            <input
              type="text"
              class="as-pdf-search__input"
              id="pdf-search-input"
              placeholder="Buscar palabra..."
            />
            <span class="as-pdf-search__status" id="pdf-search-status"></span>
            <button type="button" class="as-pdf-search__btn" id="pdf-search-prev" title="Coincidencia anterior">◀</button>
            <button type="button" class="as-pdf-search__btn" id="pdf-search-next" title="Coincidencia siguiente">▶</button>
          </div>
        </div>

        <!-- Grupo Derecho: Indicador de Página actual, Zoom y Descarga -->
        <div class="as-pdf-toolbar__group">
          <div class="as-pdf-page-pill" id="pdf-page-indicator">
            Página 1 de ${totalPaginas}
          </div>
          <button type="button" class="as-pdf-zoom-btn" id="pdf-zoom-out" title="Reducir zoom">−</button>
          <button type="button" class="as-pdf-zoom-btn" id="pdf-zoom-in" title="Aumentar zoom">+</button>
          <a
            href="${opciones.url}"
            download="${opciones.nombreArchivoDescarga || `${opciones.titulo}.pdf`}"
            class="as-btn as-btn--primary as-btn--sm"
            style="padding:0.28rem 0.65rem;font-size:0.78rem;"
            title="Descargar archivo PDF"
          >
            📥 Descargar
          </a>
        </div>
      </div>

      <!-- 3. Contenedor de páginas de papel continuas -->
      <div class="as-pdf-pages-feed" id="pdf-pages-feed">
        ${Array.from({ length: totalPaginas }, (_, i) => i + 1)
          .map(
            (p) => `
            <div class="as-pdf-page-card" id="pdf-page-wrap-${p}" data-page-number="${p}">
              <div id="pdf-page-highlight-${p}" style="display:none;" class="as-pdf-page-highlight-badge">
                🔍 Coincidencia encontrada
              </div>
              <canvas class="as-pdf-page-canvas" id="pdf-canvas-${p}"></canvas>
              <div class="as-pdf-page-footer">
                <span>«${opciones.titulo}»</span>
                <span>Página ${p} de ${totalPaginas}</span>
              </div>
            </div>
          `
          )
          .join('')}
      </div>
    </div>
  `;

  // Renderizar cada página en su respectivo canvas
  const renderizarPagina = async (numPagina: number) => {
    if (!pdfDoc) return;
    const page = await pdfDoc.getPage(numPagina);
    const canvas = document.getElementById(`pdf-canvas-${numPagina}`) as HTMLCanvasElement | null;
    if (!canvas) return;

    const viewport = page.getViewport({ scale: zoomActual });
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Alta resolución (Retina / 4K)
    const outputScale = window.devicePixelRatio || 1;
    canvas.width = Math.floor(viewport.width * outputScale);
    canvas.height = Math.floor(viewport.height * outputScale);
    canvas.style.width = `${Math.floor(viewport.width)}px`;
    canvas.style.height = `${Math.floor(viewport.height)}px`;

    const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined;

    const renderContext = {
      canvasContext: ctx,
      transform,
      viewport
    };
    await page.render(renderContext).promise;

    // Extraer texto en segundo plano para el buscador de palabras
    if (!textoPaginas.some((t) => t.num === numPagina)) {
      page.getTextContent().then((tc) => {
        const str = tc.items.map((it: any) => it.str || '').join(' ');
        textoPaginas.push({ num: numPagina, texto: str });
      });
    }
  };

  // Renderizar las páginas progresivamente
  const renderizarTodasLasPaginas = async () => {
    for (let p = 1; p <= totalPaginas; p++) {
      await renderizarPagina(p);
    }
  };
  renderizarTodasLasPaginas();

  // Elementos UI
  const sidebarEl = contenedor.querySelector('#pdf-sidebar') as HTMLElement;
  const sidebarBtn = contenedor.querySelector('#pdf-toggle-sidebar-btn') as HTMLButtonElement;
  const sidebarClose = contenedor.querySelector('#pdf-sidebar-close') as HTMLButtonElement;
  const pageIndicator = contenedor.querySelector('#pdf-page-indicator') as HTMLElement;
  const searchInput = contenedor.querySelector('#pdf-search-input') as HTMLInputElement;
  const searchStatus = contenedor.querySelector('#pdf-search-status') as HTMLElement;
  const searchPrev = contenedor.querySelector('#pdf-search-prev') as HTMLButtonElement;
  const searchNext = contenedor.querySelector('#pdf-search-next') as HTMLButtonElement;
  const zoomInBtn = contenedor.querySelector('#pdf-zoom-in') as HTMLButtonElement;
  const zoomOutBtn = contenedor.querySelector('#pdf-zoom-out') as HTMLButtonElement;

  // Control del cuadro simpático de la izquierda
  const toggleSidebar = (abrir?: boolean) => {
    sidebarAbierto = abrir !== undefined ? abrir : !sidebarAbierto;
    sidebarEl.classList.toggle('is-hidden', !sidebarAbierto);
  };
  sidebarBtn?.addEventListener('click', () => toggleSidebar());
  sidebarClose?.addEventListener('click', () => toggleSidebar(false));

  // Navegación desde el cuadro simpático
  const itemsLista = contenedor.querySelectorAll<HTMLButtonElement>('[data-nav-page]');
  itemsLista.forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = Number(btn.getAttribute('data-nav-page'));
      const targetWrap = document.getElementById(`pdf-page-wrap-${p}`);
      if (targetWrap) {
        targetWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Zoom
  zoomInBtn?.addEventListener('click', () => {
    if (zoomActual < 2.2) {
      zoomActual = Number((zoomActual + 0.2).toFixed(1));
      renderizarTodasLasPaginas();
    }
  });
  zoomOutBtn?.addEventListener('click', () => {
    if (zoomActual > 0.8) {
      zoomActual = Number((zoomActual - 0.2).toFixed(1));
      renderizarTodasLasPaginas();
    }
  });

  // IntersectionObserver para detectar qué página está viendo el usuario al hacer scroll
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const p = Number((entry.target as HTMLElement).getAttribute('data-page-number'));
          if (p && p !== paginaActual) {
            paginaActual = p;
            if (pageIndicator) {
              pageIndicator.textContent = `Página ${p} de ${totalPaginas}`;
            }
            itemsLista.forEach((item) => {
              const itemP = Number(item.getAttribute('data-nav-page'));
              item.classList.toggle('is-active', itemP === p);
            });
          }
        }
      });
    },
    { threshold: 0.35 }
  );

  contenedor.querySelectorAll('.as-pdf-page-card').forEach((card) => {
    observer?.observe(card);
  });

  // =========================================================================
  // BUSCADOR DE PALABRAS EN EL DOCUMENTO
  // =========================================================================
  const limpiarResaltados = () => {
    contenedor.querySelectorAll('.as-pdf-page-highlight-badge').forEach((badge) => {
      (badge as HTMLElement).style.display = 'none';
    });
  };

  const ejecutarBusqueda = () => {
    limpiarResaltados();
    const query = searchInput.value.trim().toLowerCase();
    if (!query || query.length < 2) {
      searchStatus.textContent = '';
      coincidenciasBusqueda = [];
      indiceCoincidenciaActual = 0;
      return;
    }

    coincidenciasBusqueda = [];
    textoPaginas.forEach((item) => {
      const idx = item.texto.toLowerCase().indexOf(query);
      if (idx !== -1) {
        const inicio = Math.max(0, idx - 20);
        const extracto = item.texto.slice(inicio, inicio + 60);
        coincidenciasBusqueda.push({ numPagina: item.num, extracto });
      }
    });

    if (coincidenciasBusqueda.length > 0) {
      indiceCoincidenciaActual = 0;
      saltarACoincidencia(0);
    } else {
      searchStatus.textContent = '0 encontrados';
    }
  };

  const saltarACoincidencia = (index: number) => {
    if (coincidenciasBusqueda.length === 0) return;
    limpiarResaltados();

    indiceCoincidenciaActual = (index + coincidenciasBusqueda.length) % coincidenciasBusqueda.length;
    const item = coincidenciasBusqueda[indiceCoincidenciaActual];

    searchStatus.textContent = `${indiceCoincidenciaActual + 1} de ${coincidenciasBusqueda.length}`;

    const badge = document.getElementById(`pdf-page-highlight-${item.numPagina}`);
    if (badge) {
      badge.style.display = 'block';
      badge.textContent = `🔍 "${searchInput.value.trim()}" en pág. ${item.numPagina}`;
    }

    const wrap = document.getElementById(`pdf-page-wrap-${item.numPagina}`);
    wrap?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  searchInput?.addEventListener('input', ejecutarBusqueda);
  searchNext?.addEventListener('click', () => saltarACoincidencia(indiceCoincidenciaActual + 1));
  searchPrev?.addEventListener('click', () => saltarACoincidencia(indiceCoincidenciaActual - 1));

  return {
    destruir: () => {
      observer?.disconnect();
    }
  };
}
