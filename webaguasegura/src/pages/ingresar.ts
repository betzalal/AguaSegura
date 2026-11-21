/**
 * ============================================================================
 * ARCHIVO: src/pages/ingresar.ts
 * PROPOSITO: Página Ingresar / Crear cuenta (una sola pantalla con dos
 *            pestañas según la Parte 1.9 del Documento Maestro):
 *            - Opciones: Google o correo y contraseña.
 *            - Campos de registro: nombre, apellido, país, correo, contraseña,
 *              aceptar términos.
 *            - Enlace "Olvidé mi contraseña".
 *            - Selector rápido de sesión de demostración para probar los roles
 *              (Miembro, Colaborador Bolivia, Editora Regional, Superadmin).
 * ============================================================================
 */

import '../styles/compartido.css';
import './ingresar.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
import {
  iniciarSesionConCorreo,
  iniciarSesionDemoPorRol,
  registrarNuevoUsuario
} from '../core/auth';
import { obtenerPaises } from '../core/db';
import { RolUsuario } from '../core/tipos';
import { escaparTexto } from '../core/firebase';

function inicializarIngresar(): void {
  montarHeader('');
  montarFooter({ mostrarBandaSuscripcion: false });

  const mainEl = document.getElementById('app-main');
  if (!mainEl) return;

  const params = new URLSearchParams(window.location.search);
  let tabActiva: 'login' | 'registro' =
    params.get('tab') === 'registro' ? 'registro' : 'login';

  const paises = obtenerPaises();

  const render = () => {
    mainEl.innerHTML = `
      <section class="as-section">
        <div class="as-container">
          <div style="max-width:520px;margin:0 auto;">
            <div class="as-card" style="padding:2.25rem;">
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;background:var(--color-blanco-hueso);padding:0.35rem;border-radius:var(--radius-pill);margin-bottom:1.75rem;">
                <button
                  type="button"
                  id="tab-login-btn"
                  class="as-btn as-btn--sm ${tabActiva === 'login' ? 'as-btn--primary' : ''}"
                  style="${tabActiva !== 'login' ? 'background:transparent;color:var(--color-gris-pizarra);' : ''}"
                >
                  Ingresar
                </button>
                <button
                  type="button"
                  id="tab-registro-btn"
                  class="as-btn as-btn--sm ${tabActiva === 'registro' ? 'as-btn--primary' : ''}"
                  style="${tabActiva !== 'registro' ? 'background:transparent;color:var(--color-gris-pizarra);' : ''}"
                >
                  Crear cuenta
                </button>
              </div>

              <!-- Botón Google (Parte 1.9) -->
              <button
                type="button"
                id="google-auth-btn"
                class="as-btn as-btn--secondary"
                style="width:100%;margin-bottom:1.25rem;"
              >
                🌐 Continuar con Google
              </button>

              <div style="text-align:center;font-size:0.8rem;color:var(--color-texto-secundario);margin-bottom:1.25rem;">
                — o con tu correo electrónico —
              </div>

              ${
                tabActiva === 'login'
                  ? `
                <form id="login-form">
                  <div class="as-form-group">
                    <label class="as-label">Correo electrónico *</label>
                    <input type="email" name="correo" class="as-input" required placeholder="tucorreo@ejemplo.org" value="bolivia@aguasegura.org" />
                  </div>
                  <div class="as-form-group">
                    <label class="as-label">Contraseña *</label>
                    <input type="password" name="password" class="as-input" required value="demo1234" />
                  </div>
                  <div style="display:flex;justify-content:flex-end;margin-bottom:1rem;">
                    <button type="button" id="forgot-pass-btn" style="background:none;border:none;color:var(--color-verde-agua);font-size:0.84rem;cursor:pointer;font-weight:600;">
                      Olvidé mi contraseña
                    </button>
                  </div>
                  <button type="submit" class="as-btn as-btn--primary" style="width:100%;">
                    Ingresar a mi cuenta
                  </button>
                  <div id="auth-feedback" aria-live="polite"></div>
                </form>
              `
                  : `
                <form id="register-form">
                  <div class="as-grid-2" style="gap:0.75rem;">
                    <div class="as-form-group">
                      <label class="as-label">Nombre *</label>
                      <input type="text" name="nombre" class="as-input" required placeholder="Tu nombre" />
                    </div>
                    <div class="as-form-group">
                      <label class="as-label">Apellido *</label>
                      <input type="text" name="apellido" class="as-input" required placeholder="Tu apellido" />
                    </div>
                  </div>
                  <div class="as-form-group">
                    <label class="as-label">País *</label>
                    <select name="paisIso" class="as-select" required>
                      ${paises.map((p) => `<option value="${p.iso2}">${escaparTexto(p.nombre)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="as-form-group">
                    <label class="as-label">Correo electrónico *</label>
                    <input type="email" name="correo" class="as-input" required placeholder="tucorreo@ejemplo.org" />
                  </div>
                  <div class="as-form-group">
                    <label class="as-label">Contraseña *</label>
                    <input type="password" name="password" class="as-input" required minlength="6" placeholder="Mínimo 6 caracteres" />
                  </div>
                  <label style="display:flex;align-items:flex-start;gap:0.5rem;font-size:0.84rem;margin-bottom:1.25rem;">
                    <input type="checkbox" name="aceptoTerminos" required style="margin-top:0.25rem;" />
                    <span>Acepto los <a href="/terminos.html">Términos de uso</a> y la <a href="/privacidad.html">Política de privacidad</a> de Agua Segura.</span>
                  </label>
                  <button type="submit" class="as-btn as-btn--primary" style="width:100%;">
                    Crear mi cuenta gratis
                  </button>
                  <div id="auth-feedback" aria-live="polite"></div>
                </form>
              `
              }

              <!-- Accesos rápidos para pruebas mientras se termina la BD -->
              <div style="margin-top:1.75rem;padding-top:1.25rem;border-top:1px dashed var(--color-borde);">
                <div style="font-size:0.78rem;font-weight:700;color:var(--color-texto-secundario);text-transform:uppercase;margin-bottom:0.65rem;">
                  ⚡ Accesos rápidos de prueba (Roles Parte 4):
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;">
                  <button type="button" class="as-btn as-btn--secondary as-btn--sm" data-demo-rol="miembro">
                    👤 Ciudadana (Miembro)
                  </button>
                  <button type="button" class="as-btn as-btn--secondary as-btn--sm" data-demo-rol="colaborador_pais">
                    🇧🇴 Colaborador Bolivia
                  </button>
                  <button type="button" class="as-btn as-btn--secondary as-btn--sm" data-demo-rol="editor">
                    ✍️ Editora Regional
                  </button>
                  <button type="button" class="as-btn as-btn--secondary as-btn--sm" data-demo-rol="superadmin">
                    👑 Superadmin
                  </button>
                </div>
              </div>
            </div>

            <div style="text-align:center;margin-top:1.25rem;font-size:0.86rem;">
              ¿Solo deseas dar de baja tu correo electrónico del boletín o base de datos?
              <a href="/cuenta.html#baja-correo" style="font-weight:700;color:var(--color-espectro-izq);">Haz clic aquí</a>.
            </div>
          </div>
        </div>
      </section>
    `;

    document.getElementById('tab-login-btn')?.addEventListener('click', () => {
      tabActiva = 'login';
      render();
    });

    document.getElementById('tab-registro-btn')?.addEventListener('click', () => {
      tabActiva = 'registro';
      render();
    });

    const feedbackEl = document.getElementById('auth-feedback');

    document.getElementById('google-auth-btn')?.addEventListener('click', () => {
      const usr = iniciarSesionDemoPorRol('colaborador_pais');
      if (usr) window.location.href = '/cuenta.html';
    });

    document.getElementById('forgot-pass-btn')?.addEventListener('click', () => {
      if (feedbackEl) {
        feedbackEl.innerHTML = `
          <div class="as-alert as-alert--info">
            Te hemos enviado un enlace de recuperación a tu correo electrónico para restablecer tu contraseña.
          </div>
        `;
      }
    });

    const loginForm = document.getElementById('login-form') as HTMLFormElement | null;
    loginForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(loginForm);
      const res = iniciarSesionConCorreo(
        String(fd.get('correo') || ''),
        String(fd.get('password') || '')
      );
      if (res.ok) {
        window.location.href = '/cuenta.html';
      } else if (feedbackEl) {
        feedbackEl.innerHTML = `<div class="as-alert as-alert--error">${escaparTexto(res.error)}</div>`;
      }
    });

    const regForm = document.getElementById('register-form') as HTMLFormElement | null;
    regForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(regForm);
      const res = registrarNuevoUsuario({
        nombre: String(fd.get('nombre') || ''),
        apellido: String(fd.get('apellido') || ''),
        paisIso: String(fd.get('paisIso') || 'BO'),
        correo: String(fd.get('correo') || ''),
        aceptoTerminos: fd.get('aceptoTerminos') === 'on'
      });
      if (res.ok) {
        window.location.href = '/cuenta.html';
      } else if (feedbackEl) {
        feedbackEl.innerHTML = `<div class="as-alert as-alert--error">${escaparTexto(res.error)}</div>`;
      }
    });

    mainEl.querySelectorAll('[data-demo-rol]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rol = btn.getAttribute('data-demo-rol') as RolUsuario;
        const usr = iniciarSesionDemoPorRol(rol);
        if (usr) {
          window.location.href =
            rol === 'colaborador_pais' || rol === 'editor' || rol === 'superadmin'
              ? '/panel.html'
              : '/cuenta.html';
        }
      });
    });
  };

  render();
}

document.addEventListener('DOMContentLoaded', inicializarIngresar);

