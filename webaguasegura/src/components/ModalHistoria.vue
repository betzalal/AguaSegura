<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { enviarHistoriaUsuario, obtenerPaises } from '../core/db';
import { obtenerUsuarioActual } from '../core/auth';
import type { Usuario } from '../core/tipos';

const abierto = ref(false);
const usuario = ref<Usuario | null>(obtenerUsuarioActual());
const paises = obtenerPaises();

const titulo = ref('');
const paisIso = ref('BO');
const fotoUrl = ref('');
const texto = ref('');
const enviado = ref(false);

function abrirModal(): void {
  usuario.value = obtenerUsuarioActual();
  if (usuario.value?.paisIso) {
    paisIso.value = usuario.value.paisIso;
  }
  enviado.value = false;
  abierto.value = true;
}

function cerrarModal(): void {
  abierto.value = false;
}

function enviarHistoria(): void {
  if (!usuario.value) return;
  enviarHistoriaUsuario(
    {
      titulo: titulo.value.trim(),
      paisIso: paisIso.value.trim(),
      texto: texto.value.trim(),
      fotoUrl: fotoUrl.value.trim() || undefined
    },
    usuario.value
  );
  enviado.value = true;
  titulo.value = '';
  fotoUrl.value = '';
  texto.value = '';
}

onMounted(() => {
  window.addEventListener('aguasegura:abrir-modal-historia', abrirModal);
});

onUnmounted(() => {
  window.removeEventListener('aguasegura:abrir-modal-historia', abrirModal);
});
</script>

<template>
  <div
    v-if="abierto"
    class="as-modal-historia-backdrop"
    role="dialog"
    aria-modal="true"
    aria-labelledby="modal-historia-title"
    @click.self="cerrarModal"
  >
    <div class="as-card as-modal-historia-card">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;">
        <div>
          <span class="as-eyebrow">SÉ UNA HISTORIA DE EJEMPLO</span>
          <h2 id="modal-historia-title">Contar mi historia</h2>
        </div>
        <button type="button" class="as-btn as-btn--secondary as-btn--sm" @click="cerrarModal">
          ✕
        </button>
      </div>

      <div v-if="usuario" style="margin-top:1rem;">
        <form @submit.prevent="enviarHistoria">
          <div class="as-form-group">
            <label class="as-label">Título de tu historia *</label>
            <input
              v-model="titulo"
              type="text"
              class="as-input"
              placeholder="Ej. Cómo instalamos un sistema de lluvia en nuestra escuela"
              required
            />
          </div>
          <div class="as-grid-2" style="gap:0.75rem;">
            <div class="as-form-group">
              <label class="as-label">País *</label>
              <select v-model="paisIso" class="as-select" required>
                <option v-for="p in paises" :key="p.iso2" :value="p.iso2">
                  {{ p.nombre }}
                </option>
              </select>
            </div>
            <div class="as-form-group">
              <label class="as-label">Enlace a foto (opcional)</label>
              <input v-model="fotoUrl" type="url" class="as-input" placeholder="https://..." />
            </div>
          </div>
          <div class="as-form-group">
            <label class="as-label">Relata tu historia *</label>
            <textarea
              v-model="texto"
              rows="3"
              class="as-textarea"
              placeholder="Cuéntanos qué problema tenían, cómo lo resolvieron y quiénes participaron..."
              required
            />
          </div>
          <button type="submit" class="as-btn as-btn--primary">Enviar historia a moderación</button>
        </form>
        <div v-if="enviado" class="as-alert as-alert--success" style="margin-top:1rem;">
          ¡Gracias! Tu historia fue recibida y pasó a revisión editorial. Puedes ver su estado en
          <RouterLink to="/cuenta" @click="cerrarModal">Mi cuenta</RouterLink>.
        </div>
      </div>

      <div v-else style="margin-top:1rem;">
        <div class="as-alert as-alert--info">
          Para contar tu historia y enviarla a revisión editorial, primero ingresa con tu cuenta gratuita.
        </div>
        <RouterLink to="/ingresar" class="as-btn as-btn--primary" @click="cerrarModal">
          📝 Contar mi historia (Ingresar)
        </RouterLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
.as-modal-historia-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9000;
  background: rgba(11, 31, 51, 0.62);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
}

.as-modal-historia-card {
  width: 100%;
  max-width: 640px;
  max-height: 90vh;
  overflow-y: auto;
}
</style>
