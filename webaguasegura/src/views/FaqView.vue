<script setup lang="ts">
import { ref, onMounted } from 'vue';
import '../pages/faq.css';
import { renderAcordeonFaq, bindAcordeonEvents } from '../components/acordeon';

const acordeonContainerRef = ref<HTMLElement | null>(null);
const acordeonHtml = renderAcordeonFaq();

onMounted(() => {
  if (acordeonContainerRef.value) {
    bindAcordeonEvents(acordeonContainerRef.value);
  }
});
</script>

<template>
  <section class="as-section as-section--white">
    <div class="as-container">
      <div class="as-section-header as-section-header--center">
        <span class="as-eyebrow">CENTRO DE AYUDA DE AGUA SEGURA</span>
        <h1>Preguntas Frecuentes (FAQ)</h1>
        <p class="as-section-subtitle">
          Respuestas claras sobre el observatorio hídrico, las capas del mapa, la barra de adopción regional y cómo participar desde tu país.
        </p>
      </div>

      <div ref="acordeonContainerRef" style="max-width:880px;margin:0 auto;" v-html="acordeonHtml" />

      <div
        class="as-card"
        style="max-width:880px;margin:2.5rem auto 0;text-align:center;background:var(--color-blanco-hueso);"
      >
        <h3>¿No encontraste la respuesta que buscabas?</h3>
        <p style="color:var(--color-texto-secundario);margin:0.4rem 0 1.15rem;">
          Escríbenos directamente y nuestro equipo editorial o técnico te orientará.
        </p>
        <RouterLink to="/contacto" class="as-btn as-btn--primary as-btn--sm">Ir a Contacto →</RouterLink>
      </div>
    </div>
  </section>
</template>
