/**
 * ============================================================================
 * ARCHIVO: src/pages/nosotros.ts
 * PROPOSITO: Página Nosotros (Parte 1.5 del Documento Maestro):
 *            - Bloque 1: Cómo nace Agua Segura
 *            - Bloque 2: Misión, visión y valores (tres tarjetas)
 *            - Bloque 3: Preservando el agua para las generaciones futuras
 *            - Bloque 4: Apoyo en crisis: agua segura para todos [VERIFICAR]
 *            - Bloque 5: Innovaciones: buscando experiencias
 *            - Bloque 6: Soluciones hídricas + Botón Contáctanos
 *            - Bloque 7: Sé una historia de ejemplo + Modal/Formulario "Contar
 *              mi historia" (título, texto, país, foto opcional; pasa a moderación)
 *            - Bloque 8: Preguntas frecuentes (acordeón de 15 preguntas)
 * ============================================================================
 */

import '../styles/compartido.css';
import './nosotros.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
import { renderAcordeonFaq, bindAcordeonEvents } from '../components/acordeon';
import { enviarHistoriaUsuario, obtenerPaises } from '../core/db';
import { obtenerUsuarioActual } from '../core/auth';
import { escaparTexto } from '../core/firebase';

function inicializarNosotros(): void {
  montarHeader('nosotros');
  montarFooter({ mostrarBandaSuscripcion: true });

  const mainEl = document.getElementById('app-main');
  if (!mainEl) return;

  const paises = obtenerPaises();
  const usuario = obtenerUsuarioActual();

  mainEl.innerHTML = `
    <!-- BLOQUE 1: CÓMO NACE AGUA SEGURA -->
    <section class="as-section as-section--dark" style="padding:4.5rem 0;">
      <div class="as-container">
        <div style="max-width:860px;margin:0 auto;text-align:center;">
          <span class="as-eyebrow" style="justify-content:center;">QUIÉNES SOMOS</span>
          <h1>Agua Segura surge con una misión</h1>
          <p style="margin-top:1.15rem;font-size:1.15rem;color:rgba(255,255,255,0.88);line-height:1.75;">
            Nace para ser un punto de referencia que monitorea la situación mundial del agua. En un contexto de cambio climático, los desafíos para asegurar este recurso vital crecen cada año. Nuestra iniciativa busca explorar y compartir soluciones innovadoras para garantizar agua segura en todos los ámbitos: desde el hogar hasta las comunidades y los lugares de trabajo. Nos inspira la necesidad de prepararnos para los desafíos que vienen y de asegurar que nadie se quede sin acceso a lo esencial.
          </p>
        </div>
      </div>
    </section>

    <!-- BLOQUE 2: MISIÓN, VISIÓN Y VALORES (TRES TARJETAS) -->
    <section class="as-section">
      <div class="as-container">
        <div class="as-grid-3">
          <article class="as-card" style="border-top:4px solid var(--color-verde-agua);">
            <span class="as-eyebrow">01 · PROPÓSITO</span>
            <h3>Misión</h3>
            <p style="margin-top:0.65rem;color:var(--color-gris-pizarra);">
              Reunir y compartir información abierta sobre proyectos y políticas de agua, para que las ideas que funcionan lleguen a más lugares.
            </p>
          </article>

          <article class="as-card" style="border-top:4px solid var(--color-cian-proyectos);">
            <span class="as-eyebrow">02 · HORIZONTE</span>
            <h3>Visión</h3>
            <p style="margin-top:0.65rem;color:var(--color-gris-pizarra);">
              Un futuro en el que el acceso a agua segura sea un derecho garantizado y ninguna comunidad quede atrás.
            </p>
          </article>

          <article class="as-card" style="border-top:4px solid var(--color-ambar-politicas);">
            <span class="as-eyebrow">03 · PRINCIPIOS</span>
            <h3>Valores</h3>
            <div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-top:0.85rem;">
              <span class="as-badge as-badge--avance">Transparencia</span>
              <span class="as-badge as-badge--avance">Cooperación</span>
              <span class="as-badge as-badge--avance">Evidencia</span>
              <span class="as-badge as-badge--avance">Participación</span>
              <span class="as-badge as-badge--avance">Sostenibilidad</span>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- BLOQUES 3, 4 Y 5 -->
    <section class="as-section as-section--white">
      <div class="as-container">
        <div class="as-grid-3">
          <article class="as-card">
            <span class="as-eyebrow">COMPROMISO INTERGENERACIONAL</span>
            <h3>Preservando el agua para las generaciones futuras</h3>
            <p style="margin-top:0.75rem;color:var(--color-texto-secundario);">
              El agua es esencial para nuestra existencia, y protegerla debe ser una misión compartida. Como sociedad debemos avanzar hacia prácticas sostenibles que incluyan la conservación del agua y la eliminación de procesos que la desperdician. Este compromiso garantiza un presente donde todos puedan vivir en condiciones óptimas y deja un legado a las generaciones futuras, donde el acceso a agua segura sea un derecho universal.
            </p>
          </article>

          <article class="as-card">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="as-eyebrow">RESILIENCIA CLIMÁTICA</span>
              <span class="as-verify-tag">[VERIFICAR 2026]</span>
            </div>
            <h3>Apoyo en crisis: agua segura para todos</h3>
            <p style="margin-top:0.75rem;color:var(--color-texto-secundario);">
              En tiempos de sequía y crisis climática, las familias, los animales y las cosechas son los más afectados. En Agua Segura queremos apoyar a tantas familias como sea posible en estos momentos críticos, que se vuelven más intensos cada año. Desde 2025 trabajamos con otras organizaciones para llevar ayuda a las comunidades más vulnerables, para que nadie se quede sin agua segura cuando más la necesita.
            </p>
          </article>

          <article class="as-card">
            <span class="as-eyebrow">APRENDIZAJE COMPARTIDO</span>
            <h3>Innovaciones: buscando experiencias</h3>
            <p style="margin-top:0.75rem;color:var(--color-texto-secundario);">
              Exploramos y promovemos experiencias innovadoras que definen el futuro del agua. Abrimos la puerta a ideas y soluciones que impulsan una gestión más eficiente y resiliente, y conectamos iniciativas que marcan el camino hacia un uso responsable del recurso en comunidades de todo el mundo.
            </p>
          </article>
        </div>
      </div>
    </section>

    <!-- BLOQUES 6 Y 7: SOLUCIONES HÍDRICAS Y CONTAR MI HISTORIA -->
    <section class="as-section" id="contar-historia">
      <div class="as-container">
        <div class="as-grid-2">
          <div class="as-card" style="display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <span class="as-eyebrow">SOLUCIONES HÍDRICAS</span>
              <h2>¿Cómo transformamos nuestros entornos para enfrentar los desafíos del agua?</h2>
              <p style="margin-top:0.85rem;color:var(--color-gris-pizarra);">
                Desarrollamos planes estratégicos para crisis como el consumo excesivo en lugares de trabajo, la escasez en comunidades locales y los problemas durante sequías. Identificamos cada desafío y trabajamos en soluciones adaptadas a él.
              </p>
            </div>
            <div style="margin-top:1.5rem;">
              <a href="/contacto.html" class="as-btn as-btn--primary">
                ✉️ Contáctanos
              </a>
            </div>
          </div>

          <div class="as-card" style="border-color:var(--color-verde-agua);">
            <span class="as-eyebrow">SÉ UNA HISTORIA DE EJEMPLO</span>
            <h2>Comparte lo que funciona en tu comunidad</h2>
            <p style="margin:0.65rem 0 1.25rem;color:var(--color-texto-secundario);">
              ¿Eres la persona indicada en el momento indicado para tu comunidad, tu barrio o tu lugar de trabajo? Comparte tu historia con Agua Segura y sé parte del cambio hacia un futuro donde todos tengan agua segura y sostenible.
            </p>

            ${
              usuario
                ? `
              <form id="story-submit-form">
                <div class="as-form-group">
                  <label class="as-label">Título de tu historia *</label>
                  <input type="text" name="titulo" class="as-input" placeholder="Ej. Cómo instalamos un sistema de lluvia en nuestra escuela" required />
                </div>
                <div class="as-grid-2" style="gap:0.75rem;">
                  <div class="as-form-group">
                    <label class="as-label">País *</label>
                    <select name="paisIso" class="as-select" required>
                      ${paises.map((p) => `<option value="${p.iso2}" ${usuario.paisIso === p.iso2 ? 'selected' : ''}>${escaparTexto(p.nombre)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="as-form-group">
                    <label class="as-label">Enlace a foto (opcional)</label>
                    <input type="url" name="fotoUrl" class="as-input" placeholder="https://..." />
                  </div>
                </div>
                <div class="as-form-group">
                  <label class="as-label">Relata tu historia *</label>
                  <textarea name="texto" rows="3" class="as-textarea" placeholder="Cuéntanos qué problema tenían, cómo lo resolvieron y quiénes participaron..." required></textarea>
                </div>
                <button type="submit" class="as-btn as-btn--primary">Enviar historia a moderación</button>
                <div id="story-submit-feedback" aria-live="polite"></div>
              </form>
            `
                : `
              <div class="as-alert as-alert--info">
                Para contar tu historia y enviarla a revisión editorial, primero ingresa con tu cuenta gratuita.
              </div>
              <a href="/ingresar.html" class="as-btn as-btn--primary">
                📝 Contar mi historia (Ingresar)
              </a>
            `
            }
          </div>
        </div>
      </div>
    </section>

    <!-- BLOQUE 8: PREGUNTAS FRECUENTES (ACORDEÓN 15 PREGUNTAS) -->
    <section class="as-section as-section--white" id="preguntas-frecuentes">
      <div class="as-container">
        <div class="as-section-header as-section-header--center">
          <span class="as-eyebrow">RESOLVEMOS TUS DUDAS</span>
          <h2>Preguntas frecuentes (FAQ)</h2>
          <p class="as-section-subtitle">
            Todo sobre cómo funciona el observatorio, las capas del mapa, la barra de adopción y los roles de colaboración.
          </p>
        </div>

        <div style="max-width:880px;margin:0 auto;">
          ${renderAcordeonFaq()}
        </div>
      </div>
    </section>
  `;

  bindAcordeonEvents(mainEl);

  const storyForm = document.getElementById('story-submit-form') as HTMLFormElement | null;
  const feedbackEl = document.getElementById('story-submit-feedback');
  storyForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!usuario) return;
    const fd = new FormData(storyForm);
    enviarHistoriaUsuario(
      {
        titulo: String(fd.get('titulo') || '').trim(),
        paisIso: String(fd.get('paisIso') || 'BO').trim(),
        texto: String(fd.get('texto') || '').trim(),
        fotoUrl: String(fd.get('fotoUrl') || '').trim() || undefined
      },
      usuario
    );

    if (feedbackEl) {
      feedbackEl.innerHTML = `
        <div class="as-alert as-alert--success">
          ¡Gracias! Tu historia fue recibida y pasó a revisión editorial. Puedes ver su estado en <a href="/cuenta.html">Mi cuenta</a>.
        </div>
      `;
    }
    storyForm.reset();
  });
}

document.addEventListener('DOMContentLoaded', inicializarNosotros);

