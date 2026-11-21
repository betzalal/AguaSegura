/**
 * ============================================================================
 * ARCHIVO: src/pages/home.ts
 * PROPOSITO: Página de Inicio completa (Parte 1.3 del Documento Maestro):
 *            - Sección 1: Hero Centro de Comando (SVG Sudamérica con pulsos +
 *              Avisos recientes) + Barra de Cifras con marcador [VERIFICAR].
 *            - Sección 2: Últimas Novedades estilo Ground News:
 *              * Pantalla A: Feed de historias (2/3) + Panel Adopción Regional (1/3).
 *              * Pantalla B: ¿Dónde está tu país? (Selector de país + Matriz
 *                filas=ideas, columnas=niveles 0 a 4 + Evidencias que hicieron
 *                avanzar a ese país + Opción de ver el comparador VPS -5 a +5).
 *            - Sección 3: Qué es Agua Segura.
 *            - Sección 4: Cómo me vuelvo parte de Agua Segura (4 tarjetas).
 *            - Sección 5: Las partes de Agua Segura (4 formas de proteger el agua).
 * ============================================================================
 */

import '../styles/compartido.css';
import './home.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
import { renderTarjetaNoticia } from '../components/tarjeta-noticia';
import { renderPanelAdopcionCompleto } from '../components/barra-adopcion';
import { renderChipPais } from '../components/chip-pais';
import { montarMapa } from '../modules/mapa';
import {
  obtenerConfigSitio,
  obtenerNoticias,
  obtenerIdeas,
  obtenerPaises,
  obtenerAdopciones
} from '../core/db';
import { escaparTexto } from '../core/firebase';

function renderizarMatrizPais(paisIso: string): string {
  const paises = obtenerPaises();
  const ideas = obtenerIdeas();
  const pais = paises.find((p) => p.iso2 === paisIso.toUpperCase()) || paises[0];
  const adopcionesPais = obtenerAdopciones(undefined, pais.iso2);

  if (pais.cobertura === 'sin_datos') {
    return `
      <div class="as-alert as-alert--info" style="margin-top:1.5rem;">
        <strong>${escaparTexto(pais.nombre)} (${pais.iso2}):</strong> Todavía no hay datos de adopción para este país. ¿Conoces un proyecto o una política? <a href="/ingresar.html" style="font-weight:700;text-decoration:underline;">Súmalo como colaborador</a>.
      </div>
    `;
  }

  const filasHtml = ideas
    .map((idea) => {
      const reg = adopcionesPais.find((a) => a.ideaId === idea.id);
      const nivelActual = reg ? reg.nivel : 0;

      const celdas = [0, 1, 2, 3, 4]
        .map((n) => {
          if (n === nivelActual) {
            return `
              <td>
                <span class="as-matrix-mark as-matrix-mark--${n}" title="Nivel ${n} en ${escaparTexto(pais.nombre)}">
                  ✓
                </span>
              </td>
            `;
          }
          return `<td style="color:var(--color-borde);">·</td>`;
        })
        .join('');

      return `
        <tr>
          <td>
            <a href="/noticias.html?idea=${encodeURIComponent(idea.id)}" style="color:var(--color-azul-profundo);">
              ${escaparTexto(idea.icono)} ${escaparTexto(idea.nombre)}
            </a>
          </td>
          ${celdas}
        </tr>
      `;
    })
    .join('');

  const todasEvidencias = adopcionesPais.flatMap((a) =>
    a.evidencias.map((ev) => ({ ...ev, ideaId: a.ideaId, nivel: a.nivel }))
  );

  const evidenciasHtml =
    todasEvidencias.length > 0
      ? todasEvidencias
          .map(
            (ev) => `
          <a
            href="/noticia.html?slug=${encodeURIComponent(ev.noticiaSlug)}"
            class="as-card"
            style="padding:1rem;display:flex;align-items:center;justify-content:space-between;gap:1rem;text-decoration:none;"
          >
            <div>
              <span class="as-badge ${ev.tipo === 'politica' ? 'as-badge--politica' : 'as-badge--proyecto'}">
                ${ev.tipo === 'politica' ? '⚖️ Política' : '💧 Proyecto'}
              </span>
              <h4 style="margin-top:0.4rem;font-size:0.98rem;">${escaparTexto(ev.titulo)}</h4>
            </div>
            <span style="font-weight:700;color:var(--color-verde-agua);white-space:nowrap;">Leer →</span>
          </a>
        `
          )
          .join('')
      : `<p style="color:var(--color-texto-secundario);font-size:0.9rem;">Aún no hay proyectos o políticas verificados enlazados como evidencia de nivel 3-4 para este país. ¿Conoces uno? Súmalo.</p>`;

  return `
    <div class="as-matrix-table-wrap">
      <table class="as-matrix-table" aria-label="Matriz de adopción por idea para ${escaparTexto(pais.nombre)}">
        <thead>
          <tr style="background:var(--color-blanco-hueso);">
            <th>Idea / Solución hídrica</th>
            <th style="background:var(--color-espectro-izq-bg);">Nivel 0<br><small>Sin acción</small></th>
            <th style="background:var(--color-espectro-centro-bg);">Nivel 1<br><small>En análisis</small></th>
            <th style="background:var(--color-espectro-centro-bg);">Nivel 2<br><small>En piloto</small></th>
            <th style="background:var(--color-espectro-der-bg);">Nivel 3<br><small>Implementado</small></th>
            <th style="background:var(--color-espectro-der-bg);">Nivel 4<br><small>Referente</small></th>
          </tr>
        </thead>
        <tbody>
          ${filasHtml}
        </tbody>
      </table>
    </div>

    <div style="margin-top:1.5rem;">
      <h4 style="margin-bottom:0.85rem;">
        Lo que hizo avanzar a ${escaparTexto(pais.nombre)} (Proyectos y Políticas de respaldo):
      </h4>
      <div class="as-grid-2">
        ${evidenciasHtml}
      </div>
    </div>
  `;
}

async function verificarPrimeraVisitaPorIpYCookie(): Promise<boolean> {
  const tieneCookie = document.cookie
    .split(';')
    .some((c) => c.trim().startsWith('aguasegura_visitante_conocido='));
  const tieneLocal = localStorage.getItem('aguasegura_bienvenida_vista_v1') === '1';

  if (tieneCookie || tieneLocal) {
    // Aseguramos que la cookie siga vigente por 1 año
    document.cookie = 'aguasegura_visitante_conocido=1; path=/; max-age=31536000; SameSite=Lax';
    return false;
  }

  // Es la primera vez que entra con este navegador/IP: detectamos su IP y guardamos la cookie
  let ipDetectada = 'ip-local';
  try {
    const ctrl = new AbortController();
    const t = window.setTimeout(() => ctrl.abort(), 700);
    const res = await fetch('https://api.ipify.org?format=json', { signal: ctrl.signal });
    window.clearTimeout(t);
    if (res.ok) {
      const data = await res.json();
      if (data && data.ip) ipDetectada = String(data.ip);
    }
  } catch {
    ipDetectada = 'ip-directa';
  }

  document.cookie = 'aguasegura_visitante_conocido=1; path=/; max-age=31536000; SameSite=Lax';
  document.cookie = `aguasegura_ip_visitante=${encodeURIComponent(ipDetectada)}; path=/; max-age=31536000; SameSite=Lax`;
  try {
    localStorage.setItem('aguasegura_bienvenida_vista_v1', '1');
    localStorage.setItem('aguasegura_ip_registrada_v1', ipDetectada);
  } catch {
    // Ignorar en modo restringido
  }

  window.location.replace('/bienvenida.html');
  return true;
}

function obtenerFechaActualFormateada(): string {
  const ahora = new Date();
  const dia = ahora.getDate();
  const meses = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
  ];
  const mes = meses[ahora.getMonth()];
  const anio = ahora.getFullYear();
  return `${dia} de ${mes} de ${anio}`;
}

async function inicializarHome(): Promise<void> {
  // Si es la primera vez que entra (sin cookie/IP previa), lo recibimos en /bienvenida.html
  const redirigido = await verificarPrimeraVisitaPorIpYCookie();
  if (redirigido) return;

  // En index.html el menú inicia oculto hasta que el usuario hace scroll,
  // para que se vea el mapa completo haciendo su trabajo y luego el menú te siga
  montarHeader('inicio', { ocultarHastaScroll: true });
  montarFooter({ mostrarBandaSuscripcion: true });

  const mainEl = document.getElementById('app-main');
  if (!mainEl) return;

  const config = obtenerConfigSitio();
  const ultimasNoticias = obtenerNoticias().slice(0, 4);
  const paises = obtenerPaises();
  const fechaHoy = obtenerFechaActualFormateada();

  let ideaActiva = 'cosecha_lluvia';
  let paisMatrizActivo = 'BO';

  mainEl.innerHTML = `
    <!-- SECCIÓN 1: HERO MAPA SÍSMICO EN PANTALLA COMPLETA (Parte 1 - Imagen 1) -->
    <section class="as-hero-command" aria-label="Mapa en vivo de soluciones hídricas en Sudamérica">
      <div id="hero-map-container"></div>
    </section>

    <!-- BARRA DE CIFRAS (Parte 0.6 y 1.3) -->
    <section class="as-stats-strip" aria-label="Cifras globales del agua">
      <div class="as-container">
        <div class="as-stats-grid">
          ${config.cifrasHero
            .map(
              (c) => `
            <div class="as-stat-box">
              <div class="as-stat-box__number">
                <span>${escaparTexto(c.valor)}</span>
                ${c.verificar ? '<span class="as-verify-tag" title="Confirmar en fuente original JMP/ONU-Agua antes de publicar">[VERIFICAR]</span>' : ''}
              </div>
              <p style="font-size:0.88rem;color:var(--color-gris-pizarra);">
                ${escaparTexto(c.descripcion)}
              </p>
            </div>
          `
            )
            .join('')}
        </div>
        <p class="as-stats-source">${escaparTexto(config.fuenteCifras)}</p>

        <!-- Bloque centrado bajo las fuentes con guía y accesos -->
        <div class="as-stats-cta-block">
          <p class="as-stats-seismic-hint">
            ⚡ No se aprecia el valor del agua hasta que se seca el pozo - Benjamin Franklin ⚡
          </p>
          <div class="as-stats-action-buttons">
            <a href="/bienvenida.html" class="as-btn as-btn--primary as-btn--sm">
              👋 ¿Primera vez? Conoce Agua Segura y únete
            </a>
            <a href="/mapa.html" class="as-btn as-btn--secondary as-btn--sm">
              🗺️ Mapa completo →
            </a>
          </div>
        </div>
      </div>
    </section>

    <!-- SECCIÓN 2: ÚLTIMAS NOVEDADES, ESTILO GROUND NEWS (Parte 1.3) -->
    <section class="as-section" id="novedades-ground-news">
      <div class="as-container">
        <div class="as-section-header">
          <span class="as-eyebrow">OBSERVATORIO COMPARATIVO</span>
          <h2>Lo último en agua · <span class="as-heading-date">${fechaHoy}</span></h2>
        </div>

        <!-- PANTALLA A (Feed 2/3 + Espectro 1/3) -->
        <div class="as-groundnews-layout">
          <div>
            <div class="as-grid-2">
              ${ultimasNoticias
                .map((not) => renderTarjetaNoticia(not))
                .join('')}
            </div>
          </div>

          <aside class="as-spectrum-panel" id="home-spectrum-container">
            ${renderPanelAdopcionCompleto(ideaActiva)}
          </aside>
        </div>

        <!-- PANTALLA B (¿Dónde está tu país?) -->
        <div class="as-country-matrix-card" id="donde-esta-tu-pais">
          <div style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:1.5rem;">
            <div>
              <span class="as-eyebrow"</span>
              <h2>¿Dónde está tu país?</h2>
              <p style="color:var(--color-texto-secundario);max-width:640px;margin-top:0.35rem;">
                Elige tu país y mira, idea por idea, en qué punto está. Toda la información es generada por proyectos y politicas realizadas en los ultimos 50 años.
              </p>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:0.4rem;" id="matrix-country-selector">
              ${paises
                .map((p) =>
                  renderChipPais({
                    iso2: p.iso2,
                    mostrarNombre: true,
                    activo: p.iso2 === paisMatrizActivo,
                    dataAttr: `data-matrix-country="${p.iso2}"`
                  })
                )
                .join('')}
            </div>
          </div>

          <div id="home-country-matrix-body">
            ${renderizarMatrizPais(paisMatrizActivo)}
          </div>

          <div style="margin-top:2rem;padding-top:1.25rem;border-top:1px solid var(--color-borde);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;">
            <span style="font-size:0.88rem;color:var(--color-texto-secundario);">
              ¿Quieres ver el informe semanal, comparativa completa y hoja de ruta por nación?
            </span>
            <div style="display:flex;flex-wrap:wrap;gap:0.75rem;">
              <a href="/paises.html" class="as-btn as-btn--secondary">
                🌎 Ir a la página de Países e Informe →
              </a>
              <a href="/noticias.html" class="as-btn as-btn--primary">
                Ver todas las novedades →
              </a>
            </div>
          </div>
        </div>

        <!-- PUERTA A LA PÁGINA DE BIENVENIDA Y PARTICIPACIÓN ABIERTA (Para nuevos visitantes / campañas) -->
        <div class="as-card" style="margin-top:2.5rem;background:linear-gradient(135deg, #0B1F33 0%, #103554 100%);color:var(--color-blanco);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1.5rem;padding:2rem 2.25rem;">
          <div style="max-width:680px;">
            <span class="as-eyebrow" style="color:#5ee2ff;margin-bottom:0.35rem;">
              👋 ¿PRIMERA VEZ EN AGUA SEGURA O QUIERES SUMARTE?
            </span>
            <h3 style="color:var(--color-blanco);font-size:1.45rem;margin-bottom:0.35rem;">
              Conoce qué hace Agua Segura, qué queremos lograr y cómo tú o tu gobierno entran en esta misión
            </h3>
            <p style="color:rgba(255,255,255,0.82);font-size:0.94rem;margin:0;">
              Visita nuestra puerta de recepción para nuevos usuarios, ciudadanos, instituciones, empresas y autoridades.
            </p>
          </div>
          <a href="/bienvenida.html" class="as-btn as-btn--primary" style="white-space:nowrap;">
            🤝 Ir a Bienvenida y Participación Abierta →
          </a>
        </div>
      </div>
    </section>
  `;

  // Montar el Mapa Hero en SVG (Parte 2.2)
  const heroMapEl = document.getElementById('hero-map-container');
  if (heroMapEl) {
    montarMapa(heroMapEl, { modo: 'hero' });
  }

  // Botón para repetir efecto agua desde el bloque de acciones bajo cifras
  const btnRepetirAgua = document.getElementById('btn-stats-repetir-agua');
  btnRepetirAgua?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.dispatchEvent(new CustomEvent('aguasegura:repetir-efecto-agua'));
  });

  // Interacción con el selector de Ideas del Panel Ground News (Pantalla A)
  const spectrumContainer = document.getElementById('home-spectrum-container');
  spectrumContainer?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const btnIdea = target.closest('[data-select-idea]');
    if (!btnIdea) return;
    ideaActiva = btnIdea.getAttribute('data-select-idea') || 'cosecha_lluvia';
    spectrumContainer.innerHTML = renderPanelAdopcionCompleto(ideaActiva);
  });

  // Interacción con el selector de País en la Matriz (Pantalla B)
  const matrixSelector = document.getElementById('matrix-country-selector');
  const matrixBody = document.getElementById('home-country-matrix-body');
  matrixSelector?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const btnPais = target.closest('[data-matrix-country]');
    if (!btnPais || !matrixBody) return;
    paisMatrizActivo = btnPais.getAttribute('data-matrix-country') || 'BO';

    matrixSelector.querySelectorAll('[data-matrix-country]').forEach((el) => {
      el.classList.toggle('is-active', el === btnPais);
    });

    matrixBody.innerHTML = renderizarMatrizPais(paisMatrizActivo);
  });
}

document.addEventListener('DOMContentLoaded', inicializarHome);

