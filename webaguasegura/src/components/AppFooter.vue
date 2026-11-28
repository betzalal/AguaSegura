<script setup lang="ts">
import { ref, computed } from 'vue';
import './footer.css';
import { guardarSuscriptor, obtenerPaises } from '../core/db';
import { abrirModalConfiguracionCookies } from './banner-cookies';

withDefaults(
  defineProps<{
    mostrarBandaSuscripcion?: boolean;
  }>(),
  {
    mostrarBandaSuscripcion: true
  }
);

const paises = computed(() => obtenerPaises());

const nombre = ref('');
const apellido = ref('');
const correo = ref('');
const paisIso = ref('');
const consentimiento = ref(false);
const websiteHp = ref('');
const feedback = ref<{ ok: boolean; mensaje: string } | null>(null);

function onSubscribeSubmit(): void {
  if (websiteHp.value) return; // Honeypot anti-spam

  const res = guardarSuscriptor({
    nombre: nombre.value.trim(),
    apellido: apellido.value.trim(),
    correo: correo.value.trim(),
    paisIso: paisIso.value.trim(),
    consentimiento: consentimiento.value
  });

  feedback.value = res;
  if (res.ok) {
    nombre.value = '';
    apellido.value = '';
    correo.value = '';
    paisIso.value = '';
    consentimiento.value = false;
  }
}

function abrirCookies(): void {
  abrirModalConfiguracionCookies();
}
</script>

<template>
  <div id="app-footer">
    <section v-if="mostrarBandaSuscripcion" class="as-subscribe-band" aria-label="Suscripción al boletín">
      <div class="as-container">
        <div class="as-subscribe-band__grid">
          <div>
            <h2>¿Quieres ser parte?</h2>
            <p style="font-size:1.15rem;opacity:0.92;">No dudes más. Recibe los avances hídricos de Sudamérica.</p>
          </div>
          <form id="footer-subscribe-form" class="as-subscribe-form" novalidate @submit.prevent="onSubscribeSubmit">
            <input v-model="websiteHp" type="text" name="website_hp" style="display:none" tabindex="-1" autocomplete="off" />
            <div class="as-subscribe-form__fields">
              <input v-model="nombre" type="text" name="nombre" class="as-subscribe-input" placeholder="Nombre *" required />
              <input v-model="apellido" type="text" name="apellido" class="as-subscribe-input" placeholder="Apellido *" required />
              <input v-model="correo" type="email" name="correo" class="as-subscribe-input" placeholder="Email *" required />
              <select v-model="paisIso" name="paisIso" class="as-subscribe-input" aria-label="País (opcional)">
                <option value="">País (opcional)</option>
                <option v-for="p in paises" :key="p.iso2" :value="p.iso2">{{ p.nombre }}</option>
              </select>
              <button type="submit" class="as-btn" style="background:#0B1F33;color:#ffffff;">
                Suscribirme
              </button>
            </div>
            <label class="as-subscribe-consent">
              <input v-model="consentimiento" type="checkbox" name="consentimiento" required />
              <span>Acepto recibir novedades de Agua Segura y la <RouterLink to="/privacidad">política de privacidad</RouterLink>.</span>
            </label>
            <div id="footer-subscribe-feedback" aria-live="polite">
              <div
                v-if="feedback"
                class="as-alert"
                :class="feedback.ok ? 'as-alert--success' : 'as-alert--error'"
                style="margin-top:0.75rem;"
              >
                {{ feedback.mensaje }}
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>

    <footer class="as-footer">
      <div class="as-container">
        <div class="as-footer__grid">
          <div>
            <RouterLink to="/" class="as-brand">
              <img
                src="/logos/logoconletras.png"
                alt="Agua Segura"
                class="as-brand__logo-full"
                style="height:48px;width:auto;object-fit:contain;display:block;"
              />
            </RouterLink>
            <p class="as-footer__brand-desc">
              Agua Segura trabaja para dar una visión global sobre los problemas actuales del agua y las soluciones disponibles hoy en día. Nuestro objetivo es ayudarte a obtener agua segura en tu hogar, permitiéndote ahorrar dinero mientras contribuyes a un futuro sostenible.
            </p>
          </div>

          <div>
            <h3 class="as-footer__col-title">AGUA SEGURA</h3>
            <ul class="as-footer__links">
              <li><RouterLink to="/biblioteca">Biblioteca del Agua</RouterLink></li>
              <li><RouterLink to="/biblioteca?tema=metodos">Métodos</RouterLink></li>
              <li><RouterLink to="/biblioteca?tema=familia">Para mi familia</RouterLink></li>
              <li><RouterLink to="/biblioteca?tema=comunidad">Para mi comunidad</RouterLink></li>
              <li><RouterLink to="/biblioteca?tema=ciudad">Para mi ciudad</RouterLink></li>
              <li><RouterLink to="/biblioteca?tema=trabajo">Para mi lugar de trabajo</RouterLink></li>
            </ul>
          </div>

          <div>
            <h3 class="as-footer__col-title">PROYECTOS</h3>
            <ul class="as-footer__links">
              <li><RouterLink to="/ubicar-proyecto">Ubicar proyecto</RouterLink></li>
              <li><RouterLink to="/noticias?pais=BO">Red Agua Bolivia</RouterLink></li>
              <li><RouterLink to="/noticias">Agua segura para todos</RouterLink></li>
              <li><RouterLink to="/noticias?idea=gestion_cuencas">Mi agua, tu agua</RouterLink></li>
              <li><RouterLink to="/noticias?idea=cosecha_lluvia">Cosecha de agua de lluvia</RouterLink></li>
              <li><RouterLink to="/noticias?idea=riego_goteo">Riego por goteo</RouterLink></li>
            </ul>
          </div>

          <div>
            <h3 class="as-footer__col-title">QUIERO APOYAR</h3>
            <ul class="as-footer__links">
              <li><RouterLink to="/quienes-son-parte?tipo=empresa">Empresas</RouterLink></li>
              <li><RouterLink to="/quienes-son-parte?tipo=fundacion">Fundaciones</RouterLink></li>
              <li><RouterLink to="/quienes-son-parte?tipo=institucion">Instituciones</RouterLink></li>
              <li><RouterLink to="/contacto?motivo=otro">Donaciones</RouterLink></li>
            </ul>
          </div>

          <div>
            <h3 class="as-footer__col-title">NOSOTROS</h3>
            <ul class="as-footer__links">
              <li><RouterLink to="/nosotros">Nosotros · Sobre Agua Segura</RouterLink></li>
              <li><RouterLink to="/biblioteca">Biblioteca</RouterLink></li>
              <li><RouterLink to="/contacto">Contacto</RouterLink></li>
              <li><RouterLink to="/noticias">Noticias</RouterLink></li>
              <li><RouterLink to="/faq">FAQ</RouterLink></li>
              <li><RouterLink to="/privacidad">Privacidad</RouterLink></li>
              <li><RouterLink to="/terminos">Términos y condiciones</RouterLink></li>
              <li>
                <RouterLink to="/cuenta#baja-correo" style="color:var(--color-espectro-izq);font-weight:600;">
                  Dar de baja mi correo
                </RouterLink>
              </li>
            </ul>
          </div>
        </div>

        <div class="as-footer__bottom">
          <div>
            © 2026 <strong>aguasegura.org</strong> · Todos los derechos reservados · Impulsado por
            <a href="https://sawalife.com" target="_blank" rel="noopener"><strong>Sawalife</strong></a>
          </div>

          <div class="as-footer__legal-links">
            <RouterLink to="/terminos">Términos y condiciones</RouterLink>
            <RouterLink to="/privacidad">Política de privacidad</RouterLink>
            <RouterLink to="/cookies">Política de cookies</RouterLink>
            <RouterLink to="/moderacion">Moderación y fuentes</RouterLink>
            <button
              id="footer-open-cookies-btn"
              type="button"
              style="background:none;border:none;color:var(--color-verde-agua);font-family:var(--font-ui);font-size:0.82rem;font-weight:700;cursor:pointer;text-decoration:underline;padding:0;"
              @click="abrirCookies"
            >
              🍪 Configurar cookies
            </button>
          </div>

          <div class="as-footer__socials" aria-label="Redes sociales">
            <a href="https://facebook.com" target="_blank" rel="noopener" class="as-social-link" title="Facebook">f</a>
            <a href="https://instagram.com" target="_blank" rel="noopener" class="as-social-link" title="Instagram">ig</a>
            <a href="https://youtube.com" target="_blank" rel="noopener" class="as-social-link" title="YouTube">▶</a>
            <RouterLink to="/contacto" class="as-social-link" title="Contacto directo">💬</RouterLink>
          </div>
        </div>
      </div>
    </footer>
  </div>
</template>
