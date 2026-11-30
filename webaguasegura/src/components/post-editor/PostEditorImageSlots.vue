<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import type { BloqueImagenSeccion } from '../../core/post-editor-service';
import { comprimirImagenDataUrl } from '../../core/idb-storage';

const SECCIONES_IMAGEN: { pos: BloqueImagenSeccion['posicion']; label: string }[] = [
  { pos: 'inicio', label: '1. Inicio (Portada)' },
  { pos: 'medio', label: '2. Medio del texto' },
  { pos: 'siguiente', label: '3. Siguientes partes' },
  { pos: 'final', label: '4. Cierre / Final' }
];

const props = defineProps<{
  modelValue: BloqueImagenSeccion[];
  slotActivo: BloqueImagenSeccion['posicion'];
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', bloques: BloqueImagenSeccion[]): void;
  (e: 'update:slotActivo', pos: BloqueImagenSeccion['posicion']): void;
}>();

function obtenerBloque(pos: BloqueImagenSeccion['posicion']): BloqueImagenSeccion | undefined {
  return props.modelValue.find((b) => b.posicion === pos);
}

async function guardarImagenEnSlot(
  pos: BloqueImagenSeccion['posicion'],
  dataUrl: string,
  pieSugerido = 'Imagen pegada desde portapapeles'
) {
  const comprimida = await comprimirImagenDataUrl(dataUrl);
  const secInfo = SECCIONES_IMAGEN.find((s) => s.pos === pos) || SECCIONES_IMAGEN[0];
  const nuevaLista = props.modelValue.filter((b) => b.posicion !== pos);
  nuevaLista.push({
    id: `img-${pos}-${Date.now()}`,
    posicion: pos,
    etiquetaPosicion: secInfo.label,
    dataUrl: comprimida,
    pie: pieSugerido
  });
  emit('update:modelValue', nuevaLista);
  emit('update:slotActivo', pos);
}

function leerArchivoImagenEnSlot(pos: BloqueImagenSeccion['posicion'], file: File) {
  const reader = new FileReader();
  reader.onload = () => {
    guardarImagenEnSlot(
      pos,
      String(reader.result),
      file.name ? file.name.replace(/\.[^.]+$/, '') : 'Foto cargada'
    );
  };
  reader.readAsDataURL(file);
}

function onFileSelect(pos: BloqueImagenSeccion['posicion'], event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) {
    leerArchivoImagenEnSlot(pos, file);
    input.value = '';
  }
}

function onSlotClick(pos: BloqueImagenSeccion['posicion']) {
  emit('update:slotActivo', pos);
}

function onDragOver(pos: BloqueImagenSeccion['posicion'], event: DragEvent) {
  event.preventDefault();
  if (props.slotActivo !== pos) {
    emit('update:slotActivo', pos);
  }
}

function onDrop(pos: BloqueImagenSeccion['posicion'], event: DragEvent) {
  event.preventDefault();
  const file = event.dataTransfer?.files?.[0];
  if (file && file.type.startsWith('image/')) {
    leerArchivoImagenEnSlot(pos, file);
  }
}

function onPieInput(pos: BloqueImagenSeccion['posicion'], nuevoPie: string) {
  const nuevaLista = props.modelValue.map((b) => {
    if (b.posicion === pos) {
      return { ...b, pie: nuevoPie };
    }
    return b;
  });
  emit('update:modelValue', nuevaLista);
}

function quitarImagen(pos: BloqueImagenSeccion['posicion']) {
  const nuevaLista = props.modelValue.filter((b) => b.posicion !== pos);
  emit('update:modelValue', nuevaLista);
}

// Escucha global de Ctrl + V
function handleGlobalPaste(e: ClipboardEvent) {
  const cb = e.clipboardData;
  if (!cb) return;

  // 1. Binario de imagen directo del portapapeles
  const items = Array.from(cb.items || []);
  const imgItem = items.find((item) => item.type.startsWith('image/'));
  if (imgItem) {
    const file = imgItem.getAsFile();
    if (file) {
      e.preventDefault();
      leerArchivoImagenEnSlot(props.slotActivo, file);
      return;
    }
  }

  // 2. Si el usuario está escribiendo dentro de un input o textarea normal, no interceptar texto
  const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
  if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

  // 3. HTML con etiqueta <img>
  const htmlClip = cb.getData('text/html') || '';
  const matchHtmlImg = htmlClip.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (matchHtmlImg && matchHtmlImg[1]) {
    e.preventDefault();
    guardarImagenEnSlot(props.slotActivo, matchHtmlImg[1], 'Imagen pegada desde la web');
    return;
  }

  // 4. URL de imagen directa
  const textClip = (cb.getData('text/plain') || '').trim();
  if (/^(https?:\/\/[^\s]+\.(jpg|jpeg|png|webp|gif|svg)(\?[^\s]*)?|data:image\/)/i.test(textClip)) {
    e.preventDefault();
    guardarImagenEnSlot(props.slotActivo, textClip, 'Imagen pegada por enlace');
  }
}

onMounted(() => {
  window.addEventListener('paste', handleGlobalPaste);
});

onUnmounted(() => {
  window.removeEventListener('paste', handleGlobalPaste);
});
</script>

<template>
  <div class="pe-card">
    <div class="pe-card__title">
      <span>🖼️ Imágenes por Etapa del Artículo (Inicio, Medio, Siguiente y Final)</span>
      <span class="pe-card__tip">
        💡 Haz clic en cualquier cuadro (1 a 4) y presiona Ctrl + V para pegar directo de la web
      </span>
    </div>

    <div class="pe-media-grid">
      <div
        v-for="sec in SECCIONES_IMAGEN"
        :key="sec.pos"
        class="pe-media-slot"
        :class="{
          'has-image': !!obtenerBloque(sec.pos),
          'is-paste-target': slotActivo === sec.pos
        }"
        tabindex="0"
        title="Haz clic aquí y presiona Ctrl + V para pegar una imagen copiada de la web"
        @click="onSlotClick(sec.pos)"
        @dragover="onDragOver(sec.pos, $event)"
        @drop="onDrop(sec.pos, $event)"
      >
        <div class="pe-slot-header">
          <span class="pe-media-slot__badge">{{ sec.label }}</span>
          <span v-if="slotActivo === sec.pos" class="pe-active-badge">
            📋 Ctrl+V activo
          </span>
        </div>

        <!-- Si ya tiene imagen -->
        <template v-if="obtenerBloque(sec.pos)">
          <img
            :src="obtenerBloque(sec.pos)!.dataUrl"
            class="pe-media-slot__thumb"
            :alt="sec.label"
          />
          <input
            type="text"
            class="as-input pe-caption-input"
            :value="obtenerBloque(sec.pos)!.pie"
            placeholder="Pie de foto..."
            @click.stop
            @input="onPieInput(sec.pos, ($event.target as HTMLInputElement).value)"
          />
          <button
            type="button"
            class="as-btn as-btn--secondary as-btn--sm pe-remove-btn"
            @click.stop="quitarImagen(sec.pos)"
          >
            🗑️ Quitar
          </button>
        </template>

        <!-- Si está vacío -->
        <template v-else>
          <div
            class="pe-empty-hint"
            :style="{ color: slotActivo === sec.pos ? '#0284c7' : '#64748b', fontWeight: slotActivo === sec.pos ? '700' : '500' }"
          >
            {{ slotActivo === sec.pos ? '📋 Presiona Ctrl + V para pegar aquí' : 'Haz clic aquí y usa Ctrl + V' }}
          </div>
          <label class="as-btn as-btn--secondary as-btn--sm pe-upload-btn" @click.stop>
            📁 O elegir archivo
            <input
              type="file"
              accept="image/*"
              style="display: none;"
              @change="onFileSelect(sec.pos, $event)"
            />
          </label>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pe-card__tip {
  font-size: 0.75rem;
  color: #0284c7;
  font-weight: 700;
}

.pe-slot-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  margin-bottom: 0.35rem;
}

.pe-active-badge {
  font-size: 0.66rem;
  font-weight: 800;
  color: #15803d;
  background: #dcfce7;
  padding: 0.12rem 0.42rem;
  border-radius: 999px;
}

.pe-caption-input {
  font-size: 0.74rem;
  padding: 0.25rem 0.4rem;
  margin-bottom: 0.3rem;
}

.pe-remove-btn {
  font-size: 0.7rem;
  padding: 0.2rem 0.5rem;
}

.pe-empty-hint {
  font-size: 0.74rem;
  margin: 0.45rem 0;
}

.pe-upload-btn {
  cursor: pointer;
  font-size: 0.73rem;
  padding: 0.28rem 0.55rem;
}
</style>
