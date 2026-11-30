<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import './header.css';
import { obtenerUsuarioActual, cerrarSesion, sincronizarPerfilConBackend, esUsuarioSuperadmin } from '../core/auth';
import { getFirebaseIdToken } from '../core/api';
import { ETIQUETAS_ROL, puedeAccederAlPanel } from '../core/roles';
import type { Usuario } from '../core/tipos';

const props = withDefaults(
  defineProps<{
    paginaActiva?: string;
    ocultarHastaScroll?: boolean;
  }>(),
  {
    paginaActiva: '',
    ocultarHastaScroll: false
  }
);

const router = useRouter();
const route = useRoute();

const usuario = ref<Usuario | null>(obtenerUsuarioActual());
const searchQuery = ref('');
const isUserMenuOpen = ref(false);
const isMobileOpen = ref(false);
const isScrolledVisible = ref(false);

const navItems = [
  { id: 'inicio', label: 'Inicio', to: '/' },
  {
    id: 'mapa',
    label: 'Mapa',
    to: '/mapa',
    children: [
      { label: '🗺️ Mapa Interactivo', to: '/mapa' },
      { label: '📍 Ubicar proyecto', to: '/ubicar-proyecto' }
    ]
  },
  { id: 'paises', label: 'Países', to: '/paises' },
  { id: 'noticias', label: 'Noticias', to: '/noticias' },
  { id: 'quienes', label: 'Quiénes son parte', to: '/quienes-son-parte' }
];

const iniciales = computed(() => {
  if (!usuario.value) return '';
  return `${usuario.value.nombre.charAt(0)}${usuario.value.apellido.charAt(0)}`.toUpperCase();
});

const esColaboradorOPanel = computed(() => {
  return usuario.value ? puedeAccederAlPanel(usuario.value) : false;
});

const esMasterAdmin = computed(() => {
  return esUsuarioSuperadmin(usuario.value);
});

function refrescarUsuario(): void {
  usuario.value = obtenerUsuarioActual();
}

function actualizarVisibilidadPorScroll(): void {
  if (!props.ocultarHastaScroll) {
    isScrolledVisible.value = false;
    return;
  }
  isScrolledVisible.value = window.scrollY > 36;
}

function onSearchSubmit(): void {
  const q = searchQuery.value.trim();
  isMobileOpen.value = false;
  router.push({ path: '/buscar', query: q ? { q } : {} });
}

function onLogout(): void {
  cerrarSesion();
  isUserMenuOpen.value = false;
  isMobileOpen.value = false;
  refrescarUsuario();
  router.push('/');
}

function onDocumentClick(): void {
  isUserMenuOpen.value = false;
}

watch(
  () => route.fullPath,
  () => {
    isMobileOpen.value = false;
    isUserMenuOpen.value = false;
    document.body.classList.remove('is-reading-book-scrolled');
    actualizarVisibilidadPorScroll();
  }
);

watch(
  () => props.ocultarHastaScroll,
  () => {
    actualizarVisibilidadPorScroll();
  }
);

onMounted(() => {
  refrescarUsuario();
  if (getFirebaseIdToken()) {
    sincronizarPerfilConBackend().then((u) => {
      if (u) usuario.value = u;
    });
  }
  actualizarVisibilidadPorScroll();
  window.addEventListener('aguasegura:auth-change', refrescarUsuario);
  window.addEventListener('scroll', actualizarVisibilidadPorScroll, { passive: true });
  document.addEventListener('click', onDocumentClick);
});

onUnmounted(() => {
  window.removeEventListener('aguasegura:auth-change', refrescarUsuario);
  window.removeEventListener('scroll', actualizarVisibilidadPorScroll);
  document.removeEventListener('click', onDocumentClick);
});
</script>

<template>
  <header
    id="site-header"
    class="as-header"
    :class="{
      'as-header--reveal-on-scroll': ocultarHastaScroll,
      'is-scrolled-visible': ocultarHastaScroll && isScrolledVisible,
      'is-mobile-open': isMobileOpen
    }"
  >
    <div class="as-container as-header__inner">
      <RouterLink to="/" class="as-brand" aria-label="Agua Segura - Inicio">
        <img
          src="/logos/logoconletras.png"
          alt="Agua Segura"
          class="as-brand__logo-full"
          style="height:42px;width:auto;object-fit:contain;display:block;"
        />
      </RouterLink>

      <nav class="as-nav" aria-label="Navegación principal">
        <template v-for="item in navItems" :key="item.id">
          <div v-if="item.children" class="as-nav__dropdown">
            <RouterLink
              :to="item.to"
              class="as-nav__link as-nav__link--has-menu"
              :class="{ 'is-active': paginaActiva === item.id }"
              @click="isMobileOpen = false"
            >
              {{ item.label }} <span class="as-nav__caret">▾</span>
            </RouterLink>
            <div class="as-nav__submenu" role="menu">
              <RouterLink
                v-for="sub in item.children"
                :key="sub.to"
                :to="sub.to"
                class="as-nav__submenu-link"
                @click="isMobileOpen = false"
              >
                {{ sub.label }}
              </RouterLink>
            </div>
          </div>

          <RouterLink
            v-else
            :to="item.to"
            class="as-nav__link"
            :class="{ 'is-active': paginaActiva === item.id }"
            @click="isMobileOpen = false"
          >
            {{ item.label }}
          </RouterLink>
        </template>
      </nav>

      <div class="as-header__actions">
        <form id="header-search-form" class="as-header-search" role="search" @submit.prevent="onSearchSubmit">
          <span class="as-header-search__icon">🔍</span>
          <input
            v-model="searchQuery"
            type="search"
            name="q"
            class="as-header-search__input"
            placeholder="Buscar país, proyecto..."
            aria-label="Buscar en Agua Segura"
          />
        </form>

        <div
          v-if="usuario"
          id="header-user-menu"
          class="as-user-menu"
          :class="{ 'is-open': isUserMenuOpen }"
        >
          <button
            id="header-user-trigger"
            type="button"
            class="as-user-trigger"
            :aria-expanded="isUserMenuOpen ? 'true' : 'false'"
            @click.stop="isUserMenuOpen = !isUserMenuOpen"
          >
            <span class="as-user-avatar">
              <img
                v-if="usuario.fotoUrl"
                :src="usuario.fotoUrl"
                :alt="usuario.nombre"
                style="width:100%;height:100%;object-fit:cover;border-radius:50%;"
              />
              <template v-else>{{ iniciales }}</template>
            </span>
            <span>{{ usuario.nombre }}</span>
            <span style="font-size:0.7rem;color:var(--color-texto-secundario);">▼</span>
          </button>

          <div class="as-user-dropdown" role="menu">
            <div class="as-user-dropdown__head">
              <div style="font-weight:700;font-size:0.88rem;color:var(--color-azul-profundo);">
                {{ usuario.nombre }} {{ usuario.apellido }}
              </div>
              <div style="font-size:0.76rem;color:var(--color-texto-secundario);">
                {{ usuario.correo }}
              </div>
              <span class="as-user-dropdown__role">{{ ETIQUETAS_ROL[usuario.rol] }}</span>
            </div>

            <RouterLink to="/cuenta" class="as-user-dropdown__item">
              👤 Mi cuenta
            </RouterLink>
            <RouterLink
              v-if="esMasterAdmin"
              to="/admin"
              class="as-user-dropdown__item"
              style="font-weight:700;color:#9333ea;background:rgba(238,242,255,0.7);"
            >
              👑 Consola Maestra (PIN 1967)
            </RouterLink>
            <RouterLink
              to="/post-editor"
              class="as-user-dropdown__item"
              style="font-weight:700;color:var(--color-azul-profundo);"
            >
              ✍️ Crear publicación (Editor)
            </RouterLink>
            <RouterLink v-if="esColaboradorOPanel" to="/panel" class="as-user-dropdown__item">
              🎛️ Mi panel ({{ usuario.paisesAsignados.join(', ') || 'Global' }})
            </RouterLink>
            <RouterLink v-else to="/cuenta#solicitar-rol" class="as-user-dropdown__item">
              🌍 Ser colaborador de mi país
            </RouterLink>

            <button
              id="header-logout-btn"
              type="button"
              class="as-user-dropdown__item"
              style="color:var(--color-espectro-izq);"
              @click="onLogout"
            >
              🚪 Salir
            </button>
          </div>
        </div>

        <RouterLink v-else to="/ingresar" class="as-btn as-btn--primary as-btn--sm">
          Ingresar
        </RouterLink>

        <button
          id="mobile-nav-toggle"
          type="button"
          class="as-mobile-toggle"
          aria-label="Abrir menú"
          @click="isMobileOpen = !isMobileOpen"
        >
          ☰
        </button>
      </div>
    </div>
  </header>
</template>
