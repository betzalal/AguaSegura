<script setup lang="ts">
import { ref } from 'vue';
import type { HitoDocumentoInput } from '../../core/post-editor-service';

const props = defineProps<{
  subirABiblioteca: boolean;
  pdfNombre?: string;
  pdfTipo: string;
  pdfPeriodoAnos: string;
  hitos: HitoDocumentoInput[];
}>();

const emit = defineEmits<{
  (e: 'update:subirABiblioteca', val: boolean): void;
  (e: 'update:pdfTipo', val: string): void;
  (e: 'update:pdfPeriodoAnos', val: string): void;
  (e: 'update:hitos', hitos: HitoDocumentoInput[]): void;
  (e: 'cargar-pdf', archivo: { nombre: string; base64: string; pesoKb: number }): void;
}>();

const hitoAnio = ref('2026');
const hitoEtapa = ref('');
const hitoCtx = ref('');
const pdfStatusMsg = ref(props.pdfNombre ? `✅ Archivo listo: ${props.pdfNombre}` : '');

function onPdfFileChange(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;

  const pesoKb = Math.max(1, Math.round(file.size / 1024));
  pdfStatusMsg.value = `✅ Archivo listo: ${file.name} (${pesoKb} KB)`;
  emit('update:subirABiblioteca', true);

  const reader = new FileReader();
  reader.onload = () => {
    emit('cargar-pdf', {
      nombre: file.name,
      base64: String(reader.result),
      pesoKb
    });
  };
  reader.readAsDataURL(file);
}

function agregarHito() {
  const anio = hitoAnio.value.trim() || '2026';
  const etapa = hitoEtapa.value.trim();
  const ctx = hitoCtx.value.trim();
  if (!etapa) return;

  const nuevaLista = [...props.hitos, { periodo: anio, titulo_etapa: etapa, contexto: ctx || etapa }];
  emit('update:hitos', nuevaLista);
  hitoEtapa.value = '';
  hitoCtx.value = '';
}

function eliminarHito(index: number) {
  const nuevaLista = props.hitos.filter((_, i) => i !== index);
  emit('update:hitos', nuevaLista);
}
</script>

<template>
  <div class="pe-card">
    <div class="pe-card__title">
      <span>📚 Libro / Expediente PDF y Cronología (Biblioteca del Agua)</span>
      <label class="pe-biblio-checkbox">
        <input
          type="checkbox"
          :checked="subirABiblioteca"
          @change="emit('update:subirABiblioteca', ($event.target as HTMLInputElement).checked)"
        />
        <strong>Publicar también en Biblioteca del Agua</strong>
      </label>
    </div>

    <div class="as-grid-3" style="gap: 0.75rem; margin-bottom: 0.5rem;">
      <div>
        <label class="as-label">Subir PDF / Libro (opcional)</label>
        <input
          type="file"
          accept=".pdf,.doc,.docx"
          class="as-input"
          style="padding: 0.4rem;"
          @change="onPdfFileChange"
        />
        <div v-if="pdfStatusMsg || pdfNombre" class="pe-pdf-status">
          {{ pdfStatusMsg || `✅ Documento conservado: ${pdfNombre}` }}
        </div>
      </div>

      <div>
        <label class="as-label">Tipo de documento</label>
        <select
          class="as-select"
          :value="pdfTipo"
          @change="emit('update:pdfTipo', ($event.target as HTMLSelectElement).value)"
        >
          <option value="proyecto">Proyecto Técnico / Expediente</option>
          <option value="politica_publica">Política Pública / Plan Estatal</option>
          <option value="ley_decreto">Ley / Decreto / Normativa</option>
          <option value="informe_tecnico">Informe Técnico / Factibilidad</option>
          <option value="libro">Libro / Investigación</option>
        </select>
      </div>

      <div>
        <label class="as-label">Periodo de ejecución</label>
        <input
          type="text"
          class="as-input"
          :value="pdfPeriodoAnos"
          placeholder="Ej. 2026 - 2030"
          @input="emit('update:pdfPeriodoAnos', ($event.target as HTMLInputElement).value)"
        />
      </div>
    </div>

    <!-- Agregador de Hitos -->
    <div class="pe-hito-inputs">
      <input
        v-model="hitoAnio"
        type="text"
        class="as-input"
        placeholder="Año (ej. 2026)"
        style="max-width: 120px;"
      />
      <input
        v-model="hitoEtapa"
        type="text"
        class="as-input"
        placeholder="Etapa (ej. Inicio de obra)"
        style="max-width: 190px;"
        @keyup.enter="agregarHito"
      />
      <input
        v-model="hitoCtx"
        type="text"
        class="as-input"
        placeholder="Descripción del hito..."
        style="flex: 1; min-width: 180px;"
        @keyup.enter="agregarHito"
      />
      <button
        type="button"
        class="as-btn as-btn--secondary as-btn--sm"
        @click="agregarHito"
      >
        + Añadir Hito
      </button>
    </div>

    <!-- Lista de Hitos Registrados -->
    <div v-if="hitos.length > 0" class="pe-hitos-list">
      <div
        v-for="(h, idx) in hitos"
        :key="idx"
        class="pe-hito-item"
      >
        <span>
          <strong>{{ h.periodo }} · {{ h.titulo_etapa }}:</strong> {{ h.contexto }}
        </span>
        <button
          type="button"
          class="pe-del-btn"
          title="Eliminar hito"
          @click="eliminarHito(idx)"
        >
          ✕
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pe-biblio-checkbox {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.78rem;
  color: #0284c7;
  cursor: pointer;
}

.pe-pdf-status {
  font-size: 0.74rem;
  color: #15803d;
  margin-top: 0.25rem;
}

.pe-hito-inputs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.pe-hitos-list {
  margin-top: 0.6rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.pe-hito-item {
  font-size: 0.78rem;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  padding: 0.35rem 0.65rem;
  border-radius: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.pe-del-btn {
  border: none;
  background: none;
  color: #dc2626;
  cursor: pointer;
  font-size: 0.85rem;
  font-weight: 700;
}
</style>
