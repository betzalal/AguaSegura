<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { inicializarNoticias } from '../pages/noticias';

const rootRef = ref<HTMLElement | null>(null);

onMounted(() => {
  if (rootRef.value) {
    inicializarNoticias(rootRef.value);
  }
});
</script>

<template>
  <div ref="rootRef" />
</template>
