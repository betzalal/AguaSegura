<script setup lang="ts">
import { computed } from 'vue';
import type { PayloadPostEditor } from '../../core/post-editor-service';

interface IniciativaOpcion {
  ref: string;
  slug: string;
  label: string;
}

const props = defineProps<{
  modo: PayloadPostEditor['modo'];
  autorNombre: string;
  geoTexto: string;
  geoBandera?: string;
  iniciativas: IniciativaOpcion[];
  editTargetKey?: string;
  publicando?: boolean;
  audioActivo?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:modo', val: PayloadPostEditor['modo']): void;
  (e: 'audio-test'): void;
  (e: 'preview'): void;
  (e: 'publicar'): void;
  (e: 'cargar-existente', key: string): void;
}>();

const textoBotonPublicar = computed(() => {
  if (props.publicando) return '⏳ Guardando en BD...';
  if (props.editTargetKey) return '💾 Guardar cambios en BD';
  return '🚀 Publicar en BD';
});
</script>

<template>
  <div>
    <!-- Barra superior de Autor, Estado de Detección y Acciones -->
    <div class="pe-topbar">
      <div>
        <h1 class="pe-topbar__title">✍️ Post Editor Universal · Agua Segura</h1>
        <div class="pe-topbar__meta">
          Autor: <strong>{{ autorNombre }}</strong> · Conectado a BD & Audio IA
        </div>
      </div>
      <div class="pe-topbar__actions">
        <span class="pe-status-pill">
          <img
            v-if="geoBandera"
            :src="geoBandera"
            alt="Bandera"
            style="width: 16px; height: 12px; border-radius: 2px; object-fit: cover;"
          />
          {{ geoTexto }}
        </span>
        <button
          type="button"
          class="as-btn as-btn--secondary as-btn--sm"
          @click="emit('audio-test')"
        >
          {{ audioActivo ? '⏹️ Detener Audio' : '🎧 Escuchar Audio IA' }}
        </button>
        <button
          type="button"
          class="as-btn as-btn--secondary as-btn--sm"
          @click="emit('preview')"
        >
          📱💻 Visualización (Celu / Web)
        </button>
        <button
          type="button"
          class="as-btn as-btn--primary as-btn--sm"
          :disabled="publicando"
          @click="emit('publicar')"
        >
          {{ textoBotonPublicar }}
        </button>
      </div>
    </div>

    <!-- Selector de Modo + Selector para Cargar Publicación Existente / En Revisión -->
    <div class="pe-selector-row">
      <div class="pe-mode-bar" role="tablist">
        <button
          type="button"
          class="pe-mode-pill"
          :class="{ 'is-active': modo === 'proyecto' }"
          data-mode="proyecto"
          @click="emit('update:modo', 'proyecto')"
        >
          💧 Proyecto (Capa Cian)
        </button>
        <button
          type="button"
          class="pe-mode-pill"
          :class="{ 'is-active': modo === 'politica' }"
          data-mode="politica"
          @click="emit('update:modo', 'politica')"
        >
          ⚖️ Política (Capa Ámbar)
        </button>
        <button
          type="button"
          class="pe-mode-pill"
          :class="{ 'is-active': modo === 'noticia' }"
          data-mode="noticia"
          @click="emit('update:modo', 'noticia')"
        >
          📰 Noticia / Reportaje
        </button>
        <button
          type="button"
          class="pe-mode-pill"
          :class="{ 'is-active': modo === 'alerta' }"
          data-mode="alerta"
          @click="emit('update:modo', 'alerta')"
        >
          🚨 Alerta Hídrica Crítica
        </button>
      </div>

      <div class="pe-load-box">
        <span class="pe-load-box__label">📂 Editar existente / En revisión:</span>
        <select
          class="as-select pe-load-box__select"
          :value="editTargetKey || ''"
          @change="emit('cargar-existente', ($event.target as HTMLSelectElement).value)"
        >
          <option value="">✨ + Crear nueva publicación desde cero</option>
          <option
            v-for="item in iniciativas"
            :key="item.slug || item.ref"
            :value="item.slug || item.ref"
          >
            {{ item.label }}
          </option>
        </select>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pe-selector-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.pe-load-box {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background: #ffffff;
  padding: 0.4rem 0.75rem;
  border-radius: 12px;
  border: 1px solid #cbd5e1;
}

.pe-load-box__label {
  font-size: 0.78rem;
  font-weight: 700;
  color: #0f2738;
  white-space: nowrap;
}

.pe-load-box__select {
  padding: 0.28rem 0.55rem;
  font-size: 0.78rem;
  max-width: 290px;
}
</style>
