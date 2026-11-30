/**
 * ============================================================================
 * ARCHIVO: src/pages/home.ts
 * PROPOSITO: Página de Inicio completa conectada a Django REST Framework,
 *            microservicio Mapa (/api/v1/ranking) y fallback resiliente local:
 *            - Sección 1: Hero Centro de Comando (/api/mapa/puntos/ + /api/iniciativas/).
 *            - Sección 2: Últimas Novedades estilo Ground News:
 *              * Pantalla A: Feed de historias (/api/noticias/) + Panel Adopción
 *                Regional (/api/v1/ranking o /api/adopcion/actual/ + /api/escalapuntaje/).
 *              * Pantalla B: ¿Dónde está tu país? (Matriz nacional con puntajes reales).
 *              * Bloque nuevo debajo de "¿Dónde está tu país?": Últimos 6 proyectos
 *                por orden de subida (/api/iniciativas/ ordenados desc).
 * ============================================================================
 */

import './home.css';

import { renderTarjetaNoticia } from '../components/tarjeta-noticia';
import { renderPanelAdopcionCompleto } from '../components/barra-adopcion';
import { renderChipPais } from '../components/chip-pais';
import { montarMapa } from '../modules/mapa';
import {
  obtenerConfigSitio,
  obtenerNoticias,
  obtenerIdeas,
  obtenerPaises,
  obtenerAdopciones,
  obtenerProyectos,
  obtenerPoliticas
} from '../core/db';
import { escaparTexto } from '../core/firebase';
import {
  fetchNoticias,
  fetchPaisesDjango,
  fetchAdopcionActual,
  fetchEscalaPuntaje,
  fetchIniciativas,
  fetchMapaRanking,
  resolveMediaUrl,
  type NoticiaListDjango,
  type AdopcionActualDjango,
  type EscalaPuntajeDjango,
  type IniciativaDetalleDjango,
  type MapaRankingPais
} from '../core/api';
import { Noticia, NivelAdopcion, Pais, Adopcion, Politica, Proyecto } from '../core/tipos';

interface ProyectoRecienteCard {
  titulo: string;
  slug: string;
  paisIso: string;
  paisNombre: string;
  lugar: string;
  imagen: string;
  fecha: string;
  codigo: string;
}

function mapearNoticiaDjango(n: NoticiaListDjango): Noticia {
  const esPol = n.codigo?.startsWith('POL') || n.titulo.toLowerCase().includes('ley');
  return {
    id: String(n.id),
    codigo: n.codigo || `NOT-${n.id}`,
    titulo: n.titulo,
    slug: n.slug,
    bajada: n.bajada_resumen || '',
    cuerpo: n.contenido || '',
    portada: resolveMediaUrl(n.foto_portada_url) || '/mock/img-cosecha-1.svg',
    tipo: esPol ? 'politica' : 'proyecto',
    refTipo: esPol ? 'politica' : 'proyecto',
    paisIso: (n.pais_codigo || 'BO').toUpperCase(),
    ideaId: 'cosecha_lluvia',
    etiquetas: n.pais_nombre ? [n.pais_nombre] : [],
    autorUid: 'django',
    autorNombre: n.autor_nombre || 'Equipo Agua Segura',
    destacado: n.destacada,
    publicadoEn: n.fecha_publicacion || new Date().toISOString(),
    estadoPublicacion: 'publicado'
  };
}

function nivelDesdePuntajeEscala(valor: number): NivelAdopcion {
  if (valor <= -3) return 0;
  if (valor <= 0) return 1;
  if (valor <= 2) return 2;
  if (valor <= 4) return 3;
  return 4;
}

function renderPanelAdopcionIntegrado(
  ideaIdActiva: string,
  rankingMapa: MapaRankingPais[] | null,
  adopcionesApi: AdopcionActualDjango[] | null,
  escalaApi: EscalaPuntajeDjango[] | null
): string {
  // 1. Si tenemos el ranking en vivo de la app Mapa (/api/v1/ranking), mostramos la vista de puntaje (-5 a +5)
  if (rankingMapa && rankingMapa.length > 0) {
    const ideas = obtenerIdeas();
    const idea = ideas.find((i) => i.id === ideaIdActiva) || ideas[0];

    const izq = rankingMapa.filter((r) => r.tramo === 'izquierda');
    const cen = rankingMapa.filter((r) => r.tramo === 'centro');
    const der = rankingMapa.filter((r) => r.tramo === 'derecha');
    const sinDatos = rankingMapa.filter((r) => r.tramo === 'sin_datos');
    const totalConDatos = Math.max(1, izq.length + cen.length + der.length);

    const pctIzq = Math.round((izq.length / totalConDatos) * 100);
    const pctCen = Math.round((cen.length / totalConDatos) * 100);
    const pctDer = Math.max(0, 100 - pctIzq - pctCen);

    const nivelesDef = [
      { nivel: 0, titulo: 'Nivel 0 (-5 a -3)', subtitulo: 'Sin acción', items: izq },
      { nivel: 1, titulo: 'Nivel 1 (0)', subtitulo: 'En análisis', items: cen.filter((r) => (r.puntaje ?? 0) <= 0) },
      { nivel: 2, titulo: 'Nivel 2 (+1 a +2)', subtitulo: 'En piloto', items: cen.filter((r) => (r.puntaje ?? 0) >= 1) },
      { nivel: 3, titulo: 'Nivel 3 (+3 a +4)', subtitulo: 'Implementado', items: der.filter((r) => (r.puntaje ?? 0) <= 4) },
      { nivel: 4, titulo: 'Nivel 4 (+5)', subtitulo: 'Referente', items: der.filter((r) => (r.puntaje ?? 0) >= 5) }
    ];

    const selectorHtml = `
      <div class="as-idea-chips" role="tablist" aria-label="Selector de idea">
        ${ideas
          .map(
            (item) => `
          <button
            type="button"
            class="as-idea-chip ${item.id === idea.id ? 'is-active' : ''}"
            data-select-idea="${escaparTexto(item.id)}"
          >
            ${escaparTexto(item.icono)} ${escaparTexto(item.nombre)}
          </button>
        `
          )
          .join('')}
      </div>
    `;

    const columnasHtml = nivelesDef
      .map((col) => {
        const chips =
          col.items.length > 0
            ? col.items
                .map((r) =>
                  renderChipPais({
                    iso2: r.iso,
                    href: `/mapa.html?pais=${r.iso}&idea=${idea.id}`
                  })
                )
                .join('')
            : '<span style="font-size:0.75rem;color:var(--color-texto-secundario);">—</span>';

        return `
          <div class="as-level-col as-level-col--${col.nivel}">
            <span class="as-level-col__num">${col.titulo}</span>
            <span class="as-level-col__label">${col.subtitulo}</span>
            <div class="as-level-col__chips">
              ${chips}
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <div class="as-adoption-widget" data-active-idea="${escaparTexto(idea.id)}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
          <span class="as-eyebrow" style="margin-bottom:0;">ADOPCIÓN REGIONAL</span>
          <span style="font-size:0.75rem;color:var(--color-texto-secundario);">Estilo Ground News</span>
        </div>
        ${selectorHtml}
        <h3 style="font-size:1.15rem;margin-bottom:0.65rem;">
          ${escaparTexto(idea.nombre)}: dónde está cada país
        </h3>

        <div class="as-adoption-bar">
          <div class="as-adoption-bar__track">
            <div class="as-adoption-bar__seg as-adoption-bar__seg--left" style="flex:${Math.max(1, izq.length)}">
              ${pctIzq}% Sin acción
            </div>
            <div class="as-adoption-bar__seg as-adoption-bar__seg--center" style="flex:${Math.max(1, cen.length)}">
              ${pctCen}% En prueba
            </div>
            <div class="as-adoption-bar__seg as-adoption-bar__seg--right" style="flex:${Math.max(1, der.length)}">
              ${pctDer}% Aplican
            </div>
          </div>
        </div>

        <p style="font-size:0.8rem;color:var(--color-texto-secundario);margin-top:0.55rem;">
          Izquierda: países que todavía no la aplican ni la analizan. Centro: la están analizando o probando. Derecha: la aplican o ya la mejoraron.
        </p>

        <div class="as-levels-columns">
          ${columnasHtml}
        </div>

        <div style="margin-top:0.9rem;padding-top:0.75rem;border-top:1px solid var(--color-borde);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.5rem;">
          <span style="font-size:0.78rem;font-weight:700;color:var(--color-texto-secundario);">
            Sin seguimiento (${sinDatos.length}):
          </span>
          <div style="display:flex;flex-wrap:wrap;gap:0.35rem;">
            ${sinDatos.map((r) => renderChipPais({ iso2: r.iso, href: `/mapa.html?pais=${r.iso}` })).join('')}
          </div>
        </div>

        <div style="margin-top:0.85rem;padding-top:0.75rem;border-top:1px dashed var(--color-borde);text-align:center;">
          <a href="/paises#comparacion-regional-api" style="font-size:0.84rem;font-weight:700;color:var(--color-verde-agua);text-decoration:none;">
            🌎 Ver diagnóstico completo en Países + Soluciones IA →
          </a>
        </div>
      </div>
    `;
  }

  // 2. Si Django respondió /api/adopcion/actual/ y /api/escalapuntaje/
  if (adopcionesApi && adopcionesApi.length > 0) {
    const ideas = obtenerIdeas();
    const idea = ideas.find((i) => i.id === ideaIdActiva) || ideas[0];
    const adopIdea = adopcionesApi.filter((a) => a.idea_slug === idea.id);
    if (adopIdea.length > 0) {
      const porNivel = (n: number) => adopIdea.filter((a) => nivelDesdePuntajeEscala(a.nivel) === n);
      const n0 = porNivel(0).length;
      const n12 = porNivel(1).length + porNivel(2).length;
      const n34 = porNivel(3).length + porNivel(4).length;
      const total = Math.max(1, n0 + n12 + n34);

      const getEscalaLabel = (val: number, fallback: string) => {
        const found = escalaApi?.find((e) => e.valor === val);
        return found ? found.nombre : fallback;
      };

      const nivelesDef = [
        { nivel: 0, titulo: 'Nivel 0 (-5 a -3)', subtitulo: getEscalaLabel(-5, 'Sin acción') },
        { nivel: 1, titulo: 'Nivel 1 (0)', subtitulo: getEscalaLabel(0, 'En análisis') },
        { nivel: 2, titulo: 'Nivel 2 (+1 a +2)', subtitulo: getEscalaLabel(1, 'En piloto') },
        { nivel: 3, titulo: 'Nivel 3 (+3 a +4)', subtitulo: getEscalaLabel(3, 'Implementado') },
        { nivel: 4, titulo: 'Nivel 4 (+5)', subtitulo: getEscalaLabel(5, 'Referente') }
      ];

      const pctIzq = Math.round((n0 / total) * 100);
      const pctCen = Math.round((n12 / total) * 100);
      const pctDer = Math.max(0, 100 - pctIzq - pctCen);

      const columnasHtml = nivelesDef
        .map((col) => {
          const regs = porNivel(col.nivel);
          return `
            <div class="as-level-col as-level-col--${col.nivel}">
              <span class="as-level-col__num">${col.titulo}</span>
              <span class="as-level-col__label">${escaparTexto(col.subtitulo)}</span>
              <div class="as-level-col__chips">
                ${
                  regs.length > 0
                    ? regs
                        .map((r) =>
                          renderChipPais({
                            iso2: r.pais_codigo,
                            href: `/mapa.html?pais=${r.pais_codigo}&idea=${idea.id}`
                          })
                        )
                        .join('')
                    : '<span style="font-size:0.75rem;color:var(--color-texto-secundario);">—</span>'
                }
              </div>
            </div>
          `;
        })
        .join('');

      return `
        <div class="as-adoption-widget" data-active-idea="${escaparTexto(idea.id)}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
            <span class="as-eyebrow" style="margin-bottom:0;">ADOPCIÓN REGIONAL</span>
            <span style="font-size:0.75rem;color:var(--color-texto-secundario);">Estilo Ground News</span>
          </div>
          <div class="as-idea-chips" role="tablist" aria-label="Selector de idea">
            ${ideas
              .map(
                (item) => `
              <button type="button" class="as-idea-chip ${item.id === idea.id ? 'is-active' : ''}" data-select-idea="${escaparTexto(item.id)}">
                ${escaparTexto(item.icono)} ${escaparTexto(item.nombre)}
              </button>`
              )
              .join('')}
          </div>
          <h3 style="font-size:1.15rem;margin-bottom:0.65rem;">
            ${escaparTexto(idea.nombre)}: dónde está cada país
          </h3>
          <div class="as-adoption-bar">
            <div class="as-adoption-bar__track">
              <div class="as-adoption-bar__seg as-adoption-bar__seg--left" style="flex:${Math.max(1, n0)}">${pctIzq}% Sin acción</div>
              <div class="as-adoption-bar__seg as-adoption-bar__seg--center" style="flex:${Math.max(1, n12)}">${pctCen}% En prueba</div>
              <div class="as-adoption-bar__seg as-adoption-bar__seg--right" style="flex:${Math.max(1, n34)}">${pctDer}% Aplican</div>
            </div>
          </div>
          <p style="font-size:0.8rem;color:var(--color-texto-secundario);margin-top:0.55rem;">
            Izquierda: países que todavía no la aplican ni la analizan. Centro: la están analizando o probando. Derecha: la aplican o ya la mejoraron.
          </p>
          <div class="as-levels-columns">
            ${columnasHtml}
          </div>
          <div style="margin-top:0.85rem;padding-top:0.75rem;border-top:1px dashed var(--color-borde);text-align:center;">
            <a href="/paises#comparacion-regional-api" style="font-size:0.84rem;font-weight:700;color:var(--color-verde-agua);text-decoration:none;">
              🌎 Ver diagnóstico completo en Países + Soluciones IA →
            </a>
          </div>
        </div>
      `;
    }
  }

  // 3. Fallback local
  return renderPanelAdopcionCompleto(ideaIdActiva);
}

function renderizarMatrizPais(
  paisIso: string,
  paisesLista: Pais[],
  adopcionesApi: AdopcionActualDjango[] | null,
  iniciativasApi: IniciativaDetalleDjango[] | null,
  rankingPorIdea: Record<string, MapaRankingPais[] | null> = {}
): string {
  const ideas = obtenerIdeas();
  const pais = paisesLista.find((p) => p.iso2 === paisIso.toUpperCase()) || paisesLista[0];
  const adopcionesLocal = obtenerAdopciones(undefined, pais.iso2);

  const adopcionesApiPais = adopcionesApi
    ? adopcionesApi.filter((a) => a.pais_codigo.toUpperCase() === pais.iso2.toUpperCase())
    : [];

  const rankingPaisPorIdea = ideas
    .map((idea) => {
      const lista = rankingPorIdea[idea.id] || [];
      return lista.find((r) => r.iso.toUpperCase() === pais.iso2.toUpperCase());
    })
    .filter((r): r is MapaRankingPais => Boolean(r));

  const tieneRankingVivo = rankingPaisPorIdea.some(
    (r) => r.tramo !== 'sin_datos' && r.puntaje !== null
  );

  if (pais.cobertura === 'sin_datos' && adopcionesApiPais.length === 0 && !tieneRankingVivo) {
    return `
      <div class="as-alert as-alert--info" style="margin-top:1.5rem;">
        <strong>${escaparTexto(pais.nombre)} (${pais.iso2}):</strong> Todavía no hay datos de adopción para este país. ¿Conoces un proyecto o una política? <a href="/ingresar.html" style="font-weight:700;text-decoration:underline;">Súmalo como colaborador</a>.
      </div>
    `;
  }

  const filasHtml = ideas
    .map((idea) => {
      const regApi = adopcionesApiPais.find((a) => a.idea_slug === idea.id);
      const regMapa = (rankingPorIdea[idea.id] || []).find(
        (r) => r.iso.toUpperCase() === pais.iso2.toUpperCase()
      );
      const regLocal: Adopcion | undefined = adopcionesLocal.find((a) => a.ideaId === idea.id);

      // Buscar proyectos y políticas aprobadas/publicadas locales para este país e idea
      const proyectosLocalesIdea = obtenerProyectos({ soloPublicados: true, paisIso: pais.iso2 }).filter(
        (pr: Proyecto) => pr.ideaId === idea.id || (idea.id === 'desalinizacion' && (pr.ideaId.includes('desalin') || pr.titulo.toLowerCase().includes('desal')))
      );
      const politicasLocalesIdea = obtenerPoliticas({ soloPublicados: true, paisIso: pais.iso2 }).filter(
        (po: Politica) => po.ideaId === idea.id || (idea.id === 'desalinizacion' && (po.ideaId.includes('desalin') || po.titulo.toLowerCase().includes('desal')))
      );

      let puntajeVivo =
        regApi !== undefined
          ? regApi.nivel
          : regMapa && regMapa.puntaje !== null
            ? regMapa.puntaje
            : regLocal !== undefined
              ? regLocal.puntajeEscala11
              : null;

      let nivelActual: NivelAdopcion =
        puntajeVivo !== null
          ? nivelDesdePuntajeEscala(puntajeVivo)
          : regLocal
            ? regLocal.nivel
            : 0;

      // Si hay leyes o proyectos publicados locales para esta idea, asegurar que suba el nivel y puntaje
      if (politicasLocalesIdea.length > 0 || proyectosLocalesIdea.length > 0) {
        const tieneNacionalVigente = politicasLocalesIdea.some((p: Politica) => p.ambito === 'nacional' && p.vigencia === 'vigente');
        const nivelCalculado: NivelAdopcion = tieneNacionalVigente ? 3 : (politicasLocalesIdea.length > 0 ? 3 : 2);
        if (nivelCalculado > nivelActual) {
          nivelActual = nivelCalculado;
          puntajeVivo = nivelCalculado >= 3 ? 4 : 2;
        }
      }

      const celdas = [0, 1, 2, 3, 4]
        .map((n) => {
          if (n === nivelActual) {
            const labelPuntaje =
              puntajeVivo !== null
                ? ` (${puntajeVivo > 0 ? `+${puntajeVivo}` : puntajeVivo})`
                : '';
            return `
              <td>
                <span class="as-matrix-mark as-matrix-mark--${n}" title="Nivel ${n}${labelPuntaje} en ${escaparTexto(pais.nombre)}">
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

  // Evidencias combinadas desde API (/api/iniciativas/) y base de datos local aprobada
  const evidenciasLocales = [
    ...obtenerPoliticas({ soloPublicados: true, paisIso: pais.iso2 }).map((po: Politica) => ({
      tipo: 'politica' as const,
      titulo: po.titulo,
      noticiaSlug: po.slug
    })),
    ...obtenerProyectos({ soloPublicados: true, paisIso: pais.iso2 }).map((pr: Proyecto) => ({
      tipo: 'proyecto' as const,
      titulo: pr.titulo,
      noticiaSlug: pr.slug
    }))
  ];

  const evidenciasApi = (iniciativasApi || [])
    .filter((ini) => {
      const codeMatch =
        ini.codigo?.toUpperCase().includes(`-${pais.iso2.toUpperCase()}-`) ||
        ini.pais_nombre?.toLowerCase() === pais.nombre.toLowerCase();
      return codeMatch;
    })
    .map((ini) => ({
      tipo: String(ini.capa).toUpperCase() === 'POLITICA' ? ('politica' as const) : ('proyecto' as const),
      titulo: ini.titulo,
      noticiaSlug: ini.slug
    }));

  const mapaEvidencias = new Map<string, { tipo: 'politica' | 'proyecto'; titulo: string; noticiaSlug: string }>();
  evidenciasLocales.forEach((ev) => mapaEvidencias.set(ev.noticiaSlug || ev.titulo, ev));
  evidenciasApi.forEach((ev) => {
    if (!mapaEvidencias.has(ev.noticiaSlug || ev.titulo)) {
      mapaEvidencias.set(ev.noticiaSlug || ev.titulo, ev);
    }
  });
  if (mapaEvidencias.size === 0) {
    adopcionesLocal.flatMap((a) => a.evidencias).forEach((ev) => {
      mapaEvidencias.set(ev.noticiaSlug || ev.titulo, {
        tipo: ev.tipo === 'politica' ? 'politica' : 'proyecto',
        titulo: ev.titulo,
        noticiaSlug: ev.noticiaSlug
      });
    });
  }
  const todasEvidencias = Array.from(mapaEvidencias.values()).slice(0, 6);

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

function renderizarUltimosSeisProyectos(proyectos: ProyectoRecienteCard[]): string {
  const tarjetas = proyectos
    .slice(0, 6)
    .map((p) => {
      const fechaLegible = p.fecha
        ? new Date(p.fecha).toLocaleDateString('es-ES', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
          })
        : 'Reciente';
      const urlDetalle = `/noticia.html?slug=${encodeURIComponent(p.slug)}`;

      return `
        <a href="${urlDetalle}" class="as-latest-project-item">
          <div class="as-latest-project-item__media">
            <img src="${escaparTexto(p.imagen)}" alt="${escaparTexto(p.titulo)}" loading="lazy" />
            <span class="as-latest-project-item__badge">💧 ${escaparTexto(p.codigo || 'PROYECTO')}</span>
          </div>
          <div class="as-latest-project-item__body">
            <div class="as-latest-project-item__meta">
              <span>${escaparTexto(p.paisNombre || p.paisIso)}</span>
              <time>${escaparTexto(fechaLegible)}</time>
            </div>
            <h3 class="as-latest-project-item__title">${escaparTexto(p.titulo)}</h3>
            <p class="as-latest-project-item__place">📍 ${escaparTexto(p.lugar)}</p>
            <span class="as-latest-project-item__cta">Ver proyecto →</span>
          </div>
        </a>
      `;
    })
    .join('');

  return `
    <div class="as-latest-projects-card" id="ultimos-6-proyectos">
      <div style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:1rem;">
        <div>
          <span class="as-eyebrow">ÚLTIMOS INGRESOS VERIFICADOS</span>
          <h2>Últimos 6 proyectos subidos</h2>
          <p style="color:var(--color-texto-secundario);max-width:640px;margin-top:0.35rem;">
            Ordenados por orden de subida más reciente. Cada nuevo proyecto publicado aparece aquí automáticamente.
          </p>
        </div>
        <a href="/mapa.html?capa=proyectos" class="as-btn as-btn--secondary as-btn--sm">
          Ver todos en el mapa →
        </a>
      </div>
      <div class="as-latest-projects-grid">
        ${tarjetas}
      </div>
    </div>
  `;
}

async function verificarPrimeraVisitaPorIpYCookie(onRedirect?: () => void): Promise<boolean> {
  const tieneCookie = document.cookie
    .split(';')
    .some((c) => c.trim().startsWith('aguasegura_visitante_conocido='));
  const tieneLocal = localStorage.getItem('aguasegura_bienvenida_vista_v1') === '1';

  if (tieneCookie || tieneLocal) {
    document.cookie = 'aguasegura_visitante_conocido=1; path=/; max-age=31536000; SameSite=Lax';
    return false;
  }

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

  if (onRedirect) {
    onRedirect();
  } else {
    window.location.replace('/bienvenida');
  }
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

export async function inicializarHome(mainEl: HTMLElement, onRedirect?: () => void): Promise<void> {
  const redirigido = await verificarPrimeraVisitaPorIpYCookie(onRedirect);
  if (redirigido) return;

  const config = obtenerConfigSitio();
  const fechaHoy = obtenerFechaActualFormateada();

  // Consultamos en paralelo Django + Microservicio Mapa (todas las ideas para sincronizar Adopción Regional y Matriz País)
  const ideasLista = obtenerIdeas();
  const [
    noticiasApi,
    paisesApi,
    adopcionesApi,
    escalaApi,
    iniciativasApi,
    ...rankingsPorIdeaArr
  ] = await Promise.all([
    fetchNoticias(),
    fetchPaisesDjango(),
    fetchAdopcionActual(),
    fetchEscalaPuntaje(),
    fetchIniciativas(),
    ...ideasLista.map((idea) => fetchMapaRanking(idea.id))
  ]);

  const rankingPorIdea: Record<string, MapaRankingPais[] | null> = {};
  ideasLista.forEach((idea, idx) => {
    rankingPorIdea[idea.id] = rankingsPorIdeaArr[idx] || null;
  });
  const rankingMapaInicial = rankingPorIdea['cosecha_lluvia'] || null;

  const noticiasLocales = obtenerNoticias().filter((n) => n.estadoPublicacion === 'publicado');
  let noticiasCombinadas: Noticia[] = [];
  if (noticiasApi && noticiasApi.length > 0) {
    const apiMapeadas = noticiasApi.map(mapearNoticiaDjango);
    const slugsApi = new Set(apiMapeadas.map((n) => n.slug));
    const localesNuevas = noticiasLocales.filter((n) => !slugsApi.has(n.slug));
    noticiasCombinadas = [...localesNuevas, ...apiMapeadas];
  } else {
    noticiasCombinadas = noticiasLocales;
  }
  const ultimasNoticias: Noticia[] = noticiasCombinadas.slice(0, 4);

  const paisesLocal = obtenerPaises();
  const paises: Pais[] =
    paisesApi && paisesApi.length > 0
      ? paisesLocal.map((pl) => {
          const match = paisesApi.find((pa) => pa.codigo_iso.toUpperCase() === pl.iso2.toUpperCase());
          return match
            ? {
                ...pl,
                nombre: match.nombre || pl.nombre,
                bandera: resolveMediaUrl(match.bandera_url) || pl.bandera
              }
            : pl;
        })
      : paisesLocal;

  // Últimos 6 proyectos por orden de subida
  const proyectosApiCards: ProyectoRecienteCard[] = (iniciativasApi || [])
    .filter((ini) => String(ini.capa).toUpperCase() === 'PROYECTO')
    .sort((a, b) => Date.parse(b.fecha_creacion || '') - Date.parse(a.fecha_creacion || ''))
    .map((ini) => {
      const portada = ini.imagenes?.find((img) => img.es_portada) || ini.imagenes?.[0];
      return {
        titulo: ini.titulo,
        slug: ini.slug,
        paisIso: ini.codigo?.split('-')[1] || 'BO',
        paisNombre: ini.pais_nombre || 'Sudamérica',
        lugar: ini.lugar || ini.ubicaciones?.[0]?.nombre_lugar || ini.pais_nombre,
        imagen: resolveMediaUrl(portada?.imagen_url) || '/mock/img-cosecha-1.svg',
        fecha: ini.fecha_creacion,
        codigo: ini.codigo
      };
    });

  const proyectosLocalCards: ProyectoRecienteCard[] = obtenerProyectos({ soloPublicados: true })
    .slice()
    .sort((a, b) => Date.parse(b.creadoEn || b.fechaInicio) - Date.parse(a.creadoEn || a.fechaInicio))
    .map((p) => ({
      titulo: p.titulo,
      slug: p.slug,
      paisIso: p.paisIso,
      paisNombre: paises.find((pa) => pa.iso2 === p.paisIso)?.nombre || p.paisIso,
      lugar: p.ubicacion.lugar,
      imagen: p.imagenPortada || '/mock/img-cosecha-1.svg',
      fecha: p.creadoEn || p.fechaInicio,
      codigo: p.codigo
    }));

  const ultimos6Proyectos: ProyectoRecienteCard[] =
    proyectosApiCards.length >= 6
      ? proyectosApiCards.slice(0, 6)
      : [
          ...proyectosApiCards,
          ...proyectosLocalCards.filter((loc) => !proyectosApiCards.some((api) => api.slug === loc.slug))
        ].slice(0, 6);

  let ideaActiva = 'cosecha_lluvia';
  let paisMatrizActivo = 'BO';
  let rankingActual = rankingMapaInicial;

  mainEl.innerHTML = `
    <!-- SECCIÓN 1: HERO MAPA SÍSMICO EN PANTALLA COMPLETA -->
    <section class="as-hero-command" aria-label="Mapa en vivo de soluciones hídricas en Sudamérica">
      <div id="hero-map-container"></div>
    </section>

    <!-- BARRA DE CIFRAS -->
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

          <div
            class="as-alert"
            style="margin-top:1.15rem;max-width:860px;margin-left:auto;margin-right:auto;background:rgba(255,69,0,0.07);border:1px solid rgba(255,69,0,0.32);border-left:4px solid #ff4500;color:#7a2200;text-align:left;font-size:0.86rem;line-height:1.5;"
          >
            <strong>🟠 ¿Qué son los puntos naranjas en el mapa de Inicio (Alertas Hídricas)?</strong>
            Son noticias urgentes e independientes de proyectos o políticas —como la pérdida de más de 60 cm de agua en el Lago Titicaca, sequías repentinas o contaminación aguda— que exigimos visibilizar de inmediato aunque todavía no exista una obra o ley que las resuelva.
          </div>
        </div>
      </div>
    </section>

    <!-- SECCIÓN 2: ÚLTIMAS NOVEDADES, ESTILO GROUND NEWS -->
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
              ${ultimasNoticias.map((not) => renderTarjetaNoticia(not)).join('')}
            </div>
          </div>

          <aside class="as-spectrum-panel" id="home-spectrum-container">
            ${renderPanelAdopcionIntegrado(ideaActiva, rankingActual, adopcionesApi, escalaApi)}
          </aside>
        </div>

        <!-- PANTALLA B (¿Dónde está tu país?) -->
        <div class="as-country-matrix-card" id="donde-esta-tu-pais">
          <div style="display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:1.5rem;">
            <div>
              <span class="as-eyebrow">MATRIZ NACIONAL DE SOLUCIONES</span>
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
            ${renderizarMatrizPais(paisMatrizActivo, paises, adopcionesApi, iniciativasApi, rankingPorIdea)}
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

        <!-- NUEVA SECCIÓN: ÚLTIMOS 6 PROYECTOS POR ORDEN DE SUBIDA -->
        ${renderizarUltimosSeisProyectos(ultimos6Proyectos)}

        <!-- PUERTA A LA PÁGINA DE BIENVENIDA -->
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

  // Montar el Mapa Hero
  const heroMapEl = document.getElementById('hero-map-container');
  if (heroMapEl) {
    montarMapa(heroMapEl, { modo: 'hero' });
  }

  // Selector de Ideas del Panel Adopción Regional
  const spectrumContainer = document.getElementById('home-spectrum-container');
  spectrumContainer?.addEventListener('click', async (e) => {
    const target = e.target as HTMLElement;
    const btnIdea = target.closest('[data-select-idea]');
    if (!btnIdea) return;
    ideaActiva = btnIdea.getAttribute('data-select-idea') || 'cosecha_lluvia';
    if (rankingMapaInicial) {
      rankingActual = await fetchMapaRanking(ideaActiva);
    }
    spectrumContainer.innerHTML = renderPanelAdopcionIntegrado(
      ideaActiva,
      rankingActual,
      adopcionesApi,
      escalaApi
    );
  });

  // Selector de País en "¿Dónde está tu país?"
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

    matrixBody.innerHTML = renderizarMatrizPais(
      paisMatrizActivo,
      paises,
      adopcionesApi,
      iniciativasApi,
      rankingPorIdea
    );
  });
}
