/**
 * ============================================================================
 * ARCHIVO: src/pages/contacto.ts
 * PROPOSITO: Página Contacto (Parte 1.5, Parte 2.8 y Parte 3 coleccion contactos):
 *            - Motivos: consultoria | reporte | empresa | error_ficha | otro.
 *            - Aviso de emergencia claro (Pregunta 11 del FAQ): Agua Segura no
 *              es un servicio de emergencias.
 *            - Honeypot anti-bots y envío directo a la colección contactos (o
 *              php/contacto.php en cPanel).
 * ============================================================================
 */

import '../styles/compartido.css';
import './contacto.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
import { enviarContacto, obtenerPaises } from '../core/db';
import { escaparTexto } from '../core/firebase';

function inicializarContacto(): void {
  montarHeader('');
  montarFooter({ mostrarBandaSuscripcion: true });

  const mainEl = document.getElementById('app-main');
  if (!mainEl) return;

  const params = new URLSearchParams(window.location.search);
  const motivoInicial = params.get('motivo') || 'consultoria';
  const refFicha = params.get('ref') || '';
  const paises = obtenerPaises();

  mainEl.innerHTML = `
    <section class="as-section">
      <div class="as-container">
        <div class="as-grid-2" style="align-items:start;">
          <!-- Información lateral inspirada en el diseño limpio de contacto -->
          <div class="as-card" style="background:var(--color-azul-profundo);color:var(--color-blanco);padding:2.5rem;">
            <span class="as-eyebrow" style="color:var(--color-cian-proyectos);">CANAL DIRECTO</span>
            <h1 style="color:var(--color-blanco);font-size:2.2rem;margin-bottom:1rem;">
              Hablemos y hagamos el cambio juntos
            </h1>
            <p style="color:rgba(255,255,255,0.85);margin-bottom:2rem;">
              ¿Necesitas asesoría hídrica para tu empresa, deseas reportar un problema de agua en tu comunidad, proponer una alianza institucional o corregir un dato en nuestras fichas? Nuestro equipo te responderá a la brevedad.
            </p>

            <div style="display:flex;flex-direction:column;gap:1.25rem;margin-bottom:2rem;">
              <div>
                <div style="font-size:0.78rem;text-transform:uppercase;color:var(--color-cian-proyectos);font-weight:700;">Correo electrónico oficial</div>
                <div style="font-size:1.02rem;font-weight:600;">contacto@aguasegura.org</div>
              </div>
              <div>
                <div style="font-size:0.78rem;text-transform:uppercase;color:var(--color-cian-proyectos);font-weight:700;">Cobertura regional</div>
                <div>Observatorio Hídrico de Sudamérica (Sede operativa Bolivia)</div>
              </div>
            </div>

            <div style="padding:1rem;border-radius:var(--radius-sm);background:rgba(255,255,255,0.08);border-left:4px solid var(--color-ambar-politicas);font-size:0.86rem;">
              <strong>⚠️ Nota importante:</strong> Agua Segura es un observatorio y centro de articulación técnica, no un servicio de emergencias. Si existe un riesgo inmediato para la vida o salud en tu localidad, comunícate con las autoridades sanitarias o de defensa civil de tu país.
            </div>
          </div>

          <!-- Formulario de contacto -->
          <div class="as-card" style="padding:2.25rem;">
            <h2>Envíanos un mensaje</h2>
            <p style="color:var(--color-texto-secundario);margin:0.35rem 0 1.5rem;">
              Completa el formulario y derivaremos tu consulta al especialista correspondiente.
            </p>

            <form id="contact-page-form">
              <input type="text" name="hp_trap" style="display:none" tabindex="-1" autocomplete="off" />

              <div class="as-grid-2" style="gap:0.85rem;">
                <div class="as-form-group">
                  <label class="as-label">Nombre completo *</label>
                  <input type="text" name="nombre" class="as-input" required placeholder="Ej. Mariana López" />
                </div>
                <div class="as-form-group">
                  <label class="as-label">Correo electrónico *</label>
                  <input type="email" name="correo" class="as-input" required placeholder="mariana@ejemplo.org" />
                </div>
              </div>

              <div class="as-grid-2" style="gap:0.85rem;">
                <div class="as-form-group">
                  <label class="as-label">Motivo de contacto *</label>
                  <select name="motivo" class="as-select" required>
                    <option value="consultoria" ${motivoInicial === 'consultoria' ? 'selected' : ''}>Consultoría o asesoría técnica</option>
                    <option value="empresa" ${motivoInicial === 'empresa' ? 'selected' : ''}>Involucrar a mi empresa / Huella hídrica</option>
                    <option value="reporte" ${motivoInicial === 'reporte' ? 'selected' : ''}>Reportar un problema de agua en mi comunidad</option>
                    <option value="error_ficha" ${motivoInicial === 'error_ficha' ? 'selected' : ''}>Reportar un error en una ficha del mapa/noticia</option>
                    <option value="otro" ${motivoInicial === 'otro' ? 'selected' : ''}>Donaciones, alianzas u otro motivo</option>
                  </select>
                </div>

                <div class="as-form-group">
                  <label class="as-label">País</label>
                  <select name="paisIso" class="as-select">
                    <option value="">Selecciona tu país</option>
                    ${paises.map((p) => `<option value="${p.iso2}">${escaparTexto(p.nombre)}</option>`).join('')}
                  </select>
                </div>
              </div>

              <div class="as-form-group">
                <label class="as-label">Mensaje *</label>
                <textarea
                  name="mensaje"
                  rows="5"
                  class="as-textarea"
                  required
                  placeholder="Cuéntanos en detalle tu consulta, situación comunitaria o propuesta..."
                >${refFicha ? `Reporte sobre ficha código ${escaparTexto(refFicha)}: ` : ''}</textarea>
              </div>

              <button type="submit" class="as-btn as-btn--primary" style="width:100%;">
                Enviar mensaje →
              </button>
              <div id="contact-form-feedback" aria-live="polite"></div>
            </form>
          </div>
        </div>
      </div>
    </section>
  `;

  const form = document.getElementById('contact-page-form') as HTMLFormElement | null;
  const feedbackEl = document.getElementById('contact-form-feedback');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    if (fd.get('hp_trap')) return;

    enviarContacto({
      nombre: String(fd.get('nombre') || '').trim(),
      correo: String(fd.get('correo') || '').trim(),
      motivo: (fd.get('motivo') as any) || 'otro',
      paisIso: String(fd.get('paisIso') || '').trim() || undefined,
      mensaje: String(fd.get('mensaje') || '').trim()
    });

    if (feedbackEl) {
      feedbackEl.innerHTML = `
        <div class="as-alert as-alert--success" style="margin-top:1rem;">
          ¡Mensaje enviado! Hemos registrado tu consulta y nuestro equipo te responderá por correo electrónico.
        </div>
      `;
    }
    form.reset();
  });
}

document.addEventListener('DOMContentLoaded', inicializarContacto);

