<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import '../pages/noticias-plus.css';
import { renderTarjetaNoticia } from '../components/tarjeta-noticia';
import { obtenerNoticias, obtenerPaises, obtenerIdeas } from '../core/db';
import { fetchNoticias, resolveMediaUrl, type NoticiaListDjango } from '../core/api';
import { Noticia } from '../core/tipos';

const route = useRoute();
const paises = obtenerPaises();
const ideas = obtenerIdeas();

const noticiasBase = ref<Noticia[]>(obtenerNoticias());

function mapearNoticiaApi(n: NoticiaListDjango): Noticia {
  const esPol = n.codigo?.startsWith('POL') || n.titulo.toLowerCase().includes('ley');
  return {
    id: String(n.id),
    codigo: n.codigo || `NOT-${n.id}`,
    titulo: n.titulo,
    slug: n.slug,
    bajada: n.bajada_resumen || '',
    cuerpo: n.contenido || '',
    portada: resolveMediaUrl(n.foto_portada_url) || '/mock/img-cosecha-1.svg',
    tipo: esPol ? 'politica' : 'proyecto',
    refTipo: esPol ? 'politica' : 'proyecto',
    paisIso: (n.pais_codigo || 'BO').toUpperCase(),
    ideaId: 'cosecha_lluvia',
    etiquetas: n.pais_nombre ? [n.pais_nombre] : [],
    autorUid: 'django',
    autorNombre: n.autor_nombre || 'Equipo Agua Segura',
    destacado: n.destacada,
    publicadoEn: n.fecha_publicacion || new Date().toISOString(),
    estadoPublicacion: 'publicado'
  };
}

const filtroPais = ref('');
const filtroTipo = ref('');
const filtroIdea = ref('');
const filtroAnio = ref('');
const filtroBusqueda = ref('');

const resultados = computed(() => {
  return noticiasBase.value.filter((n) => {
    if (filtroPais.value && n.paisIso.toUpperCase() !== filtroPais.value.toUpperCase()) return false;
    if (filtroTipo.value && n.tipo !== filtroTipo.value) return false;
    if (filtroIdea.value && n.ideaId !== filtroIdea.value) return false;
    if (filtroAnio.value && Number(n.publicadoEn.slice(0, 4)) !== Number(filtroAnio.value)) return false;
    if (filtroBusqueda.value.trim()) {
      const q = filtroBusqueda.value.trim().toLowerCase();
      const texto = `${n.slug} ${n.titulo} ${n.bajada} ${n.codigo} ${n.etiquetas.join(' ')}`.toLowerCase();
      if (!texto.includes(q)) return false;
    }
    return true;
  });
});

const tarjetasHtml = computed(() =>
  resultados.value.map((n) => renderTarjetaNoticia(n, { mostrarBarraAdopcion: true })).join('')
);

function limpiarFiltros(): void {
  filtroPais.value = '';
  filtroTipo.value = '';
  filtroIdea.value = '';
  filtroAnio.value = '';
  filtroBusqueda.value = '';
}

function syncFromRoute(): void {
  filtroPais.value = typeof route.query.pais === 'string' ? route.query.pais.toUpperCase() : '';
  filtroTipo.value = typeof route.query.tipo === 'string' ? route.query.tipo : '';
  filtroIdea.value = typeof route.query.idea === 'string' ? route.query.idea : '';
  filtroAnio.value = typeof route.query.anio === 'string' ? route.query.anio : '';
  filtroBusqueda.value = typeof route.query.q === 'string' ? route.query.q : '';
}

watch(() => route.query, syncFromRoute);
onMounted(async () => {
  syncFromRoute();
  const apiList = await fetchNoticias();
  if (apiList && apiList.length > 0) {
    noticiasBase.value = apiList.map(mapearNoticiaApi);
  }
});
</script>

<template>
  <div>
    <section class="as-nplus-hero">
      <div class="as-container">
        <div class="as-nplus-top-bar">
          <div>
            <RouterLink to="/noticias" class="as-nplus-back-link">← Volver a la portada de Noticias</RouterLink>
            <div style="display:flex;align-items:center;gap:0.65rem;margin-top:0.45rem;">
              <span class="as-eyebrow" style="margin:0;">NOTICIAS+ · EXPLORADOR DE HISTORIAS VERIFICADAS</span>
              <span id="nplus-total-badge" class="as-badge as-badge--avance">
                {{ resultados.length }} historia{{ resultados.length === 1 ? '' : 's' }} encontrada{{ resultados.length === 1 ? '' : 's' }}
              </span>
            </div>
            <h1 class="as-nplus-title">Explorador y Buscador de Noticias</h1>
          </div>
        </div>

        <div class="as-nplus-filter-box">
          <div class="as-nplus-filter-grid">
            <select id="nplus-filter-pais" v-model="filtroPais" class="as-select" aria-label="Filtrar por país">
              <option value="">🌎 País: Todos</option>
              <option v-for="p in paises" :key="p.iso2" :value="p.iso2">
                {{ p.nombre }} ({{ p.iso2 }})
              </option>
            </select>

            <select id="nplus-filter-tipo" v-model="filtroTipo" class="as-select" aria-label="Filtrar por tipo">
              <option value="">🏷️ Tipo: Todos</option>
              <option value="proyecto">💧 Proyecto</option>
              <option value="politica">⚖️ Política</option>
              <option value="avance">✨ Avance</option>
              <option value="opinion">💬 Opinión</option>
            </select>

            <select id="nplus-filter-idea" v-model="filtroIdea" class="as-select" aria-label="Filtrar por idea">
              <option value="">💡 Idea: Todas</option>
              <option v-for="i in ideas" :key="i.id" :value="i.id">
                {{ i.icono }} {{ i.nombre }}
              </option>
            </select>

            <select id="nplus-filter-anio" v-model="filtroAnio" class="as-select" aria-label="Filtrar por año">
              <option value="">📅 Año: Todos</option>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
            </select>

            <input
              id="nplus-filter-search"
              v-model="filtroBusqueda"
              type="search"
              class="as-input"
              placeholder="🔍 Buscar noticia específica por título, lugar, código..."
            />
          </div>
        </div>
      </div>
    </section>

    <section class="as-nplus-results-section">
      <div class="as-container">
        <div id="nplus-results-container">
          <div v-if="resultados.length === 0" class="as-nplus-empty">
            <h3>No encontramos noticias con estos filtros.</h3>
            <p>Prueba limpiar la búsqueda o seleccionar otro país.</p>
            <button
              id="nplus-clear-btn"
              type="button"
              class="as-btn as-btn--primary as-btn--sm"
              style="margin-top:1rem;"
              @click="limpiarFiltros"
            >
              Mostrar todas las noticias
            </button>
          </div>
          <div v-else class="as-grid-3" v-html="tarjetasHtml" />
        </div>
      </div>
    </section>
  </div>
</template>
