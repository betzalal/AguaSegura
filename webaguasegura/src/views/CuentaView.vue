<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import '../pages/cuenta.css';
import {
  obtenerUsuarioActual,
  actualizarPerfilUsuario,
  cerrarSesion,
  borrarMiCuentaActual,
  sincronizarPerfilConBackend,
  esUsuarioSuperadmin
} from '../core/auth';
import { getFirebaseIdToken } from '../core/api';
import { ETIQUETAS_ROL, puedeAccederAlPanel } from '../core/roles';
import {
  obtenerPaises,
  obtenerHistoriasUsuario,
  solicitarRolColaborador,
  eliminarSuscripcionYDatosPorCorreo
} from '../core/db';
import type { Usuario } from '../core/tipos';

const router = useRouter();
const paises = obtenerPaises();
const usuario = ref<Usuario | null>(obtenerUsuarioActual());

const nombre = ref(usuario.value?.nombre || '');
const apellido = ref(usuario.value?.apellido || '');
const paisIso = ref(usuario.value?.paisIso || 'BO');
const institucion = ref(usuario.value?.institucion || '');
const profileSaved = ref(false);

const rolPaisIso = ref(usuario.value?.paisIso || 'BO');
const rolInstitucion = ref(usuario.value?.institucion || '');
const rolMotivo = ref('');
const rolEnlace = ref('');
const roleSent = ref(false);

const correoBorrar = ref(usuario.value?.correo || '');
const removeEmailMsg = ref('');

const misHistorias = computed(() =>
  usuario.value ? obtenerHistoriasUsuario(usuario.value.uid) : []
);

const esColaboradorOPanel = computed(() =>
  usuario.value ? puedeAccederAlPanel(usuario.value) : false
);

const esSuperadmin = computed(() =>
  usuario.value ? esUsuarioSuperadmin(usuario.value) : false
);

function onProfileSubmit(): void {
  actualizarPerfilUsuario({
    nombre: nombre.value,
    apellido: apellido.value,
    paisIso: paisIso.value,
    institucion: institucion.value
  });
  usuario.value = obtenerUsuarioActual();
  profileSaved.value = true;
}

function onLogout(): void {
  cerrarSesion();
  router.push('/');
}

function onDeleteOwnAccount(): void {
  if (
    confirm(
      '¿Estás seguro de que deseas borrar tu cuenta y eliminar tu correo de Agua Segura? Esta acción no se puede deshacer.'
    )
  ) {
    borrarMiCuentaActual();
    router.push('/');
  }
}

function onRoleRequestSubmit(): void {
  if (!usuario.value) return;
  solicitarRolColaborador(
    {
      paisIso: rolPaisIso.value,
      institucion: rolInstitucion.value,
      motivo: rolMotivo.value,
      enlaceRespaldo: rolEnlace.value
    },
    usuario.value
  );
  roleSent.value = true;
  rolMotivo.value = '';
  rolEnlace.value = '';
}

function onRemoveEmailSubmit(): void {
  const email = correoBorrar.value.trim();
  if (!email) return;

  const res = eliminarSuscripcionYDatosPorCorreo(email);
  removeEmailMsg.value =
    res.eliminados.length > 0
      ? `Se eliminó el correo ${email} de: ${res.eliminados.join(', ')}.`
      : `El correo ${email} ha sido dado de baja y bloqueado para futuros envíos.`;
  correoBorrar.value = '';
}

onMounted(async () => {
  if (getFirebaseIdToken()) {
    await sincronizarPerfilConBackend();
  }
  usuario.value = obtenerUsuarioActual();
  if (usuario.value) {
    nombre.value = usuario.value.nombre;
    apellido.value = usuario.value.apellido;
    paisIso.value = usuario.value.paisIso;
    institucion.value = usuario.value.institucion || '';
    rolPaisIso.value = usuario.value.paisIso;
    rolInstitucion.value = usuario.value.institucion || '';
    correoBorrar.value = usuario.value.correo;
  }
});
</script>

<template>
  <section class="as-section">
    <div class="as-container">
      <div v-if="usuario" class="as-grid-2" style="align-items:start;margin-bottom:3rem;">
        <!-- Columna 1: Datos de Mi Cuenta -->
        <div class="as-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.25rem;gap:0.75rem;">
            <div style="display:flex;align-items:center;gap:0.85rem;">
              <img
                v-if="usuario.fotoUrl"
                :src="usuario.fotoUrl"
                :alt="usuario.nombre"
                style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid var(--color-verde-agua);"
              />
              <div>
                <span class="as-eyebrow">MI CUENTA</span>
                <h2>{{ usuario.nombre }} {{ usuario.apellido }}</h2>
                <p v-if="usuario.paisesAsignados.length > 0" style="font-size:0.8rem;color:var(--color-texto-secundario);margin:0;">
                  Países asignados: <strong>{{ usuario.paisesAsignados.join(', ') }}</strong>
                </p>
              </div>
            </div>
            <span class="as-badge as-badge--avance">{{ ETIQUETAS_ROL[usuario.rol] }}</span>
          </div>

          <form id="profile-update-form" @submit.prevent="onProfileSubmit">
            <div class="as-grid-2" style="gap:0.75rem;">
              <div class="as-form-group">
                <label class="as-label">Nombre</label>
                <input v-model="nombre" type="text" name="nombre" class="as-input" required />
              </div>
              <div class="as-form-group">
                <label class="as-label">Apellido</label>
                <input v-model="apellido" type="text" name="apellido" class="as-input" required />
              </div>
            </div>

            <div class="as-form-group">
              <label class="as-label">Correo electrónico (Verificado)</label>
              <input
                type="email"
                class="as-input"
                :value="usuario.correo"
                disabled
                style="background:var(--color-blanco-hueso);"
              />
            </div>

            <div class="as-grid-2" style="gap:0.75rem;">
              <div class="as-form-group">
                <label class="as-label">País</label>
                <select v-model="paisIso" name="paisIso" class="as-select">
                  <option v-for="p in paises" :key="p.iso2" :value="p.iso2">
                    {{ p.nombre }}
                  </option>
                </select>
              </div>
              <div class="as-form-group">
                <label class="as-label">Institución (opcional)</label>
                <input v-model="institucion" type="text" name="institucion" class="as-input" />
              </div>
            </div>

            <div style="font-size:0.8rem;color:var(--color-texto-secundario);margin-bottom:1rem;">
              <strong>Seguridad Firestore (Parte 2.5):</strong> Tu rol actual (<code>{{ usuario.rol }}</code>) y países asignados (<code>{{ usuario.paisesAsignados.join(', ') || 'Ninguno' }}</code>) están protegidos y solo pueden ser modificados por un administrador.
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:0.75rem;">
              <button type="submit" class="as-btn as-btn--primary as-btn--sm">Guardar cambios</button>
              <RouterLink v-if="esSuperadmin" to="/admin" class="as-btn as-btn--sm" style="background:#9333ea;color:#ffffff;border:none;">
                👑 Consola Maestra (Admin)
              </RouterLink>
              <RouterLink v-if="esColaboradorOPanel" to="/panel" class="as-btn as-btn--secondary as-btn--sm">
                🎛️ Ir a Mi Panel Editorial
              </RouterLink>
              <button id="account-logout-btn" type="button" class="as-btn as-btn--secondary as-btn--sm" @click="onLogout">
                Cerrar sesión
              </button>
            </div>
            <div id="profile-feedback" aria-live="polite">
              <div v-if="profileSaved" class="as-alert as-alert--success">
                Datos actualizados correctamente.
              </div>
            </div>
          </form>

          <!-- Mis historias -->
          <div style="margin-top:2rem;padding-top:1.5rem;border-top:1px solid var(--color-borde);">
            <h3 style="font-size:1.1rem;margin-bottom:0.75rem;">Mis historias enviadas ({{ misHistorias.length }})</h3>
            <div v-if="misHistorias.length > 0" style="display:flex;flex-direction:column;gap:0.5rem;">
              <div
                v-for="h in misHistorias"
                :key="h.id"
                style="padding:0.65rem;border:1px solid var(--color-borde);border-radius:var(--radius-sm);display:flex;justify-content:space-between;align-items:center;"
              >
                <span><strong>{{ h.titulo }}</strong> ({{ h.paisIso }})</span>
                <span class="as-badge as-badge--politica">{{ h.estado }}</span>
              </div>
            </div>
            <p v-else style="font-size:0.88rem;color:var(--color-texto-secundario);">
              Aún no has enviado historias comunitarias.
              <RouterLink to="/nosotros#contar-historia">Contar mi primera historia →</RouterLink>
            </p>
          </div>

          <!-- Zona de peligro -->
          <div
            style="margin-top:2rem;padding:1.15rem;border:1px solid rgba(200,85,61,0.4);background:var(--color-espectro-izq-bg);border-radius:var(--radius-sm);"
          >
            <h4 style="color:#8f321e;font-size:0.98rem;">Borrar mi cuenta y mis datos</h4>
            <p style="font-size:0.84rem;color:#8f321e;margin:0.35rem 0 0.85rem;">
              Eliminará permanentemente tu perfil (<strong>{{ usuario.correo }}</strong>) y cualquier suscripción asociada.
            </p>
            <button
              id="delete-own-account-btn"
              type="button"
              class="as-btn as-btn--sm"
              style="background:var(--color-espectro-izq);color:#ffffff;"
              @click="onDeleteOwnAccount"
            >
              🗑️ Borrar mi cuenta definitivamente
            </button>
          </div>
        </div>

        <!-- Columna 2: Superadministrador / Solicitar rol -->
        <div v-if="esSuperadmin" class="as-card" style="border-top:4px solid #9333ea;background:#faf5ff;">
          <span class="as-eyebrow" style="color:#9333ea;">SUPERADMINISTRADOR MASTER</span>
          <h2 style="color:#581c87;">Control Total del Sistema</h2>
          <p style="color:#4b5563;font-size:0.92rem;margin:0.4rem 0 1.25rem;line-height:1.6;">
            Tienes asignado el rango de <strong>Superadministrador</strong> con permisos globales sobre todos los países de Sudamérica. Desde tu consola privada protegida por PIN puedes gestionar roles, cambiar permisos, aprobar publicaciones y moderar la plataforma.
          </p>
          <div style="display:flex;flex-direction:column;gap:0.75rem;">
            <RouterLink to="/admin" class="as-btn as-btn--primary" style="background:#9333ea;justify-content:center;">
              👑 Entrar a la Consola Maestra (PIN 1967)
            </RouterLink>
            <RouterLink to="/panel" class="as-btn as-btn--secondary" style="justify-content:center;">
              🎛️ Ir al Panel Editorial General
            </RouterLink>
          </div>
        </div>

        <!-- Columna 2: Solicitar rol de colaborador (usuarios normales) -->
        <div v-else id="solicitar-rol" class="as-card" style="border-top:4px solid var(--color-verde-agua);">
          <span class="as-eyebrow">FLUJO DEL COLABORADOR</span>
          <h2>Solicitar rol de colaborador de país</h2>
          <p style="color:var(--color-texto-secundario);font-size:0.92rem;margin:0.4rem 0 1.25rem;">
            Los colaboradores de país pueden cargar proyectos, políticas, noticias y documentos de su país en el mapa. Nuestro equipo revisa tu solicitud y te responde por correo.
          </p>

          <form id="role-request-form" @submit.prevent="onRoleRequestSubmit">
            <div class="as-form-group">
              <label class="as-label">País para el que solicitas permiso *</label>
              <select v-model="rolPaisIso" name="paisIso" class="as-select" required>
                <option v-for="p in paises" :key="p.iso2" :value="p.iso2">
                  {{ p.nombre }} ({{ p.iso2 }})
                </option>
              </select>
            </div>

            <div class="as-form-group">
              <label class="as-label">Institución u organización que representas *</label>
              <input
                v-model="rolInstitucion"
                type="text"
                name="institucion"
                class="as-input"
                required
                placeholder="Ej. Universidad Mayor de San Simón / ONG / Municipio"
              />
            </div>

            <div class="as-form-group">
              <label class="as-label">Motivo y experiencia con proyectos o políticas de agua *</label>
              <textarea
                v-model="rolMotivo"
                name="motivo"
                rows="3"
                class="as-textarea"
                required
                placeholder="Cuéntanos qué proyectos o normativas deseas documentar en tu país..."
              />
            </div>

            <div class="as-form-group">
              <label class="as-label">Enlace a respaldo (Web institucional, LinkedIn, ORCID) *</label>
              <input
                v-model="rolEnlace"
                type="url"
                name="enlaceRespaldo"
                class="as-input"
                required
                placeholder="https://linkedin.com/in/..."
              />
            </div>

            <button type="submit" class="as-btn as-btn--primary">
              Enviar solicitud de rol
            </button>
            <div id="role-request-feedback" aria-live="polite">
              <div v-if="roleSent" class="as-alert as-alert--success">
                Solicitud enviada correctamente. Un administrador revisará tu perfil y te asignará el país solicitado.
              </div>
            </div>
          </form>
        </div>
      </div>

      <div v-else class="as-card" style="text-align:center;padding:2.5rem;margin-bottom:2.5rem;">
        <h2>No has iniciado sesión</h2>
        <p style="color:var(--color-texto-secundario);margin:0.5rem 0 1.25rem;">
          Ingresa a tu cuenta para gestionar tu perfil, ver tus historias o solicitar el rol de colaborador de país.
        </p>
        <RouterLink to="/ingresar" class="as-btn as-btn--primary">Ir a Ingresar / Crear cuenta</RouterLink>
      </div>

      <!-- SECCIÓN ABIERTA DE BORRADO DE CORREO ELECTRÓNICO -->
      <div id="baja-correo" class="as-card" style="max-width:720px;margin:0 auto;border:1px solid var(--color-borde);">
        <span class="as-eyebrow" style="color:var(--color-espectro-izq);">AUTOGESTIÓN DE PRIVACIDAD Y DATOS</span>
        <h2>Dar de baja y borrar mi correo electrónico</h2>
        <p style="color:var(--color-texto-secundario);margin:0.4rem 0 1.25rem;font-size:0.94rem;">
          En cumplimiento con nuestra <RouterLink to="/privacidad">Política de Privacidad</RouterLink>, puedes eliminar en cualquier momento tu dirección de correo electrónico de nuestra lista de boletines (suscriptores), registros de contacto y cuentas de usuario sin necesidad de trámites adicionales.
        </p>

        <form
          id="remove-email-form"
          style="display:flex;flex-wrap:wrap;gap:0.75rem;align-items:flex-end;"
          @submit.prevent="onRemoveEmailSubmit"
        >
          <div style="flex:1;min-width:250px;">
            <label class="as-label">Correo electrónico que deseas borrar de Agua Segura *</label>
            <input
              v-model="correoBorrar"
              type="email"
              name="correoBorrar"
              class="as-input"
              required
              placeholder="tucorreo@ejemplo.org"
            />
          </div>
          <button type="submit" class="as-btn" style="background:var(--color-espectro-izq);color:#ffffff;">
            🗑️ Borrar mi correo ahora
          </button>
        </form>
        <div id="remove-email-feedback" aria-live="polite">
          <div v-if="removeEmailMsg" class="as-alert as-alert--success" style="margin-top:1rem;">
            ✅ <strong>Baja completada:</strong> {{ removeEmailMsg }}
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
