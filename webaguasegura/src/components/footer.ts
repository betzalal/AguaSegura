/**
 * ============================================================================
 * ARCHIVO: src/components/footer.ts
 * PROPOSITO: Banda de suscripción (Parte 1.3) + Footer institucional completo
 *            de 5 columnas (Parte 1.10) con todos los enlaces reales a
 *            Biblioteca filtrada, Noticias filtradas por idea, páginas legales
 *            y "Impulsado por Sawalife".
 * ============================================================================
 */

import './footer.css';
import { guardarSuscriptor, obtenerPaises } from '../core/db';
import { renderBrandConLetras } from './header';
import { montarBannerCookies, abrirModalConfiguracionCookies } from './banner-cookies';
import { escaparTexto } from '../core/firebase';

export function montarFooter(opciones: { mostrarBandaSuscripcion?: boolean } = {}): void {
  const { mostrarBandaSuscripcion = true } = opciones;
  const contenedor = document.getElementById('app-footer');
  if (!contenedor) return;

  const paises = obtenerPaises();
  const opcionesPaises = paises
    .map((p) => `<option value="${escaparTexto(p.iso2)}">${escaparTexto(p.nombre)}</option>`)
    .join('');

  const bandaHtml = mostrarBandaSuscripcion
    ? `
      <section class="as-subscribe-band" aria-label="Suscripción al boletín">
        <div class="as-container">
          <div class="as-subscribe-band__grid">
            <div>
              <h2>¿Quieres ser parte?</h2>
              <p style="font-size:1.15rem;opacity:0.92;">No dudes más. Recibe los avances hídricos de Sudamérica.</p>
            </div>
            <form id="footer-subscribe-form" class="as-subscribe-form" novalidate>
              <!-- Campo trampa anti-bots (Parte 2.8) -->
              <input type="text" name="website_hp" style="display:none" tabindex="-1" autocomplete="off" />
              <div class="as-subscribe-form__fields">
                <input type="text" name="nombre" class="as-subscribe-input" placeholder="Nombre *" required />
                <input type="text" name="apellido" class="as-subscribe-input" placeholder="Apellido *" required />
                <input type="email" name="correo" class="as-subscribe-input" placeholder="Email *" required />
                <select name="paisIso" class="as-subscribe-input" aria-label="País (opcional)">
                  <option value="">País (opcional)</option>
                  ${opcionesPaises}
                </select>
                <button type="submit" class="as-btn" style="background:#0B1F33;color:#ffffff;">
                  Suscribirme
                </button>
              </div>
              <label class="as-subscribe-consent">
                <input type="checkbox" name="consentimiento" required />
                <span>Acepto recibir novedades de Agua Segura y la <a href="/privacidad.html">política de privacidad</a>.</span>
              </label>
              <div id="footer-subscribe-feedback" aria-live="polite"></div>
            </form>
          </div>
        </div>
      </section>
    `
    : '';

  contenedor.innerHTML = `
    ${bandaHtml}
    <footer class="as-footer">
      <div class="as-container">
        <div class="as-footer__grid">
          <div>
            <a href="/index.html" class="as-brand">
              ${renderBrandConLetras(48)}
            </a>
            <p class="as-footer__brand-desc">
              Agua Segura trabaja para dar una visión global sobre los problemas actuales del agua y las soluciones disponibles hoy en día. Nuestro objetivo es ayudarte a obtener agua segura en tu hogar, permitiéndote ahorrar dinero mientras contribuyes a un futuro sostenible.
            </p>
          </div>

          <div>
            <h3 class="as-footer__col-title">AGUA SEGURA</h3>
            <ul class="as-footer__links">
              <li><a href="/biblioteca.html">Biblioteca del Agua</a></li>
              <li><a href="/biblioteca.html?tema=metodos">Métodos</a></li>
              <li><a href="/biblioteca.html?tema=familia">Para mi familia</a></li>
              <li><a href="/biblioteca.html?tema=comunidad">Para mi comunidad</a></li>
              <li><a href="/biblioteca.html?tema=ciudad">Para mi ciudad</a></li>
              <li><a href="/biblioteca.html?tema=trabajo">Para mi lugar de trabajo</a></li>
            </ul>
          </div>

          <div>
            <h3 class="as-footer__col-title">PROYECTOS</h3>
            <ul class="as-footer__links">
              <li><a href="/noticias.html?pais=BO">Red Agua Bolivia</a></li>
              <li><a href="/noticias.html">Agua segura para todos</a></li>
              <li><a href="/noticias.html?idea=gestion_cuencas">Mi agua, tu agua</a></li>
              <li><a href="/noticias.html?idea=cosecha_lluvia">Cosecha de agua de lluvia</a></li>
              <li><a href="/noticias.html?idea=riego_goteo">Riego por goteo</a></li>
            </ul>
          </div>

          <div>
            <h3 class="as-footer__col-title">QUIERO APOYAR</h3>
            <ul class="as-footer__links">
              <li><a href="/quienes-son-parte.html?tipo=empresa">Empresas</a></li>
              <li><a href="/quienes-son-parte.html?tipo=fundacion">Fundaciones</a></li>
              <li><a href="/quienes-son-parte.html?tipo=institucion">Instituciones</a></li>
              <li><a href="/contacto.html?motivo=otro">Donaciones</a></li>
            </ul>
          </div>

          <div>
            <h3 class="as-footer__col-title">NOSOTROS</h3>
            <ul class="as-footer__links">
              <li><a href="/nosotros.html">Nosotros · Sobre Agua Segura</a></li>
              <li><a href="/biblioteca.html">Biblioteca</a></li>
              <li><a href="/contacto.html">Contacto</a></li>
              <li><a href="/noticias.html">Noticias</a></li>
              <li><a href="/faq.html">FAQ</a></li>
              <li><a href="/privacidad.html">Privacidad</a></li>
              <li><a href="/terminos.html">Términos y condiciones</a></li>
              <li><a href="/cuenta.html#baja-correo" style="color:var(--color-espectro-izq);font-weight:600;">Dar de baja mi correo</a></li>
            </ul>
          </div>
        </div>

        <div class="as-footer__bottom">
          <div>
            © 2026 <strong>aguasegura.org</strong> · Todos los derechos reservados · Impulsado por <a href="https://sawalife.com" target="_blank" rel="noopener"><strong>Sawalife</strong></a>
          </div>

          <div class="as-footer__legal-links">
            <a href="/terminos.html">Términos y condiciones</a>
            <a href="/privacidad.html">Política de privacidad</a>
            <a href="/cookies.html">Política de cookies</a>
            <a href="/moderacion.html">Moderación y fuentes</a>
            <button type="button" id="footer-open-cookies-btn" style="background:none;border:none;color:var(--color-verde-agua);font-family:var(--font-ui);font-size:0.82rem;font-weight:700;cursor:pointer;text-decoration:underline;padding:0;">
              🍪 Configurar cookies
            </button>
          </div>

          <div class="as-footer__socials" aria-label="Redes sociales">
            <a href="https://facebook.com" target="_blank" rel="noopener" class="as-social-link" title="Facebook">f</a>
            <a href="https://instagram.com" target="_blank" rel="noopener" class="as-social-link" title="Instagram">ig</a>
            <a href="https://youtube.com" target="_blank" rel="noopener" class="as-social-link" title="YouTube">▶</a>
            <a href="/contacto.html" class="as-social-link" title="Contacto directo">💬</a>
          </div>
        </div>
      </div>
    </footer>
  `;

  const subForm = contenedor.querySelector('#footer-subscribe-form') as HTMLFormElement | null;
  const feedbackEl = contenedor.querySelector('#footer-subscribe-feedback');
  subForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(subForm);
    if (fd.get('website_hp')) return; // Honeypot anti-spam

    const res = guardarSuscriptor({
      nombre: String(fd.get('nombre') || '').trim(),
      apellido: String(fd.get('apellido') || '').trim(),
      correo: String(fd.get('correo') || '').trim(),
      paisIso: String(fd.get('paisIso') || '').trim(),
      consentimiento: fd.get('consentimiento') === 'on'
    });

    if (feedbackEl) {
      feedbackEl.innerHTML = `
        <div class="as-alert ${res.ok ? 'as-alert--success' : 'as-alert--error'}" style="margin-top:0.75rem;">
          ${escaparTexto(res.mensaje)}
        </div>
      `;
    }
    if (res.ok) subForm.reset();
  });

  // Botón en el footer para reabrir el configurador de cookies en cualquier momento (requisito RGPD / AEPD / LGPD)
  const openCookiesBtn = contenedor.querySelector('#footer-open-cookies-btn');
  openCookiesBtn?.addEventListener('click', () => {
    abrirModalConfiguracionCookies();
  });

  // Montamos automáticamente el popout de consentimiento de cookies en todas las páginas si el usuario aún no decidió
  montarBannerCookies();
}

