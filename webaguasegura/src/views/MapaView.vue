<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import '../pages/mapa.css';

interface BridgeMessage {
  source?: string;
  type?: string;
  evento?: string;
  payload?: {
    id?: string;
    codigo?: string;
    noticia_slug?: string;
    slug?: string;
    iso?: string;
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

const mapaIframeUrl = computed(() => {
  const params = new URLSearchParams();
  params.set('embed', '1');
  params.set('filtros', '1');

  const pais = typeof route.query.pais === 'string' ? route.query.pais.trim() : '';
  const capa = typeof route.query.capa === 'string' ? route.query.capa.trim() : '';
  const idea = typeof route.query.idea === 'string' ? route.query.idea.trim() : '';
  const modo = typeof route.query.modo === 'string' ? route.query.modo.trim() : '';

  if (pais) params.set('pais', pais.toUpperCase());
  if (capa) params.set('capa', capa);
  if (idea) params.set('idea', idea);
  if (modo) params.set('modo', modo);

  return `${mapaBaseUrl}/map.html?${params.toString()}`;
});

function handleBridgeMessage(event: MessageEvent): void {
  if (event.origin !== mapaExpectedOrigin && event.origin !== window.location.origin) {
    return;
  }

  const data = event.data as BridgeMessage | null;
  if (!data || typeof data !== 'object' || data.source !== 'agua-segura-visor') {
    return;
  }

  const eventName = data.type || data.evento;
  const payload = data.payload || {};

  if (eventName === 'abrir_historia') {
    const slug = payload.noticia_slug || payload.slug;
    if (slug) {
      router.push({ path: '/noticia', query: { slug } });
    }
    return;
  }

  if (eventName === 'punto_tocado' && payload.noticia_slug) {
    // El visor muestra la tarjeta/popup; si el usuario abre la historia llega 'abrir_historia'
  }
}

onMounted(() => {
  window.addEventListener('message', handleBridgeMessage);
});

onUnmounted(() => {
  window.removeEventListener('message', handleBridgeMessage);
});
</script>

<template>
  <section class="as-mapa-embed-shell" aria-label="Mapa Interactivo de Agua Segura">
    <iframe
      :src="mapaIframeUrl"
      class="as-mapa-embed-iframe"
      title="Mapa Interactivo Agua Segura"
      allow="geolocation"
    />
  </section>
</template>
