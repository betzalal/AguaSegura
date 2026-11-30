<script setup lang="ts">
import { computed } from 'vue';
import {
  CATALOGO_PAISES_GEO,
  obtenerInfoPais,
  resolverPaisYLugarPorCoordenadas,
  type PaisGeoInfo
} from '../../core/geo-ip';
import {
  OPCIONES_POLITICA_BD,
  OPCIONES_PROYECTO_BD,
  type UbicacionPuntoInput,
  type PayloadPostEditor
} from '../../core/post-editor-service';

interface IdeaItem {
  id: string;
  nombre: string;
  icono: string;
}

interface IniciativaItem {
  ref: string;
  label: string;
}

interface FuenteItem {
  titulo: string;
  url: string;
}

const props = defineProps<{
  modo: PayloadPostEditor['modo'];
  severidadAlerta: 'alta' | 'critica';
  codigo: string;
  slug: string;
  paisIso: string;
  nombreLugar: string;
  latitud: number;
  longitud: number;
  ubicacionesExtras: UbicacionPuntoInput[];
  escogerTipo: string;
  ideaId: string;
  ideaNuevaNombre?: string;
  ideas: IdeaItem[];
  iniciativasExistentes: IniciativaItem[];
  iniciativaRelacionadaRef?: string;
  entidadResponsable: string;
  estadoEjecucion: PayloadPostEditor['estadoEjecucion'];
  fuentePrincipalNombre: string;
  fuentePrincipalUrl: string;
  fuentesExtras: FuenteItem[];
  videoUrl?: string;
  audioDuracion: string;
  audioPalabras: number;
}>();

const emit = defineEmits<{
  (e: 'update:codigo', val: string): void;
  (e: 'update:slug', val: string): void;
  (e: 'update:pais', info: PaisGeoInfo): void;
  (e: 'update:nombreLugar', val: string): void;
  (e: 'update:latitud', val: number): void;
  (e: 'update:longitud', val: number): void;
  (e: 'update:ubicacionesExtras', lista: UbicacionPuntoInput[]): void;
  (e: 'update:severidadAlerta', val: 'alta' | 'critica'): void;
  (e: 'update:escogerTipo', val: string): void;
  (e: 'update:ideaId', val: string): void;
  (e: 'update:ideaNuevaNombre', val: string): void;
  (e: 'update:iniciativaRelacionadaRef', val: string): void;
  (e: 'update:entidadResponsable', val: string): void;
  (e: 'update:estadoEjecucion', val: PayloadPostEditor['estadoEjecucion']): void;
  (e: 'update:fuentePrincipalNombre', val: string): void;
  (e: 'update:fuentePrincipalUrl', val: string): void;
  (e: 'update:fuentesExtras', lista: FuenteItem[]): void;
  (e: 'update:videoUrl', val: string): void;
  (e: 'abrir-mapa', puntoIndex?: number): void;
}>();

const opcionesEscoger = computed(() => {
  return props.modo === 'politica' ? OPCIONES_POLITICA_BD : OPCIONES_PROYECTO_BD;
});

function onPaisChange(event: Event) {
  const iso = (event.target as HTMLSelectElement).value;
  const info = obtenerInfoPais(iso);
  emit('update:pais', info);
  emit('update:latitud', info.lat);
  emit('update:longitud', info.lng);
}

async function onLatLngManualChange() {
  const lat = Number(props.latitud);
  const lng = Number(props.longitud);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return;
  const { pais, nombreLugar } = await resolverPaisYLugarPorCoordenadas(lat, lng);
  emit('update:pais', pais);
  if (!props.nombreLugar || props.nombreLugar === 'Ubicación verificada') {
    emit('update:nombreLugar', nombreLugar);
  }
}

function agregarUbicacionExtra() {
  const nueva = {
    nombreLugar: `${props.nombreLugar || 'Punto'} (${props.ubicacionesExtras.length + 2})`,
    latitud: Number(props.latitud.toFixed(4)),
    longitud: Number(props.longitud.toFixed(4))
  };
  emit('update:ubicacionesExtras', [...props.ubicacionesExtras, nueva]);
}

function eliminarUbicacionExtra(index: number) {
  const lista = props.ubicacionesExtras.filter((_, i) => i !== index);
  emit('update:ubicacionesExtras', lista);
}

function agregarFuenteExtra() {
  emit('update:fuentesExtras', [
    ...props.fuentesExtras,
    { titulo: `Fuente adicional ${props.fuentesExtras.length + 2}`, url: 'https://' }
  ]);
}

function eliminarFuenteExtra(index: number) {
  const lista = props.fuentesExtras.filter((_, i) => i !== index);
  emit('update:fuentesExtras', lista);
}
</script>

<template>
  <div>
    <!-- 1. URL Slug, Código y Audio IA -->
    <div class="pe-card">
      <div class="pe-card__title">
        <span>🔗 Slug Corto, Código & Audio IA</span>
        <span class="pe-card__badge-sub">Autogenerado</span>
      </div>
      <div class="as-grid-2" style="gap: 0.65rem; margin-bottom: 0.65rem;">
        <div>
          <label class="as-label">Código Oficial BD</label>
          <input
            type="text"
            class="as-input"
            :value="codigo"
            @input="emit('update:codigo', ($event.target as HTMLInputElement).value)"
          />
        </div>
        <div>
          <label class="as-label">Slug URL (con país)</label>
          <input
            type="text"
            class="as-input"
            :value="slug"
            placeholder="bo-titulo-corto"
            @input="emit('update:slug', ($event.target as HTMLInputElement).value)"
          />
        </div>
      </div>
      <div class="pe-audio-status-box">
        🎧 <strong>Audio de la noticia:</strong> Duración estimada <strong>{{ audioDuracion }}</strong> ({{ audioPalabras }} palabras). Al publicar se sintetiza en BD.
      </div>
    </div>

    <!-- 2. Ubicación Obligatoria y País -->
    <div class="pe-card">
      <div class="pe-card__title">
        <span>📍 Ubicación Obligatoria y País</span>
        <button
          type="button"
          class="as-btn as-btn--primary as-btn--sm pe-minimap-btn"
          @click="emit('abrir-mapa')"
        >
          🗺️ Abrir Minimapa Popout
        </button>
      </div>

      <div class="as-form-group" style="margin-bottom: 0.65rem;">
        <label class="as-label">País (Autodetectado por IP o por Lat/Lng) *</label>
        <select class="as-select" :value="paisIso" @change="onPaisChange">
          <option
            v-for="p in CATALOGO_PAISES_GEO"
            :key="p.iso2"
            :value="p.iso2"
          >
            {{ p.nombre }} ({{ p.iso2 }})
          </option>
        </select>
      </div>

      <div class="as-form-group" style="margin-bottom: 0.65rem;">
        <label class="as-label">Ciudad / Cuenca / Lugar exacto *</label>
        <input
          type="text"
          class="as-input"
          required
          :value="nombreLugar"
          placeholder="Ej. Lago Titicaca / Valle Alto Cochabamba"
          @input="emit('update:nombreLugar', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="as-grid-2" style="gap: 0.65rem; margin-bottom: 0.65rem;">
        <div>
          <label class="as-label">Latitud GPS *</label>
          <input
            type="number"
            step="any"
            class="as-input"
            required
            :value="latitud"
            @input="emit('update:latitud', parseFloat(($event.target as HTMLInputElement).value) || 0)"
            @change="onLatLngManualChange"
          />
        </div>
        <div>
          <label class="as-label">Longitud GPS *</label>
          <input
            type="number"
            step="any"
            class="as-input"
            required
            :value="longitud"
            @input="emit('update:longitud', parseFloat(($event.target as HTMLInputElement).value) || 0)"
            @change="onLatLngManualChange"
          />
        </div>
      </div>

      <!-- Puntos GPS adicionales -->
      <div style="border-top: 1px dashed #cbd5e1; padding-top: 0.6rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.4rem;">
          <span style="font-size: 0.76rem; font-weight: 700; color: #334155;">
            📍 Puntos GPS adicionales (plantas, pozos, ciudades)
          </span>
          <button
            type="button"
            class="as-btn as-btn--secondary as-btn--sm"
            style="padding: 0.2rem 0.55rem; font-size: 0.72rem;"
            @click="agregarUbicacionExtra"
          >
            + Añadir otra Lat/Lng
          </button>
        </div>

        <div v-if="ubicacionesExtras.length > 0" class="pe-extra-locations">
          <div
            v-for="(u, idx) in ubicacionesExtras"
            :key="idx"
            class="pe-extra-location-row"
          >
            <input
              v-model="u.nombreLugar"
              type="text"
              class="as-input"
              placeholder="Lugar..."
              style="font-size: 0.76rem; padding: 0.3rem 0.45rem;"
            />
            <input
              v-model.number="u.latitud"
              type="number"
              step="any"
              class="as-input"
              placeholder="Lat..."
              style="font-size: 0.76rem; padding: 0.3rem 0.45rem;"
            />
            <input
              v-model.number="u.longitud"
              type="number"
              step="any"
              class="as-input"
              placeholder="Lng..."
              style="font-size: 0.76rem; padding: 0.3rem 0.45rem;"
            />
            <button
              type="button"
              class="as-btn as-btn--secondary as-btn--sm"
              title="Elegir en Minimapa"
              style="padding: 0.25rem 0.45rem;"
              @click="emit('abrir-mapa', idx)"
            >
              🗺️
            </button>
            <button
              type="button"
              class="as-btn as-btn--secondary as-btn--sm"
              style="padding: 0.25rem 0.45rem; color: #dc2626;"
              @click="eliminarUbicacionExtra(idx)"
            >
              ✕
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 3. Clasificación en Base de Datos -->
    <div class="pe-card">
      <div class="pe-card__title">
        <span>🗄️ Datos de Iniciativa, Idea y Vínculos</span>
      </div>

      <!-- Severidad exclusiva para alertas -->
      <div v-if="modo === 'alerta'" class="pe-alerta-box">
        <label class="as-label" style="color: #b91c1c;">Severidad de la Alerta Hídrica *</label>
        <select
          class="as-select"
          :value="severidadAlerta"
          @change="emit('update:severidadAlerta', ($event.target as HTMLSelectElement).value as 'alta' | 'critica')"
        >
          <option value="critica">🔴 Crítica (Naranja/Rojo sísmico en Mapa Inicio)</option>
          <option value="alta">🟠 Alta (Aviso preventivo regional)</option>
        </select>
      </div>

      <div class="as-form-group" style="margin-bottom: 0.65rem;">
        <label class="as-label">Tipo específico en BD (<code>escoger</code>) *</label>
        <select
          class="as-select"
          :value="escogerTipo"
          @change="emit('update:escogerTipo', ($event.target as HTMLSelectElement).value)"
        >
          <option
            v-for="op in opcionesEscoger"
            :key="op.id"
            :value="op.id"
          >
            {{ op.label }}
          </option>
        </select>
      </div>

      <div class="as-form-group" style="margin-bottom: 0.65rem;">
        <label class="as-label">Idea Matriz del Agua (o crear nueva) *</label>
        <select
          class="as-select"
          :value="ideaId"
          @change="emit('update:ideaId', ($event.target as HTMLSelectElement).value)"
        >
          <option
            v-for="i in ideas"
            :key="i.id"
            :value="i.id"
          >
            {{ i.icono }} {{ i.nombre }}
          </option>
          <option value="__nueva__">✨ + Crear nueva Idea Matriz...</option>
        </select>
        <input
          v-if="ideaId === '__nueva__'"
          type="text"
          class="as-input"
          placeholder="Nombre de la nueva idea matriz..."
          style="margin-top: 0.45rem;"
          :value="ideaNuevaNombre"
          @input="emit('update:ideaNuevaNombre', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="as-form-group" style="margin-bottom: 0.65rem;">
        <label class="as-label">Igualar / Vincular con Iniciativa existente</label>
        <select
          class="as-select"
          :value="iniciativaRelacionadaRef || ''"
          @change="emit('update:iniciativaRelacionadaRef', ($event.target as HTMLSelectElement).value)"
        >
          <option value="">-- Nueva iniciativa independiente --</option>
          <option
            v-for="it in iniciativasExistentes"
            :key="it.ref"
            :value="it.ref"
          >
            {{ it.label }}
          </option>
        </select>
      </div>

      <div class="as-grid-2" style="gap: 0.65rem; margin-bottom: 0.65rem;">
        <div>
          <label class="as-label">Entidad responsable *</label>
          <input
            type="text"
            class="as-input"
            required
            placeholder="Ministerio / ONG / Alcaldía"
            :value="entidadResponsable"
            @input="emit('update:entidadResponsable', ($event.target as HTMLInputElement).value)"
          />
        </div>
        <div>
          <label class="as-label">Estado ejecución *</label>
          <select
            class="as-select"
            :value="estadoEjecucion"
            @change="emit('update:estadoEjecucion', ($event.target as HTMLSelectElement).value as any)"
          >
            <option value="en_ejecucion">En ejecución / Vigente</option>
            <option value="planificado">Planificado / En discusión</option>
            <option value="finalizado">Finalizado / Consolidado</option>
          </select>
        </div>
      </div>

      <!-- Fuentes Oficiales y URLs -->
      <div class="as-form-group" style="margin-bottom: 0.65rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
          <label class="as-label" style="margin: 0;">Fuentes y URLs de respaldo *</label>
          <button
            type="button"
            class="as-btn as-btn--secondary as-btn--sm"
            style="padding: 0.2rem 0.55rem; font-size: 0.72rem;"
            @click="agregarFuenteExtra"
          >
            + Añadir otra URL
          </button>
        </div>
        <div class="as-grid-2" style="gap: 0.5rem;">
          <input
            type="text"
            class="as-input"
            required
            placeholder="Nombre fuente..."
            :value="fuentePrincipalNombre"
            @input="emit('update:fuentePrincipalNombre', ($event.target as HTMLInputElement).value)"
          />
          <input
            type="url"
            class="as-input"
            required
            placeholder="https://..."
            :value="fuentePrincipalUrl"
            @input="emit('update:fuentePrincipalUrl', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div v-if="fuentesExtras.length > 0" class="pe-extra-sources">
          <div
            v-for="(f, idx) in fuentesExtras"
            :key="idx"
            class="pe-extra-source-row"
          >
            <input
              v-model="f.titulo"
              type="text"
              class="as-input"
              placeholder="Fuente..."
              style="font-size: 0.78rem; padding: 0.35rem 0.5rem;"
            />
            <input
              v-model="f.url"
              type="url"
              class="as-input"
              placeholder="https://..."
              style="font-size: 0.78rem; padding: 0.35rem 0.5rem;"
            />
            <button
              type="button"
              class="as-btn as-btn--secondary as-btn--sm"
              style="padding: 0.25rem 0.5rem; color: #dc2626;"
              @click="eliminarFuenteExtra(idx)"
            >
              ✕
            </button>
          </div>
        </div>
      </div>

      <div class="as-form-group">
        <label class="as-label">Video YouTube / Vimeo / MP4 (opcional)</label>
        <input
          type="url"
          class="as-input"
          placeholder="https://www.youtube.com/watch?v=..."
          :value="videoUrl || ''"
          @input="emit('update:videoUrl', ($event.target as HTMLInputElement).value)"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.pe-card__badge-sub {
  font-size: 0.74rem;
  color: #0284c7;
}

.pe-audio-status-box {
  background: #f0f9ff;
  border: 1px solid #bae6fd;
  border-radius: 10px;
  padding: 0.6rem 0.8rem;
  font-size: 0.78rem;
  color: #0369a1;
}

.pe-minimap-btn {
  padding: 0.28rem 0.65rem;
  font-size: 0.75rem;
}

.pe-extra-locations {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  margin-top: 0.45rem;
}

.pe-extra-location-row {
  display: grid;
  grid-template-columns: 1.1fr 0.85fr 0.85fr auto auto;
  gap: 0.35rem;
  align-items: center;
  background: #f8fafc;
  padding: 0.35rem;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.pe-alerta-box {
  margin-bottom: 0.75rem;
  padding: 0.65rem;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 10px;
}

.pe-extra-sources {
  margin-top: 0.45rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.pe-extra-source-row {
  display: grid;
  grid-template-columns: 1fr 1.25fr auto;
  gap: 0.4rem;
  align-items: center;
}
</style>
