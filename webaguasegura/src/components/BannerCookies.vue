<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import './banner-cookies.css';
import {
  obtenerPreferenciasCookies,
  guardarPreferenciasCookies
} from './banner-cookies';

const visible = ref(false);
const mostrarPanelDetallado = ref(false);

const prefPreferencias = ref(true);
const prefAnaliticas = ref(true);
const prefMultimedia = ref(true);

function cargarEstado(forzarAperturaModal = false): void {
  const existente = obtenerPreferenciasCookies();
  if (existente && !forzarAperturaModal) {
    visible.value = false;
    return;
  }

  if (existente) {
    prefPreferencias.value = existente.preferencias;
    prefAnaliticas.value = existente.analiticas;
    prefMultimedia.value = existente.multimedia;
  } else {
    prefPreferencias.value = true;
    prefAnaliticas.value = true;
    prefMultimedia.value = true;
  }

  mostrarPanelDetallado.value = forzarAperturaModal;
  visible.value = true;
}

function aceptarTodas(): void {
  guardarPreferenciasCookies({
    preferencias: true,
    analiticas: true,
    multimedia: true
  });
  visible.value = false;
}

function rechazarOpcionales(): void {
  guardarPreferenciasCookies({
    preferencias: false,
    analiticas: false,
    multimedia: false
  });
  visible.value = false;
}

function guardarSeleccion(): void {
  guardarPreferenciasCookies({
    preferencias: prefPreferencias.value,
    analiticas: prefAnaliticas.value,
    multimedia: prefMultimedia.value
  });
  visible.value = false;
}

function onAbrirConfig(): void {
  cargarEstado(true);
}

onMounted(() => {
  cargarEstado(false);
  window.addEventListener('aguasegura:abrir-config-cookies', onAbrirConfig);
});

onUnmounted(() => {
  window.removeEventListener('aguasegura:abrir-config-cookies', onAbrirConfig);
});
</script>

<template>
  <div v-if="visible" id="as-cookie-consent-root">
    <div
      class="as-cookie-popout-wrap"
      :class="{ 'is-modal-open': mostrarPanelDetallado }"
      role="dialog"
      aria-modal="false"
      aria-labelledby="as-cookie-title"
    >
      <div class="as-cookie-popout">
        <div class="as-cookie-popout__header">
          <div class="as-cookie-popout__badge-row">
            <span class="as-cookie-popout__badge">
              🍪 PRIVACIDAD TRANSPARENTE · SUDAMÉRICA, ESPAÑA Y UE (RGPD / LGPD)
            </span>
          </div>
          <h3 id="as-cookie-title" class="as-cookie-popout__title">
            Tu privacidad y el control de tus datos en Agua Segura
          </h3>
          <p class="as-cookie-popout__desc">
            Utilizamos cookies técnicas necesarias para que el observatorio, el mapa interactivo y tu sesión funcionen de forma segura. Con tu consentimiento, también empleamos almacenamiento de preferencias, analítica estadística anónima y reproductores multimedia (como los videos educativos en Biblioteca). Cumplimos con las normativas de protección de datos de <strong>toda Sudamérica</strong> (LGPD Brasil, Leyes de Argentina, Perú, Colombia, Chile, Ecuador, Uruguay, Bolivia, Paraguay) y con el <strong>RGPD / LSSI-CE de España y la Unión Europea</strong>.
            Puedes consultar todos los detalles en nuestra <RouterLink to="/cookies">Política de Cookies</RouterLink>, <RouterLink to="/privacidad">Política de Privacidad</RouterLink> y <RouterLink to="/moderacion">Moderación y Fuentes</RouterLink>.
          </p>
        </div>

        <div v-if="mostrarPanelDetallado" class="as-cookie-preferences-grid">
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
              <input id="chk-cookie-preferencias" v-model="prefPreferencias" type="checkbox" />
            </div>
            <span class="as-cookie-pref-item__desc">
              Permiten recordar si ya visitaste la página de bienvenida, tus noticias o libros guardados en marcadores y el país seleccionado por defecto en las matrices comparativas.
            </span>
          </label>

          <label class="as-cookie-pref-item">
            <div class="as-cookie-pref-item__top">
              <strong>3. Analítica Estadística Anónima</strong>
              <input id="chk-cookie-analiticas" v-model="prefAnaliticas" type="checkbox" />
            </div>
            <span class="as-cookie-pref-item__desc">
              Nos ayudan a medir de forma agregada qué proyectos, leyes e informes semanales son más consultados por país sin crear perfiles publicitarios invasivos.
            </span>
          </label>

          <label class="as-cookie-pref-item">
            <div class="as-cookie-pref-item__top">
              <strong>4. Multimedia y Contenidos Externos</strong>
              <input id="chk-cookie-multimedia" v-model="prefMultimedia" type="checkbox" />
            </div>
            <span class="as-cookie-pref-item__desc">
              Habilitan la reproducción fluida de videos documentales embebidos (ej. YouTube en la Biblioteca del Agua) y mapas interactivos externos.
            </span>
          </label>
        </div>

        <div class="as-cookie-popout__actions">
          <button
            id="btn-cookie-accept-all"
            type="button"
            class="as-cookie-btn as-cookie-btn--accept"
            @click="aceptarTodas"
          >
            ✓ Aceptar todas las cookies
          </button>
          <button
            id="btn-cookie-reject-optional"
            type="button"
            class="as-cookie-btn as-cookie-btn--reject"
            @click="rechazarOpcionales"
          >
            Rechazar no esenciales
          </button>
          <button
            v-if="mostrarPanelDetallado"
            id="btn-cookie-save-custom"
            type="button"
            class="as-cookie-btn as-cookie-btn--save"
            @click="guardarSeleccion"
          >
            💾 Guardar mi selección
          </button>
          <button
            v-else
            id="btn-cookie-open-config"
            type="button"
            class="as-cookie-btn as-cookie-btn--config"
            @click="mostrarPanelDetallado = true"
          >
            ⚙️ Configurar preferencias
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
