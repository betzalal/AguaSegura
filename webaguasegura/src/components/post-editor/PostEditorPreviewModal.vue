<script setup lang="ts">
import { ref, computed, onUnmounted } from 'vue';
import { obtenerInfoPais } from '../../core/geo-ip';
import { prepararMetadatosAudio, alternarNarracionEnVivo } from '../../core/audio-noticia';
import {
  construirHtmlConImagenesIntercaladas,
  type PayloadPostEditor
} from '../../core/post-editor-service';

const props = defineProps<{
  datos: PayloadPostEditor;
}>();

const emit = defineEmits<{
  (e: 'cerrar'): void;
}>();

const vistaDispositivo = ref<'celular' | 'web'>('celular');
const narrandoAudio = ref(false);

const infoPais = computed(() => {
  return obtenerInfoPais(props.datos.paisIso, props.datos.paisNombre);
});

const metaAudio = computed(() => {
  return prepararMetadatosAudio(
    props.datos.titulo,
    props.datos.bajadaResumen,
    props.datos.cuerpoHtml,
    props.datos.paisIso
  );
});

const portadaUrl = computed(() => {
  const inicio = props.datos.bloquesImagenes.find((b) => b.posicion === 'inicio');
  return inicio?.dataUrl || props.datos.bloquesImagenes[0]?.dataUrl || '/mock/img-cosecha-1.svg';
});

const cuerpoIntercalado = computed(() => {
  return construirHtmlConImagenesIntercaladas(
    props.datos.cuerpoHtml || 'Aquí aparecerá el desarrollo completo de tu publicación con sus imágenes intercaladas.',
    props.datos.bloquesImagenes
  );
});

const etiquetaModo = computed(() => {
  if (props.datos.modo === 'alerta') {
    return `🚨 ALERTA HÍDRICA (${props.datos.severidadAlerta.toUpperCase()})`;
  }
  if (props.datos.modo === 'proyecto') {
    return '💧 PROYECTO · CAPA CIAN';
  }
  if (props.datos.modo === 'politica') {
    return '⚖️ POLÍTICA · CAPA ÁMBAR';
  }
  return '📰 REPORTAJE VERIFICADO';
});

const colorBadge = computed(() => {
  if (props.datos.modo === 'alerta') return '#dc2626';
  if (props.datos.modo === 'politica') return '#d97706';
  return '#0284c7';
});

function toggleAudio() {
  alternarNarracionEnVivo(metaAudio.value, (activo) => {
    narrandoAudio.value = activo;
  });
}

function cerrarModal() {
  window.speechSynthesis?.cancel();
  narrandoAudio.value = false;
  emit('cerrar');
}

onUnmounted(() => {
  window.speechSynthesis?.cancel();
});
</script>

<template>
  <div class="pe-preview-modal-backdrop" @click.self="cerrarModal">
    <div class="pe-preview-modal" role="dialog" aria-modal="true">
      <!-- Barra superior de controles del preview -->
      <div class="pe-preview-header">
        <div style="display: flex; align-items: center; gap: 0.75rem;">
          <span style="font-weight: 800; font-size: 0.95rem;">✨ Live Preview</span>
          <span style="font-size: 0.76rem; color: #94a3b8;">
            Código: <strong>{{ datos.codigo }}</strong> · /noticia/{{ datos.slug }}
          </span>
        </div>

        <div class="pe-device-tabs">
          <button
            type="button"
            class="pe-device-tab"
            :class="{ 'is-active': vistaDispositivo === 'celular' }"
            @click="vistaDispositivo = 'celular'"
          >
            📱 Vista Celular
          </button>
          <button
            type="button"
            class="pe-device-tab"
            :class="{ 'is-active': vistaDispositivo === 'web' }"
            @click="vistaDispositivo = 'web'"
          >
            💻 Vista Web
          </button>
        </div>

        <button
          type="button"
          class="as-btn as-btn--secondary as-btn--sm"
          @click="cerrarModal"
        >
          ✕ Cerrar
        </button>
      </div>

      <!-- Escenario del preview -->
      <div class="pe-preview-stage">
        <div :class="vistaDispositivo === 'celular' ? 'pe-phone-frame' : 'pe-web-frame'">
          <div v-if="vistaDispositivo === 'celular'" class="pe-phone-notch" />
          <div :style="{ padding: vistaDispositivo === 'celular' ? '1rem' : '2rem 2.5rem' }">
            <!-- Header con Tipo, País y Ubicación -->
            <div class="pe-stage-header">
              <span
                class="pe-modo-badge"
                :style="{ background: colorBadge }"
              >
                {{ etiquetaModo }}
              </span>
              <span class="pe-country-tag">
                <img
                  :src="infoPais.bandera"
                  :alt="infoPais.iso2"
                  style="width: 18px; height: 13px; object-fit: cover; border-radius: 2px;"
                />
                {{ infoPais.nombre }} · 📍 {{ datos.nombreLugar || 'Ubicación verificada' }}
              </span>
            </div>

            <!-- Título -->
            <h1
              :style="{
                fontSize: vistaDispositivo === 'celular' ? '1.25rem' : '1.95rem',
                lineHeight: 1.22,
                color: '#0f2738',
                margin: '0 0 0.65rem'
              }"
            >
              {{ datos.titulo || 'Título de tu publicación en Agua Segura' }}
            </h1>

            <!-- Bajada -->
            <p
              :style="{
                fontSize: vistaDispositivo === 'celular' ? '0.86rem' : '1.02rem',
                color: '#475569',
                lineHeight: 1.5,
                marginBottom: '0.9rem'
              }"
            >
              {{ datos.bajadaResumen || 'Resumen periodístico y ejecutivo de la publicación...' }}
            </p>

            <!-- Barra Reproductor de Audio -->
            <div class="pe-audio-player-bar">
              <div style="font-size: 0.78rem; color: #0f2738; font-weight: 700;">
                🎧 Audio de la noticia ({{ metaAudio.duracionLegible }})
              </div>
              <button
                type="button"
                class="as-btn as-btn--primary as-btn--sm pe-audio-play-btn"
                @click="toggleAudio"
              >
                {{ narrandoAudio ? '⏹️ Detener' : '▶️ Escuchar' }}
              </button>
            </div>

            <!-- Portada Principal -->
            <img
              :src="portadaUrl"
              alt="Portada"
              class="pe-cover-img"
              :style="{ height: vistaDispositivo === 'celular' ? '195px' : '340px' }"
            />

            <!-- Video adjunto -->
            <div v-if="datos.videoUrl" class="pe-video-banner">
              <span>🎬 <strong>Video adjunto:</strong> Registro audiovisual</span>
              <a
                :href="datos.videoUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="pe-video-link"
              >
                Ver video ↗
              </a>
            </div>

            <!-- Cuerpo con imágenes intercaladas -->
            <div
              class="pe-article-body"
              :style="{ fontSize: vistaDispositivo === 'celular' ? '0.88rem' : '1rem' }"
              v-html="cuerpoIntercalado"
            />

            <!-- Ficha de Expediente PDF -->
            <div v-if="datos.pdfNombre" class="pe-pdf-banner">
              <span>📄 <strong>Expediente PDF adjunto:</strong> {{ datos.pdfNombre }}</span>
              <span style="color: #0284c7; font-weight: 700;">
                Biblioteca ({{ datos.hitosPdf.length }} hitos)
              </span>
            </div>

            <!-- Pie de fuentes y GPS -->
            <div class="pe-stage-footer">
              <div>
                <strong>Fuentes ({{ datos.fuentesLista.length }}):</strong>
                <span v-for="(f, idx) in datos.fuentesLista" :key="idx">
                  <a
                    :href="f.url"
                    target="_blank"
                    rel="noopener noreferrer"
                    style="color: #0284c7; margin-left: 0.35rem;"
                  >
                    {{ f.titulo }} ↗
                  </a>
                  <span v-if="idx < datos.fuentesLista.length - 1"> · </span>
                </span>
              </div>
              <span>GPS: {{ datos.latitud.toFixed(4) }}, {{ datos.longitud.toFixed(4) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pe-stage-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.pe-modo-badge {
  color: #fff;
  font-size: 0.7rem;
  font-weight: 800;
  padding: 0.22rem 0.65rem;
  border-radius: 999px;
}

.pe-country-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.78rem;
  font-weight: 700;
  color: #334155;
}

.pe-audio-player-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  padding: 0.5rem 0.85rem;
  border-radius: 999px;
  margin-bottom: 1rem;
}

.pe-audio-play-btn {
  padding: 0.26rem 0.75rem;
  font-size: 0.74rem;
  border-radius: 999px;
}

.pe-cover-img {
  width: 100%;
  object-fit: cover;
  border-radius: 12px;
  margin-bottom: 1rem;
}

.pe-video-banner {
  margin-bottom: 1rem;
  padding: 0.65rem 0.9rem;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.8rem;
}

.pe-video-link {
  color: #0284c7;
  font-weight: 800;
  text-decoration: none;
}

.pe-article-body {
  line-height: 1.7;
  color: #1e293b;
}

.pe-pdf-banner {
  margin-top: 1.25rem;
  padding: 0.75rem 1rem;
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 0.8rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.pe-stage-footer {
  margin-top: 1rem;
  padding-top: 0.75rem;
  border-top: 1px solid #e2e8f0;
  font-size: 0.74rem;
  color: #64748b;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.5rem;
}
</style>
