<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, watch } from 'vue';
import '../pages/legal.css';
import { DOCUMENTOS_LEGALES, renderGestorCookiesEnVivo } from '../pages/legal';
import {
  guardarPreferenciasCookies,
  revocarConsentimientoCookies,
  abrirModalConfiguracionCookies
} from '../components/banner-cookies';
import { eliminarSuscripcionYDatosPorCorreo } from '../core/db';
import { escaparTexto } from '../core/firebase';

const props = withDefaults(
  defineProps<{
    tipo?: string;
  }>(),
  {
    tipo: 'terminos'
  }
);

const docType = computed(() =>
  props.tipo === 'terminos-y-condiciones' ? 'terminos' : props.tipo || 'terminos'
);

const doc = computed(() => DOCUMENTOS_LEGALES[docType.value] || DOCUMENTOS_LEGALES.terminos);

function actualizarCajaCookies(): void {
  const cookiesManagerBox = document.getElementById('cookies-live-manager-box');
  if (!cookiesManagerBox) return;

  cookiesManagerBox.innerHTML = renderGestorCookiesEnVivo();

  document.getElementById('legal-btn-accept-all')?.addEventListener('click', () => {
    guardarPreferenciasCookies({ preferencias: true, analiticas: true, multimedia: true });
    actualizarCajaCookies();
  });

  document.getElementById('legal-btn-reject-opt')?.addEventListener('click', () => {
    guardarPreferenciasCookies({ preferencias: false, analiticas: false, multimedia: false });
    actualizarCajaCookies();
  });

  document.getElementById('legal-btn-open-modal')?.addEventListener('click', () => {
    abrirModalConfiguracionCookies();
  });

  document.getElementById('legal-btn-revoke')?.addEventListener('click', () => {
    revocarConsentimientoCookies();
    actualizarCajaCookies();
    abrirModalConfiguracionCookies();
  });
}

function bindInteractiveBoxes(): void {
  actualizarCajaCookies();

  const privacyForm = document.getElementById('privacy-remove-email-form') as HTMLFormElement | null;
  const privacyFeedback = document.getElementById('privacy-remove-feedback');
  privacyForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(privacyForm);
    const correo = String(fd.get('correo') || '').trim();
    if (!correo) return;
    const res = eliminarSuscripcionYDatosPorCorreo(correo);
    if (privacyFeedback) {
      privacyFeedback.innerHTML = `
        <div class="as-alert as-alert--success" style="margin-top:0.85rem;">
          ✅ El correo <strong>${escaparTexto(correo)}</strong> fue eliminado correctamente (${res.eliminados.join(', ') || 'Dado de baja'}).
        </div>
      `;
    }
    privacyForm.reset();
  });
}

watch(
  () => docType.value,
  async () => {
    await nextTick();
    bindInteractiveBoxes();
  }
);

onMounted(() => {
  bindInteractiveBoxes();
  window.addEventListener('aguasegura:cookies-actualizadas', actualizarCajaCookies);
});

onUnmounted(() => {
  window.removeEventListener('aguasegura:cookies-actualizadas', actualizarCajaCookies);
});
</script>

<template>
  <section class="as-section">
    <div class="as-container">
      <div class="as-legal-doc-card">
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:1.5rem;">
          <RouterLink
            to="/terminos"
            class="as-btn as-btn--sm"
            :class="docType === 'terminos' ? 'as-btn--primary' : 'as-btn--secondary'"
          >
            Términos y condiciones
          </RouterLink>
          <RouterLink
            to="/privacidad"
            class="as-btn as-btn--sm"
            :class="docType === 'privacidad' ? 'as-btn--primary' : 'as-btn--secondary'"
          >
            Política de privacidad
          </RouterLink>
          <RouterLink
            to="/cookies"
            class="as-btn as-btn--sm"
            :class="docType === 'cookies' ? 'as-btn--primary' : 'as-btn--secondary'"
          >
            Política de cookies
          </RouterLink>
          <RouterLink
            to="/moderacion"
            class="as-btn as-btn--sm"
            :class="docType === 'moderacion' ? 'as-btn--primary' : 'as-btn--secondary'"
          >
            Moderación y fuentes
          </RouterLink>
        </div>

        <article class="as-card" style="padding:2.5rem;">
          <span class="as-eyebrow">
            MARCO LEGAL INTERNACIONAL (SUDAMÉRICA · ESPAÑA · UNIÓN EUROPEA) · ACTUALIZADO: {{ doc.actualizado }}
          </span>
          <h1>{{ doc.titulo }}</h1>
          <p style="color:var(--color-texto-secundario);font-size:1.05rem;margin:0.5rem 0 2rem;">
            {{ doc.subtitulo }}
          </p>
          <div class="as-story-body" v-html="doc.cuerpoHtml" />
        </article>
      </div>
    </div>
  </section>
</template>
