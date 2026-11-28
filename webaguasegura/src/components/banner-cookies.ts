/**
 * ============================================================================
 * ARCHIVO: src/components/banner-cookies.ts
 * PROPOSITO: Sistema de Consentimiento y Gestión de Cookies (Banner / Popout +
 *            Panel de Preferencias Granulares) que cumple simultáneamente con:
 *            - Unión Europea y España: RGPD (Reglamento UE 2016/679), Directiva
 *              ePrivacy y LSSI-CE / Guía AEPD de Cookies (botones al mismo
 *              nivel visual: "Aceptar todas", "Rechazar no esenciales" y
 *              "Configurar preferencias").
 *            - Sudamérica: Brasil (LGPD - Lei 13.709/2018), Argentina (Ley
 *              25.326 / AAIP), Perú (Ley 29733), Colombia (Ley 1581 / SIC),
 *              Chile (Ley 19.628 y reforma de Protección de Datos), Ecuador
 *              (LOPDP), Uruguay (Ley 18.331), Bolivia (CPE Art. 21/130),
 *              Paraguay (Ley 6534/20), Venezuela, Guyana y Surinam.
 *            Separado en su propio .ts y .css para migrar limpio a Vue.js.
 * ============================================================================
 */

import './banner-cookies.css';

export interface PreferenciasCookies {
  esenciales: true; // Siempre activas (sesión, seguridad, versión caché mapa)
  preferencias: boolean; // Idioma, país favorito, recordar bienvenida
  analiticas: boolean; // Estadísticas agregadas y anónimas de lectura
  multimedia: boolean; // Reproductores externos como YouTube en Biblioteca
  fechaConsentimiento: string;
  versionPolitica: string;
}

const COOKIE_CONSENT_NAME = 'aguasegura_cookie_consent_v1';
const STORAGE_CONSENT_KEY = 'aguasegura_cookie_consent_v1';
const VERSION_POLITICA_ACTUAL = '2026.11';

export function obtenerPreferenciasCookies(): PreferenciasCookies | null {
  try {
    const rawLocal = localStorage.getItem(STORAGE_CONSENT_KEY);
    if (rawLocal) {
      return JSON.parse(rawLocal) as PreferenciasCookies;
    }

    const cookieMatch = document.cookie
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${COOKIE_CONSENT_NAME}=`));

    if (cookieMatch) {
      const value = decodeURIComponent(cookieMatch.split('=')[1] || '');
      return JSON.parse(value) as PreferenciasCookies;
    }
  } catch {
    return null;
  }
  return null;
}

export function guardarPreferenciasCookies(
  parcial: Omit<PreferenciasCookies, 'esenciales' | 'fechaConsentimiento' | 'versionPolitica'>
): PreferenciasCookies {
  const registro: PreferenciasCookies = {
    esenciales: true,
    preferencias: Boolean(parcial.preferencias),
    analiticas: Boolean(parcial.analiticas),
    multimedia: Boolean(parcial.multimedia),
    fechaConsentimiento: new Date().toISOString(),
    versionPolitica: VERSION_POLITICA_ACTUAL
  };

  const serializado = JSON.stringify(registro);
  try {
    localStorage.setItem(STORAGE_CONSENT_KEY, serializado);
  } catch {
    // Ignorar en modo privado estricto
  }

  // Guardamos cookie por 12 meses (31536000s) conforme a guía AEPD (España/UE) y LGPD
  document.cookie = `${COOKIE_CONSENT_NAME}=${encodeURIComponent(serializado)}; path=/; max-age=31536000; SameSite=Lax`;

  window.dispatchEvent(
    new CustomEvent('aguasegura:cookies-actualizadas', { detail: registro })
  );
  return registro;
}

export function revocarConsentimientoCookies(): void {
  try {
    localStorage.removeItem(STORAGE_CONSENT_KEY);
  } catch {
    // Ignorar
  }
  document.cookie = `${COOKIE_CONSENT_NAME}=; path=/; max-age=0; SameSite=Lax`;
}

/**
 * Abre el popout de configuración de cookies bajo demanda (por ejemplo desde
 * el enlace del footer o desde la página /cookies).
 */
export function abrirModalConfiguracionCookies(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('aguasegura:abrir-config-cookies'));
  }
}

export function montarBannerCookies(
  opciones: { forzarAperturaModal?: boolean } = {}
): void {
  const { forzarAperturaModal = false } = opciones;
  const existente = obtenerPreferenciasCookies();

  // Si ya dio su consentimiento y no está pidiendo abrir el configurador, no mostramos el popout
  if (existente && !forzarAperturaModal) {
    return;
  }

  let rootEl = document.getElementById('as-cookie-consent-root');
  if (!rootEl) {
    rootEl = document.createElement('div');
    rootEl.id = 'as-cookie-consent-root';
    document.body.appendChild(rootEl);
  }

  const estadoActual = existente || {
    esenciales: true,
    preferencias: true,
    analiticas: true,
    multimedia: true
  };

  let mostrarPanelDetallado = forzarAperturaModal;

  const render = () => {
    if (!rootEl) return;

    rootEl.innerHTML = `
      <div class="as-cookie-popout-wrap ${mostrarPanelDetallado ? 'is-modal-open' : ''}" role="dialog" aria-modal="false" aria-labelledby="as-cookie-title">
        <div class="as-cookie-popout">
          <div class="as-cookie-popout__header">
            <div class="as-cookie-popout__badge-row">
              <span class="as-cookie-popout__badge">🍪 PRIVACIDAD TRANSPARENTE · SUDAMÉRICA, ESPAÑA Y UE (RGPD / LGPD)</span>
            </div>
            <h3 id="as-cookie-title" class="as-cookie-popout__title">
              Tu privacidad y el control de tus datos en Agua Segura
            </h3>
            <p class="as-cookie-popout__desc">
              Utilizamos cookies técnicas necesarias para que el observatorio, el mapa interactivo y tu sesión funcionen de forma segura. Con tu consentimiento, también empleamos almacenamiento de preferencias, analítica estadística anónima y reproductores multimedia (como los videos educativos en Biblioteca). Cumplimos con las normativas de protección de datos de <strong>toda Sudamérica</strong> (LGPD Brasil, Leyes de Argentina, Perú, Colombia, Chile, Ecuador, Uruguay, Bolivia, Paraguay) y con el <strong>RGPD / LSSI-CE de España y la Unión Europea</strong>.
              Puedes consultar todos los detalles en nuestra <a href="/cookies.html">Política de Cookies</a>, <a href="/privacidad.html">Política de Privacidad</a> y <a href="/moderacion.html">Moderación y Fuentes</a>.
            </p>
          </div>

          ${
            mostrarPanelDetallado
              ? `
            <div class="as-cookie-preferences-grid">
              <label class="as-cookie-pref-item is-locked">
                <div class="as-cookie-pref-item__top">
                  <strong>1. Técnicas y Estrictamente Necesarias</strong>
                  <input type="checkbox" checked disabled />
                </div>
                <span class="as-cookie-pref-item__desc">
                  Imprescindibles para la navegación, seguridad, sesión de colaboradores, guardado de esta preferencia de cookies y caché de versión del mapa (<code>puntos_mapa</code>). No requieren consentimiento según RGPD Art. 6.1.f y LSSI-CE Art. 22.2.
                </span>
              </label>

              <label class="as-cookie-pref-item">
                <div class="as-cookie-pref-item__top">
                  <strong>2. Funcionalidad y Preferencias Regionales</strong>
                  <input type="checkbox" id="chk-cookie-preferencias" ${estadoActual.preferencias ? 'checked' : ''} />
                </div>
                <span class="as-cookie-pref-item__desc">
                  Permiten recordar si ya visitaste la página de bienvenida, tus noticias o libros guardados en marcadores y el país seleccionado por defecto en las matrices comparativas.
                </span>
              </label>

              <label class="as-cookie-pref-item">
                <div class="as-cookie-pref-item__top">
                  <strong>3. Analítica Estadística Anónima</strong>
                  <input type="checkbox" id="chk-cookie-analiticas" ${estadoActual.analiticas ? 'checked' : ''} />
                </div>
                <span class="as-cookie-pref-item__desc">
                  Nos ayudan a medir de forma agregada qué proyectos, leyes e informes semanales son más consultados por país sin crear perfiles publicitarios invasivos.
                </span>
              </label>

              <label class="as-cookie-pref-item">
                <div class="as-cookie-pref-item__top">
                  <strong>4. Multimedia y Contenidos Externos</strong>
                  <input type="checkbox" id="chk-cookie-multimedia" ${estadoActual.multimedia ? 'checked' : ''} />
                </div>
                <span class="as-cookie-pref-item__desc">
                  Habilitan la reproducción fluida de videos documentales embebidos (ej. YouTube en la Biblioteca del Agua) y mapas interactivos externos.
                </span>
              </label>
            </div>
          `
              : ''
          }

          <div class="as-cookie-popout__actions">
            <button type="button" class="as-cookie-btn as-cookie-btn--accept" id="btn-cookie-accept-all">
              ✓ Aceptar todas las cookies
            </button>
            <button type="button" class="as-cookie-btn as-cookie-btn--reject" id="btn-cookie-reject-optional">
              Rechazar no esenciales
            </button>
            ${
              mostrarPanelDetallado
                ? `
              <button type="button" class="as-cookie-btn as-cookie-btn--save" id="btn-cookie-save-custom">
                💾 Guardar mi selección
              </button>
            `
                : `
              <button type="button" class="as-cookie-btn as-cookie-btn--config" id="btn-cookie-open-config">
                ⚙️ Configurar preferencias
              </button>
            `
            }
          </div>
        </div>
      </div>
    `;

    const cerrarPopout = () => {
      if (rootEl) rootEl.innerHTML = '';
    };

    document.getElementById('btn-cookie-accept-all')?.addEventListener('click', () => {
      guardarPreferenciasCookies({
        preferencias: true,
        analiticas: true,
        multimedia: true
      });
      cerrarPopout();
    });

    document.getElementById('btn-cookie-reject-optional')?.addEventListener('click', () => {
      guardarPreferenciasCookies({
        preferencias: false,
        analiticas: false,
        multimedia: false
      });
      cerrarPopout();
    });

    document.getElementById('btn-cookie-open-config')?.addEventListener('click', () => {
      mostrarPanelDetallado = true;
      render();
    });

    document.getElementById('btn-cookie-save-custom')?.addEventListener('click', () => {
      const pref = (document.getElementById('chk-cookie-preferencias') as HTMLInputElement)?.checked ?? false;
      const ana = (document.getElementById('chk-cookie-analiticas') as HTMLInputElement)?.checked ?? false;
      const mul = (document.getElementById('chk-cookie-multimedia') as HTMLInputElement)?.checked ?? false;

      guardarPreferenciasCookies({
        preferencias: pref,
        analiticas: ana,
        multimedia: mul
      });
      cerrarPopout();
    });
  };

  render();
}
