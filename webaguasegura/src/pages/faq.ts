/**
 * ============================================================================
 * ARCHIVO: src/pages/faq.ts
 * PROPOSITO: Página dedicada de Preguntas Frecuentes (enlazada en el Footer
 *            NOSOTROS -> FAQ, reutilizando el componente acordeon.ts sin
 *            duplicar código).
 * ============================================================================
 */

import '../styles/compartido.css';
import './faq.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
import { renderAcordeonFaq, bindAcordeonEvents } from '../components/acordeon';

function inicializarFaq(): void {
  montarHeader('');
  montarFooter({ mostrarBandaSuscripcion: true });

  const mainEl = document.getElementById('app-main');
  if (!mainEl) return;

  mainEl.innerHTML = `
    <section class="as-section as-section--white">
      <div class="as-container">
        <div class="as-section-header as-section-header--center">
          <span class="as-eyebrow">CENTRO DE AYUDA DE AGUA SEGURA</span>
          <h1>Preguntas Frecuentes (FAQ)</h1>
          <p class="as-section-subtitle">
            Respuestas claras sobre el observatorio hídrico, las capas del mapa, la barra de adopción regional y cómo participar desde tu país.
          </p>
        </div>

        <div style="max-width:880px;margin:0 auto;">
          ${renderAcordeonFaq()}
        </div>

        <div class="as-card" style="max-width:880px;margin:2.5rem auto 0;text-align:center;background:var(--color-blanco-hueso);">
          <h3>¿No encontraste la respuesta que buscabas?</h3>
          <p style="color:var(--color-texto-secundario);margin:0.4rem 0 1.15rem;">
            Escríbenos directamente y nuestro equipo editorial o técnico te orientará.
          </p>
          <a href="/contacto.html" class="as-btn as-btn--primary as-btn--sm">Ir a Contacto →</a>
        </div>
      </div>
    </section>
  `;

  bindAcordeonEvents(mainEl);
}

document.addEventListener('DOMContentLoaded', inicializarFaq);

