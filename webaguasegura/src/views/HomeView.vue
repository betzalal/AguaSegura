<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { inicializarHome } from '../pages/home';

const router = useRouter();
const rootRef = ref<HTMLElement | null>(null);

onMounted(() => {
  if (rootRef.value) {
    inicializarHome(rootRef.value, () => {
      router.replace('/bienvenida');
    });
  }
});
</script>

<template>
  <div ref="rootRef" />
</template>
