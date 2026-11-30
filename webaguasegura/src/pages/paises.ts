/**
 * ============================================================================
 * ARCHIVO: src/pages/paises.ts
 * PROPOSITO: Página principal del menú "Países" (Parte 3):
 *            1. Informe Semanal de los Miércoles (Generado por IA a partir de
 *               las noticias, políticas, proyectos y comparación de la semana,
 *               aprobado previamente en la página oculta del dueño).
 *            2. Barra de Comparación Regional (conectada a la API / Base de
 *               Datos) + explicación pedagógica de qué significa cada puntaje.
 *            3. Fichas completas de los 12 Países: proyectos, políticas,
 *               puntaje actual y la Solución/Receta aconsejada por la IA para
 *               alcanzar las metas que otros países ya están logrando.
 * ============================================================================
 */

import './paises.css';

import { renderPanelAdopcionCompleto } from '../components/barra-adopcion';
import { renderChipPais } from '../components/chip-pais';
import { renderPanelAnaliticasIniciativas } from '../components/panel-analiticas-iniciativas';
import {
  obtenerPaises,
  obtenerProyectos,
  obtenerPoliticas,
  obtenerNoticias,
  obtenerConfigSitio
} from '../core/db';
import {
  obtenerInformePublicadoIA,
  DiagnosticoPaisIA
} from '../core/ia-semanal';
import { escaparTexto } from '../core/firebase';
import {
  fetchPaisesDjango,
  fetchIniciativas,
  fetchAdopcionActual,
  fetchNoticias,
  resolveMediaUrl,
  type PaisDjango,
  type IniciativaDetalleDjango,
  type AdopcionActualDjango,
  type NoticiaListDjango
} from '../core/api';

interface DatosPaisesApi {
  paises: PaisDjango[] | null;
  iniciativas: IniciativaDetalleDjango[] | null;
  adopciones: AdopcionActualDjango[] | null;
  noticias: NoticiaListDjango[] | null;
}

function renderTarjetaDiagnosticoPais(
  diag: DiagnosticoPaisIA,
  datosApi?: DatosPaisesApi
): string {
  const isoUpper = diag.paisIso.toUpperCase();
  const paisApiMatch = datosApi?.paises?.find(
    (p) => p.codigo_iso.toUpperCase() === isoUpper
  );
  const banderaUrl = resolveMediaUrl(paisApiMatch?.bandera_url) || diag.bandera;
  const paisNombre = paisApiMatch?.nombre || diag.paisNombre;

  const iniciativasPaisApi = (datosApi?.iniciativas || []).filter(
    (ini) =>
      ini.codigo?.toUpperCase().includes(`-${isoUpper}-`) ||
      ini.pais_nombre?.toLowerCase() === paisNombre.toLowerCase()
  );
  const politicasApi = iniciativasPaisApi.filter(
    (ini) => String(ini.capa).toUpperCase() === 'POLITICA'
  );
  const proyectosApi = iniciativasPaisApi.filter(
    (ini) => String(ini.capa).toUpperCase() !== 'POLITICA'
  );

  const noticiasPaisApi = (datosApi?.noticias || [])
    .filter((n) => (n.pais_codigo || '').toUpperCase() === isoUpper)
    .slice(0, 3);

  const adopcionesPaisApi = (datosApi?.adopciones || []).filter(
    (a) => a.pais_codigo.toUpperCase() === isoUpper
  );

  const puntajeApiPromedio =
    adopcionesPaisApi.length > 0
      ? Number(
          (
            adopcionesPaisApi.reduce((acc, a) => acc + Number(a.nivel || 0), 0) /
            adopcionesPaisApi.length
          ).toFixed(1)
        )
      : diag.puntajePromedio11;

  const proyectosPaisLocal = obtenerProyectos({ soloPublicados: true, paisIso: diag.paisIso });
  const politicasPaisLocal = obtenerPoliticas({ soloPublicados: true, paisIso: diag.paisIso });

  const colorPuntaje =
    puntajeApiPromedio >= 2.5
      ? 'var(--color-verde-agua)'
      : puntajeApiPromedio >= 0
        ? 'var(--color-espectro-centro)'
        : 'var(--color-espectro-izq)';

  const pctBarra = Math.min(100, Math.max(8, Math.round(((puntajeApiPromedio + 5) / 10) * 100)));

  const itemsEvidenciaHtml =
    iniciativasPaisApi.length > 0
      ? [
          ...politicasApi.map(
            (pol) => `
      <a href="/noticia.html?slug=${encodeURIComponent(pol.slug)}" class="as-country-evidence-pill is-politica">
        <span>⚖️ ${escaparTexto(pol.codigo)}</span>
        <strong>${escaparTexto(pol.titulo)}</strong>
      </a>
    `
          ),
          ...proyectosApi.map(
            (pry) => `
      <a href="/noticia.html?slug=${encodeURIComponent(pry.slug)}" class="as-country-evidence-pill is-proyecto">
        <span>💧 ${escaparTexto(pry.codigo)}</span>
        <strong>${escaparTexto(pry.titulo)}</strong>
      </a>
    `
          )
        ].join('')
      : [
          ...politicasPaisLocal.map(
            (pol) => `
      <a href="/noticia.html?slug=${encodeURIComponent(pol.slug)}" class="as-country-evidence-pill is-politica">
        <span>⚖️ ${escaparTexto(pol.codigo)}</span>
        <strong>${escaparTexto(pol.titulo)}</strong>
      </a>
    `
          ),
          ...proyectosPaisLocal.map(
            (pry) => `
      <a href="/noticia.html?slug=${encodeURIComponent(pry.slug)}" class="as-country-evidence-pill is-proyecto">
        <span>💧 ${escaparTexto(pry.codigo)}</span>
        <strong>${escaparTexto(pry.titulo)}</strong>
      </a>
    `
          )
        ].join('');

  const noticiasPaisHtml =
    noticiasPaisApi.length > 0
      ? noticiasPaisApi
          .map(
            (n) => `
        <a href="/noticia.html?slug=${encodeURIComponent(n.slug)}" class="as-country-evidence-pill">
          <span>📰 ${escaparTexto(n.codigo || 'NOT')}</span>
          <strong>${escaparTexto(n.titulo)}</strong>
        </a>
      `
          )
          .join('')
      : '';

  return `
    <article
      class="as-card as-country-solution-card"
      id="pais-datos-${escaparTexto(diag.paisIso)}"
      data-country-card="${escaparTexto(diag.paisIso)}"
      style="scroll-margin-top: 140px;"
    >
      <div class="as-country-solution-card__head">
        <div style="display:flex;align-items:center;gap:0.85rem;">
          <img
            src="${escaparTexto(banderaUrl)}"
            alt="${escaparTexto(paisNombre)}"
            style="width:42px;height:28px;border-radius:4px;object-fit:cover;box-shadow:0 2px 6px rgba(0,0,0,0.15);"
          />
          <div>
            <h3 style="font-size:1.35rem;margin:0;">${escaparTexto(paisNombre)} (${escaparTexto(diag.paisIso)})</h3>
            <span style="font-size:0.8rem;font-weight:700;color:${colorPuntaje};">
              ${escaparTexto(diag.etiquetaEstado)} · Nivel ${diag.nivelPredominante}
            </span>
          </div>
        </div>

        <div style="text-align:right;">
          <div style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--color-texto-secundario);font-weight:700;">
            Índice API (-5 a +5)
          </div>
          <div style="font-size:1.55rem;font-weight:800;color:${colorPuntaje};">
            ${puntajeApiPromedio > 0 ? `+${puntajeApiPromedio}` : puntajeApiPromedio}
          </div>
        </div>
      </div>

      <!-- Termómetro visual del país en la escala -5 a +5 -->
      <div style="margin:1rem 0 1.25rem;">
        <div style="display:flex;justify-content:space-between;font-size:0.74rem;color:var(--color-texto-secundario);margin-bottom:0.3rem;">
          <span>-5 (Sin acción)</span>
          <span>0 (En análisis / piloto)</span>
          <span>+5 (Referente regional)</span>
        </div>
        <div style="height:10px;background:var(--color-blanco-hueso);border-radius:999px;overflow:hidden;border:1px solid var(--color-borde);">
          <div style="width:${pctBarra}%;height:100%;background:${colorPuntaje};border-radius:999px;"></div>
        </div>
      </div>

      <div class="as-grid-2" style="gap:1.15rem;margin-bottom:1.15rem;">
        <div style="background:var(--color-blanco-hueso);padding:1rem;border-radius:var(--radius-sm);border:1px solid var(--color-borde);">
          <div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;color:var(--color-azul-profundo);margin-bottom:0.35rem;">
            📊 Situación actual y qué significa su puntaje
          </div>
          <p style="font-size:0.9rem;color:var(--color-gris-pizarra);margin-bottom:0.5rem;">
            ${escaparTexto(diag.resumenSituacion)}
          </p>
          <p style="font-size:0.86rem;color:var(--color-texto-secundario);margin:0;">
            ${escaparTexto(diag.significadoComparacion)}
          </p>
        </div>

        <div style="background:var(--color-verde-agua-suave);padding:1rem;border-radius:var(--radius-sm);border:1px solid rgba(10,143,122,0.28);">
          <div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;color:var(--color-verde-agua);margin-bottom:0.35rem;">
            🤖 Solución aconsejada por la IA (Agenda Agua Segura)
          </div>
          <p style="font-size:0.92rem;color:var(--color-azul-profundo);font-weight:500;margin-bottom:0.75rem;">
            ${escaparTexto(diag.solucionAconsejadaIA)}
          </p>
          <div style="background:var(--color-blanco);padding:0.65rem 0.8rem;border-radius:var(--radius-sm);border:1px solid rgba(10,143,122,0.2);font-size:0.82rem;">
            <span style="font-weight:700;color:var(--color-azul-profundo);">Modelo vecino listo para replicar (${escaparTexto(diag.referenteVecinoAReplicar.paisVecino)}):</span>
            <br />
            <a href="/noticia.html?slug=${encodeURIComponent(diag.referenteVecinoAReplicar.slugNoticia)}" style="color:var(--color-verde-agua);font-weight:700;text-decoration:underline;">
              ${escaparTexto(diag.referenteVecinoAReplicar.codigoEvidencia)} · ${escaparTexto(diag.referenteVecinoAReplicar.tituloEvidencia)} →
            </a>
          </div>
        </div>
      </div>

      <!-- Proyectos, Políticas y Noticias registrados en este país -->
      <div style="border-top:1px solid var(--color-borde);padding-top:0.9rem;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.75rem;">
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;flex:1;">
          ${itemsEvidenciaHtml ||
    `<span style="font-size:0.84rem;color:var(--color-texto-secundario);">Sin políticas ni proyectos verificados aún en este país. <a href="/panel.html" style="font-weight:700;color:var(--color-verde-agua);">Cargar el primero →</a></span>`
    }
          ${noticiasPaisHtml}
        </div>
        <a href="/mapa.html?pais=${encodeURIComponent(diag.paisIso)}" class="as-btn as-btn--secondary as-btn--sm">
          📍 Ver ${escaparTexto(paisNombre)} en el mapa
        </a>
      </div>
    </article>
  `;
}

async function verificarEstadoApiRanking(badgeEl: HTMLElement | null): Promise<void> {
  if (!badgeEl) return;
  const config = obtenerConfigSitio();
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1800);
    const res = await fetch(`${config.urlServicioMapaVps}/api/v1/ranking`, {
      signal: controller.signal
    });
    window.clearTimeout(timer);
    if (res.ok) {
      badgeEl.innerHTML = `<span class="as-live-dot"></span> Conectado en vivo a API Ranking (${escaparTexto(config.urlServicioMapaVps)})`;
      return;
    }
  } catch {
    // Continúa con los datos sincronizados en la base de datos local
  }

}

export function inicializarPaises(mainEl: HTMLElement): void {

  const informePublicado = obtenerInformePublicadoIA();
  const paises = [...obtenerPaises()].sort((a, b) =>
    a.nombre.localeCompare(b.nombre, 'es')
  );
  const hojaDeRutaOrdenada = [...informePublicado.hojaDeRutaPorPais].sort((a, b) =>
    a.paisNombre.localeCompare(b.paisNombre, 'es')
  );

  const noticiasLocales = obtenerNoticias({ soloPublicadas: true });
  const proyectosLocales = obtenerProyectos({ soloPublicados: true });
  const politicasLocales = obtenerPoliticas({ soloPublicados: true });

  const paisesConEvidenciaSet = new Set<string>();
  proyectosLocales.forEach((p) => paisesConEvidenciaSet.add(p.paisIso.toUpperCase()));
  politicasLocales.forEach((p) => paisesConEvidenciaSet.add(p.paisIso.toUpperCase()));

  const statsIniciales = {
    noticias: Math.max(informePublicado.estadisticasSemana?.noticiasAnalizadas || 0, noticiasLocales.length),
    proyectos: Math.max(informePublicado.estadisticasSemana?.proyectosActivos || 0, proyectosLocales.length),
    politicas: Math.max(informePublicado.estadisticasSemana?.politicasVigentes || 0, politicasLocales.length),
    paisesEvidencia: Math.max(informePublicado.estadisticasSemana?.paisesEnAvance || 0, paisesConEvidenciaSet.size)
  };

  let ideaActiva = 'cosecha_lluvia';
  let filtroPaisIso = 'TODOS';
  let datosApi: DatosPaisesApi | undefined;

  const barraBanderasDirectaHtml = `
    <nav class="as-flags-jump-bar" aria-label="Acceso directo por bandera a los datos de cada país">
      <div class="as-container as-flags-jump-bar__inner">
        <span class="as-flags-jump-bar__label">Ir directo a:</span>
        <div class="as-flags-jump-bar__list" id="top-flags-jump-list">
          ${paises
      .map(
        (p) => `
              <a
                href="#pais-datos-${escaparTexto(p.iso2)}"
                class="as-flag-jump-item"
                data-jump-pais="${escaparTexto(p.iso2)}"
                title="Saltar directo a los datos y soluciones de ${escaparTexto(p.nombre)}"
              >
                <img src="${escaparTexto(p.bandera)}" alt="${escaparTexto(p.nombre)}" class="as-flag-jump-item__img" />
                <span class="as-flag-jump-item__name">${escaparTexto(p.nombre)}</span>
              </a>
            `
      )
      .join('')}
        </div>
      </div>
    </nav>
  `;

  mainEl.innerHTML = `
    ${barraBanderasDirectaHtml}

    <!-- CABECERA EJECUTIVA DE PAÍSES -->
    <section class="as-page-hero" style="background:var(--color-azul-profundo);color:var(--color-blanco);padding:3.25rem 0 2.75rem;">
      <div class="as-container">
        <h1 style="color:var(--color-blanco);font-size:clamp(2rem, 3.6vw, 3rem);max-width:920px;">
          Países: Qué está pasando, qué significa la comparación y cómo cada nación puede lograrlo
        </h1>
        <p style="color:rgba(255,255,255,0.84);font-size:1.1rem;max-width:820px;margin-top:0.75rem;">
          Cada miércoles nuestra Inteligencia Artificial analiza todas las noticias, políticas y proyectos cargados en la semana junto con los puntajes de la API para explicar el panorama mundial y sudamericano, y proponer soluciones concretas país por país.
        </p>
      </div>
    </section>

    <!-- SECCIÓN 1: INFORME SEMANAL DE LA IA (PUBLICADO TRAS APROBACIÓN DEL DUEÑO) -->
    <section class="as-section as-section--white">
      <div class="as-container">
        <div class="as-ai-weekly-report-card">
          <div class="as-ai-weekly-report-card__top">
            <div>
              <span class="as-badge as-badge--avance">
                🤖 Informe Semanal IA · ${escaparTexto(informePublicado.semanaEtiqueta)}
              </span>
              <h2 style="margin-top:0.75rem;font-size:clamp(1.55rem, 2.5vw, 2.15rem);">
                ${escaparTexto(informePublicado.titularSemana)}
              </h2>
              <p style="color:var(--color-texto-secundario);font-size:1.02rem;margin-top:0.45rem;">
                ${escaparTexto(informePublicado.subtituloSemana)}
              </p>
            </div>

            <div class="as-ai-weekly-stats">
              <div class="as-ai-weekly-stat">
                <strong id="ai-stat-noticias">${statsIniciales.noticias}</strong>
                <span>Historias analizadas</span>
              </div>
              <div class="as-ai-weekly-stat">
                <strong id="ai-stat-proyectos">${statsIniciales.proyectos}</strong>
                <span>Proyectos activos</span>
              </div>
              <div class="as-ai-weekly-stat">
                <strong id="ai-stat-politicas">${statsIniciales.politicas}</strong>
                <span>Políticas vigentes</span>
              </div>
              <div class="as-ai-weekly-stat">
                <strong id="ai-stat-paises">${statsIniciales.paisesEvidencia}/${paises.length || 12}</strong>
                <span>Países con evidencia</span>
              </div>
            </div>
          </div>

          <div class="as-grid-2" style="gap:2rem;margin-top:1.75rem;">
            <div>
              <h3 style="font-size:1.2rem;margin-bottom:0.85rem;color:var(--color-azul-profundo);">
                🌍 ¿Qué estuvo pasando esta semana en el mundo y en Sudamérica?
              </h3>
              <div class="as-story-body" style="font-size:0.98rem;">
                ${informePublicado.panoramaMundialYSudamericano
      .map((p) => `<p>${escaparTexto(p)}</p>`)
      .join('')}
              </div>
            </div>

            <div>
              <h3 style="font-size:1.2rem;margin-bottom:0.85rem;color:var(--color-azul-profundo);">
                📊 ¿Qué significa la comparación actual entre países?
              </h3>
              <div class="as-story-body" style="font-size:0.98rem;">
                ${informePublicado.analisisComparacionRegional
      .map((p) => `<p>${escaparTexto(p)}</p>`)
      .join('')}
              </div>

              <div style="margin-top:1.25rem;padding:1.15rem;border-radius:var(--radius-md);background:var(--color-azul-profundo);color:var(--color-blanco);">
                <div style="font-size:0.75rem;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:var(--color-cian-proyectos);margin-bottom:0.35rem;">
                  🎯 Directriz Editorial Agua Segura ("Si lo puedo hacer, tú también")
                </div>
                <p style="font-size:0.92rem;color:rgba(255,255,255,0.9);margin:0;">
                  ${escaparTexto(informePublicado.agendaAguaSeguraEditorial)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- SECCIÓN 2: BARRA DE COMPARACIÓN REGIONAL E INTERPRETACIÓN DE NIVELES -->
    <section class="as-section" id="comparacion-regional-api">
      <div class="as-container">
        <div class="as-grid-2" style="align-items:start;gap:2rem;">
          <div class="as-card" style="padding:1.75rem;">
            ${renderPanelAdopcionCompleto(ideaActiva)}
          </div>

          <div class="as-card" style="padding:1.75rem;">
            <span class="as-eyebrow">GUÍA DE LECTURA DEL RANKING</span>
            <h3 style="font-size:1.4rem;margin-bottom:0.75rem;">
              ¿Cómo funciona el puntaje de cada país y cómo se sube de nivel?
            </h3>
            <p style="color:var(--color-texto-secundario);font-size:0.94rem;margin-bottom:1.25rem;">
              Nuestra barra comparativa conecta la base de datos de proyectos y políticas con la API de evaluación regional en una escala de <strong>-5 a +5</strong> agrupada en 5 niveles verificables:
            </p>

            <div style="display:flex;flex-direction:column;gap:0.75rem;">
              <div style="padding:0.8rem 1rem;border-radius:var(--radius-sm);background:var(--color-espectro-izq-bg);border-left:4px solid var(--color-espectro-izq);">
                <strong>Nivel 0 (Puntaje -5 a -3) · Sin acción registrada:</strong>
                <div style="font-size:0.86rem;color:var(--color-gris-pizarra);">
                  El país aún no cuenta con legislación específica ni proyectos piloto verificados en esta solución hídrica. Es la prioridad número uno para copiar modelos vecinos.
                </div>
              </div>

              <div style="padding:0.8rem 1rem;border-radius:var(--radius-sm);background:var(--color-espectro-centro-bg);border-left:4px solid var(--color-espectro-centro);">
                <strong>Nivel 1 (Puntaje 0) y Nivel 2 (Puntaje +1 a +2) · En análisis y Piloto:</strong>
                <div style="font-size:0.86rem;color:var(--color-gris-pizarra);">
                  Ya existen proyectos piloto funcionando en municipios o comunidades (ej. Tarija en Bolivia o Medellín en Colombia), demostrando viabilidad técnica local.
                </div>
              </div>

              <div style="padding:0.8rem 1rem;border-radius:var(--radius-sm);background:var(--color-espectro-der-bg);border-left:4px solid var(--color-espectro-der);">
                <strong>Nivel 3 (+3 a +4) y Nivel 4 (+5) · Implementado y Referente:</strong>
                <div style="font-size:0.86rem;color:var(--color-gris-pizarra);">
                  El país respaldó la solución con una Ley o Política Nacional vigente y presupuesto activo. Ningún país sube a Nivel 3 o 4 sin evidencia verificada enlazada.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- SECCIÓN 3: DIAGNÓSTICO Y SOLUCIONES PAÍS POR PAÍS -->
    <section class="as-section as-section--white" id="soluciones-por-pais">
      <div class="as-container">
        <!-- Barra analítica regional (Top Países, Proyectos vs Políticas, Línea Temporal) -->
        ${renderPanelAnaliticasIniciativas({
        tituloSeccion: 'Panorama Regional de Iniciativas',
        subtituloSeccion: 'Distribución acumulada de proyectos, leyes vigentes y evolución temporal en Sudamérica.'
      })}

        <div style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:1.25rem;margin-bottom:2rem;margin-top:2.5rem;padding-top:2rem;border-top:1px solid var(--color-borde);">
          <div>
            <span class="as-eyebrow">HOJA DE RUTA NACIONAL PERSONALIZADA</span>
            <h2>Soluciones, proyectos y políticas país por país</h2>
            <p style="color:var(--color-texto-secundario);max-width:680px;margin-top:0.35rem;">
              Filtra un país o explora los 12 territorios de Sudamérica para ver sus proyectos, sus leyes vigentes y la solución exacta que la IA aconseja replicar.
            </p>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:0.4rem;" id="paises-filter-bar">
            <button type="button" class="as-idea-chip is-active" data-filter-pais="TODOS">
              🌎 Todos (${paises.length})
            </button>
            ${paises
      .map((p) =>
        renderChipPais({
          iso2: p.iso2,
          mostrarNombre: true,
          activo: false,
          dataAttr: `data-filter-pais="${p.iso2}"`
        })
      )
      .join('')}
          </div>
        </div>

        <div id="paises-cards-container" style="display:flex;flex-direction:column;gap:1.5rem;">
          ${hojaDeRutaOrdenada.map((d) => renderTarjetaDiagnosticoPais(d)).join('')}
        </div>
      </div>
    </section>
  `;

  verificarEstadoApiRanking(document.getElementById('paises-api-status'));

  // Evento para cambiar la idea activa en la barra de comparación
  const secComparacion = document.getElementById('comparacion-regional-api');
  secComparacion?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const btnIdea = target.closest('[data-select-idea]');
    if (!btnIdea) return;
    ideaActiva = btnIdea.getAttribute('data-select-idea') || 'cosecha_lluvia';
    const widgetCard = btnIdea.closest('.as-card');
    if (widgetCard) {
      widgetCard.innerHTML = renderPanelAdopcionCompleto(ideaActiva);
    }
  });

  // Evento para filtrar país específico
  const filterBar = document.getElementById('paises-filter-bar');
  const cardsContainer = document.getElementById('paises-cards-container');
  filterBar?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const btnPais = target.closest('[data-filter-pais]');
    if (!btnPais || !cardsContainer) return;

    filtroPaisIso = btnPais.getAttribute('data-filter-pais') || 'TODOS';
    filterBar.querySelectorAll('[data-filter-pais]').forEach((el) => {
      el.classList.toggle('is-active', el === btnPais);
    });

    const listaFiltrada =
      filtroPaisIso === 'TODOS'
        ? hojaDeRutaOrdenada
        : hojaDeRutaOrdenada.filter((d) => d.paisIso === filtroPaisIso);

    cardsContainer.innerHTML = listaFiltrada
      .map((d) => renderTarjetaDiagnosticoPais(d, datosApi))
      .join('');
  });

  // Evento en la barra superior de banderas debajo del menú: salta directo a los datos de ese país
  const topFlagsList = document.getElementById('top-flags-jump-list');
  topFlagsList?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const linkBandera = target.closest('[data-jump-pais]') as HTMLElement | null;
    if (!linkBandera || !cardsContainer) return;

    e.preventDefault();
    const iso = linkBandera.getAttribute('data-jump-pais') || 'BO';

    // Si estaba filtrado otro país, restauramos "Todos" para que la tarjeta exista en el DOM y saltamos directo
    if (filtroPaisIso !== 'TODOS' && filtroPaisIso !== iso) {
      filtroPaisIso = 'TODOS';
      filterBar?.querySelectorAll('[data-filter-pais]').forEach((el) => {
        el.classList.toggle('is-active', el.getAttribute('data-filter-pais') === 'TODOS');
      });
      cardsContainer.innerHTML = hojaDeRutaOrdenada
        .map((d) => renderTarjetaDiagnosticoPais(d, datosApi))
        .join('');
    }

    const cardDestino = document.getElementById(`pais-datos-${iso}`);
    if (cardDestino) {
      cardDestino.scrollIntoView({ behavior: 'smooth', block: 'start' });
      cardDestino.classList.add('is-jump-highlighted');
      window.setTimeout(() => cardDestino.classList.remove('is-jump-highlighted'), 2200);
    }
  });

  // Hidratación en vivo desde Django REST Framework (con fallback silencioso a db.ts / ia-semanal.ts)
  Promise.all([
    fetchPaisesDjango(),
    fetchIniciativas(),
    fetchAdopcionActual(),
    fetchNoticias()
  ]).then(([paisesRes, iniciativasRes, adopcionesRes, noticiasRes]) => {
    if (!paisesRes && !iniciativasRes && !adopcionesRes && !noticiasRes) return;
    datosApi = {
      paises: paisesRes,
      iniciativas: iniciativasRes,
      adopciones: adopcionesRes,
      noticias: noticiasRes
    };

    if (paisesRes && paisesRes.length > 0 && topFlagsList) {
      topFlagsList.querySelectorAll<HTMLAnchorElement>('[data-jump-pais]').forEach((link) => {
        const iso = (link.getAttribute('data-jump-pais') || '').toUpperCase();
        const match = paisesRes.find((p) => p.codigo_iso.toUpperCase() === iso);
        if (match) {
          const img = link.querySelector('img');
          const nameEl = link.querySelector('.as-flag-jump-item__name');
          const urlBandera = resolveMediaUrl(match.bandera_url);
          if (img && urlBandera) img.src = urlBandera;
          if (nameEl && match.nombre) nameEl.textContent = match.nombre;
        }
      });
    }

    if (cardsContainer) {
      const listaActual =
        filtroPaisIso === 'TODOS'
          ? hojaDeRutaOrdenada
          : hojaDeRutaOrdenada.filter((d) => d.paisIso === filtroPaisIso);
      cardsContainer.innerHTML = listaActual
        .map((d) => renderTarjetaDiagnosticoPais(d, datosApi))
        .join('');
    }

    // Actualizar contadores dinámicos del informe semanal con datos unificados
    const notSet = new Set<string>();
    noticiasLocales.forEach((n) => notSet.add(n.slug || n.id));
    (noticiasRes || []).forEach((n) => notSet.add(n.slug || String(n.id)));

    const prySet = new Set<string>();
    proyectosLocales.forEach((p) => prySet.add(p.slug || p.codigo || p.id));
    (iniciativasRes || [])
      .filter((i) => String(i.capa).toUpperCase() !== 'POLITICA')
      .forEach((i) => prySet.add(i.slug || i.codigo || String(i.id)));

    const polSet = new Set<string>();
    politicasLocales.forEach((p) => polSet.add(p.slug || p.codigo || p.id));
    (iniciativasRes || [])
      .filter((i) => String(i.capa).toUpperCase() === 'POLITICA')
      .forEach((i) => polSet.add(i.slug || i.codigo || String(i.id)));

    const pEvidSet = new Set<string>();
    proyectosLocales.forEach((p) => pEvidSet.add(p.paisIso.toUpperCase()));
    politicasLocales.forEach((p) => pEvidSet.add(p.paisIso.toUpperCase()));
    (iniciativasRes || []).forEach((i) => {
      if (i.codigo) {
        const m = i.codigo.match(/-(BO|PE|BR|CL|CO|AR|UY|PY|EC|VE|GY|SR)-/i);
        if (m) pEvidSet.add(m[1].toUpperCase());
      }
    });

    const elNot = document.getElementById('ai-stat-noticias');
    const elPry = document.getElementById('ai-stat-proyectos');
    const elPol = document.getElementById('ai-stat-politicas');
    const elPai = document.getElementById('ai-stat-paises');

    if (elNot) elNot.textContent = String(notSet.size);
    if (elPry) elPry.textContent = String(prySet.size);
    if (elPol) elPol.textContent = String(polSet.size);
    if (elPai) elPai.textContent = `${pEvidSet.size}/${paises.length || 12}`;
  });
}

