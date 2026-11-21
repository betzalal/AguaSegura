/**
 * ============================================================================
 * ARCHIVO: src/pages/cuenta.ts
 * PROPOSITO: Página Mi Cuenta y Centro de Baja de Correo / Usuario (Parte 1.9
 *            y pedido expreso del usuario: "usuarios (donde se puede borrar su
 *            mail)"):
 *            - Datos de perfil, país, foto, rol actual (solo lectura por regla
 *              Parte 2.5).
 *            - "Mis historias" enviadas.
 *            - "Solicitar rol de colaborador" (país, institución, motivo,
 *              enlace de respaldo).
 *            - Cerrar sesión y Borrar mi cuenta.
 *            - Sección abierta "Borrar mi correo electrónico" (incluso sin
 *              iniciar sesión, para suscriptores del boletín o contactos que
 *              quieran eliminar su email de inmediato).
 * ============================================================================
 */

import '../styles/compartido.css';
import './cuenta.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
import {
  obtenerUsuarioActual,
  actualizarPerfilUsuario,
  cerrarSesion,
  borrarMiCuentaActual
} from '../core/auth';
import { ETIQUETAS_ROL, puedeAccederAlPanel } from '../core/roles';
import {
  obtenerPaises,
  obtenerHistoriasUsuario,
  solicitarRolColaborador,
  eliminarSuscripcionYDatosPorCorreo
} from '../core/db';
import { escaparTexto } from '../core/firebase';

function inicializarCuenta(): void {
  montarHeader('');
  montarFooter({ mostrarBandaSuscripcion: false });

  const mainEl = document.getElementById('app-main');
  if (!mainEl) return;

  const usuario = obtenerUsuarioActual();
  const paises = obtenerPaises();
  const misHistorias = usuario ? obtenerHistoriasUsuario(usuario.uid) : [];

  const bloquePerfilHtml = usuario
    ? `
      <div class="as-grid-2" style="align-items:start;margin-bottom:3rem;">
        <!-- Columna 1: Datos de Mi Cuenta -->
        <div class="as-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.25rem;">
            <div>
              <span class="as-eyebrow">MI CUENTA</span>
              <h2>${escaparTexto(usuario.nombre)} ${escaparTexto(usuario.apellido)}</h2>
            </div>
            <span class="as-badge as-badge--avance">${escaparTexto(ETIQUETAS_ROL[usuario.rol])}</span>
          </div>

          <form id="profile-update-form">
            <div class="as-grid-2" style="gap:0.75rem;">
              <div class="as-form-group">
                <label class="as-label">Nombre</label>
                <input type="text" name="nombre" class="as-input" value="${escaparTexto(usuario.nombre)}" required />
              </div>
              <div class="as-form-group">
                <label class="as-label">Apellido</label>
                <input type="text" name="apellido" class="as-input" value="${escaparTexto(usuario.apellido)}" required />
              </div>
            </div>

            <div class="as-form-group">
              <label class="as-label">Correo electrónico (Verificado)</label>
              <input type="email" class="as-input" value="${escaparTexto(usuario.correo)}" disabled style="background:var(--color-blanco-hueso);" />
            </div>

            <div class="as-grid-2" style="gap:0.75rem;">
              <div class="as-form-group">
                <label class="as-label">País</label>
                <select name="paisIso" class="as-select">
                  ${paises.map((p) => `<option value="${p.iso2}" ${usuario.paisIso === p.iso2 ? 'selected' : ''}>${escaparTexto(p.nombre)}</option>`).join('')}
                </select>
              </div>
              <div class="as-form-group">
                <label class="as-label">Institución (opcional)</label>
                <input type="text" name="institucion" class="as-input" value="${escaparTexto(usuario.institucion || '')}" />
              </div>
            </div>

            <div style="font-size:0.8rem;color:var(--color-texto-secundario);margin-bottom:1rem;">
              <strong>Seguridad Firestore (Parte 2.5):</strong> Tu rol actual (<code>${escaparTexto(usuario.rol)}</code>) y países asignados (<code>${escaparTexto(usuario.paisesAsignados.join(', ') || 'Ninguno')}</code>) están protegidos y solo pueden ser modificados por un administrador.
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:0.75rem;">
              <button type="submit" class="as-btn as-btn--primary as-btn--sm">Guardar cambios</button>
              ${
                puedeAccederAlPanel(usuario)
                  ? `<a href="/panel.html" class="as-btn as-btn--secondary as-btn--sm">🎛️ Ir a Mi Panel Editorial</a>`
                  : ''
              }
              <button type="button" id="account-logout-btn" class="as-btn as-btn--secondary as-btn--sm">Cerrar sesión</button>
            </div>
            <div id="profile-feedback" aria-live="polite"></div>
          </form>

          <!-- Mis historias -->
          <div style="margin-top:2rem;padding-top:1.5rem;border-top:1px solid var(--color-borde);">
            <h3 style="font-size:1.1rem;margin-bottom:0.75rem;">Mis historias enviadas (${misHistorias.length})</h3>
            ${
              misHistorias.length > 0
                ? `<div style="display:flex;flex-direction:column;gap:0.5rem;">
                    ${misHistorias
                      .map(
                        (h) => `
                      <div style="padding:0.65rem;border:1px solid var(--color-borde);border-radius:var(--radius-sm);display:flex;justify-content:space-between;align-items:center;">
                        <span><strong>${escaparTexto(h.titulo)}</strong> (${escaparTexto(h.paisIso)})</span>
                        <span class="as-badge as-badge--politica">${escaparTexto(h.estado)}</span>
                      </div>
                    `
                      )
                      .join('')}
                  </div>`
                : `<p style="font-size:0.88rem;color:var(--color-texto-secundario);">Aún no has enviado historias comunitarias. <a href="/nosotros.html#contar-historia">Contar mi primera historia →</a></p>`
            }
          </div>

          <!-- Zona de peligro: Borrar mi cuenta -->
          <div style="margin-top:2rem;padding:1.15rem;border:1px solid rgba(200,85,61,0.4);background:var(--color-espectro-izq-bg);border-radius:var(--radius-sm);">
            <h4 style="color:#8f321e;font-size:0.98rem;">Borrar mi cuenta y mis datos</h4>
            <p style="font-size:0.84rem;color:#8f321e;margin:0.35rem 0 0.85rem;">
              Eliminará permanentemente tu perfil (<strong>${escaparTexto(usuario.correo)}</strong>) y cualquier suscripción asociada.
            </p>
            <button type="button" id="delete-own-account-btn" class="as-btn as-btn--sm" style="background:var(--color-espectro-izq);color:#ffffff;">
              🗑️ Borrar mi cuenta definitivamente
            </button>
          </div>
        </div>

        <!-- Columna 2: Solicitar rol de colaborador de país (Parte 1.9 y Parte 4) -->
        <div class="as-card" id="solicitar-rol" style="border-top:4px solid var(--color-verde-agua);">
          <span class="as-eyebrow">FLUJO DEL COLABORADOR</span>
          <h2>Solicitar rol de colaborador de país</h2>
          <p style="color:var(--color-texto-secundario);font-size:0.92rem;margin:0.4rem 0 1.25rem;">
            Los colaboradores de país pueden cargar proyectos, políticas, noticias y documentos de su país en el mapa. Nuestro equipo revisa tu solicitud y te responde por correo.
          </p>

          <form id="role-request-form">
            <div class="as-form-group">
              <label class="as-label">País para el que solicitas permiso *</label>
              <select name="paisIso" class="as-select" required>
                ${paises.map((p) => `<option value="${p.iso2}" ${usuario.paisIso === p.iso2 ? 'selected' : ''}>${escaparTexto(p.nombre)} (${p.iso2})</option>`).join('')}
              </select>
            </div>

            <div class="as-form-group">
              <label class="as-label">Institución u organización que representas *</label>
              <input type="text" name="institucion" class="as-input" required placeholder="Ej. Universidad Mayor de San Simón / ONG / Municipio" value="${escaparTexto(usuario.institucion || '')}" />
            </div>

            <div class="as-form-group">
              <label class="as-label">Motivo y experiencia con proyectos o políticas de agua *</label>
              <textarea name="motivo" rows="3" class="as-textarea" required placeholder="Cuéntanos qué proyectos o normativas deseas documentar en tu país..."></textarea>
            </div>

            <div class="as-form-group">
              <label class="as-label">Enlace a respaldo (Web institucional, LinkedIn, ORCID) *</label>
              <input type="url" name="enlaceRespaldo" class="as-input" required placeholder="https://linkedin.com/in/..." />
            </div>

            <button type="submit" class="as-btn as-btn--primary">
              Enviar solicitud de rol
            </button>
            <div id="role-request-feedback" aria-live="polite"></div>
          </form>
        </div>
      </div>
    `
    : `
      <div class="as-card" style="text-align:center;padding:2.5rem;margin-bottom:2.5rem;">
        <h2>No has iniciado sesión</h2>
        <p style="color:var(--color-texto-secundario);margin:0.5rem 0 1.25rem;">
          Ingresa a tu cuenta para gestionar tu perfil, ver tus historias o solicitar el rol de colaborador de país.
        </p>
        <a href="/ingresar.html" class="as-btn as-btn--primary">Ir a Ingresar / Crear cuenta</a>
      </div>
    `;

  mainEl.innerHTML = `
    <section class="as-section">
      <div class="as-container">
        ${bloquePerfilHtml}

        <!-- SECCIÓN ABIERTA DE BORRADO DE CORREO ELECTRÓNICO (Pedido explícito del usuario y Privacidad) -->
        <div class="as-card" id="baja-correo" style="max-width:720px;margin:0 auto;border:1px solid var(--color-borde);">
          <span class="as-eyebrow" style="color:var(--color-espectro-izq);">AUTOGESTIÓN DE PRIVACIDAD Y DATOS</span>
          <h2>Dar de baja y borrar mi correo electrónico</h2>
          <p style="color:var(--color-texto-secundario);margin:0.4rem 0 1.25rem;font-size:0.94rem;">
            En cumplimiento con nuestra <a href="/privacidad.html">Política de Privacidad</a>, puedes eliminar en cualquier momento tu dirección de correo electrónico de nuestra lista de boletines (suscriptores), registros de contacto y cuentas de usuario sin necesidad de trámites adicionales.
          </p>

          <form id="remove-email-form" style="display:flex;flex-wrap:wrap;gap:0.75rem;align-items:flex-end;">
            <div style="flex:1;min-width:250px;">
              <label class="as-label">Correo electrónico que deseas borrar de Agua Segura *</label>
              <input
                type="email"
                name="correoBorrar"
                class="as-input"
                required
                placeholder="tucorreo@ejemplo.org"
                value="${usuario ? escaparTexto(usuario.correo) : ''}"
              />
            </div>
            <button type="submit" class="as-btn" style="background:var(--color-espectro-izq);color:#ffffff;">
              🗑️ Borrar mi correo ahora
            </button>
          </form>
          <div id="remove-email-feedback" aria-live="polite"></div>
        </div>
      </div>
    </section>
  `;

  // Eventos de Mi Cuenta
  const profileForm = document.getElementById('profile-update-form') as HTMLFormElement | null;
  const profileFeedback = document.getElementById('profile-feedback');
  profileForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(profileForm);
    actualizarPerfilUsuario({
      nombre: String(fd.get('nombre') || ''),
      apellido: String(fd.get('apellido') || ''),
      paisIso: String(fd.get('paisIso') || 'BO'),
      institucion: String(fd.get('institucion') || '')
    });
    if (profileFeedback) {
      profileFeedback.innerHTML = `<div class="as-alert as-alert--success">Datos actualizados correctamente.</div>`;
    }
  });

  document.getElementById('account-logout-btn')?.addEventListener('click', () => {
    cerrarSesion();
    window.location.href = '/index.html';
  });

  document.getElementById('delete-own-account-btn')?.addEventListener('click', () => {
    if (
      confirm(
        '¿Estás seguro de que deseas borrar tu cuenta y eliminar tu correo de Agua Segura? Esta acción no se puede deshacer.'
      )
    ) {
      borrarMiCuentaActual();
      window.location.href = '/index.html';
    }
  });

  const roleForm = document.getElementById('role-request-form') as HTMLFormElement | null;
  const roleFeedback = document.getElementById('role-request-feedback');
  roleForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!usuario) return;
    const fd = new FormData(roleForm);
    solicitarRolColaborador(
      {
        paisIso: String(fd.get('paisIso') || 'BO'),
        institucion: String(fd.get('institucion') || ''),
        motivo: String(fd.get('motivo') || ''),
        enlaceRespaldo: String(fd.get('enlaceRespaldo') || '')
      },
      usuario
    );
    if (roleFeedback) {
      roleFeedback.innerHTML = `
        <div class="as-alert as-alert--success">
          Solicitud enviada correctamente. Un administrador revisará tu perfil y te asignará el país solicitado.
        </div>
      `;
    }
    roleForm.reset();
  });

  // Evento de borrado directo de correo
  const removeEmailForm = document.getElementById('remove-email-form') as HTMLFormElement | null;
  const removeEmailFeedback = document.getElementById('remove-email-feedback');
  removeEmailForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(removeEmailForm);
    const email = String(fd.get('correoBorrar') || '').trim();
    if (!email) return;

    const res = eliminarSuscripcionYDatosPorCorreo(email);
    if (removeEmailFeedback) {
      const detalle =
        res.eliminados.length > 0
          ? `Se eliminó el correo <strong>${escaparTexto(email)}</strong> de: ${res.eliminados.join(', ')}.`
          : `El correo <strong>${escaparTexto(email)}</strong> ha sido dado de baja y bloqueado para futuros envíos.`;

      removeEmailFeedback.innerHTML = `
        <div class="as-alert as-alert--success" style="margin-top:1rem;">
          ✅ <strong>Baja completada:</strong> ${detalle}
        </div>
      `;
    }
    removeEmailForm.reset();
  });
}

document.addEventListener('DOMContentLoaded', inicializarCuenta);

