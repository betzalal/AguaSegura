<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { montarMapa } from '../../modules/mapa';
import {
  obtenerInfoPais,
  resolverPaisYLugarPorCoordenadas,
  type PaisGeoInfo
} from '../../core/geo-ip';

const props = defineProps<{
  paisIso: string;
  latInicial: number;
  lngInicial: number;
  indexPunto?: number;
}>();

const emit = defineEmits<{
  (e: 'confirmar', data: {
    lat: number;
    lng: number;
    pais: PaisGeoInfo;
    nombreLugar: string;
    indexPunto?: number;
  }): void;
  (e: 'cerrar'): void;
}>();

const latActual = ref(props.latInicial || -16.5);
const lngActual = ref(props.lngInicial || -68.15);
const paisDetectado = ref<PaisGeoInfo>(obtenerInfoPais(props.paisIso));
const lugarDetectado = ref(paisDetectado.value.nombre);
const detectando = ref(false);

onMounted(() => {
  setTimeout(() => {
    montarMapa('pe-popout-map-canvas', {
      modo: 'editor',
      pais: props.paisIso,
      onCoordenadasEditor: async (lat, lng) => {
        latActual.value = lat;
        lngActual.value = lng;
        detectando.value = true;
        try {
          const resuelto = await resolverPaisYLugarPorCoordenadas(lat, lng);
          paisDetectado.value = resuelto.pais;
          lugarDetectado.value = resuelto.nombreLugar;
        } finally {
          detectando.value = false;
        }
      }
    });
  }, 60);
});

function confirmar() {
  emit('confirmar', {
    lat: latActual.value,
    lng: lngActual.value,
    pais: paisDetectado.value,
    nombreLugar: lugarDetectado.value,
    indexPunto: props.indexPunto
  });
}
</script>

<template>
  <div class="pe-preview-modal-backdrop" @click.self="emit('cerrar')">
    <div class="pe-card pe-minimap-dialog">
      <div class="pe-minimap-header">
        <div>
          <span class="as-eyebrow">GEOLOCALIZACIÓN OBLIGATORIA · POPOUT</span>
          <h3 style="margin: 0; font-size: 1.15rem; color: #0f2738;">
            🗺️ Selecciona el punto exacto en el mapa
          </h3>
        </div>
        <button
          type="button"
          class="as-btn as-btn--secondary as-btn--sm"
          @click="emit('cerrar')"
        >
          ✕
        </button>
      </div>

      <p class="pe-minimap-hint">
        Haz clic o arrastra el marcador. Detectaremos automáticamente el <strong>País</strong>, la <strong>Localidad</strong> y las coordenadas <strong>Lat/Lng</strong>.
      </p>

      <div id="pe-popout-map-canvas" class="pe-map-canvas" />

      <div class="pe-minimap-bottom">
        <div class="pe-minimap-readout">
          <template v-if="detectando">
            ⏳ Detectando país y localidad para <strong>{{ latActual.toFixed(5) }}, {{ lngActual.toFixed(5) }}</strong>...
          </template>
          <template v-else>
            <img
              :src="paisDetectado.bandera"
              :alt="paisDetectado.iso2"
              style="width: 18px; height: 13px; vertical-align: middle; margin-right: 4px;"
            />
            <strong>{{ lugarDetectado }}</strong> ({{ paisDetectado.iso2 }}) · GPS: <code>{{ latActual.toFixed(5) }}, {{ lngActual.toFixed(5) }}</code>
          </template>
        </div>
        <button
          type="button"
          class="as-btn as-btn--primary as-btn--sm"
          @click="confirmar"
        >
          ✅ Usar esta ubicación y país
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pe-minimap-dialog {
  width: 100%;
  max-width: 760px;
  margin: 0;
  background: #ffffff;
  color: #0f2738;
}

.pe-minimap-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}

.pe-minimap-hint {
  font-size: 0.84rem;
  color: #475569;
  margin-bottom: 0.75rem;
}

.pe-map-canvas {
  width: 100%;
  height: 390px;
  border-radius: 12px;
  border: 1px solid #cbd5e1;
  margin-bottom: 0.9rem;
}

.pe-minimap-bottom {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  background: #f8fafc;
  padding: 0.75rem 1rem;
  border-radius: 10px;
}

.pe-minimap-readout {
  font-size: 0.84rem;
  color: #334155;
}
</style>
