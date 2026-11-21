/**
 * ============================================================================
 * ARCHIVO: src/components/panel-analiticas-iniciativas.ts
 * PROPOSITO: Componente reutilizable del panel analítico de 3 métricas:
 *            1. Top Países con Iniciativas (Donut SVG + Leyenda)
 *            2. Proyectos vs. Políticas (Donut SVG + Cantidad y %)
 *            3. Línea Temporal de Iniciativas (Barras SVG por año/periodo)
 * ============================================================================
 */

import './panel-analiticas-iniciativas.css';
import { obtenerNoticias, obtenerPaises, obtenerProyectos, obtenerPoliticas } from '../core/db';
import { escaparTexto } from '../core/firebase';

function generarSvgDonut(datos: { valor: number; color: string }[]): string {
  const total = datos.reduce((acc, d) => acc + d.valor, 0);
  if (total === 0) return '';
  const radio = 42;
  const circunferencia = 2 * Math.PI * radio;
  let offsetAcumulado = 0;

  const paths = datos.map((d) => {
    const longitud = (d.valor / total) * circunferencia;
    const strokeDasharray = `${longitud} ${circunferencia - longitud}`;
    const strokeDashoffset = -offsetAcumulado;
    offsetAcumulado += longitud;
    return `
      <circle
        cx="60" cy="60" r="${radio}"
        fill="transparent"
        stroke="${d.color}"
        stroke-width="15"
        stroke-dasharray="${strokeDasharray}"
        stroke-dashoffset="${strokeDashoffset}"
      />
    `;
  });

  return `
    <svg class="as-analytics-donut-svg" viewBox="0 0 120 120" aria-hidden="true">
      ${paths.join('')}
    </svg>
  `;
}

export function renderPanelAnaliticasIniciativas(opciones: {
  tituloSeccion?: string;
  subtituloSeccion?: string;
} = {}): string {
  const { tituloSeccion, subtituloSeccion } = opciones;

  const todasNoticias = obtenerNoticias({ soloPublicadas: true });
  const paises = obtenerPaises();
  const proyectos = obtenerProyectos({ soloPublicados: true });
  const politicas = obtenerPoliticas({ soloPublicados: true });

  // 1. Estadísticas para Componente 1: Top Países
  const conteoPaises: Record<string, number> = {};
  todasNoticias.forEach((n) => {
    conteoPaises[n.paisIso] = (conteoPaises[n.paisIso] || 0) + 1;
  });
  const paisesOrdenadosPorCantidad = Object.entries(conteoPaises)
    .sort((a, b) => b[1] - a[1])
    .map(([iso, count]) => {
      const p = paises.find((item) => item.iso2 === iso);
      return { iso, nombre: p ? p.nombre : iso, count };
    });

  const paletaColores = ['#0A8F7A', '#3FB8D4', '#0B1F33', '#F2A93B', '#8FA3AD', '#C8553D'];
  const topPaisesData = paisesOrdenadosPorCantidad.slice(0, 5).map((p, idx) => ({
    ...p,
    color: paletaColores[idx % paletaColores.length]
  }));
  const otrosPaisesCount = paisesOrdenadosPorCantidad
    .slice(5)
    .reduce((acc, p) => acc + p.count, 0);
  if (otrosPaisesCount > 0) {
    topPaisesData.push({
      iso: 'OTROS',
      nombre: 'Otros países',
      count: otrosPaisesCount,
      color: '#B5C4CD'
    });
  }

  // 2. Estadísticas para Componente 2: Desglose por Tipo (Proyectos vs Políticas)
  const totalProyectos = proyectos.length;
  const totalPoliticas = politicas.length;
  const totalIniciativas = totalProyectos + totalPoliticas;
  const pctProyectos = Math.round((totalProyectos / Math.max(1, totalIniciativas)) * 100);
  const pctPoliticas = Math.max(0, 100 - pctProyectos);

  const tipoData = [
    { label: 'Proyectos de terreno', count: totalProyectos, pct: pctProyectos, color: '#3FB8D4' },
    { label: 'Políticas públicas', count: totalPoliticas, pct: pctPoliticas, color: '#F2A93B' }
  ];

  // 3. Estadísticas para Componente 3: Años / Periodos
  const conteoAnios: Record<string, number> = { '2026': 0, '2025': 0, '2020-2024': 0, 'Históricos': 0 };
  todasNoticias.forEach((n) => {
    const anio = Number(n.publicadoEn.slice(0, 4));
    if (anio === 2026) conteoAnios['2026']++;
    else if (anio === 2025) conteoAnios['2025']++;
    else if (anio >= 2020) conteoAnios['2020-2024']++;
    else conteoAnios['Históricos']++;
  });
  const maxAnioVal = Math.max(1, ...Object.values(conteoAnios));

  const encabezadoHtml = tituloSeccion
    ? `
      <div style="margin-bottom:1.25rem;">
        <span class="as-eyebrow" style="margin-bottom:0.25rem;">PANORAMA REGIONAL EN DATOS</span>
        <h3 style="font-size:1.35rem;margin:0;color:var(--color-azul-profundo);">${escaparTexto(tituloSeccion)}</h3>
        ${subtituloSeccion ? `<p style="color:var(--color-texto-secundario);font-size:0.9rem;margin:0.25rem 0 0;">${escaparTexto(subtituloSeccion)}</p>` : ''}
      </div>
    `
    : '';

  return `
    <div class="as-analytics-dashboard-wrap">
      ${encabezadoHtml}
      <div class="as-search-analytics-grid">
        <!-- Widget 1: Top 5 Países -->
        <div class="as-analytics-card">
          <div class="as-analytics-card__title">Top Países con Iniciativas</div>
          <div class="as-analytics-card__subtitle">Distribución geográfica de proyectos y políticas registradas</div>
          <div class="as-analytics-donut-wrap">
            ${generarSvgDonut(topPaisesData.map((d) => ({ valor: d.count, color: d.color })))}
            <div class="as-analytics-legend">
              ${topPaisesData
                .map(
                  (d) => `
                <div class="as-analytics-legend__item">
                  <span class="as-analytics-dot" style="background:${d.color};"></span>
                  <span style="font-weight:600;">${escaparTexto(d.nombre)}</span>
                  <span style="color:var(--color-texto-secundario);margin-left:auto;">${d.count}</span>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        </div>

        <!-- Widget 2: Proyectos vs. Políticas -->
        <div class="as-analytics-card">
          <div class="as-analytics-card__title">Proyectos vs. Políticas</div>
          <div class="as-analytics-card__subtitle">Intervenciones en terreno frente a marcos normativos aprobados</div>
          <div class="as-analytics-donut-wrap">
            ${generarSvgDonut(tipoData.map((d) => ({ valor: d.count, color: d.color })))}
            <div class="as-analytics-legend">
              ${tipoData
                .map(
                  (d) => `
                <div class="as-analytics-legend__item">
                  <span class="as-analytics-dot" style="background:${d.color};"></span>
                  <div>
                    <span style="font-weight:600;">${escaparTexto(d.label)}</span>
                    <div style="font-size:0.74rem;color:var(--color-texto-secundario);">${d.count} iniciativas (${d.pct}%)</div>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        </div>

        <!-- Widget 3: Distribución por Años / Periodos -->
        <div class="as-analytics-card">
          <div class="as-analytics-card__title">Línea Temporal de Iniciativas</div>
          <div class="as-analytics-card__subtitle">Documentación acumulada por año de promulgación o inicio</div>
          <div class="as-analytics-bars">
            ${Object.entries(conteoAnios)
              .map(([lbl, val]) => {
                const alturaPct = Math.round((val / maxAnioVal) * 90) + 10;
                return `
                <div class="as-analytics-bar-col">
                  <span class="as-analytics-bar-val">${val}</span>
                  <div class="as-analytics-bar-fill" style="height:${alturaPct}%;"></div>
                  <span class="as-analytics-bar-lbl">${lbl}</span>
                </div>
              `;
              })
              .join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

