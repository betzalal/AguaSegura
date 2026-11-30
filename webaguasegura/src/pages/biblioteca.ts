/**
 * ============================================================================
 * ARCHIVO: src/pages/biblioteca.ts
 * PROPOSITO: Experiencia interactiva de la Biblioteca del Agua (/biblioteca.html):
 *            - VISTA 1: Mosaico de 10x3 cuadrados sobre el video de YouTube en
 *              autoplay. Se abren de 3 en 3 libros/proyectos (con solo 3
 *              cuadros borrosos de transición para los siguientes 3 libros).
 *            - VISTA 2 (CUANDO ABRIMOS UNO DE LOS LIBROS — TODO EN UNA SOLA
 *              PÁGINA CONTINUA DIVIDIDA EN 5 PARTES, como en las Imágenes 1, 2 y 3):
 *              * Parte 1: La imagen de fondo del libro/proyecto con amplio
 *                espacio libre arriba para que se aprecie la imagen antes de
 *                que empiece el bloque borroso.
 *              * Parte 2: Lo que está encima de la imagen (panel borroso con el
 *                autor en letras pequeñas arriba y el nombre del libro o proyecto).
 *              * Parte 3: Los rectángulos de proporciones elegantes y esbeltas
 *                (si el proyecto tiene 3 fases, ej. 2026-2030 / 2030 / 2033,
 *                suben los 3; si es un libro normal con 1 solo detalle, solo 1).
 *              * Parte 4: La barra "Continuar a la lectura" con regla graduada.
 *                Al bajar al libro, el menú superior desaparece y esta barra se
 *                queda fija arriba acompañando la lectura, avanzando con cuánto
 *                se avanzó y cuánto le falta al lector por terminar.
 *              * Parte 5: El libro debajo (en la misma vista continua) con su
 *                título, imagen y contenido completo al centro, y a la DERECHA
 *                acompañando al lector en todo el camino: el nombre del libro,
 *                el autor, el país y el botón "Descargarlo".
 * ============================================================================
 */

import './biblioteca.css';

import { renderChipPais } from '../components/chip-pais';
import {
  obtenerBiblioteca,
  obtenerProyectos,
  obtenerNoticias,
  obtenerPaises,
  obtenerPaisPorIso,
  obtenerConfigSitio
} from '../core/db';
import { escaparTexto } from '../core/firebase';
import { DetalleLibroBiblioteca, DocumentoBiblioteca, Proyecto } from '../core/tipos';
import {
  fetchDocumentosBiblioteca,
  resolveMediaUrl,
  type DocumentoBibliotecaDjango
} from '../core/api';
import { guardarPdfEnIdb, obtenerCualquierPdfDeIdb } from '../core/idb-storage';

function mapearDocumentoBibliotecaApi(d: DocumentoBibliotecaDjango, idx: number): ItemBibliotecaUnificado {
  const numStr = String(idx + 1).padStart(2, '0');
  const hitosOrdenados = (d.hitos || []).slice().sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
  const detalles: DetalleLibroBiblioteca[] =
    hitosOrdenados.length > 0
      ? hitosOrdenados.slice(0, 3).map((h) => ({
          etiqueta: h.periodo || h.titulo_etapa,
          texto: h.contexto || h.titulo_etapa
        }))
      : [
          {
            etiqueta: d.periodo_anos || d.tipo_display || 'DOCUMENTO',
            texto: d.contexto_general || d.descripcion
          }
        ];

  const autor = d.autor_institucion || d.organizacion_nombre || d.subido_por_nombre || 'Observatorio Agua Segura';
  const paisIso = (d.pais_codigo || 'BO').toUpperCase();
  const paisNombre = d.pais_nombre || paisIso;
  const archivoReal = resolveMediaUrl(d.archivo_url) || '/mock/estudio-demo.pdf';

  const cuerpoHtml = `
    <p class="lead">${escaparTexto(d.descripcion)}</p>
    ${d.contexto_general ? `<p>${escaparTexto(d.contexto_general)}</p>` : ''}
    ${
      hitosOrdenados.length > 0
        ? `<h3>Hitos y etapas del documento</h3><ul>${hitosOrdenados
            .map(
              (h) =>
                `<li><strong>${escaparTexto(h.periodo)} — ${escaparTexto(h.titulo_etapa)}:</strong> ${escaparTexto(h.contexto)}</li>`
            )
            .join('')}</ul>`
        : ''
    }
    <h3>Ficha documental</h3>
    <ul>
      <li><strong>Código:</strong> ${escaparTexto(d.codigo || `BIB-${d.id}`)}</li>
      <li><strong>Autor / Institución:</strong> ${escaparTexto(autor)}</li>
      <li><strong>País:</strong> ${escaparTexto(paisNombre)} (${escaparTexto(paisIso)})</li>
      ${d.formato ? `<li><strong>Formato:</strong> ${escaparTexto(d.formato)} ${d.tamano_legible ? `(${escaparTexto(d.tamano_legible)})` : ''}</li>` : ''}
    </ul>
  `;

  return {
    id: `bib-api-${d.id}`,
    codigoNumero: numStr,
    slug: d.slug,
    origen: d.tipo === 'proyecto' ? 'proyecto' : 'libro',
    tipoEtiqueta: d.tipo_display || d.tipo,
    titulo: d.titulo,
    autorNombre: autor,
    institucionNombre: d.organizacion_nombre || autor,
    paisIso,
    paisNombre,
    fechaLegible: d.fecha_publicacion_original || d.periodo_anos || d.creado_en?.slice(0, 10) || '2026',
    resumen: d.descripcion,
    imagenFondo: resolveMediaUrl(d.organizacion_logo) || '/mock/img-cuenca-1.svg',
    detallesRectangulos: detalles,
    cuerpoLecturaHtml: cuerpoHtml,
    archivoDescargaUrl: archivoReal
  };
}

export interface ItemBibliotecaUnificado {
  id: string;
  codigoNumero: string;
  slug: string;
  noticiaSlug?: string;
  videoUrl?: string;
  origen: 'libro' | 'proyecto';
  tipoEtiqueta: string;
  titulo: string;
  autorNombre: string;
  institucionNombre: string;
  paisIso: string;
  paisNombre: string;
  fechaLegible: string;
  resumen: string;
  imagenFondo: string;
  detallesRectangulos: DetalleLibroBiblioteca[];
  cuerpoLecturaHtml: string;
  archivoDescargaUrl: string;
}

function extraerYoutubeId(url: string): string | null {
  if (!url) return null;
  const regExp = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  const match = url.match(regExp);
  return match ? match[1] : null;
}

function renderFondoVideoBiblioteca(videoUrl: string, posterUrl: string): string {
  const ytId = extraerYoutubeId(videoUrl);
  if (ytId) {
    const embedUrl = `https://www.youtube.com/embed/${ytId}?autoplay=1&mute=1&controls=0&loop=1&playlist=${ytId}&playsinline=1&rel=0&showinfo=0&modestbranding=1&iv_load_policy=3&disablekb=1`;
    return `
      <div class="as-bib-yt-cover" aria-hidden="true">
        <iframe
          class="as-bib-yt-iframe"
          src="${escaparTexto(embedUrl)}"
          title="Video de fondo Biblioteca Agua Segura"
          frameborder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          tabindex="-1"
        ></iframe>
      </div>
    `;
  }

  return `
    <video
      id="bib-bg-video"
      class="as-bib-bg-video"
      src="${escaparTexto(videoUrl)}"
      poster="${escaparTexto(posterUrl)}"
      autoplay
      loop
      muted
      playsinline
    ></video>
  `;
}

function construirCatalogoLibrosYProyectos(): ItemBibliotecaUnificado[] {
  const docs = obtenerBiblioteca();
  const proyectos = obtenerProyectos({ soloPublicados: true });
  const noticias = obtenerNoticias();
  const paises = obtenerPaises();

  const obtenerNombrePais = (iso: string): string => {
    const p = paises.find((x) => x.iso2.toUpperCase() === iso.toUpperCase());
    return p ? p.nombre : iso;
  };

  const itemsLibros: ItemBibliotecaUnificado[] = docs.map((d: DocumentoBiblioteca, idx: number) => {
    const numStr = String(idx + 1).padStart(2, '0');
    const detalles: DetalleLibroBiblioteca[] =
      d.detallesRectangulos && d.detallesRectangulos.length > 0
        ? d.detallesRectangulos
        : [{ etiqueta: `${d.anio} · ${d.tipo.toUpperCase()}`, texto: d.resumen }];

    // Vincular con la Noticia que trajo este libro para heredar su Primera Imagen (Portada) y su Video
    const notRel =
      noticias.find(
        (n) =>
          n.slug === d.slug ||
          `${n.slug}-doc` === d.slug ||
          d.etiquetas?.includes(n.slug) ||
          d.etiquetas?.includes(n.codigo) ||
          d.relacionados?.some((r) => r.slug === n.slug || r.id === n.codigo) ||
          n.bajada.trim() === d.resumen.trim() ||
          n.titulo.toLowerCase() === d.titulo.replace(/\.pdf$/i, '').toLowerCase()
      ) ||
      (d.id.startsWith('bib-17') ? noticias.find((n) => n.id.startsWith('not-17')) : undefined);

    let primeraImagenNoticia = d.imagenFondo || '';
    if ((!primeraImagenNoticia || primeraImagenNoticia.startsWith('/mock/')) && notRel) {
      if (notRel.portada && !notRel.portada.startsWith('/mock/')) {
        primeraImagenNoticia = notRel.portada;
      } else {
        const matchImg = notRel.cuerpo.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (matchImg && matchImg[1]) {
          primeraImagenNoticia = matchImg[1];
        }
      }
    }

    const tituloLimpio = d.titulo.replace(/\.pdf$/i, '');
    const cuerpoHtml = d.cuerpoLibro || notRel?.cuerpo || `<p class="lead">${escaparTexto(d.resumen)}</p>`;

    return {
      id: d.id,
      codigoNumero: numStr,
      slug: d.slug,
      noticiaSlug: notRel?.slug,
      videoUrl: notRel?.videoUrl,
      origen: 'libro',
      tipoEtiqueta:
        d.tipo === 'ley'
          ? 'Compendio Legal'
          : d.tipo === 'hito'
            ? 'Hito Histórico'
            : 'Libro / Manual Técnico',
      titulo: tituloLimpio,
      autorNombre: d.fuente || 'Equipo Editorial Agua Segura',
      institucionNombre: d.fuente || 'Biblioteca Agua Segura',
      paisIso: d.paisIso,
      paisNombre: obtenerNombrePais(d.paisIso),
      fechaLegible: d.fechaExacta,
      resumen: d.resumen,
      imagenFondo: primeraImagenNoticia || '/mock/img-cuenca-1.svg',
      detallesRectangulos: detalles,
      cuerpoLecturaHtml: cuerpoHtml,
      archivoDescargaUrl: d.archivoUrl || '/mock/estudio-demo.pdf'
    };
  });

  const itemsProyectos: ItemBibliotecaUnificado[] = proyectos.map((p: Proyecto, idx: number) => {
    const numStr = String(itemsLibros.length + idx + 1).padStart(2, '0');
    const tieneTresFases = idx % 2 === 0;
    const detalles: DetalleLibroBiblioteca[] = tieneTresFases
      ? [
          {
            etiqueta: '2026 – 2030',
            texto: `Se inicia todo el proyecto en ${p.ubicacion.lugar} y se alista todo para la construcción comunitaria.`
          },
          {
            etiqueta: '2030',
            texto: `Se tienen las lagunas y sistemas funcionando para toda la población (${p.beneficiarios}).`
          },
          {
            etiqueta: '2033',
            texto: 'Se termina la construcción de las lagunas artificiales subterráneas y recarga hídrica fase 3.'
          }
        ]
      : [
          {
            etiqueta: `${p.codigo} · ${p.ubicacion.lugar}`,
            texto: `${p.resumen}`
          }
        ];

    const cuerpoHtml = `
      <p class="lead">${escaparTexto(p.resumen)}</p>
      <p>${escaparTexto(p.descripcion)}</p>
      <h3>1. Memoria técnica y territorial del proyecto</h3>
      <p>Esta intervención hídrica ubicada en <strong>${escaparTexto(p.ubicacion.lugar)} (${escaparTexto(p.paisIso)})</strong> es ejecutada por <strong>${escaparTexto(p.entidadResponsable)}</strong> y alcanza un impacto directo en <strong>${escaparTexto(p.beneficiarios)}</strong>.</p>
      <blockquote>"Cada libro y expediente técnico de la Biblioteca del Agua está diseñado para que comunidades, ingenieros y municipios de toda Sudamérica puedan descargar y replicar soluciones probadas."</blockquote>
      <h3>2. Fases de ejecución e ingeniería</h3>
      <p>Durante la primera etapa se realiza el levantamiento topográfico participativo, la conformación del comité local de agua y el acopio de materiales locales. En la segunda etapa entran en operación los reservorios principales y la red de distribución segura, culminando en la tercera fase con el monitoreo de recarga subterránea y autonomía operativa total por parte de la comunidad.</p>
      <h3>3. Parámetros verificados en base de datos</h3>
      <ul>
        <li><strong>Código oficial en base de datos:</strong> ${escaparTexto(p.codigo)}</li>
        <li><strong>Entidad ejecutora:</strong> ${escaparTexto(p.entidadResponsable)}</li>
        <li><strong>Fecha de inicio:</strong> ${escaparTexto(p.fechaInicio)}</li>
        <li><strong>Coordenadas geográficas:</strong> Lat ${p.ubicacion.lat}, Lng ${p.ubicacion.lng}</li>
        <li><strong>Categoría hídrica:</strong> ${escaparTexto(p.categoria.toUpperCase())}</li>
      </ul>
    `;

    return {
      id: p.id,
      codigoNumero: numStr,
      slug: p.slug,
      origen: 'proyecto',
      tipoEtiqueta: `Proyecto (${p.codigo})`,
      titulo: p.titulo,
      autorNombre: p.entidadResponsable,
      institucionNombre: p.entidadResponsable,
      paisIso: p.paisIso,
      paisNombre: obtenerNombrePais(p.paisIso),
      fechaLegible: p.fechaInicio,
      resumen: p.resumen,
      imagenFondo: p.imagenPortada || '/mock/img-cosecha-1.svg',
      detallesRectangulos: detalles,
      cuerpoLecturaHtml: cuerpoHtml,
      archivoDescargaUrl: '/mock/estudio-demo.pdf'
    };
  });

  return [...itemsLibros, ...itemsProyectos];
}

export function inicializarBiblioteca(mainEl: HTMLElement): () => void {
  const footerContainer = document.getElementById('app-footer');
  if (footerContainer) {
    footerContainer.style.display = 'none';
  }

  const config = obtenerConfigSitio();
  let catalogo = construirCatalogoLibrosYProyectos();

  // Cargar documentos reales de /api/biblioteca/ en paralelo sin bloquear el montaje inicial
  fetchDocumentosBiblioteca().then((docsApi) => {
    if (docsApi && docsApi.length > 0) {
      const apiItems = docsApi.map((d, idx) => mapearDocumentoBibliotecaApi(d, idx));
      const slugsApi = new Set(apiItems.map((i) => i.slug));
      catalogo = [...apiItems, ...catalogo.filter((c) => !slugsApi.has(c.slug))];
      cursorCatalogo = 0;
    }
  });

  const videoUrl =
    config.videoFondoBibliotecaUrl || 'https://www.youtube.com/watch?v=4PBF5izE3z0';
  const posterUrl = config.posterFondoBibliotecaUrl || '/mock/img-cuenca-1.svg';

  const TOTAL_CUADROS = 30;
  const celdasHtml = Array.from({ length: TOTAL_CUADROS }, (_, idx) => {
    const itemInicial = catalogo[idx % catalogo.length];
    return `
      <button
        type="button"
        class="as-bib-tile is-mirror"
        data-tile-index="${idx}"
        data-item-slug="${escaparTexto(itemInicial.slug)}"
        aria-label="Abrir ${escaparTexto(itemInicial.titulo)}"
      >
        <div class="as-bib-tile__glass"></div>
        <div class="as-bib-tile__content">
          <span class="as-bib-tile__plus" aria-hidden="true">+</span>
          <div class="as-bib-tile__bottom">
            <span class="as-bib-tile__country">
              ${escaparTexto(itemInicial.codigoNumero)} · ${escaparTexto(itemInicial.paisNombre)} (${escaparTexto(itemInicial.paisIso)})
            </span>
            <h3 class="as-bib-tile__title">${escaparTexto(itemInicial.titulo)}</h3>
          </div>
        </div>
      </button>
    `;
  }).join('');

  mainEl.innerHTML = `
    <!-- =====================================================================
         VISTA 1: MOSAICO 10x3 DE CUADRADOS SOBRE VIDEO DE YOUTUBE
         ===================================================================== -->
    <section class="as-bib-viewport" id="bib-main-viewport" aria-label="Biblioteca interactiva del agua">
      <div class="as-bib-top-banner">
        <span class="as-bib-eyebrow">PROTEGIENDO LA TIERRA, PRESERVANDO EL AGUA</span>
        <h1 class="as-bib-hero-title">
          Biblioteca de Soluciones &amp;<br />Memoria Hídrica
        </h1>
      </div>

      <div class="as-bib-video-stage">
        ${renderFondoVideoBiblioteca(videoUrl, posterUrl)}
        <div class="as-bib-video-fallback-bg" aria-hidden="true"></div>

        <div class="as-bib-tiles-grid" id="bib-tiles-grid">
          ${celdasHtml}
        </div>
      </div>
    </section>

    <!-- =====================================================================
         VISTA 2 (AL ABRIR UN LIBRO): LAS 5 PARTES INTEGRADAS EN UNA SOLA PÁGINA
         Parte 1: Imagen de fondo con espacio visible arriba
         Parte 2: Panel borroso encima con autor en letras pequeñas + nombre del libro
         Parte 3: Los rectángulos esbeltos (1 o 3 según las fases/partes de la BD)
         Parte 4: Barra "Continuar a la lectura" que se queda fija arriba al bajar
                  y muestra cuánto se avanzó y cuánto falta por leer (Imagen 3)
         Parte 5: El libro completo abajo al centro + Sidebar derecha fija que
                  acompaña al lector con Nombre del libro, Autor, País y Descargarlo
         ===================================================================== -->
    <section class="as-bib-book-open-page" id="bib-book-open-page" hidden aria-label="Libro abierto">
      <!-- ESCENARIO DE PANTALLA COMPLETA (100% VIEWPORT) PARA LAS PARTES 1, 2, 3 Y 4 -->
      <div class="as-bib-hero-part1" id="bib-hero-part1">
        <div class="as-bib-hero-part1__bg" id="bib-showcase-bg"></div>
        <div id="bib-showcase-video-bg" style="position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden;"></div>
        <div class="as-bib-hero-part1__scrim" style="z-index:2;"></div>

        <!-- Reproductor de video en primer plano con sonido y controles al pulsar "Entrar al video" -->
        <div id="bib-showcase-video-foreground" hidden style="position:absolute;inset:0;z-index:85;background:#020617;display:none;flex-direction:column;"></div>

        <!-- Espacio superior de la Parte 1 (con botón "Entrar al video" y "Volver a la Biblioteca" a la derecha) -->
        <div class="as-bib-hero-part1__top-space" style="position:relative;z-index:10;display:flex;justify-content:flex-end;align-items:center;gap:0.75rem;">
          <button
            type="button"
            class="as-bib-back-mosaic-top"
            id="btn-enter-video-showcase"
            hidden
            style="background:rgba(2,132,199,0.92);border-color:#38bdf8;color:#ffffff;font-weight:800;display:none;"
          >
            🎬 Entrar al video
          </button>
          <button type="button" class="as-bib-back-mosaic-top" id="btn-close-showcase">
            ← Volver a la Biblioteca
          </button>
        </div>

        <!-- PARTE 2: PANEL BORROSO AMPLIO QUE SE ADUEÑA DE LA MITAD INFERIOR DE LA PANTALLA -->
        <div class="as-bib-glass-part2" id="bib-glass-part2">
          <div class="as-bib-glass-part2__author-row">
            <span class="as-bib-glass-part2__author" id="bib-showcase-author"></span>
            <i class="as-bib-glass-part2__rule"></i>
          </div>

          <h2 class="as-bib-glass-part2__title" id="bib-showcase-title"></h2>

          <!-- PARTE 3: LOS RECTÁNGULOS (1 O 3 FASES) -->
          <div id="bib-showcase-cards-zone"></div>
        </div>
      </div>

      <!-- PARTE 4: BARRA "CONTINUAR A LA LECTURA"
           En el primer pantallazo cierra por debajo el panel borroso (100% viewport junto con Partes 1, 2 y 3),
           y al hacer scroll hacia el libro se queda fija arriba (position: sticky; top: 0) siguiendo al lector -->
      <div class="as-bib-sticky-part4" id="bib-sticky-part4">
        <div class="as-bib-sticky-part4__inner">
          <button
            type="button"
            class="as-bib-continue-pill"
            id="btn-continue-to-reader"
            title="Bajar al contenido del libro"
          >
            <span id="bib-progress-btn-label">Continuar a la lectura</span>
            <span class="as-bib-continue-pill__arrows">→</span>
          </button>

          <div class="as-bib-ruler-progress-track" id="bib-ruler-track" title="Progreso de lectura del libro">
            <div class="as-bib-ruler-progress-fill" id="bib-ruler-fill" style="width: 0%;"></div>
            <div class="as-bib-ruler-ticks" aria-hidden="true"></div>
          </div>

          <span class="as-bib-progress-remaining" id="bib-progress-remaining">
            100% por leer
          </span>
        </div>
      </div>

      <!-- PARTE 5: EL LIBRO CON SU TÍTULO, IMAGEN Y TEXTO AL CENTRO + DATOS A LA DERECHA ACOMPAÑANDO AL LECTOR -->
      <div class="as-bib-book-part5" id="bib-book-part5">
        <div class="as-bib-book-part5__grid">
          <!-- Columna central del libro -->
          <article class="as-bib-book-part5__main" id="bib-article-content">
            <h1 class="as-bib-book-part5__title" id="bib-reader-title"></h1>

            <figure class="as-bib-book-part5__figure">
              <img id="bib-reader-img" src="/mock/img-cuenca-1.svg" alt="" class="as-bib-book-part5__img" />
            </figure>

            <div class="as-story-body as-bib-book-part5__body" id="bib-reader-body"></div>
          </article>

          <!-- Columna derecha sticky que acompaña al lector en todo el camino:
               Nombre del libro, Autor, País y botón Descargarlo (Imagen 1 e Imagen 3) -->
          <aside class="as-bib-book-part5__sidebar" aria-label="Datos del libro y descarga">
            <div class="as-bib-sidebar-item">
              <div class="as-bib-sidebar-item__title" id="bib-side-author"></div>
              <div class="as-bib-sidebar-item__sub" id="bib-side-date"></div>
            </div>

            <div class="as-bib-sidebar-item">
              <div class="as-bib-sidebar-item__title" id="bib-side-book-name"></div>
              <div class="as-bib-sidebar-item__sub">Nombre del libro / proyecto</div>
            </div>

            <div class="as-bib-sidebar-item">
              <div class="as-bib-sidebar-item__title" id="bib-side-inst"></div>
              <div class="as-bib-sidebar-item__sub">Institución responsable</div>
            </div>

            <div class="as-bib-sidebar-item">
              <div class="as-bib-sidebar-item__chip" id="bib-side-country-chip"></div>
              <div class="as-bib-sidebar-item__sub" id="bib-side-country-sub"></div>
            </div>

            <div class="as-bib-sidebar-item">
              <div class="as-bib-sidebar-item__title" id="bib-side-category"></div>
              <div class="as-bib-sidebar-item__sub">Categoría en Biblioteca</div>
            </div>

            <div class="as-bib-sidebar-download-wrap">
              <a
                href="/mock/estudio-demo.pdf"
                download
                id="btn-download-book"
                class="as-bib-sidebar-download-btn"
              >
                <span>📥</span>
                <span>Descargarlo</span>
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  `;

  // =========================================================================
  // LÓGICA DEL CICLO DE 10x3 CUADRADOS (3 LIBROS -> 3 BORRONES)
  // =========================================================================
  const tilesGrid = document.getElementById('bib-tiles-grid');
  const tileEls = Array.from(
    tilesGrid?.querySelectorAll<HTMLButtonElement>('.as-bib-tile') || []
  );

  let cursorCatalogo = 0;

  const asignarItemACuadro = (
    tile: HTMLButtonElement,
    item: ItemBibliotecaUnificado,
    varianteVerdeLima: boolean
  ) => {
    tile.setAttribute('data-item-slug', item.slug);
    tile.setAttribute('aria-label', `Abrir ${item.titulo} (${item.paisNombre})`);
    tile.classList.toggle('is-accent-lime', varianteVerdeLima);

    const countryEl = tile.querySelector('.as-bib-tile__country');
    const titleEl = tile.querySelector('.as-bib-tile__title');
    if (countryEl) {
      countryEl.textContent = `${item.codigoNumero} · ${item.paisNombre} (${item.paisIso})`;
    }
    if (titleEl) {
      titleEl.textContent = item.titulo;
    }
  };

  const triosDeCuadros: number[][] = [
    [2, 17, 24],
    [6, 11, 27],
    [1, 15, 22],
    [8, 13, 25],
    [3, 18, 21],
    [7, 12, 28]
  ];

  let pasoCiclo = 0;
  let timerBlurSiguienteId: number | null = null;
  let timerCambioCicloId: number | null = null;

  const activarTrioDeLibros = (indicesTrio: number[]) => {
    tileEls.forEach((tile, idx) => {
      if (!indicesTrio.includes(idx)) {
        tile.classList.remove('is-open', 'is-blurred', 'is-accent-lime');
        tile.classList.add('is-mirror');
      }
    });

    indicesTrio.forEach((tileIdx, pos) => {
      const tile = tileEls[tileIdx];
      if (!tile) return;

      const item = catalogo[cursorCatalogo % catalogo.length];
      cursorCatalogo++;

      const esLima = pos === indicesTrio.length - 1;
      asignarItemACuadro(tile, item, esLima);

      tile.classList.remove('is-mirror', 'is-blurred');
      tile.classList.add('is-open');
    });
  };

  const ejecutarCicloPausado = () => {
    const trioActual = triosDeCuadros[pasoCiclo % triosDeCuadros.length];
    const trioSiguiente = triosDeCuadros[(pasoCiclo + 1) % triosDeCuadros.length];
    pasoCiclo++;

    activarTrioDeLibros(trioActual);

    timerBlurSiguienteId = window.setTimeout(() => {
      trioSiguiente.forEach((nextIdx) => {
        const nextTile = tileEls[nextIdx];
        if (nextTile && !nextTile.classList.contains('is-open')) {
          nextTile.classList.remove('is-mirror');
          nextTile.classList.add('is-blurred');
        }
      });
    }, 4800);

    timerCambioCicloId = window.setTimeout(ejecutarCicloPausado, 7000);
  };

  const primerTrio = triosDeCuadros[0];
  primerTrio.forEach((idx) => {
    const t = tileEls[idx];
    if (t) {
      t.classList.remove('is-mirror');
      t.classList.add('is-blurred');
    }
  });
  timerCambioCicloId = window.setTimeout(ejecutarCicloPausado, 900);

  // =========================================================================
  // ABRIR EL LIBRO (LAS 5 PARTES EN UNA SOLA PÁGINA CONTINUA)
  // =========================================================================
  const viewportSection = document.getElementById('bib-main-viewport');
  const bookOpenPage = document.getElementById('bib-book-open-page');

  const showcaseBg = document.getElementById('bib-showcase-bg');
  const showcaseAuthor = document.getElementById('bib-showcase-author');
  const showcaseTitle = document.getElementById('bib-showcase-title');
  const showcaseCardsZone = document.getElementById('bib-showcase-cards-zone');

  const readerTitle = document.getElementById('bib-reader-title');
  const readerImg = document.getElementById('bib-reader-img') as HTMLImageElement | null;
  const readerBody = document.getElementById('bib-reader-body');

  const sideAuthor = document.getElementById('bib-side-author');
  const sideDate = document.getElementById('bib-side-date');
  const sideBookName = document.getElementById('bib-side-book-name');
  const sideInst = document.getElementById('bib-side-inst');
  const sideCountryChip = document.getElementById('bib-side-country-chip');
  const sideCountrySub = document.getElementById('bib-side-country-sub');
  const sideCategory = document.getElementById('bib-side-category');
  const downloadBtn = document.getElementById('btn-download-book') as HTMLAnchorElement | null;

  const abrirLibroCompleto = async (slug: string) => {
    const docsLocales = obtenerBiblioteca();
    const docRel = docsLocales.find(
      (d) =>
        d.slug === slug ||
        d.slug === `${slug}-doc` ||
        d.etiquetas?.includes(slug) ||
        d.relacionados?.some((r) => r.slug === slug || r.id === slug)
    );
    const slugBusqueda = docRel ? docRel.slug : slug;
    const item =
      catalogo.find((x) => x.slug === slugBusqueda || x.slug === slug) || catalogo[0];
    const paisObj = obtenerPaisPorIso(item.paisIso);

    // Parte 1: Primera imagen de la noticia como fondo + Video reproduciéndose en el fondo si existe
    if (showcaseBg) {
      showcaseBg.style.backgroundImage = `url('${item.imagenFondo}')`;
    }

    const videoBgEl = document.getElementById('bib-showcase-video-bg');
    const videoFgEl = document.getElementById('bib-showcase-video-foreground');
    const btnEnterVideo = document.getElementById('btn-enter-video-showcase') as HTMLButtonElement | null;

    if (videoFgEl) {
      videoFgEl.hidden = true;
      videoFgEl.style.display = 'none';
      videoFgEl.innerHTML = '';
    }

    if (item.videoUrl && videoBgEl && btnEnterVideo) {
      const ytId = extraerYoutubeId(item.videoUrl);
      videoBgEl.innerHTML = ytId
        ? `
          <iframe
            src="https://www.youtube.com/embed/${escaparTexto(ytId)}?autoplay=1&mute=1&controls=0&loop=1&playlist=${escaparTexto(ytId)}&playsinline=1&rel=0&modestbranding=1"
            title="Video de fondo ${escaparTexto(item.titulo)}"
            style="position:absolute;top:50%;left:50%;width:120vw;height:120vh;transform:translate(-50%,-50%);border:0;opacity:0.78;pointer-events:none;"
            allow="autoplay; encrypted-media"
          ></iframe>
        `
        : `
          <video src="${escaparTexto(item.videoUrl)}" autoplay loop muted playsinline style="width:100%;height:100%;object-fit:cover;opacity:0.78;"></video>
        `;

      btnEnterVideo.hidden = false;
      btnEnterVideo.style.display = 'inline-flex';
      btnEnterVideo.onclick = () => {
        if (!videoFgEl) return;
        videoFgEl.hidden = false;
        videoFgEl.style.display = 'flex';
        videoFgEl.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:0.9rem 1.5rem;background:rgba(2,6,23,0.95);border-bottom:1px solid #1e293b;color:#fff;">
            <span style="font-weight:800;font-size:0.95rem;">🎬 ${escaparTexto(item.titulo)} (Audio y controles activos)</span>
            <button type="button" id="btn-close-fg-video" class="as-bib-back-mosaic-top" style="background:#dc2626;border-color:#ef4444;color:#fff;">
              ✕ Salir del video y volver al libro
            </button>
          </div>
          <div style="flex:1;position:relative;background:#000;">
            ${
              ytId
                ? `<iframe
                     src="https://www.youtube.com/embed/${escaparTexto(ytId)}?autoplay=1&mute=0&controls=1&rel=0"
                     title="${escaparTexto(item.titulo)}"
                     style="position:absolute;inset:0;width:100%;height:100%;border:0;"
                     allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                     allowfullscreen
                   ></iframe>`
                : `<video src="${escaparTexto(item.videoUrl!)}" controls autoplay style="width:100%;height:100%;object-fit:contain;"></video>`
            }
          </div>
        `;
        videoFgEl.querySelector('#btn-close-fg-video')?.addEventListener('click', () => {
          videoFgEl.hidden = true;
          videoFgEl.style.display = 'none';
          videoFgEl.innerHTML = '';
        });
      };
    } else {
      if (videoBgEl) videoBgEl.innerHTML = '';
      if (btnEnterVideo) {
        btnEnterVideo.hidden = true;
        btnEnterVideo.style.display = 'none';
      }
    }

    // Parte 2: Autor en letras pequeñas + Nombre del libro o proyecto
    if (showcaseAuthor) {
      showcaseAuthor.textContent = `${item.autorNombre.toUpperCase()} · ${item.paisNombre.toUpperCase()} (${item.paisIso})`;
    }
    if (showcaseTitle) {
      showcaseTitle.textContent = item.titulo;
    }

    // Parte 3: Los rectángulos esbeltos (1 si solo tiene 1 detalle, o 3 si tiene 3 fases)
    const detalles = item.detallesRectangulos.slice(0, 3);
    const cantidad = detalles.length;

    if (showcaseCardsZone) {
      const clasesColor = ['is-bone', 'is-lime', 'is-dark'];
      showcaseCardsZone.innerHTML = `
        <div class="as-bib-milestones-dots as-bib-milestones-dots--count-${cantidad}" aria-hidden="true">
          ${detalles
            .map(
              () => `
              <div class="as-bib-milestone-dot-wrap">
                <span class="as-bib-milestone-dot"></span>
              </div>
            `
            )
            .join('')}
        </div>

        <div class="as-bib-rectangles-grid as-bib-rectangles-grid--count-${cantidad}">
          ${detalles
            .map((det, idx) => {
              const colorCls =
                cantidad === 1 ? 'is-lime' : clasesColor[idx % clasesColor.length];
              return `
                <article
                  class="as-bib-detail-rect ${colorCls}"
                  style="--rect-delay: ${idx * 120}ms;"
                >
                  <h3 class="as-bib-detail-rect__heading">${escaparTexto(det.etiqueta)}</h3>
                  <p class="as-bib-detail-rect__text">${escaparTexto(det.texto)}</p>
                </article>
              `;
            })
            .join('')}
        </div>
      `;
    }

    // Parte 5 (Izquierda/Centro): Al bajar con el scroll aparece directamente el Libro PDF en su Página 1 (sin títulos ni textos inventados)
    if (readerTitle) {
      readerTitle.style.display = 'none';
    }
    if (readerImg) {
      readerImg.style.display = 'none';
    }
    const readerFig = readerImg?.closest('figure') as HTMLElement | null;
    if (readerFig) {
      readerFig.style.display = 'none';
    }

    // Resolver PDF real desde IndexedDB (por cualquier clave asociada o el PDF más reciente) o URL .pdf
    let pdfUrlParaVisor = '';
    let nombreDescarga = `${item.titulo}.pdf`;
    const idbPdf = await obtenerCualquierPdfDeIdb([
      item.archivoDescargaUrl,
      item.slug,
      `${item.slug}-doc`,
      item.noticiaSlug || '',
      `${item.noticiaSlug || ''}-doc`
    ]);

    if (idbPdf) {
      pdfUrlParaVisor = idbPdf.blobUrl;
      nombreDescarga = idbPdf.nombreArchivo;
    } else if (
      item.archivoDescargaUrl &&
      (item.archivoDescargaUrl.startsWith('data:application/pdf') ||
        item.archivoDescargaUrl.toLowerCase().endsWith('.pdf'))
    ) {
      pdfUrlParaVisor = item.archivoDescargaUrl;
    }

    const renderizarVisorPdfEnParte5 = (urlPdf: string, nombrePdf: string) => {
      if (!readerBody) return;
      if (downloadBtn && urlPdf) {
        downloadBtn.href = urlPdf;
        downloadBtn.setAttribute('download', nombrePdf);
      }

      if (urlPdf) {
        readerBody.innerHTML = `
          <div style="border:1px solid #cbd5e1;border-radius:16px;overflow:hidden;box-shadow:0 18px 45px rgba(15,39,56,0.14);background:#1e293b;">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.75rem;background:#0f2738;color:#ffffff;padding:0.75rem 1.25rem;font-size:0.84rem;">
              <span>📖 <strong>${escaparTexto(item.titulo)}</strong> · Lectura directa desde Página 1</span>
              <div style="display:flex;align-items:center;gap:0.75rem;">
                <label style="cursor:pointer;color:#cbd5e1;font-size:0.76rem;text-decoration:underline;">
                  Cambiar archivo PDF
                  <input type="file" id="bib-inline-pdf-replace" accept=".pdf" style="display:none;" />
                </label>
                <a href="${escaparTexto(urlPdf)}" target="_blank" rel="noopener noreferrer" style="color:#38bdf8;font-weight:700;text-decoration:none;">
                  Pantalla completa ↗
                </a>
              </div>
            </div>
            <iframe
              src="${escaparTexto(urlPdf)}#page=1&view=FitH&toolbar=1&navpanes=0"
              title="Libro PDF ${escaparTexto(item.titulo)}"
              style="width:100%;height:1220px;border:0;display:block;background:#ffffff;"
            ></iframe>
          </div>
        `;
      } else {
        readerBody.innerHTML = `
          <div style="border:2px dashed #0284c7;border-radius:16px;padding:3rem 2rem;text-align:center;background:#f0f9ff;">
            <div style="font-size:2.5rem;margin-bottom:0.75rem;">📖</div>
            <h3 style="color:#0f2738;margin:0 0 0.5rem;">Abrir Página 1 de «${escaparTexto(item.titulo)}»</h3>
            <p style="color:#475569;font-size:0.9rem;max-width:520px;margin:0 auto 1.25rem;">
              Selecciona el archivo PDF de tu equipo una sola vez para guardarlo en la base de datos de alta capacidad (IndexedDB) y leerlo aquí mismo desde la Página 1 al hacer scroll.
            </p>
            <label class="as-btn as-btn--primary" style="cursor:pointer;display:inline-flex;align-items:center;gap:0.5rem;">
              📄 Seleccionar PDF y abrir Página 1 ahora
              <input type="file" id="bib-inline-pdf-replace" accept=".pdf" style="display:none;" />
            </label>
          </div>
        `;
      }

      readerBody.querySelector('#bib-inline-pdf-replace')?.addEventListener('change', (ev) => {
        const file = (ev.target as HTMLInputElement).files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
          const dataUrl = String(reader.result);
          await guardarPdfEnIdb(item.slug, dataUrl, file.name);
          if (item.noticiaSlug) {
            await guardarPdfEnIdb(`${item.noticiaSlug}-doc`, dataUrl, file.name);
          }
          const blobUrl = URL.createObjectURL(file);
          renderizarVisorPdfEnParte5(blobUrl, file.name);
        };
        reader.readAsDataURL(file);
      });
    };

    renderizarVisorPdfEnParte5(pdfUrlParaVisor, nombreDescarga);

    // Parte 5 (Derecha acompañando al lector): Autor, Fecha, Nombre del libro, Institución, País y Descargarlo
    const fechaFormateada = Number.isNaN(Date.parse(item.fechaLegible))
      ? item.fechaLegible
      : new Date(item.fechaLegible).toLocaleDateString('es-ES', {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        });

    if (sideAuthor) sideAuthor.textContent = item.autorNombre;
    if (sideDate) sideDate.textContent = `${fechaFormateada} · 09:43 am BOT`;
    if (sideBookName) sideBookName.textContent = item.titulo;
    if (sideInst) sideInst.textContent = item.institucionNombre;
    if (sideCountryChip) {
      sideCountryChip.innerHTML = renderChipPais({
        iso2: item.paisIso,
        mostrarNombre: true,
        href: `/paises.html#pais-datos-${item.paisIso}`
      });
    }
    if (sideCountrySub) {
      sideCountrySub.textContent = `País al que pertenece (${paisObj?.nombre || item.paisNombre})`;
    }
    if (sideCategory) {
      sideCategory.textContent = `📚 ${item.tipoEtiqueta}`;
    }
    if (downloadBtn) {
      downloadBtn.href = pdfUrlParaVisor || item.archivoDescargaUrl;
      downloadBtn.setAttribute('download', nombreDescarga);
    }

    if (viewportSection) viewportSection.hidden = true;
    if (bookOpenPage) bookOpenPage.hidden = false;
    if (footerContainer) footerContainer.style.display = 'block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    actualizarBarraProgresoLectura();
  };

  const volverAlMosaico = () => {
    if (bookOpenPage) bookOpenPage.hidden = true;
    if (viewportSection) viewportSection.hidden = false;
    if (footerContainer) footerContainer.style.display = 'none';
    document.body.classList.remove('is-reading-book-scrolled');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // =========================================================================
  // PARTE 4: BARRA "CONTINUAR A LA LECTURA" QUE SE QUEDA FIJA AL BAJAR Y
  //          AVANZA CON CUÁNTO SE LEYÓ Y CUÁNTO LE FALTA AL LECTOR
  // =========================================================================
  const stickyPart4 = document.getElementById('bib-sticky-part4');
  const part5El = document.getElementById('bib-book-part5');
  const rulerFill = document.getElementById('bib-ruler-fill');
  const progressLabel = document.getElementById('bib-progress-btn-label');
  const progressRemaining = document.getElementById('bib-progress-remaining');

  const actualizarBarraProgresoLectura = () => {
    if (!bookOpenPage || bookOpenPage.hidden || !part5El) return;

    const articleEl = document.getElementById('bib-article-content') || part5El;
    const scrollY = window.scrollY;
    const part4Top = stickyPart4 ? stickyPart4.getBoundingClientRect().top : 999;

    // Cuando el lector baja hacia el libro, el menú superior desaparece y la barra
    // Parte 4 queda pegada arriba (position: sticky; top: 0) siguiendo toda la lectura
    const enModoLectura = scrollY > 180 || part4Top <= 12;
    document.body.classList.toggle('is-reading-book-scrolled', enModoLectura);
    stickyPart4?.classList.toggle('is-stuck-active', part4Top <= 4);

    // Calculamos el progreso real sobre el contenido del libro (#bib-article-content)
    // de modo que al llegar al final del texto antes del footer marque exactamente 100%
    const rectArticulo = articleEl.getBoundingClientRect();
    const altoVentana = window.innerHeight;
    const absTopArticulo = scrollY + rectArticulo.top;
    const absBottomArticulo = scrollY + rectArticulo.bottom;

    const puntoInicio = Math.max(40, absTopArticulo - altoVentana * 0.45);
    const puntoCienPorCiento = Math.max(puntoInicio + 100, absBottomArticulo - altoVentana * 0.82);

    const pctAvanzado = Math.min(
      100,
      Math.max(
        0,
        Math.round(((scrollY - puntoInicio) / (puntoCienPorCiento - puntoInicio)) * 100)
      )
    );
    const pctFaltante = Math.max(0, 100 - pctAvanzado);

    if (rulerFill) {
      rulerFill.style.width = `${pctAvanzado}%`;
    }

    if (progressLabel) {
      if (pctAvanzado === 0) {
        progressLabel.textContent = 'Continuar a la lectura';
      } else if (pctAvanzado >= 100) {
        progressLabel.textContent = '✓ 100% · Lectura completada';
      } else {
        progressLabel.textContent = `Leyendo · ${pctAvanzado}% avanzado`;
      }
    }

    if (progressRemaining) {
      progressRemaining.textContent =
        pctFaltante === 0 ? '¡100% leído!' : `Falta ${pctFaltante}% por leer`;
    }
  };

  window.addEventListener('scroll', actualizarBarraProgresoLectura, { passive: true });
  window.addEventListener('resize', actualizarBarraProgresoLectura);

  // Al pulsar "Continuar a la lectura", baja suavemente a la Parte 5 (el libro)
  document.getElementById('btn-continue-to-reader')?.addEventListener('click', () => {
    part5El?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  tilesGrid?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const tile = target.closest<HTMLButtonElement>('.as-bib-tile');
    if (!tile) return;

    const slug = tile.getAttribute('data-item-slug');
    if (slug) {
      abrirLibroCompleto(slug);
    }
  });

  document.getElementById('btn-close-showcase')?.addEventListener('click', volverAlMosaico);

  const params = new URLSearchParams(window.location.search);
  const slugInicial = params.get('libro') || params.get('slug');
  if (slugInicial) {
    abrirLibroCompleto(slugInicial);
  }

  const cleanup = () => {
    if (timerBlurSiguienteId !== null) window.clearTimeout(timerBlurSiguienteId);
    if (timerCambioCicloId !== null) window.clearTimeout(timerCambioCicloId);
    if (footerContainer) footerContainer.style.display = '';
    const header = document.getElementById('site-header');
    if (header) header.classList.remove('as-header-bib-hidden');
  };

  window.addEventListener('beforeunload', cleanup);
  return cleanup;
}
