<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { inicializarDetalleNoticia } from '../pages/noticia';

const route = useRoute();
const rootRef = ref<HTMLElement | null>(null);

function cargarNoticia(): void {
  if (!rootRef.value) return;
  const slugParam = typeof route.params.slug === 'string' ? route.params.slug : undefined;
  inicializarDetalleNoticia(rootRef.value, slugParam);
}

watch(() => route.fullPath, cargarNoticia);
onMounted(cargarNoticia);
</script>

<template>
  <div ref="rootRef" />
</template>
