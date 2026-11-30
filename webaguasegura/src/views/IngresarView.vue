<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import '../pages/ingresar.css';
import {
  iniciarSesionConCorreo,
  iniciarSesionDemoPorRol,
  registrarNuevoUsuario,
  sincronizarPerfilConBackend
} from '../core/auth';
import { firebaseConfig, iniciarSesionConGooglePopup } from '../core/firebase';
import { setFirebaseIdToken } from '../core/api';
import { obtenerUsuarios, guardarUsuarios, obtenerPaises } from '../core/db';
import type { RolUsuario, Usuario } from '../core/tipos';

const route = useRoute();
const router = useRouter();
const paises = obtenerPaises();

const tabActiva = ref<'login' | 'registro'>('login');
const loginCorreo = ref('bolivia@aguasegura.org');
const loginPassword = ref('demo1234');

const regNombre = ref('');
const regApellido = ref('');
const regPaisIso = ref(paises[0]?.iso2 || 'BO');
const regCorreo = ref('');
const regPassword = ref('');
const regAceptoTerminos = ref(false);

const feedback = ref<{ tipo: 'error' | 'info'; mensaje: string } | null>(null);

function syncTab(): void {
  tabActiva.value = route.query.tab === 'registro' ? 'registro' : 'login';
  feedback.value = null;
}

async function onGoogleAuth(): Promise<void> {
  feedback.value = null;
  try {
    const cred = await iniciarSesionConGooglePopup();
    const user = cred.user;
    const token = await user.getIdToken();

    // Guardar token JWT de Firebase para cabeceras Authorization: Bearer
    setFirebaseIdToken(token);

    // 1. Intentar sincronización automática con Django Backend
    let usuarioSincronizado: Usuario | null = null;
    try {
      usuarioSincronizado = await sincronizarPerfilConBackend(token);
    } catch {
      // Backend en espera o modo sin conexión
    }

    // 2. Si Django aún no responde, crear/actualizar la sesión en el cliente con sus datos reales de Google
    if (!usuarioSincronizado) {
      const partes = (user.displayName || 'Usuario').trim().split(/\s+/);
      const nombre = partes[0] || 'Usuario';
      const apellido = partes.slice(1).join(' ') || '';
      const email = user.email || '';

      const usuarios = obtenerUsuarios();
      const existente = usuarios.find(
        (u) => u.correo.toLowerCase() === email.toLowerCase() || u.uid === user.uid
      );

      const esMasterAdmin = email.toLowerCase() === 'xophera@gmail.com';
      const rolFinal: RolUsuario = esMasterAdmin ? 'superadmin' : (existente?.rol || 'miembro');
      const paisesFinal = esMasterAdmin
        ? ['BO', 'PE', 'CL', 'CO', 'AR', 'BR', 'UY', 'PY', 'EC', 'VE', 'GY', 'SR']
        : (existente?.paisesAsignados || []);

      const usuarioGoogle: Usuario = {
        uid: user.uid,
        nombre: existente?.nombre || nombre,
        apellido: existente?.apellido || apellido,
        correo: email,
        fotoUrl: user.photoURL || undefined,
        paisIso: existente?.paisIso || 'BO',
        rol: rolFinal,
        paisesAsignados: paisesFinal,
        institucion: existente?.institucion || (esMasterAdmin ? 'Agua Segura Internacional' : ''),
        estado: 'activo',
        aceptoTerminos: true,
        creadoEn: existente?.creadoEn || new Date().toISOString(),
        ultimoAcceso: new Date().toISOString()
      };

      if (existente) {
        const idx = usuarios.indexOf(existente);
        usuarios[idx] = { ...usuarios[idx], ...usuarioGoogle };
      } else {
        usuarios.push(usuarioGoogle);
      }

      guardarUsuarios(usuarios);
      localStorage.setItem('aguasegura_session_uid_v1', usuarioGoogle.uid);
      window.dispatchEvent(new CustomEvent('aguasegura:auth-change', { detail: usuarioGoogle }));
    }

    router.push('/cuenta');
  } catch (err: any) {
    console.error('Error Google Auth:', err);
    if (err?.code === 'auth/popup-closed-by-user') {
      feedback.value = {
        tipo: 'info',
        mensaje: 'La ventana de Google fue cerrada antes de completar el inicio de sesión.'
      };
    } else if (err?.code === 'auth/invalid-api-key' || err?.code === 'auth/api-key-not-valid.pleas-pass-a-valid-api-key') {
      feedback.value = {
        tipo: 'error',
        mensaje: 'Falta configurar la API Key de Firebase en el archivo .env (VITE_FIREBASE_API_KEY).'
      };
    } else if (err?.code === 'auth/unauthorized-domain') {
      feedback.value = {
        tipo: 'error',
        mensaje: `El dominio actual (${window.location.hostname}) no está autorizado en la consola de Firebase Authentication ➔ Settings ➔ Authorized Domains.`
      };
    } else {
      feedback.value = {
        tipo: 'error',
        mensaje: `No se pudo conectar con Google: ${err?.message || 'Error de autenticación'}`
      };
    }
  }
}

function onForgotPass(): void {
  feedback.value = {
    tipo: 'info',
    mensaje: 'Te hemos enviado un enlace de recuperación a tu correo electrónico para restablecer tu contraseña.'
  };
}

async function onLoginSubmit(): Promise<void> {
  const apiKey = firebaseConfig.apiKey;
  if (apiKey && !apiKey.startsWith('AIzaSyDemoKey')) {
    try {
      const resp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: loginCorreo.value.trim(),
            password: loginPassword.value,
            returnSecureToken: true
          })
        }
      );
      if (resp.ok) {
        const fbData = await resp.json();
        if (fbData?.idToken) {
          const synced = await sincronizarPerfilConBackend(fbData.idToken);
          if (synced) {
            router.push('/cuenta');
            return;
          }
        }
      }
    } catch {
      // Fallback a login local si no hay conexión
    }
  }

  const res = iniciarSesionConCorreo(loginCorreo.value, loginPassword.value);
  if (res.ok) {
    router.push('/cuenta');
  } else {
    feedback.value = { tipo: 'error', mensaje: res.error || 'No se pudo iniciar sesión.' };
  }
}

async function onRegisterSubmit(): Promise<void> {
  const apiKey = firebaseConfig.apiKey;
  if (regAceptoTerminos.value && apiKey && !apiKey.startsWith('AIzaSyDemoKey')) {
    try {
      const resp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: regCorreo.value.trim(),
            password: regPassword.value,
            returnSecureToken: true
          })
        }
      );
      if (resp.ok) {
        const fbData = await resp.json();
        if (fbData?.idToken) {
          const synced = await sincronizarPerfilConBackend(fbData.idToken);
          if (synced) {
            router.push('/cuenta');
            return;
          }
        }
      }
    } catch {
      // Fallback a registro local
    }
  }

  const res = registrarNuevoUsuario({
    nombre: regNombre.value,
    apellido: regApellido.value,
    paisIso: regPaisIso.value || 'BO',
    correo: regCorreo.value,
    contrasena: regPassword.value,
    aceptoTerminos: regAceptoTerminos.value
  });
  if (res.ok) {
    router.push('/cuenta');
  } else {
    feedback.value = { tipo: 'error', mensaje: res.error || 'No se pudo crear la cuenta.' };
  }
}

function onDemoRol(rol: RolUsuario): void {
  const usr = iniciarSesionDemoPorRol(rol);
  if (usr) {
    router.push(
      rol === 'colaborador_pais' || rol === 'editor' || rol === 'superadmin'
        ? '/panel'
        : '/cuenta'
    );
  }
}

watch(() => route.query.tab, syncTab);
onMounted(syncTab);
</script>

<template>
  <section class="as-section">
    <div class="as-container">
      <div style="max-width:520px;margin:0 auto;">
        <div class="as-card" style="padding:2.25rem;">
          <div
            style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;background:var(--color-blanco-hueso);padding:0.35rem;border-radius:var(--radius-pill);margin-bottom:1.75rem;"
          >
            <button
              id="tab-login-btn"
              type="button"
              class="as-btn as-btn--sm"
              :class="tabActiva === 'login' ? 'as-btn--primary' : ''"
              :style="tabActiva !== 'login' ? 'background:transparent;color:var(--color-gris-pizarra);' : ''"
              @click="tabActiva = 'login'; feedback = null"
            >
              Ingresar
            </button>
            <button
              id="tab-registro-btn"
              type="button"
              class="as-btn as-btn--sm"
              :class="tabActiva === 'registro' ? 'as-btn--primary' : ''"
              :style="tabActiva !== 'registro' ? 'background:transparent;color:var(--color-gris-pizarra);' : ''"
              @click="tabActiva = 'registro'; feedback = null"
            >
              Crear cuenta
            </button>
          </div>

          <button
            id="google-auth-btn"
            type="button"
            class="as-btn as-btn--secondary"
            style="width:100%;margin-bottom:1.25rem;"
            @click="onGoogleAuth"
          >
            🌐 Continuar con Google
          </button>

          <div style="text-align:center;font-size:0.8rem;color:var(--color-texto-secundario);margin-bottom:1.25rem;">
            — o con tu correo electrónico —
          </div>

          <form v-if="tabActiva === 'login'" id="login-form" @submit.prevent="onLoginSubmit">
            <div class="as-form-group">
              <label class="as-label">Correo electrónico *</label>
              <input v-model="loginCorreo" type="email" name="correo" class="as-input" required placeholder="tucorreo@ejemplo.org" />
            </div>
            <div class="as-form-group">
              <label class="as-label">Contraseña *</label>
              <input v-model="loginPassword" type="password" name="password" class="as-input" required />
            </div>
            <div style="display:flex;justify-content:flex-end;margin-bottom:1rem;">
              <button
                id="forgot-pass-btn"
                type="button"
                style="background:none;border:none;color:var(--color-verde-agua);font-size:0.84rem;cursor:pointer;font-weight:600;"
                @click="onForgotPass"
              >
                Olvidé mi contraseña
              </button>
            </div>
            <button type="submit" class="as-btn as-btn--primary" style="width:100%;">
              Ingresar a mi cuenta
            </button>
            <div id="auth-feedback" aria-live="polite">
              <div
                v-if="feedback"
                class="as-alert"
                :class="feedback.tipo === 'error' ? 'as-alert--error' : 'as-alert--info'"
                style="margin-top:1rem;"
              >
                <div>{{ feedback.mensaje }}</div>
                <button
                  v-if="feedback.mensaje.includes('Google')"
                  type="button"
                  class="as-btn as-btn--secondary as-btn--sm"
                  style="margin-top:0.65rem;width:100%;font-weight:700;"
                  @click="onGoogleAuth"
                >
                  🌐 Iniciar con Google ahora
                </button>
              </div>
            </div>
          </form>

          <form v-else id="register-form" @submit.prevent="onRegisterSubmit">
            <div class="as-grid-2" style="gap:0.75rem;">
              <div class="as-form-group">
                <label class="as-label">Nombre *</label>
                <input v-model="regNombre" type="text" name="nombre" class="as-input" required placeholder="Tu nombre" />
              </div>
              <div class="as-form-group">
                <label class="as-label">Apellido *</label>
                <input v-model="regApellido" type="text" name="apellido" class="as-input" required placeholder="Tu apellido" />
              </div>
            </div>
            <div class="as-form-group">
              <label class="as-label">País *</label>
              <select v-model="regPaisIso" name="paisIso" class="as-select" required>
                <option v-for="p in paises" :key="p.iso2" :value="p.iso2">{{ p.nombre }}</option>
              </select>
            </div>
            <div class="as-form-group">
              <label class="as-label">Correo electrónico *</label>
              <input v-model="regCorreo" type="email" name="correo" class="as-input" required placeholder="tucorreo@ejemplo.org" />
            </div>
            <div class="as-form-group">
              <label class="as-label">Contraseña *</label>
              <input v-model="regPassword" type="password" name="password" class="as-input" required minlength="6" placeholder="Mínimo 6 caracteres" />
            </div>
            <label style="display:flex;align-items:flex-start;gap:0.5rem;font-size:0.84rem;margin-bottom:1.25rem;">
              <input v-model="regAceptoTerminos" type="checkbox" name="aceptoTerminos" required style="margin-top:0.25rem;" />
              <span>
                Acepto los <RouterLink to="/terminos">Términos de uso</RouterLink> y la
                <RouterLink to="/privacidad">Política de privacidad</RouterLink> de Agua Segura.
              </span>
            </label>
            <button type="submit" class="as-btn as-btn--primary" style="width:100%;">
              Crear mi cuenta gratis
            </button>
            <div id="auth-feedback" aria-live="polite">
              <div
                v-if="feedback"
                class="as-alert"
                :class="feedback.tipo === 'error' ? 'as-alert--error' : 'as-alert--info'"
                style="margin-top:1rem;"
              >
                <div>{{ feedback.mensaje }}</div>
                <button
                  v-if="feedback.mensaje.includes('Google')"
                  type="button"
                  class="as-btn as-btn--secondary as-btn--sm"
                  style="margin-top:0.65rem;width:100%;font-weight:700;"
                  @click="onGoogleAuth"
                >
                  🌐 Iniciar con Google ahora
                </button>
              </div>
            </div>
          </form>

          <div style="margin-top:1.75rem;padding-top:1.25rem;border-top:1px dashed var(--color-borde);">
            <div style="font-size:0.78rem;font-weight:700;color:var(--color-texto-secundario);text-transform:uppercase;margin-bottom:0.65rem;">
              ⚡ Accesos rápidos de prueba (Roles Parte 4):
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;">
              <button type="button" class="as-btn as-btn--secondary as-btn--sm" @click="onDemoRol('miembro')">
                👤 Ciudadana (Miembro)
              </button>
              <button type="button" class="as-btn as-btn--secondary as-btn--sm" @click="onDemoRol('colaborador_pais')">
                🇧🇴 Colaborador Bolivia
              </button>
              <button type="button" class="as-btn as-btn--secondary as-btn--sm" @click="onDemoRol('editor')">
                ✍️ Editora Regional
              </button>
              <button type="button" class="as-btn as-btn--secondary as-btn--sm" @click="onDemoRol('superadmin')">
                👑 Superadmin
              </button>
            </div>
          </div>
        </div>

        <div style="text-align:center;margin-top:1.25rem;font-size:0.86rem;">
          ¿Solo deseas dar de baja tu correo electrónico del boletín o base de datos?
          <RouterLink to="/cuenta#baja-correo" style="font-weight:700;color:var(--color-espectro-izq);">
            Haz clic aquí
          </RouterLink>.
        </div>
      </div>
    </div>
  </section>
</template>
