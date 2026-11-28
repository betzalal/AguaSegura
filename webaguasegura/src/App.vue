<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppHeader from './components/AppHeader.vue';
import AppFooter from './components/AppFooter.vue';
import BannerCookies from './components/BannerCookies.vue';
import ModalHistoria from './components/ModalHistoria.vue';

const route = useRoute();
const router = useRouter();

const hideHeader = computed(() => Boolean(route.meta.hideHeader));
const hideFooter = computed(() => Boolean(route.meta.hideFooter));
const activeNav = computed(() => (route.meta.activeNav as string) || '');
const headerRevealOnScroll = computed(() => Boolean(route.meta.headerRevealOnScroll));
const showSubscribeBand = computed(() => route.meta.showSubscribeBand !== false);

/**
 * Intercepta clics en enlaces internos <a> generados dinámicamente en HTML strings
 * (ej. popups de Leaflet, tarjetas de noticia, acordeón FAQ) para navegar vía Vue Router
 * sin recargar la página.
 */
function manejarClicEnlaceInterno(e: MouseEvent): void {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
    return;
  }
  const target = e.target as HTMLElement | null;
  const anchor = target?.closest('a') as HTMLAnchorElement | null;
  if (!anchor) return;
  if (anchor.target && anchor.target !== '_self') return;
  if (anchor.hasAttribute('download')) return;

  const href = anchor.getAttribute('href');
  if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;

  try {
    const url = new URL(anchor.href, window.location.origin);
    if (url.origin !== window.location.origin) return;
    e.preventDefault();
    router.push(`${url.pathname}${url.search}${url.hash}`);
  } catch {
    // Ignorar URLs inválidas
  }
}

onMounted(() => {
  document.addEventListener('click', manejarClicEnlaceInterno);
});

onUnmounted(() => {
  document.removeEventListener('click', manejarClicEnlaceInterno);
});
</script>

<template>
  <div class="as-app-shell">
    <AppHeader
      v-if="!hideHeader"
      :pagina-activa="activeNav"
      :ocultar-hasta-scroll="headerRevealOnScroll"
    />

    <main id="app-main">
      <RouterView />
    </main>

    <AppFooter
      v-if="!hideFooter && route.path !== '/mapa' && route.path !== '/ubicar-proyecto'"
      :mostrar-banda-suscripcion="showSubscribeBand"
    />

    <BannerCookies />
    <ModalHistoria />
  </div>
</template>

<style>
.as-app-shell {
  --header-height: 77px;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
</style>
