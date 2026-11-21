/**
 * ============================================================================
 * ARCHIVO: src/pages/noticia.ts
 * PROPOSITO: Plantilla individual de una Noticia / Historia (/noticia.html?slug=...)
 *            según la Parte 1.6 del Documento Maestro:
 *            - Imagen de portada, Etiqueta + país + fecha + autor, Título, bajada.
 *            - Cuerpo HTML limpio (sanitizado contra XSS).
 *            - Ficha lateral "Datos del proyecto/política": estado, entidad
 *              responsable, ubicación, fechas, beneficiarios, enlace "Ver en el mapa".
 *            - Bloque "¿Quién más lo hace?": barra de adopción de la idea y chips
 *              de países.
 *            - Fuentes y enlaces, Relacionadas, Compartir (WhatsApp, Facebook, X,
 *              copiar enlace) + Reportar un error.
 * ============================================================================
 */

import '../styles/compartido.css';
import './noticia.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
import { renderChipPais } from '../components/chip-pais';
import { renderPanelAdopcionCompleto } from '../components/barra-adopcion';
import { renderTarjetaNoticia } from '../components/tarjeta-noticia';
import {
  obtenerNoticiaPorSlug,
  obtenerProyectos,
  obtenerPoliticas,
  obtenerNoticias
} from '../core/db';
import { escaparTexto, sanitizarHtml } from '../core/firebase';

function inicializarDetalleNoticia(): void {
  montarHeader('noticias');
  montarFooter({ mostrarBandaSuscripcion: true });

  const mainEl = document.getElementById('app-main');
  if (!mainEl) return;

  const params = new URLSearchParams(window.location.search);
  const slug = params.get('slug') || '';
  const noticia = obtenerNoticiaPorSlug(slug);

  if (!noticia) {
    mainEl.innerHTML = `
      <div class="as-container as-section">
        <div class="as-card" style="text-align:center;">
          <h2>No encontramos esta historia</h2>
          <a href="/noticias.html" class="as-btn as-btn--primary" style="margin-top:1rem;">Volver a Noticias</a>
        </div>
      </div>
    `;
    return;
  }

  document.title = `${noticia.titulo} | Agua Segura`;

  const pryRef =
    noticia.refTipo === 'proyecto'
      ? obtenerProyectos({ soloPublicados: false }).find((p) => p.id === noticia.refId)
      : undefined;
  const polRef =
    noticia.refTipo === 'politica'
      ? obtenerPoliticas({ soloPublicados: false }).find((p) => p.id === noticia.refId)
      : undefined;

  const fechaLegible = new Date(noticia.publicadoEn).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  const fichaLateralHtml = pryRef
    ? `
      <div class="as-card" style="border-top:4px solid var(--color-cian-proyectos);margin-bottom:1.5rem;">
        <span class="as-eyebrow">DATOS DEL PROYECTO</span>
        <h3 style="font-size:1.15rem;margin-bottom:1rem;">Ficha Técnica (${escaparTexto(pryRef.codigo)})</h3>
        <div style="display:flex;flex-direction:column;gap:0.75rem;font-size:0.9rem;">
          <div><strong>Estado:</strong> <span class="as-badge as-badge--proyecto">${escaparTexto(pryRef.estadoProyecto)}</span></div>
          <div><strong>Entidad responsable:</strong><br>${escaparTexto(pryRef.entidadResponsable)}</div>
          <div><strong>Ubicación:</strong><br>📍 ${escaparTexto(pryRef.ubicacion.lugar)} (${escaparTexto(pryRef.paisIso)})<br><small style="color:var(--color-texto-secundario);">Coordenadas: ${pryRef.ubicacion.lat}, ${pryRef.ubicacion.lng}</small></div>
          <div><strong>Fecha de inicio:</strong> ${escaparTexto(pryRef.fechaInicio)}</div>
          <div><strong>Beneficiarios directos:</strong> ${escaparTexto(pryRef.beneficiarios)}</div>
        </div>
        <div style="margin-top:1.25rem;padding-top:1rem;border-top:1px solid var(--color-borde);">
          <a href="/mapa.html?capa=proyectos&pais=${pryRef.paisIso}&id=${pryRef.id}" class="as-btn as-btn--primary as-btn--sm" style="width:100%;">
            🗺️ Ver en el mapa interactivo
          </a>
        </div>
      </div>
    `
    : polRef
      ? `
      <div class="as-card" style="border-top:4px solid var(--color-ambar-politicas);margin-bottom:1.5rem;">
        <span class="as-eyebrow" style="color:#9c6109;">DATOS DE LA POLÍTICA</span>
        <h3 style="font-size:1.15rem;margin-bottom:1rem;">Ficha Normativa (${escaparTexto(polRef.codigo)})</h3>
        <div style="display:flex;flex-direction:column;gap:0.75rem;font-size:0.9rem;">
          <div><strong>Vigencia:</strong> <span class="as-badge as-badge--politica">${escaparTexto(polRef.vigencia)}</span></div>
          <div><strong>Ámbito:</strong> ${escaparTexto(polRef.ambito.toUpperCase())}</div>
          <div><strong>Organismo rector:</strong><br>${escaparTexto(polRef.organismo)}</div>
          <div><strong>Normativa:</strong><br>${escaparTexto(polRef.normativa)}</div>
          <div><strong>Ubicación / Sede:</strong><br>📍 ${escaparTexto(polRef.ubicacion.lugar)} (${escaparTexto(polRef.paisIso)})</div>
          <div><strong>Promulgación:</strong> ${escaparTexto(polRef.fechaPromulgacion)}</div>
        </div>
        <div style="margin-top:1.25rem;padding-top:1rem;border-top:1px solid var(--color-borde);">
          <a href="/mapa.html?capa=politicas&pais=${polRef.paisIso}&id=${polRef.id}" class="as-btn as-btn--primary as-btn--sm" style="width:100%;">
            🗺️ Ver en el mapa interactivo
          </a>
        </div>
      </div>
    `
      : '';

  const fuentes = pryRef?.fuentes || polRef?.fuentes || [];
  const relacionadas = obtenerNoticias()
    .filter(
      (n) =>
        n.id !== noticia.id &&
        (n.ideaId === noticia.ideaId || n.paisIso === noticia.paisIso)
    )
    .slice(0, 3);

  const shareUrl = encodeURIComponent(window.location.href);
  const shareTitle = encodeURIComponent(noticia.titulo);

  mainEl.innerHTML = `
    <article class="as-section as-section--white" style="padding-top:2.5rem;">
      <div class="as-container">
        <div style="margin-bottom:1.25rem;">
          <a href="/noticias.html" style="font-size:0.88rem;font-weight:600;">← Volver a Noticias del agua</a>
        </div>

        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.75rem;margin-bottom:1rem;">
          <span class="as-badge ${noticia.tipo === 'politica' ? 'as-badge--politica' : 'as-badge--proyecto'}">
            ${noticia.tipo === 'politica' ? '⚖️ Política' : '💧 Proyecto'}
          </span>
          ${renderChipPais({ iso2: noticia.paisIso, mostrarNombre: true, href: `/mapa.html?pais=${noticia.paisIso}` })}
          <span style="font-size:0.86rem;color:var(--color-texto-secundario);">
            Publicado el ${fechaLegible} · Por <strong>${escaparTexto(noticia.autorNombre)}</strong>
          </span>
        </div>

        <h1 style="max-width:920px;margin-bottom:1rem;">${escaparTexto(noticia.titulo)}</h1>
        <p style="font-size:1.2rem;color:var(--color-texto-secundario);max-width:860px;margin-bottom:2rem;">
          ${escaparTexto(noticia.bajada)}
        </p>

        <div style="border-radius:var(--radius-lg);overflow:hidden;max-height:440px;background:var(--color-azul-profundo);margin-bottom:2.5rem;">
          <img src="${escaparTexto(noticia.portada)}" alt="${escaparTexto(noticia.titulo)}" style="width:100%;height:420px;object-fit:cover;" />
        </div>

        <div class="as-story-layout">
          <div>
            <!-- Cuerpo sanitizado con DOMPurify-like (Parte 2.8) -->
            <div class="as-story-body">
              ${sanitizarHtml(noticia.cuerpo)}
            </div>

            <!-- Fuentes y enlaces -->
            <div class="as-card" style="margin-top:2rem;background:var(--color-blanco-hueso);">
              <h4 style="margin-bottom:0.65rem;">Fuentes verificadas y documentos de respaldo</h4>
              <ul style="padding-left:1.25rem;font-size:0.9rem;">
                ${
                  fuentes.length > 0
                    ? fuentes
                        .map(
                          (f) =>
                            `<li><a href="${escaparTexto(f.url)}" target="_blank" rel="noopener">${escaparTexto(f.titulo)}</a></li>`
                        )
                        .join('')
                    : '<li>Registro documental verificado por el equipo editorial de Agua Segura.</li>'
                }
              </ul>
            </div>

            <!-- Compartir y Reportar un error (Parte 1.6) -->
            <div style="margin-top:1.75rem;padding:1.25rem;border:1px solid var(--color-borde);border-radius:var(--radius-md);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem;">
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem;">
                <strong style="font-size:0.88rem;margin-right:0.35rem;">Compartir:</strong>
                <a href="https://api.whatsapp.com/send?text=${shareTitle}%20${shareUrl}" target="_blank" rel="noopener" class="as-btn as-btn--secondary as-btn--sm">WhatsApp</a>
                <a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" rel="noopener" class="as-btn as-btn--secondary as-btn--sm">Facebook</a>
                <a href="https://twitter.com/intent/tweet?text=${shareTitle}&url=${shareUrl}" target="_blank" rel="noopener" class="as-btn as-btn--secondary as-btn--sm">X</a>
                <button type="button" id="copy-story-link-btn" class="as-btn as-btn--secondary as-btn--sm">🔗 Copiar enlace</button>
              </div>
              <a
                href="/contacto.html?motivo=error_ficha&ref=${encodeURIComponent(noticia.codigo)}"
                style="font-size:0.84rem;color:var(--color-espectro-izq);font-weight:700;"
              >
                ⚠️ Reportar un error en esta ficha
              </a>
            </div>
          </div>

          <!-- Columna derecha: Ficha lateral + Bloque "¿Quién más lo hace?" -->
          <aside>
            ${fichaLateralHtml}

            <div class="as-card">
              <span class="as-eyebrow">¿QUIÉN MÁS LO HACE EN SUDAMÉRICA?</span>
              ${renderPanelAdopcionCompleto(noticia.ideaId, {
                mostrarSelectorIdeas: false,
                paisDestacadoIso: noticia.paisIso
              })}
            </div>
          </aside>
        </div>
      </div>
    </article>

    <!-- Historias relacionadas (mismo país o misma idea) -->
    <section class="as-section">
      <div class="as-container">
        <h2 style="margin-bottom:1.5rem;">Historias relacionadas (mismo país o misma idea)</h2>
        <div class="as-grid-3">
          ${relacionadas.map((r) => renderTarjetaNoticia(r)).join('')}
        </div>
      </div>
    </section>
  `;

  const copyBtn = document.getElementById('copy-story-link-btn');
  copyBtn?.addEventListener('click', () => {
    navigator.clipboard?.writeText(window.location.href);
    copyBtn.textContent = '✅ ¡Enlace copiado!';
    setTimeout(() => {
      copyBtn.textContent = '🔗 Copiar enlace';
    }, 2200);
  });
}

document.addEventListener('DOMContentLoaded', inicializarDetalleNoticia);

