<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import '../pages/mapa.css';

interface PickerBridgeMessage {
  source?: string;
  type?: string;
  evento?: string;
  payload?: {
    lat?: number;
    lng?: number;
    ciudad?: string;
    pais?: string;
  };
}

const route = useRoute();
const router = useRouter();

const mapaBaseUrl = (
  (import.meta.env.VITE_MAPA_URL as string | undefined) || 'http://localhost:3000'
).replace(/\/+$/, '');

const mapaExpectedOrigin = (() => {
  try {
    return new URL(mapaBaseUrl).origin;
  } catch {
    return 'http://localhost:3000';
  }
})();

const pickerIframeUrl = computed(() => {
  const params = new URLSearchParams();
  params.set('embed', '1');

  const pais = typeof route.query.pais === 'string' ? route.query.pais.trim() : '';
  if (pais) params.set('pais', pais.toUpperCase());

  return `${mapaBaseUrl}/picker.html?${params.toString()}`;
});

function handlePickerBridgeMessage(event: MessageEvent): void {
  if (event.origin !== mapaExpectedOrigin && event.origin !== window.location.origin) {
    return;
  }
  const data = event.data as PickerBridgeMessage | null;
  if (!data || typeof data !== 'object' || data.source !== 'agua-segura-visor') {
    return;
  }
  const eventName = data.type || data.evento;
  if (eventName === 'coordenadas_elegidas' && data.payload?.lat && data.payload?.lng) {
    const { lat, lng } = data.payload;
    sessionStorage.setItem('aguasegura_coordenadas_elegidas', JSON.stringify(data.payload));
    if (route.query.retorno === 'panel') {
      router.push({ path: '/panel', query: { lat: String(lat), lng: String(lng) } });
    }
  }
}

onMounted(() => {
  window.addEventListener('message', handlePickerBridgeMessage);
});

onUnmounted(() => {
  window.removeEventListener('message', handlePickerBridgeMessage);
});
</script>

<template>
  <section class="as-mapa-embed-shell" aria-label="Ubicar proyecto en el mapa">
    <iframe
      :src="pickerIframeUrl"
      class="as-mapa-embed-iframe"
      title="Ubicar Proyecto Agua Segura"
      allow="geolocation"
    />
  </section>
</template>
