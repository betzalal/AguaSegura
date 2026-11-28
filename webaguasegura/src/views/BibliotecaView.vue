<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { inicializarBiblioteca } from '../pages/biblioteca';

const rootRef = ref<HTMLElement | null>(null);
let cleanupFn: (() => void) | null = null;

onMounted(() => {
  if (rootRef.value) {
    cleanupFn = inicializarBiblioteca(rootRef.value);
  }
});

onUnmounted(() => {
  if (cleanupFn) {
    cleanupFn();
    cleanupFn = null;
  }
});
</script>

<template>
  <div ref="rootRef" />
</template>
