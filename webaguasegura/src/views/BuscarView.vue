<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import '../pages/buscar.css';
import { renderChipPais } from '../components/chip-pais';
import { renderPanelAnaliticasIniciativas } from '../components/panel-analiticas-iniciativas';
import { obtenerNoticias } from '../core/db';
import type { Noticia } from '../core/tipos';

const route = useRoute();
const terminoBusqueda = ref('');
const inputRef = ref<HTMLInputElement | null>(null);
const columnsRef = ref<HTMLElement | null>(null);

const analiticasHtml = computed(() => renderPanelAnaliticasIniciativas());

const resultados = computed(() =>
  obtenerNoticias({ busqueda: terminoBusqueda.value, soloPublicadas: true })
);

const listaProyectos = computed(() => resultados.value.filter((n) => n.tipo === 'proyecto'));
const listaPoliticas = computed(() => resultados.value.filter((n) => n.tipo === 'politica'));

const ejemplos = [
  { query: 'BO POL cabeceras', label: '⚡ BO - POL - cabeceras' },
  { query: 'PE PRY qochas', label: '⚡ PE - PRY - qochas' },
  { query: 'BR PRY cisternas', label: '⚡ BR - PRY - cisternas' },
  { query: 'CO POL paramos', label: '⚡ CO - POL - paramos' },
  { query: 'CL POL aguas-grises', label: '⚡ CL - POL - aguas-grises' },
  { query: 'AR POL riego', label: '⚡ AR - POL - riego' }
];

function formatFecha(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function tipoAbrev(not: Noticia): string {
  return not.tipo === 'politica' ? 'POL' : 'PRY';
}

function limpiarBusqueda(): void {
  terminoBusqueda.value = '';
  inputRef.value?.focus();
}

function aplicarEjemplo(q: string): void {
  terminoBusqueda.value = q;
  columnsRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function syncFromRoute(): void {
  terminoBusqueda.value = typeof route.query.q === 'string' ? route.query.q : '';
}

watch(() => route.query.q, syncFromRoute);
onMounted(syncFromRoute);
</script>

<template>
  <div>
    <section class="as-search-hero">
      <div class="as-container">
        <span class="as-eyebrow">CENTRO DE BÚSQUEDA Y MONITOREO HÍDRICO</span>
        <h1>Buscador de Soluciones y Políticas</h1>
        <p class="as-section-subtitle">
          Encuentra cualquier proyecto o ley en Sudamérica mediante nuestra fórmula rápida o por palabras clave.
        </p>

        <div class="as-search-bar-wrap">
          <input
            id="search-main-input"
            ref="inputRef"
            v-model="terminoBusqueda"
            type="search"
            class="as-search-input-lg"
            placeholder="🔍 Escribe país, tipo o palabras clave (ej: BO POL cabeceras, o BR PRY cisternas)..."
            aria-label="Buscar en la base de datos de Agua Segura"
          />
          <button id="btn-limpiar-busqueda" type="button" class="as-btn as-btn--secondary" @click="limpiarBusqueda">
            Limpiar
          </button>
        </div>

        <div class="as-search-formula-banner">
          <div class="as-search-formula-banner__header">
            💡 FÓRMULA DE BÚSQUEDA RÁPIDA: <code>[PAÍS] - [TIPO: PRY / POL] - [SLUG RESUMEN]</code>
          </div>
          <p style="font-size:0.83rem;color:var(--color-gris-pizarra);margin:0;">
            Usa la combinación exacta de país, tipo y tema para filtrar al instante.
          </p>
          <div class="as-search-formula-examples">
            <span style="font-size:0.75rem;font-weight:700;color:var(--color-texto-secundario);align-self:center;">
              Probar ejemplos:
            </span>
            <button
              v-for="ej in ejemplos"
              :key="ej.query"
              type="button"
              class="as-formula-chip"
              @click="aplicarEjemplo(ej.query)"
            >
              {{ ej.label }}
            </button>
          </div>
        </div>
      </div>
    </section>

    <div class="as-container">
      <div v-html="analiticasHtml" />

      <section ref="columnsRef" class="as-search-columns-layout" aria-label="Iniciativas hídricas clasificadas">
        <!-- Columna 1: Proyectos en Terreno -->
        <div class="as-search-column-panel">
          <div class="as-search-column-panel__header">
            <h2 class="as-search-column-panel__title">💧 Proyectos en Terreno</h2>
            <span id="badge-count-proyectos" class="as-badge as-badge--sm as-badge--proyecto">
              {{ listaProyectos.length }} proyecto{{ listaProyectos.length === 1 ? '' : 's' }}
            </span>
          </div>
          <p class="as-search-column-panel__desc">
            Sistemas de captación, siembra de agua, riego tecnificado e infraestructura comunitaria.
          </p>
          <div id="columna-proyectos-list" class="as-search-cards-list">
            <div v-if="listaProyectos.length === 0" class="as-search-empty-col">
              No encontramos proyectos con "{{ terminoBusqueda }}".
            </div>
            <RouterLink
              v-for="not in listaProyectos"
              :key="not.id"
              :to="`/noticia?slug=${encodeURIComponent(not.slug)}`"
              class="as-search-item-card"
            >
              <div class="as-search-item-card__meta-row">
                <span
                  class="as-search-item-card__country"
                  v-html="renderChipPais({ iso2: not.paisIso, mostrarNombre: true })"
                />
                <span class="as-badge as-badge--sm as-badge--proyecto">💧 Proyecto</span>
                <span
                  class="as-search-item-card__slug-hint"
                  :title="`Clave de búsqueda: ${not.paisIso} - ${tipoAbrev(not)} - ${not.slug}`"
                >
                  {{ not.paisIso }} - {{ tipoAbrev(not) }} - {{ not.slug }}
                </span>
              </div>
              <h3 class="as-search-item-card__title">{{ not.titulo }}</h3>
              <p class="as-search-item-card__summary">{{ not.bajada }}</p>
              <div class="as-search-item-card__footer">
                <span>📅 Publicado: {{ formatFecha(not.publicadoEn) }}</span>
                <span class="as-search-item-card__link">Leer historia →</span>
              </div>
            </RouterLink>
          </div>
        </div>

        <!-- Columna 2: Políticas y Leyes -->
        <div class="as-search-column-panel">
          <div class="as-search-column-panel__header">
            <h2 class="as-search-column-panel__title">⚖️ Políticas y Marcos Normativos</h2>
            <span id="badge-count-politicas" class="as-badge as-badge--sm as-badge--politica">
              {{ listaPoliticas.length }} política{{ listaPoliticas.length === 1 ? '' : 's' }}
            </span>
          </div>
          <p class="as-search-column-panel__desc">
            Leyes nacionales, reglamentos departamentales y ordenanzas de seguridad hídrica.
          </p>
          <div id="columna-politicas-list" class="as-search-cards-list">
            <div v-if="listaPoliticas.length === 0" class="as-search-empty-col">
              No encontramos políticas con "{{ terminoBusqueda }}".
            </div>
            <RouterLink
              v-for="not in listaPoliticas"
              :key="not.id"
              :to="`/noticia?slug=${encodeURIComponent(not.slug)}`"
              class="as-search-item-card"
            >
              <div class="as-search-item-card__meta-row">
                <span
                  class="as-search-item-card__country"
                  v-html="renderChipPais({ iso2: not.paisIso, mostrarNombre: true })"
                />
                <span class="as-badge as-badge--sm as-badge--politica">⚖️ Política</span>
                <span
                  class="as-search-item-card__slug-hint"
                  :title="`Clave de búsqueda: ${not.paisIso} - ${tipoAbrev(not)} - ${not.slug}`"
                >
                  {{ not.paisIso }} - {{ tipoAbrev(not) }} - {{ not.slug }}
                </span>
              </div>
              <h3 class="as-search-item-card__title">{{ not.titulo }}</h3>
              <p class="as-search-item-card__summary">{{ not.bajada }}</p>
              <div class="as-search-item-card__footer">
                <span>📅 Publicado: {{ formatFecha(not.publicadoEn) }}</span>
                <span class="as-search-item-card__link">Leer historia →</span>
              </div>
            </RouterLink>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
