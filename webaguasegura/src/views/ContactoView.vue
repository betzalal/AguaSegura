<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import '../pages/contacto.css';
import { enviarContacto, obtenerPaises } from '../core/db';

const route = useRoute();
const paises = obtenerPaises();

const nombre = ref('');
const correo = ref('');
const motivo = ref('consultoria');
const paisIso = ref('');
const mensaje = ref('');
const hpTrap = ref('');
const enviado = ref(false);

function syncFromRoute(): void {
  const m = typeof route.query.motivo === 'string' ? route.query.motivo : 'consultoria';
  motivo.value = ['consultoria', 'empresa', 'reporte', 'error_ficha', 'otro'].includes(m)
    ? m
    : 'consultoria';
  const refFicha = typeof route.query.ref === 'string' ? route.query.ref : '';
  if (refFicha) {
    mensaje.value = `Reporte sobre ficha código ${refFicha}: `;
  }
}

function onSubmit(): void {
  if (hpTrap.value) return;

  enviarContacto({
    nombre: nombre.value.trim(),
    correo: correo.value.trim(),
    motivo: (motivo.value as 'consultoria' | 'reporte' | 'empresa' | 'error_ficha' | 'otro') || 'otro',
    paisIso: paisIso.value.trim() || undefined,
    mensaje: mensaje.value.trim()
  });

  enviado.value = true;
  nombre.value = '';
  correo.value = '';
  paisIso.value = '';
  mensaje.value = '';
}

watch(() => route.query, syncFromRoute);
onMounted(syncFromRoute);
</script>

<template>
  <section class="as-section">
    <div class="as-container">
      <div class="as-grid-2" style="align-items:start;">
        <div class="as-card" style="background:var(--color-azul-profundo);color:var(--color-blanco);padding:2.5rem;">
          <span class="as-eyebrow" style="color:var(--color-cian-proyectos);">CANAL DIRECTO</span>
          <h1 style="color:var(--color-blanco);font-size:2.2rem;margin-bottom:1rem;">
            Hablemos y hagamos el cambio juntos
          </h1>
          <p style="color:rgba(255,255,255,0.85);margin-bottom:2rem;">
            ¿Necesitas asesoría hídrica para tu empresa, deseas reportar un problema de agua en tu comunidad, proponer una alianza institucional o corregir un dato en nuestras fichas? Nuestro equipo te responderá a la brevedad.
          </p>

          <div style="display:flex;flex-direction:column;gap:1.25rem;margin-bottom:2rem;">
            <div>
              <div style="font-size:0.78rem;text-transform:uppercase;color:var(--color-cian-proyectos);font-weight:700;">
                Correo electrónico oficial
              </div>
              <div style="font-size:1.02rem;font-weight:600;">contacto@aguasegura.org</div>
            </div>
            <div>
              <div style="font-size:0.78rem;text-transform:uppercase;color:var(--color-cian-proyectos);font-weight:700;">
                Cobertura regional
              </div>
              <div>Observatorio Hídrico de Sudamérica (Sede operativa Bolivia)</div>
            </div>
          </div>

          <div
            style="padding:1rem;border-radius:var(--radius-sm);background:rgba(255,255,255,0.08);border-left:4px solid var(--color-ambar-politicas);font-size:0.86rem;"
          >
            <strong>⚠️ Nota importante:</strong> Agua Segura es un observatorio y centro de articulación técnica, no un servicio de emergencias. Si existe un riesgo inmediato para la vida o salud en tu localidad, comunícate con las autoridades sanitarias o de defensa civil de tu país.
          </div>
        </div>

        <div class="as-card" style="padding:2.25rem;">
          <h2>Envíanos un mensaje</h2>
          <p style="color:var(--color-texto-secundario);margin:0.35rem 0 1.5rem;">
            Completa el formulario y derivaremos tu consulta al especialista correspondiente.
          </p>

          <form id="contact-page-form" @submit.prevent="onSubmit">
            <input v-model="hpTrap" type="text" name="hp_trap" style="display:none" tabindex="-1" autocomplete="off" />

            <div class="as-grid-2" style="gap:0.85rem;">
              <div class="as-form-group">
                <label class="as-label">Nombre completo *</label>
                <input v-model="nombre" type="text" name="nombre" class="as-input" required placeholder="Ej. Mariana López" />
              </div>
              <div class="as-form-group">
                <label class="as-label">Correo electrónico *</label>
                <input v-model="correo" type="email" name="correo" class="as-input" required placeholder="mariana@ejemplo.org" />
              </div>
            </div>

            <div class="as-grid-2" style="gap:0.85rem;">
              <div class="as-form-group">
                <label class="as-label">Motivo de contacto *</label>
                <select v-model="motivo" name="motivo" class="as-select" required>
                  <option value="consultoria">Consultoría o asesoría técnica</option>
                  <option value="empresa">Involucrar a mi empresa / Huella hídrica</option>
                  <option value="reporte">Reportar un problema de agua en mi comunidad</option>
                  <option value="error_ficha">Reportar un error en una ficha del mapa/noticia</option>
                  <option value="otro">Donaciones, alianzas u otro motivo</option>
                </select>
              </div>

              <div class="as-form-group">
                <label class="as-label">País</label>
                <select v-model="paisIso" name="paisIso" class="as-select">
                  <option value="">Selecciona tu país</option>
                  <option v-for="p in paises" :key="p.iso2" :value="p.iso2">{{ p.nombre }}</option>
                </select>
              </div>
            </div>

            <div class="as-form-group">
              <label class="as-label">Mensaje *</label>
              <textarea
                v-model="mensaje"
                name="mensaje"
                rows="5"
                class="as-textarea"
                required
                placeholder="Cuéntanos en detalle tu consulta, situación comunitaria o propuesta..."
              />
            </div>

            <button type="submit" class="as-btn as-btn--primary" style="width:100%;">
              Enviar mensaje →
            </button>
            <div id="contact-form-feedback" aria-live="polite">
              <div v-if="enviado" class="as-alert as-alert--success" style="margin-top:1rem;">
                ¡Mensaje enviado! Hemos registrado tu consulta y nuestro equipo te responderá por correo electrónico.
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  </section>
</template>
