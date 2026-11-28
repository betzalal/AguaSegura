/**
 * ============================================================================
 * ARCHIVO: src/modules/mapa/mapa-hero.ts
 * PROPOSITO: Mapa Hero en pantalla completa (Parte 1 corregida):
 *            a) Usa el mapa real en alta definición /datos/Sudamérica-Blue.svg.webp
 *               con borde luminoso azul y líneas de circuito de fondo.
 *            b) Los puntos inician con un fondo de radio grande que se contrae
 *               hacia el tamaño actual y tienen múltiples parpadeos intensos
 *               para llamar la atención de inmediato.
 *            c) Se prenden rápido (cada ~1 segundo aparece el siguiente en otro
 *               lugar: una política roja, al segundo un proyecto amarillo) y
 *               priorizan el orden de llegada (los más nuevos primero y con
 *               mayor frecuencia).
 *            d) Si pasas el mouse por encima de un punto antes de que desaparezca,
 *               pausa su desaparición y muestra una pequeña tarjeta con solo el
 *               Título y el Lugar.
 * ============================================================================
 */

import { obtenerProyectos, obtenerPoliticas, obtenerNoticiaPorId } from '../../core/db';
import { escaparTexto } from '../../core/firebase';
import { fetchPuntosMapa, fetchIniciativas, fetchAlertasNoticias } from '../../core/api';

interface EventoSismicoHero {
  id: string;
  capa: 'politicas' | 'proyectos' | 'alertas';
  titulo: string;
  lugar: string;
  lat: number;
  lng: number;
  noticiaSlug: string;
  fechaTimestamp: number;
  esReciente: boolean;
}

const ALERTAS_RESPALDO_INICIO: EventoSismicoHero[] = [
  {
    id: 'alerta-titicaca-60cm',
    capa: 'alertas',
    titulo: 'ALERTA: Lago Titicaca ya perdió 63 cm y podría caer 80 cm hasta diciembre',
    lugar: 'Lago Titicaca, Puno (Perú / Bolivia)',
    lat: -15.8402,
    lng: -70.0219,
    noticiaSlug: 'lago-titicaca-podria-perder-80-centimetros-nivel-2026',
    fechaTimestamp: Date.parse('2026-11-18T19:32:00Z'),
    esReciente: true
  }
];

/**
 * Proyecta [lng, lat] de Sudamérica sobre el recorte continental de
 * /datos/Sudamérica-Blue.svg.webp (donde el continente ocupa el 81% superior
 * de la imagen original y de -81.5°W a -34.6°W en longitud).
 */
function proyectarEnMapaWebp(lng: number, lat: number): [number, number] {
  // Ajuste horizontal (Punta Pariñas -81.3°W -> ~2%, Ponta do Seixas -34.8°W -> ~91.5%)
  const leftPct = ((lng - -81.5) / 47.0) * 89.5 + 2.0;
  // Ajuste vertical sobre el contenedor recortado a Sudamérica (12.6°N -> ~1.5%, -56.0°S -> ~98%)
  const topPct = ((12.6 - lat) / 68.6) * 96.5 + 1.5;

  return [
    Math.min(95, Math.max(4, Number(leftPct.toFixed(2)))),
    Math.min(96, Math.max(4, Number(topPct.toFixed(2))))
  ];
}

/**
 * Construye la cola sísmica ordenada por orden de llegada (más nuevos primero),
 * intercalando Política (Rojo) -> Proyecto (Amarillo) al segundo y dando mayor
 * presencia a los recién subidos.
 */
function construirColaSismicaPriorizada(): EventoSismicoHero[] {
  const proyectos = obtenerProyectos({ soloPublicados: true });
  const politicas = obtenerPoliticas({ soloPublicados: true });

  const eventosPoliticas: EventoSismicoHero[] = politicas
    .map((pol) => {
      const not = obtenerNoticiaPorId(pol.noticiaId);
      const ts = Date.parse(pol.creadoEn || pol.fechaPromulgacion || '2026-01-01');
      return {
        id: pol.id,
        capa: 'politicas' as const,
        titulo: pol.titulo,
        lugar: pol.ubicacion.lugar,
        lat: pol.ubicacion.lat,
        lng: pol.ubicacion.lng,
        noticiaSlug: not ? not.slug : pol.slug,
        fechaTimestamp: Number.isNaN(ts) ? 0 : ts,
        esReciente: false
      };
    })
    .sort((a, b) => b.fechaTimestamp - a.fechaTimestamp);

  const eventosProyectos: EventoSismicoHero[] = proyectos
    .map((pry) => {
      const not = obtenerNoticiaPorId(pry.noticiaId);
      const ts = Date.parse(pry.creadoEn || pry.fechaInicio || '2026-01-01');
      return {
        id: pry.id,
        capa: 'proyectos' as const,
        titulo: pry.titulo,
        lugar: pry.ubicacion.lugar,
        lat: pry.ubicacion.lat,
        lng: pry.ubicacion.lng,
        noticiaSlug: not ? not.slug : pry.slug,
        fechaTimestamp: Number.isNaN(ts) ? 0 : ts,
        esReciente: false
      };
    })
    .sort((a, b) => b.fechaTimestamp - a.fechaTimestamp);

  // Marcamos los 3 más nuevos de cada capa como recientes para darles prioridad extra
  eventosPoliticas.slice(0, 3).forEach((e) => (e.esReciente = true));
  eventosProyectos.slice(0, 3).forEach((e) => (e.esReciente = true));

  // Intercalamos 1 Política -> 1 Proyecto en estricto orden de más nuevos primero
  const intercalados: EventoSismicoHero[] = [];
  const maxLen = Math.max(eventosPoliticas.length, eventosProyectos.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < eventosPoliticas.length) intercalados.push(eventosPoliticas[i]);
    if (i < eventosProyectos.length) intercalados.push(eventosProyectos[i]);
  }

  // Para que los recién subidos tengan más aceptación/frecuencia en el bucle,
  // abrimos con los 4 más nuevos y luego recorremos toda la cola ordenada
  const masNuevos = intercalados.slice(0, 4);
  return [...ALERTAS_RESPALDO_INICIO, ...masNuevos, ...intercalados];
}

async function construirColaSismicaDesdeApi(): Promise<EventoSismicoHero[]> {
  try {
    const [puntos, iniciativas, alertasApi] = await Promise.all([
      fetchPuntosMapa(),
      fetchIniciativas(),
      fetchAlertasNoticias()
    ]);

    const eventosAlertas: EventoSismicoHero[] = (alertasApi || [])
      .filter((a) => a.latitud !== null && a.latitud !== undefined && a.longitud !== null && a.longitud !== undefined)
      .map((a) => ({
        id: `api-alerta-${a.id}`,
        capa: 'alertas' as const,
        titulo: `ALERTA: ${a.titulo}`,
        lugar: a.nombre_lugar || a.pais_nombre || 'Sudamérica',
        lat: Number(a.latitud),
        lng: Number(a.longitud),
        noticiaSlug: a.slug,
        fechaTimestamp: Date.parse(a.fecha_publicacion || '') || Date.now(),
        esReciente: true
      }))
      .filter((a) => !Number.isNaN(a.lat) && !Number.isNaN(a.lng));

    const alertasFinales = eventosAlertas.length > 0 ? eventosAlertas : ALERTAS_RESPALDO_INICIO;

    const fechaPorSlug = new Map<string, number>();
    const lugarPorSlug = new Map<string, string>();
    if (iniciativas) {
      for (const ini of iniciativas) {
        const ts = Date.parse(ini.fecha_creacion || '');
        if (!Number.isNaN(ts)) fechaPorSlug.set(ini.slug, ts);
        if (ini.lugar) lugarPorSlug.set(ini.slug, ini.lugar);
      }
    }

    if (puntos && puntos.length > 0) {
      const eventosPoliticas: EventoSismicoHero[] = [];
      const eventosProyectos: EventoSismicoHero[] = [];

      for (const pt of puntos) {
        const lat = Number(pt.latitud);
        const lng = Number(pt.longitud);
        if (Number.isNaN(lat) || Number.isNaN(lng)) continue;
        const esPolitica = String(pt.capa).toUpperCase() === 'POLITICA';
        const ev: EventoSismicoHero = {
          id: `api-pt-${pt.id}`,
          capa: esPolitica ? 'politicas' : 'proyectos',
          titulo: pt.titulo,
          lugar: pt.nombre_lugar || lugarPorSlug.get(pt.slug) || pt.pais_nombre,
          lat,
          lng,
          noticiaSlug: pt.slug,
          fechaTimestamp: fechaPorSlug.get(pt.slug) || pt.iniciativa_id || pt.id,
          esReciente: false
        };
        if (esPolitica) eventosPoliticas.push(ev);
        else eventosProyectos.push(ev);
      }

      eventosPoliticas.sort((a, b) => b.fechaTimestamp - a.fechaTimestamp);
      eventosProyectos.sort((a, b) => b.fechaTimestamp - a.fechaTimestamp);
      eventosPoliticas.slice(0, 3).forEach((e) => (e.esReciente = true));
      eventosProyectos.slice(0, 3).forEach((e) => (e.esReciente = true));

      const intercalados: EventoSismicoHero[] = [];
      const maxLen = Math.max(eventosPoliticas.length, eventosProyectos.length);
      for (let i = 0; i < maxLen; i++) {
        if (i < eventosPoliticas.length) intercalados.push(eventosPoliticas[i]);
        if (i < eventosProyectos.length) intercalados.push(eventosProyectos[i]);
      }

      if (intercalados.length > 0) {
        return [...alertasFinales, ...intercalados.slice(0, 4), ...intercalados];
      }
    }
  } catch {
    // Fallback silencioso a datos locales
  }
  return construirColaSismicaPriorizada();
}

export async function montarMapaHero(contenedor: HTMLElement): Promise<void> {
  const colaSismica = await construirColaSismicaDesdeApi();

  contenedor.innerHTML = `
    <div class="as-seismic-hero" id="seismic-hero-root">
      <!-- Líneas tecnológicas de fondo + Filtro SVG real de agua líquida para derretir las letras -->
      <svg class="as-seismic-circuits" viewBox="0 0 1440 800" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <filter id="heroWaterMeltFilter" x="-35%" y="-35%" width="170%" height="200%" color-interpolation-filters="sRGB">
            <feTurbulence
              id="hero-water-turbulence"
              type="turbulence"
              baseFrequency="0.012 0.035"
              numOctaves="3"
              seed="14"
              result="waterNoise"
            />
            <feDisplacementMap
              id="hero-water-displacement"
              in="SourceGraphic"
              in2="waterNoise"
              scale="0"
              xChannelSelector="R"
              yChannelSelector="B"
              result="waterDisplaced"
            />
            <feGaussianBlur
              id="hero-water-blur"
              in="waterDisplaced"
              stdDeviation="0 0"
              result="waterBlurred"
            />
          </filter>
        </defs>
        <g stroke="rgba(58, 178, 226, 0.25)" stroke-width="1.2" fill="none">
          <polyline points="0,140 260,140 310,95 540,95" />
          <circle cx="540" cy="95" r="3.5" fill="rgba(58, 178, 226, 0.5)" />
          <polyline points="0,290 180,290 220,335 460,335" />
          <circle cx="460" cy="335" r="3.5" fill="rgba(58, 178, 226, 0.5)" />
          <polyline points="80,520 420,520 465,480 610,480" />
          <circle cx="80" cy="520" r="3.5" fill="rgba(58, 178, 226, 0.5)" />
          <polyline points="0,610 490,610" />
          <circle cx="490" cy="610" r="3.5" fill="rgba(58, 178, 226, 0.5)" />
          <polyline points="0,700 380,700" />
          <circle cx="380" cy="700" r="3.5" fill="rgba(58, 178, 226, 0.5)" />

          <polyline points="1440,120 1180,120 1130,175 910,175" />
          <circle cx="910" cy="175" r="3.5" fill="rgba(58, 178, 226, 0.5)" />
          <polyline points="1440,260 1120,260 1070,215 880,215" />
          <circle cx="880" cy="215" r="3.5" fill="rgba(58, 178, 226, 0.5)" />
          <polyline points="1440,420 1160,420 1110,465 920,465" />
          <circle cx="920" cy="465" r="3.5" fill="rgba(58, 178, 226, 0.5)" />
          <polyline points="1440,580 1080,580 1030,630 850,630" />
          <circle cx="850" cy="630" r="3.5" fill="rgba(58, 178, 226, 0.5)" />
        </g>
      </svg>

      <!-- Escenario del Mapa de Sudamérica usando la imagen oficial /datos/Sudamérica-Blue.svg.webp -->
      <div class="as-seismic-map-stage" id="seismic-map-stage">
        <div class="as-seismic-webp-crop" aria-hidden="true">
          <img
            src="/datos/Sudam%C3%A9rica-Blue.svg.webp"
            alt="Mapa de Sudamérica Agua Segura"
            class="as-seismic-webp-img"
          />
        </div>

        <!-- Capa superpuesta 1:1 donde se prenden los puntos rojos (políticas) y amarillos (proyectos) -->
        <div class="as-seismic-points-layer" id="seismic-points-layer"></div>
      </div>

      <!-- Letras iniciales que aparecen al inicio y luego se derriten como agua en el fondo -->
      <div class="as-seismic-intro-overlay" id="seismic-intro-overlay">
        <div class="as-seismic-intro-melt-box" id="seismic-intro-melt-box">
          <h1 class="as-seismic-intro-title">
            <span class="as-melt-word" style="--melt-delay: 0ms;">TRANSFORMANDO</span><br />
            <span class="as-melt-word" style="--melt-delay: 110ms;">DATOS</span>
            <span class="as-melt-word" style="--melt-delay: 200ms;">EN</span>
            <span class="as-melt-word" style="--melt-delay: 290ms;">SOLUCIONES</span><br />
            <span class="as-melt-word" style="--melt-delay: 380ms;">HÍDRICAS</span>
          </h1>
          <p class="as-seismic-intro-subtitle">
            <span class="as-melt-word" style="--melt-delay: 180ms;">Gestión integral para seguridad hídrica en toda sudamérica</span>
          </p>
        </div>
      </div>

      <!-- Barra inferior discreta y limpia: únicamente la leyenda de puntos sísmicos -->
      <div class="as-seismic-hud-bar as-seismic-hud-bar--simple">
        <div class="as-seismic-legend as-seismic-legend--centered">
          <span class="as-seismic-legend__item">
            <i class="as-seismic-dot-sample as-seismic-dot-sample--politica"></i>
            Punto Rojo: Nueva Política
          </span>
          <span class="as-seismic-legend__item">
            <i class="as-seismic-dot-sample as-seismic-dot-sample--proyecto"></i>
            Punto Amarillo: Nuevo Proyecto
          </span>
          <span class="as-seismic-legend__item">
            <i class="as-seismic-dot-sample as-seismic-dot-sample--alerta"></i>
            Punto Naranja: Alerta Hídrica Crítica
          </span>
        </div>
      </div>
    </div>
  `;

  const introOverlay = contenedor.querySelector('#seismic-intro-overlay') as HTMLElement | null;
  const meltBox = contenedor.querySelector('#seismic-intro-melt-box') as HTMLElement | null;
  const pointsLayer = contenedor.querySelector('#seismic-points-layer') as HTMLElement | null;

  const turbEl = contenedor.querySelector('#hero-water-turbulence') as SVGFETurbulenceElement | null;
  const dispEl = contenedor.querySelector('#hero-water-displacement') as SVGFEDisplacementMapElement | null;
  const blurEl = contenedor.querySelector('#hero-water-blur') as SVGFEGaussianBlurElement | null;

  let rafMeltId: number | null = null;
  let fadeOutTimer: number | null = null;

  const resetearLetras = () => {
    if (rafMeltId !== null) {
      window.cancelAnimationFrame(rafMeltId);
      rafMeltId = null;
    }
    if (fadeOutTimer !== null) {
      window.clearTimeout(fadeOutTimer);
      fadeOutTimer = null;
    }
    introOverlay?.classList.remove('is-melting', 'is-faded-out');
    if (dispEl) dispEl.setAttribute('scale', '0');
    if (blurEl) blurEl.setAttribute('stdDeviation', '0 0');
    if (turbEl) turbEl.setAttribute('baseFrequency', '0.012 0.035');
    if (meltBox) {
      meltBox.style.opacity = '1';
      meltBox.style.transform = 'translateY(0px) scaleY(1) scaleX(1)';
      meltBox.style.filter = 'url(#heroWaterMeltFilter) blur(0px)';
    }
  };

  const iniciarDerretimientoAgua = () => {
    if (!introOverlay || !meltBox) return;
    introOverlay.classList.add('is-melting');

    const duracionMs = 2650;
    const inicio = performance.now();

    const animarFrame = (ahora: number) => {
      const transcurrido = ahora - inicio;
      const t = Math.min(1, Math.max(0, transcurrido / duracionMs));

      // Curva suave que acelera el derretimiento líquido
      const easeInOut = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const easeInQuad = t * t;

      // 1. Ondulación líquida SVG (de 0 a 135px de desplazamiento de agua)
      const escalaAgua = (easeInQuad * 135).toFixed(1);
      if (dispEl) dispEl.setAttribute('scale', escalaAgua);

      // 2. Movimiento de las olas mientras las letras se hunden
      const freqX = (0.012 + t * 0.022).toFixed(4);
      const freqY = (0.035 + t * 0.085).toFixed(4);
      if (turbEl) turbEl.setAttribute('baseFrequency', `${freqX} ${freqY}`);

      // 3. Difuminado líquido asimétrico (más vertical que horizontal como gotas cayendo)
      const blurX = (easeInQuad * 10).toFixed(2);
      const blurY = (easeInQuad * 28).toFixed(2);
      if (blurEl) blurEl.setAttribute('stdDeviation', `${blurX} ${blurY}`);

      // 4. Estiramiento hacia el fondo + difuminado CSS de respaldo + opacidad gradual
      const caídaPx = (easeInOut * 54).toFixed(1);
      const estiramientoY = (1 + easeInQuad * 0.42).toFixed(3);
      const encogimientoX = (1 - easeInQuad * 0.08).toFixed(3);
      const cssBlurPx = (easeInQuad * 14).toFixed(1);

      // Mantenemos visible durante el primer 35% para que se aprecie cómo se vuelve agua antes de esfumarse
      const opacidad = t < 0.32 ? 1 : Math.max(0, 1 - (t - 0.32) / 0.68);

      meltBox.style.transform = `translateY(${caídaPx}px) scaleY(${estiramientoY}) scaleX(${encogimientoX})`;
      meltBox.style.opacity = opacidad.toFixed(3);
      meltBox.style.filter = `url(#heroWaterMeltFilter) blur(${cssBlurPx}px)`;

      if (t < 1) {
        rafMeltId = window.requestAnimationFrame(animarFrame);
      } else {
        introOverlay.classList.add('is-faded-out');
        rafMeltId = null;
      }
    };

    rafMeltId = window.requestAnimationFrame(animarFrame);
  };

  // Mostramos el título nítido 2.1 segundos y luego iniciamos el derretimiento en agua
  fadeOutTimer = window.setTimeout(() => {
    iniciarDerretimientoAgua();
  }, 2100);

  const repetirEfecto = () => {
    resetearLetras();
    fadeOutTimer = window.setTimeout(() => {
      iniciarDerretimientoAgua();
    }, 1800);
  };

  window.addEventListener('aguasegura:repetir-efecto-agua', repetirEfecto);

  if (!pointsLayer || colaSismica.length === 0) return;

  let indiceActual = 0;

  const encenderSiguientePunto = () => {
    const evento = colaSismica[indiceActual];
    indiceActual = (indiceActual + 1) % colaSismica.length;

    const [leftPct, topPct] = proyectarEnMapaWebp(evento.lng, evento.lat);
    const claseColor =
      evento.capa === 'alertas'
        ? 'as-seismic-node--orange'
        : evento.capa === 'politicas'
          ? 'as-seismic-node--red'
          : 'as-seismic-node--yellow';
    const cardPosClass =
      topPct < 22 ? 'as-seismic-card--bottom' : leftPct > 72 ? 'as-seismic-card--left' : '';

    const nodeEl = document.createElement('div');
    nodeEl.className = `as-seismic-node ${claseColor} ${evento.esReciente ? 'is-priority-new' : ''}`;
    nodeEl.style.left = `${leftPct}%`;
    nodeEl.style.top = `${topPct}%`;

    // El punto inicia con un fondo de radio grande (as-seismic-entry-burst) que se contrae
    // hacia el tamaño actual + múltiples ondas y parpadeos rápidos.
    // Al pasar el mouse muestra SOLO el título y el lugar.
    nodeEl.innerHTML = `
      <span class="as-seismic-entry-burst"></span>
      <span class="as-seismic-wave as-seismic-wave--1"></span>
      <span class="as-seismic-wave as-seismic-wave--2"></span>
      <span class="as-seismic-wave as-seismic-wave--3"></span>
      <span class="as-seismic-core" aria-label="${escaparTexto(evento.titulo)}"></span>
      <a
        href="/noticia.html?slug=${encodeURIComponent(evento.noticiaSlug)}"
        class="as-seismic-hover-card ${cardPosClass}"
      >
        <div class="as-seismic-hover-card__title">${escaparTexto(evento.titulo)}</div>
        <div class="as-seismic-hover-card__place">📍 ${escaparTexto(evento.lugar)}</div>
      </a>
    `;

    let hoverActivo = false;
    // Los recién subidos duran un poco más parpadeando en pantalla (3.6s vs 2.8s)
    const duracionVidaMs = evento.esReciente ? 3600 : 2800;

    let timerApagar: number | null = window.setTimeout(() => {
      if (!hoverActivo) {
        nodeEl.classList.add('is-leaving');
        window.setTimeout(() => nodeEl.remove(), 380);
      }
    }, duracionVidaMs);

    nodeEl.addEventListener('mouseenter', () => {
      hoverActivo = true;
      nodeEl.classList.add('is-hovered');
      if (timerApagar !== null) {
        window.clearTimeout(timerApagar);
        timerApagar = null;
      }
    });

    nodeEl.addEventListener('mouseleave', () => {
      hoverActivo = false;
      nodeEl.classList.remove('is-hovered');
      timerApagar = window.setTimeout(() => {
        nodeEl.classList.add('is-leaving');
        window.setTimeout(() => nodeEl.remove(), 380);
      }, 1100);
    });

    pointsLayer.appendChild(nodeEl);
  };

  // Prendemos el primero de inmediato y luego cada 1 segundo (1000ms) se prende
  // el siguiente en otro lugar (Política roja -> al segundo Proyecto amarillo -> etc.)
  encenderSiguientePunto();
  const loopInterval = window.setInterval(() => {
    encenderSiguientePunto();
  }, 1000);

  window.addEventListener('beforeunload', () => {
    if (fadeOutTimer !== null) window.clearTimeout(fadeOutTimer);
    if (rafMeltId !== null) window.cancelAnimationFrame(rafMeltId);
    window.clearInterval(loopInterval);
  });
}
