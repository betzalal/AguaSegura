<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { inicializarPaises } from '../pages/paises';
import '../pages/paises.css';

interface BridgeMessage {
  source?: string;
  type?: string;
  evento?: string;
  payload?: {
    noticia_slug?: string;
    slug?: string;
  };
}

const rootRef = ref<HTMLElement | null>(null);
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

function handleRankingBridgeMessage(event: MessageEvent): void {
  if (event.origin !== mapaExpectedOrigin && event.origin !== window.location.origin) {
    return;
  }

  const data = event.data as BridgeMessage | null;
  if (!data || typeof data !== 'object' || data.source !== 'agua-segura-visor') {
    return;
  }

  const eventName = data.type || data.evento;
  if (eventName === 'abrir_historia') {
    const slug = data.payload?.noticia_slug || data.payload?.slug;
    if (slug) {
      router.push({ path: '/noticia', query: { slug } });
    }
  }
}

function montarContadoresAnchoCompleto(root: HTMLElement): void {
  const secComparacion = root.querySelector('#comparacion-regional-api');
  const container = secComparacion?.querySelector('.as-container');
  const grid = container?.querySelector('.as-grid-2');
  if (!container || !grid) return;

  const cards = grid.querySelectorAll(':scope > .as-card');
  const guiaCard = cards.length > 1 ? cards[1] : null;

  const embedCard = document.createElement('div');
  embedCard.className = 'as-card as-ranking-embed-card';

  const iframe = document.createElement('iframe');
  iframe.src = `${mapaBaseUrl}/ranking.html?embed=1`;
  iframe.className = 'as-ranking-embed-iframe';
  iframe.title = 'Comparador Regional (-5 a +5) Agua Segura';
  iframe.loading = 'lazy';
  embedCard.appendChild(iframe);

  container.innerHTML = '';
  container.appendChild(embedCard);

  if (guiaCard) {
    guiaCard.classList.add('as-ranking-guide-card');
    container.appendChild(guiaCard);
  }
}

onMounted(() => {
  if (rootRef.value) {
    inicializarPaises(rootRef.value);
    montarContadoresAnchoCompleto(rootRef.value);
  }
  window.addEventListener('message', handleRankingBridgeMessage);
});

onUnmounted(() => {
  window.removeEventListener('message', handleRankingBridgeMessage);
});
</script>

<template>
  <div ref="rootRef" />
</template>
