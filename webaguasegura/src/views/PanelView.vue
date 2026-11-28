<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { inicializarPanel } from '../pages/panel';

const rootRef = ref<HTMLElement | null>(null);

onMounted(() => {
  if (rootRef.value) {
    inicializarPanel(rootRef.value);
  }
});
</script>

<template>
  <div ref="rootRef" />
</template>
