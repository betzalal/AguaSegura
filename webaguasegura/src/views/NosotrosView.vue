<script setup lang="ts">
import { ref, onMounted } from 'vue';
import '../pages/nosotros.css';
import { renderAcordeonFaq, bindAcordeonEvents } from '../components/acordeon';
import { enviarHistoriaUsuario, obtenerPaises } from '../core/db';
import { obtenerUsuarioActual } from '../core/auth';
import type { Usuario } from '../core/tipos';

const paises = obtenerPaises();
const usuario = ref<Usuario | null>(obtenerUsuarioActual());

const titulo = ref('');
const paisIso = ref(usuario.value?.paisIso || 'BO');
const fotoUrl = ref('');
const texto = ref('');
const historiaEnviada = ref(false);

const acordeonContainerRef = ref<HTMLElement | null>(null);
const acordeonHtml = renderAcordeonFaq();

function onStorySubmit(): void {
  if (!usuario.value) return;
  enviarHistoriaUsuario(
    {
      titulo: titulo.value.trim(),
      paisIso: paisIso.value || 'BO',
      texto: texto.value.trim(),
      fotoUrl: fotoUrl.value.trim() || undefined
    },
    usuario.value
  );
  historiaEnviada.value = true;
  titulo.value = '';
  fotoUrl.value = '';
  texto.value = '';
}

onMounted(() => {
  usuario.value = obtenerUsuarioActual();
  if (acordeonContainerRef.value) {
    bindAcordeonEvents(acordeonContainerRef.value);
  }
});
</script>

<template>
  <div>
    <!-- BLOQUE 1: CÓMO NACE AGUA SEGURA -->
    <section class="as-section as-section--dark" style="padding:4.5rem 0;">
      <div class="as-container">
        <div style="max-width:860px;margin:0 auto;text-align:center;">
          <span class="as-eyebrow" style="justify-content:center;">QUIÉNES SOMOS</span>
          <h1>Agua Segura surge con una misión</h1>
          <p style="margin-top:1.15rem;font-size:1.15rem;color:rgba(255,255,255,0.88);line-height:1.75;">
            Nace para ser un punto de referencia que monitorea la situación mundial del agua. En un contexto de cambio climático, los desafíos para asegurar este recurso vital crecen cada año. Nuestra iniciativa busca explorar y compartir soluciones innovadoras para garantizar agua segura en todos los ámbitos: desde el hogar hasta las comunidades y los lugares de trabajo. Nos inspira la necesidad de prepararnos para los desafíos que vienen y de asegurar que nadie se quede sin acceso a lo esencial.
          </p>
        </div>
      </div>
    </section>

    <!-- BLOQUE 2: MISIÓN, VISIÓN Y VALORES -->
    <section class="as-section">
      <div class="as-container">
        <div class="as-grid-3">
          <article class="as-card" style="border-top:4px solid var(--color-verde-agua);">
            <span class="as-eyebrow">01 · PROPÓSITO</span>
            <h3>Misión</h3>
            <p style="margin-top:0.65rem;color:var(--color-gris-pizarra);">
              Reunir y compartir información abierta sobre proyectos y políticas de agua, para que las ideas que funcionan lleguen a más lugares.
            </p>
          </article>

          <article class="as-card" style="border-top:4px solid var(--color-cian-proyectos);">
            <span class="as-eyebrow">02 · HORIZONTE</span>
            <h3>Visión</h3>
            <p style="margin-top:0.65rem;color:var(--color-gris-pizarra);">
              Un futuro en el que el acceso a agua segura sea un derecho garantizado y ninguna comunidad quede atrás.
            </p>
          </article>

          <article class="as-card" style="border-top:4px solid var(--color-ambar-politicas);">
            <span class="as-eyebrow">03 · PRINCIPIOS</span>
            <h3>Valores</h3>
            <div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-top:0.85rem;">
              <span class="as-badge as-badge--avance">Transparencia</span>
              <span class="as-badge as-badge--avance">Cooperación</span>
              <span class="as-badge as-badge--avance">Evidencia</span>
              <span class="as-badge as-badge--avance">Participación</span>
              <span class="as-badge as-badge--avance">Sostenibilidad</span>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- BLOQUES 3, 4 Y 5 -->
    <section class="as-section as-section--white">
      <div class="as-container">
        <div class="as-grid-3">
          <article class="as-card">
            <span class="as-eyebrow">COMPROMISO INTERGENERACIONAL</span>
            <h3>Preservando el agua para las generaciones futuras</h3>
            <p style="margin-top:0.75rem;color:var(--color-texto-secundario);">
              El agua es esencial para nuestra existencia, y protegerla debe ser una misión compartida. Como sociedad debemos avanzar hacia prácticas sostenibles que incluyan la conservación del agua y la eliminación de procesos que la desperdician. Este compromiso garantiza un presente donde todos puedan vivir en condiciones óptimas y deja un legado a las generaciones futuras, donde el acceso a agua segura sea un derecho universal.
            </p>
          </article>

          <article class="as-card">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="as-eyebrow">RESILIENCIA CLIMÁTICA</span>
              <span class="as-verify-tag">[VERIFICAR 2026]</span>
            </div>
            <h3>Apoyo en crisis: agua segura para todos</h3>
            <p style="margin-top:0.75rem;color:var(--color-texto-secundario);">
              En tiempos de sequía y crisis climática, las familias, los animales y las cosechas son los más afectados. En Agua Segura queremos apoyar a tantas familias como sea posible en estos momentos críticos, que se vuelven más intensos cada año. Desde 2025 trabajamos con otras organizaciones para llevar ayuda a las comunidades más vulnerables, para que nadie se quede sin agua segura cuando más la necesita.
            </p>
          </article>

          <article class="as-card">
            <span class="as-eyebrow">APRENDIZAJE COMPARTIDO</span>
            <h3>Innovaciones: buscando experiencias</h3>
            <p style="margin-top:0.75rem;color:var(--color-texto-secundario);">
              Exploramos y promovemos experiencias innovadoras que definen el futuro del agua. Abrimos la puerta a ideas y soluciones que impulsan una gestión más eficiente y resiliente, y conectamos iniciativas que marcan el camino hacia un uso responsable del recurso en comunidades de todo el mundo.
            </p>
          </article>
        </div>
      </div>
    </section>

    <!-- BLOQUES 6 Y 7: SOLUCIONES HÍDRICAS Y CONTAR MI HISTORIA -->
    <section id="contar-historia" class="as-section">
      <div class="as-container">
        <div class="as-grid-2">
          <div class="as-card" style="display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <span class="as-eyebrow">SOLUCIONES HÍDRICAS</span>
              <h2>¿Cómo transformamos nuestros entornos para enfrentar los desafíos del agua?</h2>
              <p style="margin-top:0.85rem;color:var(--color-gris-pizarra);">
                Desarrollamos planes estratégicos para crisis como el consumo excesivo en lugares de trabajo, la escasez en comunidades locales y los problemas durante sequías. Identificamos cada desafío y trabajamos en soluciones adaptadas a él.
              </p>
            </div>
            <div style="margin-top:1.5rem;">
              <RouterLink to="/contacto" class="as-btn as-btn--primary">
                ✉️ Contáctanos
              </RouterLink>
            </div>
          </div>

          <div class="as-card" style="border-color:var(--color-verde-agua);">
            <span class="as-eyebrow">SÉ UNA HISTORIA DE EJEMPLO</span>
            <h2>Comparte lo que funciona en tu comunidad</h2>
            <p style="margin:0.65rem 0 1.25rem;color:var(--color-texto-secundario);">
              ¿Eres la persona indicada en el momento indicado para tu comunidad, tu barrio o tu lugar de trabajo? Comparte tu historia con Agua Segura y sé parte del cambio hacia un futuro donde todos tengan agua segura y sostenible.
            </p>

            <form v-if="usuario" id="story-submit-form" @submit.prevent="onStorySubmit">
              <div class="as-form-group">
                <label class="as-label">Título de tu historia *</label>
                <input
                  v-model="titulo"
                  type="text"
                  name="titulo"
                  class="as-input"
                  placeholder="Ej. Cómo instalamos un sistema de lluvia en nuestra escuela"
                  required
                />
              </div>
              <div class="as-grid-2" style="gap:0.75rem;">
                <div class="as-form-group">
                  <label class="as-label">País *</label>
                  <select v-model="paisIso" name="paisIso" class="as-select" required>
                    <option v-for="p in paises" :key="p.iso2" :value="p.iso2">
                      {{ p.nombre }}
                    </option>
                  </select>
                </div>
                <div class="as-form-group">
                  <label class="as-label">Enlace a foto (opcional)</label>
                  <input v-model="fotoUrl" type="url" name="fotoUrl" class="as-input" placeholder="https://..." />
                </div>
              </div>
              <div class="as-form-group">
                <label class="as-label">Relata tu historia *</label>
                <textarea
                  v-model="texto"
                  name="texto"
                  rows="3"
                  class="as-textarea"
                  placeholder="Cuéntanos qué problema tenían, cómo lo resolvieron y quiénes participaron..."
                  required
                />
              </div>
              <button type="submit" class="as-btn as-btn--primary">Enviar historia a moderación</button>
              <div id="story-submit-feedback" aria-live="polite">
                <div v-if="historiaEnviada" class="as-alert as-alert--success">
                  ¡Gracias! Tu historia fue recibida y pasó a revisión editorial. Puedes ver su estado en
                  <RouterLink to="/cuenta">Mi cuenta</RouterLink>.
                </div>
              </div>
            </form>

            <template v-else>
              <div class="as-alert as-alert--info">
                Para contar tu historia y enviarla a revisión editorial, primero ingresa con tu cuenta gratuita.
              </div>
              <RouterLink to="/ingresar" class="as-btn as-btn--primary">
                📝 Contar mi historia (Ingresar)
              </RouterLink>
            </template>
          </div>
        </div>
      </div>
    </section>

    <!-- BLOQUE 8: PREGUNTAS FRECUENTES -->
    <section id="preguntas-frecuentes" class="as-section as-section--white">
      <div class="as-container">
        <div class="as-section-header as-section-header--center">
          <span class="as-eyebrow">RESOLVEMOS TUS DUDAS</span>
          <h2>Preguntas frecuentes (FAQ)</h2>
          <p class="as-section-subtitle">
            Todo sobre cómo funciona el observatorio, las capas del mapa, la barra de adopción y los roles de colaboración.
          </p>
        </div>

        <div ref="acordeonContainerRef" style="max-width:880px;margin:0 auto;" v-html="acordeonHtml" />
      </div>
    </section>
  </div>
</template>
