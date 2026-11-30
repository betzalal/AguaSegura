<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import {
  obtenerUsuarioActual,
  SUPERADMIN_MASTER_EMAIL,
  estaDesbloqueadoMasterAdmin,
  desbloquearMasterAdmin,
  bloquearMasterAdmin
} from '../core/auth';
import {
  obtenerUsuarios,
  cambiarRolUsuario,
  cambiarEstadoUsuario,
  eliminarUsuarioPorUid,
  obtenerSolicitudesRol,
  resolverSolicitudRol,
  obtenerProyectos,
  obtenerPoliticas,
  obtenerNoticias,
  aprobarContenidoEnRevision,
  eliminarPublicacionPorId,
  obtenerOrganizaciones,
  cambiarEstadoOrganizacion,
  crearOrganizacionPorAdmin,
  eliminarOrganizacionPorId,
  obtenerAuditoria,
  obtenerPaises,
  limpiarBaseDeDatosA0,
  restaurarDatosDemo
} from '../core/db';
import { ETIQUETAS_ROL } from '../core/roles';
import type { Usuario, RolUsuario, Proyecto, Politica, Noticia, SolicitudRol, Organizacion, RegistroAuditoria } from '../core/tipos';

// 1. Estado de Sesión y Candado de Seguridad (PIN: 1967)
const usuario = ref<Usuario | null>(obtenerUsuarioActual());
const pinIngresado = ref('');
const errorPin = ref('');
const estaDesbloqueado = ref(estaDesbloqueadoMasterAdmin());

// Pestaña activa
const tabActiva = ref<'usuarios' | 'moderacion' | 'publicaciones' | 'organizaciones' | 'auditoria'>('usuarios');

// Datos del panel
const usuariosLista = ref<Usuario[]>([]);
const solicitudesLista = ref<SolicitudRol[]>([]);
const proyectosLista = ref<Proyecto[]>([]);
const politicasLista = ref<Politica[]>([]);
const noticiasLista = ref<Noticia[]>([]);
const organizacionesLista = ref<Organizacion[]>([]);
const auditoriaLista = ref<RegistroAuditoria[]>([]);
const paises = obtenerPaises();

// Filtros
const busquedaUsuarios = ref('');
const busquedaPublicaciones = ref('');
const filtroPaisPublicacion = ref('');

// Modal de países asignados
const usuarioSeleccionadoPaises = ref<Usuario | null>(null);
const paisesSeleccionados = ref<string[]>([]);
const feedbackMsg = ref<{ tipo: 'exito' | 'error' | 'info'; texto: string } | null>(null);

function notificar(texto: string, tipo: 'exito' | 'error' | 'info' = 'exito') {
  feedbackMsg.value = { tipo, texto };
  window.setTimeout(() => {
    feedbackMsg.value = null;
  }, 4500);
}

// Cargar todas las colecciones
function recargarTodo() {
  usuario.value = obtenerUsuarioActual();
  usuariosLista.value = obtenerUsuarios();
  solicitudesLista.value = obtenerSolicitudesRol();
  proyectosLista.value = obtenerProyectos({ soloPublicados: false });
  politicasLista.value = obtenerPoliticas({ soloPublicados: false });
  noticiasLista.value = obtenerNoticias();
  organizacionesLista.value = obtenerOrganizaciones({ soloAprobadas: false });
  auditoriaLista.value = obtenerAuditoria();
}

onMounted(() => {
  recargarTodo();
});

// Verificación de Acceso exclusivo
const esAdminAutorizado = computed(() => {
  if (!usuario.value) return false;
  return (
    usuario.value.correo.toLowerCase() === SUPERADMIN_MASTER_EMAIL ||
    usuario.value.rol === 'superadmin'
  );
});

// Desbloqueo por PIN
function onDesbloquear() {
  errorPin.value = '';
  if (desbloquearMasterAdmin(pinIngresado.value)) {
    estaDesbloqueado.value = true;
    pinIngresado.value = '';
    recargarTodo();
  } else {
    errorPin.value = '❌ Clave incorrecta. Acceso restringido con PIN de 4 dígitos.';
  }
}

function onBloquear() {
  bloquearMasterAdmin();
  estaDesbloqueado.value = false;
}

function onLimpiarBaseDeDatos() {
  if (!usuario.value) return;
  const seguro = confirm(
    '⚠️ ATENCIÓN: ¿Deseas vaciar todas las noticias, proyectos, políticas y solicitudes de prueba para dejar la Base de Datos limpia en 0?\n\n(Se mantendrán intactos los 12 países, categorías hídricas y tu cuenta Superadmin).'
  );
  if (!seguro) return;

  limpiarBaseDeDatosA0(usuario.value);
  recargarTodo();
  notificar('🧹 Base de datos limpiada con éxito a 0. Lista para cargar proyectos reales.', 'info');
}

function onRestaurarDemo() {
  if (!usuario.value) return;
  if (confirm('¿Restaurar los datos de demostración iniciales?')) {
    restaurarDatosDemo(usuario.value);
    recargarTodo();
    notificar('Datos de prueba restaurados.');
  }
}

// ============================================================================
// 1. GESTIÓN DE USUARIOS Y ROLES
// ============================================================================
const usuariosFiltrados = computed(() => {
  const q = busquedaUsuarios.value.trim().toLowerCase();
  if (!q) return usuariosLista.value;
  return usuariosLista.value.filter(
    (u) =>
      u.nombre.toLowerCase().includes(q) ||
      u.apellido.toLowerCase().includes(q) ||
      u.correo.toLowerCase().includes(q) ||
      u.paisIso.toLowerCase().includes(q) ||
      u.rol.toLowerCase().includes(q)
  );
});

function onCambiarRol(u: Usuario, event: Event) {
  const select = event.target as HTMLSelectElement;
  const nuevoRol = select.value as RolUsuario;
  cambiarRolUsuario(u.uid, nuevoRol);
  recargarTodo();
  notificar(`Se actualizó el rol de ${u.nombre} a ${ETIQUETAS_ROL[nuevoRol]}.`);
}

function onToggleEstado(u: Usuario) {
  const nuevoEstado = u.estado === 'activo' ? 'suspendido' : 'activo';
  cambiarEstadoUsuario(u.uid, nuevoEstado);
  recargarTodo();
  notificar(`Usuario ${u.nombre} ahora está ${nuevoEstado}.`);
}

function onEliminarUsuario(u: Usuario) {
  if (u.correo.toLowerCase() === SUPERADMIN_MASTER_EMAIL) {
    alert('No puedes eliminar la cuenta del Superadministrador Principal.');
    return;
  }
  if (confirm(`¿Estás seguro de eliminar a ${u.nombre} ${u.apellido} (${u.correo})?`)) {
    eliminarUsuarioPorUid(u.uid);
    recargarTodo();
    notificar(`Usuario ${u.correo} eliminado.`, 'info');
  }
}

function abrirModalPaises(u: Usuario) {
  usuarioSeleccionadoPaises.value = u;
  paisesSeleccionados.value = [...u.paisesAsignados];
}

function togglePaisSeleccion(iso2: string) {
  if (paisesSeleccionados.value.includes(iso2)) {
    paisesSeleccionados.value = paisesSeleccionados.value.filter((p) => p !== iso2);
  } else {
    paisesSeleccionados.value.push(iso2);
  }
}

function guardarPaisesAsignados() {
  if (!usuarioSeleccionadoPaises.value) return;
  cambiarRolUsuario(
    usuarioSeleccionadoPaises.value.uid,
    usuarioSeleccionadoPaises.value.rol,
    paisesSeleccionados.value
  );
  usuarioSeleccionadoPaises.value = null;
  recargarTodo();
  notificar('Países asignados actualizados.');
}

// Solicitudes de Rol pendientes
const solicitudesPendientes = computed(() => {
  return solicitudesLista.value.filter((s) => s.estado === 'pendiente');
});

function onResolverSolicitud(id: string, estado: 'aprobada' | 'rechazada') {
  if (!usuario.value) return;
  resolverSolicitudRol(id, estado, usuario.value);
  recargarTodo();
  notificar(`Solicitud ${estado} con éxito.`);
}

// ============================================================================
// 2. COLA DE MODERACIÓN Y APROBACIÓN
// ============================================================================
const itemsEnRevision = computed(() => {
  const items: Array<{
    tipo: 'proyecto' | 'politica' | 'noticia';
    id: string;
    slug: string;
    codigo: string;
    titulo: string;
    paisIso: string;
    creadoPor: string;
    fecha: string;
  }> = [];

  proyectosLista.value
    .filter((p) => p.estadoPublicacion !== 'publicado')
    .forEach((p) => {
      items.push({
        tipo: 'proyecto',
        id: p.id,
        slug: p.slug,
        codigo: p.codigo,
        titulo: p.titulo,
        paisIso: p.paisIso,
        creadoPor: p.creadoPor,
        fecha: p.fechaInicio
      });
    });

  politicasLista.value
    .filter((p) => p.estadoPublicacion !== 'publicado')
    .forEach((p) => {
      items.push({
        tipo: 'politica',
        id: p.id,
        slug: p.slug,
        codigo: p.codigo,
        titulo: p.titulo,
        paisIso: p.paisIso,
        creadoPor: p.creadoPor,
        fecha: p.fechaPromulgacion || p.creadoEn
      });
    });

  return items;
});

function onAprobarRevision(item: { tipo: 'proyecto' | 'politica' | 'noticia'; id: string; titulo: string }) {
  if (!usuario.value) return;
  if (item.tipo === 'proyecto' || item.tipo === 'politica') {
    aprobarContenidoEnRevision(item.tipo, item.id, usuario.value);
  }
  recargarTodo();
  notificar(`«${item.titulo}» fue aprobada y ya está pública en la web y el mapa.`);
}

function onDescartarPublicacion(item: { tipo: 'proyecto' | 'politica' | 'noticia'; id: string; titulo: string }) {
  if (confirm(`¿Descartar y eliminar permanentemente «${item.titulo}»?`)) {
    eliminarPublicacionPorId(item.tipo, item.id);
    recargarTodo();
    notificar(`«${item.titulo}» descartada.`, 'info');
  }
}

// ============================================================================
// 3. GESTIÓN TOTAL DE CONTENIDOS
// ============================================================================
const todasLasPublicaciones = computed(() => {
  const lista: Array<{
    tipo: 'proyecto' | 'politica' | 'noticia';
    id: string;
    slug: string;
    codigo: string;
    titulo: string;
    paisIso: string;
    estado: string;
    fecha: string;
  }> = [];

  const q = busquedaPublicaciones.value.trim().toLowerCase();
  const filtroP = filtroPaisPublicacion.value;

  proyectosLista.value.forEach((p) => {
    lista.push({
      tipo: 'proyecto',
      id: p.id,
      slug: p.slug,
      codigo: p.codigo,
      titulo: p.titulo,
      paisIso: p.paisIso,
      estado: p.estadoPublicacion,
      fecha: p.fechaInicio
    });
  });

  politicasLista.value.forEach((p) => {
    lista.push({
      tipo: 'politica',
      id: p.id,
      slug: p.slug,
      codigo: p.codigo,
      titulo: p.titulo,
      paisIso: p.paisIso,
      estado: p.estadoPublicacion,
      fecha: p.fechaPromulgacion || p.creadoEn
    });
  });

  return lista.filter((item) => {
    if (filtroP && item.paisIso !== filtroP) return false;
    if (q) {
      return (
        item.titulo.toLowerCase().includes(q) ||
        item.codigo.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q)
      );
    }
    return true;
  });
});

// ============================================================================
// 4. ORGANIZACIONES Y ALIANZAS
// ============================================================================
const mostrarModalOrg = ref(false);
const nuevaOrgNombre = ref('');
const nuevaOrgTipo = ref<Organizacion['tipo']>('institucion');
const nuevaOrgPaisIso = ref('BO');
const nuevaOrgLogoUrl = ref('');
const nuevaOrgWeb = ref('');
const nuevaOrgContacto = ref('');
const nuevaOrgDescripcion = ref('');
const nuevaOrgEstado = ref<'aprobada' | 'pendiente'>('aprobada');

function abrirModalNuevaOrg() {
  nuevaOrgNombre.value = '';
  nuevaOrgTipo.value = 'institucion';
  nuevaOrgPaisIso.value = 'BO';
  nuevaOrgLogoUrl.value = '';
  nuevaOrgWeb.value = '';
  nuevaOrgContacto.value = '';
  nuevaOrgDescripcion.value = '';
  nuevaOrgEstado.value = 'aprobada';
  mostrarModalOrg.value = true;
}

function onGuardarNuevaOrg() {
  if (!usuario.value) return;
  if (!nuevaOrgNombre.value.trim()) {
    alert('Por favor escribe el nombre de la organización o alianza.');
    return;
  }
  crearOrganizacionPorAdmin({
    nombre: nuevaOrgNombre.value.trim(),
    tipo: nuevaOrgTipo.value,
    paisIso: nuevaOrgPaisIso.value,
    logoUrl: nuevaOrgLogoUrl.value.trim(),
    web: nuevaOrgWeb.value.trim(),
    contacto: nuevaOrgContacto.value.trim(),
    descripcion: nuevaOrgDescripcion.value.trim(),
    estado: nuevaOrgEstado.value
  }, usuario.value);

  mostrarModalOrg.value = false;
  recargarTodo();
  notificar(`Organización «${nuevaOrgNombre.value}» registrada exitosamente.`);
}

function onEliminarOrg(org: Organizacion) {
  if (!usuario.value) return;
  if (confirm(`¿Eliminar la organización «${org.nombre}»?`)) {
    eliminarOrganizacionPorId(org.id, usuario.value);
    recargarTodo();
    notificar(`Organización «${org.nombre}» eliminada.`, 'info');
  }
}

function onCambiarEstadoOrg(id: string, nuevoEstado: 'aprobada' | 'rechazada') {
  if (!usuario.value) return;
  cambiarEstadoOrganizacion(id, nuevoEstado, usuario.value);
  recargarTodo();
  notificar('Estado de organización actualizado.');
}
</script>

<template>
  <div class="as-admin-page">
    <!-- PANTALLA 1: NO AUTENTICADO O NO ES XOPHERA -->
    <section v-if="!esAdminAutorizado" class="as-section" style="padding: 4rem 1rem;">
      <div class="as-container" style="max-width: 580px; margin: 0 auto; text-align: center;">
        <div class="as-card" style="padding: 3rem 2rem; border-top: 5px solid #dc2626; box-shadow: 0 15px 35px rgba(15,39,56,0.12);">
          <div style="font-size: 3rem; margin-bottom: 0.75rem;">🛡️</div>
          <span class="as-eyebrow" style="color: #dc2626;">ACCESO RESTRINGIDO A DIRECCIÓN GENERAL</span>
          <h2 style="margin: 0.5rem 0 1rem; font-size: 1.6rem; color: #0f2738;">
            Consola Maestra de Administración
          </h2>
          <p style="color: #64748b; font-size: 0.92rem; line-height: 1.6; margin-bottom: 1.75rem;">
            Esta sección es de uso exclusivo para la cuenta del Administrador General (<strong>xophera@gmail.com</strong>).
            Si eres el administrador, inicia sesión con Google con esta cuenta para desbloquear el acceso.
          </p>

          <RouterLink to="/ingresar" class="as-btn as-btn--primary" style="padding: 0.75rem 1.75rem;">
            🔑 Iniciar sesión con Google
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- PANTALLA 2: ES XOPHERA PERO TIENE EL CANDADO (PIN 1967) -->
    <section v-else-if="!estaDesbloqueado" class="as-section" style="padding: 4rem 1rem;">
      <div class="as-container" style="max-width: 460px; margin: 0 auto; text-align: center;">
        <div class="as-card" style="padding: 2.75rem 2rem; border-top: 5px solid var(--color-cian-proyectos); box-shadow: 0 15px 35px rgba(15,39,56,0.15);">
          <div style="font-size: 2.8rem; margin-bottom: 0.5rem;">🔒</div>
          <span class="as-eyebrow" style="color: var(--color-cian-proyectos);">VERIFICACIÓN DE SEGURIDAD</span>
          <h2 style="margin: 0.4rem 0 0.5rem; font-size: 1.5rem; color: #0f2738;">
            Candado de Seguridad
          </h2>
          <p style="font-size: 0.88rem; color: #64748b; margin-bottom: 1.5rem;">
            Hola <strong>{{ usuario?.nombre || 'Administrador' }}</strong> ({{ usuario?.correo }}). Ingresa el PIN maestro para desbloquear el panel de control.
          </p>

          <form @submit.prevent="onDesbloquear">
            <div style="margin-bottom: 1.25rem;">
              <input
                v-model="pinIngresado"
                type="password"
                maxlength="8"
                class="as-input"
                placeholder="Ingresa PIN..."
                style="text-align: center; font-size: 1.5rem; letter-spacing: 0.35em; font-weight: 800; max-width: 200px; margin: 0 auto;"
                autofocus
                required
              />
              <div v-if="errorPin" style="color: #dc2626; font-size: 0.82rem; font-weight: 700; margin-top: 0.5rem;">
                {{ errorPin }}
              </div>
            </div>

            <button type="submit" class="as-btn as-btn--primary" style="width: 100%; padding: 0.75rem;">
              🔓 Desbloquear Panel Maestro
            </button>
          </form>
        </div>
      </div>
    </section>

    <!-- PANTALLA 3: PANEL MAESTRO COMPLETO (DESBLOQUEADO CON PIN 1967) -->
    <section v-else class="as-section" style="padding: 1.5rem 0 4rem;">
      <div class="as-container">
        <!-- Toast Feedback -->
        <div
          v-if="feedbackMsg"
          class="as-toast-banner"
          :class="{
            'is-success': feedbackMsg.tipo === 'exito',
            'is-error': feedbackMsg.tipo === 'error',
            'is-info': feedbackMsg.tipo === 'info'
          }"
        >
          <span>{{ feedbackMsg.texto }}</span>
        </div>

        <!-- Encabezado Maestro -->
        <div class="as-admin-header">
          <div style="display:flex;align-items:center;gap:1rem;">
            <img
              v-if="usuario?.fotoUrl"
              :src="usuario.fotoUrl"
              :alt="usuario.nombre"
              style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:2.5px solid #38bdf8;"
            />
            <div v-else style="width:56px;height:56px;border-radius:50%;background:#0284c7;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1.4rem;">
              👑
            </div>
            <div>
              <span class="as-eyebrow" style="color:#38bdf8;">CONSOLA MASTER ADMIN · ACCESO AUTORIZADO</span>
              <h1 style="color:#ffffff;font-size:1.75rem;margin:0 0 0.25rem;">
                Panel de Control Maestro
              </h1>
              <p style="color:rgba(255,255,255,0.85);font-size:0.85rem;margin:0;">
                Administrador: <strong>{{ usuario?.nombre }} {{ usuario?.apellido }}</strong> ({{ usuario?.correo }}) ·
                <span class="as-badge as-badge--avance">Superadministrador</span>
              </p>
            </div>
          </div>

          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;">
            <button
              type="button"
              class="as-btn as-btn--danger as-btn--sm"
              style="background:#dc2626;color:#ffffff;font-weight:700;"
              title="Vaciar contenidos de prueba y empezar desde cero"
              @click="onLimpiarBaseDeDatos"
            >
              🧹 Dejar BD en Cero
            </button>
            <button
              type="button"
              class="as-btn as-btn--ghost-light as-btn--sm"
              title="Restaurar datos iniciales de demostración"
              @click="onRestaurarDemo"
            >
              ↺ Demo
            </button>
            <RouterLink to="/post-editor" class="as-btn as-btn--primary as-btn--sm">
              ✍️ Post Editor
            </RouterLink>
            <button type="button" class="as-btn as-btn--secondary as-btn--sm" @click="onBloquear">
              🔒 Bloquear Panel
            </button>
            <RouterLink to="/cuenta" class="as-btn as-btn--ghost-light as-btn--sm">
              👤 Mi Cuenta
            </RouterLink>
          </div>
        </div>

        <!-- Barra de Pestañas -->
        <div class="as-admin-tabs">
          <button
            type="button"
            class="as-admin-tab-btn"
            :class="{ 'is-active': tabActiva === 'usuarios' }"
            @click="tabActiva = 'usuarios'"
          >
            👥 Usuarios y Roles ({{ usuariosLista.length }})
          </button>
          <button
            type="button"
            class="as-admin-tab-btn"
            :class="{ 'is-active': tabActiva === 'moderacion' }"
            @click="tabActiva = 'moderacion'"
          >
            📋 Cola de Moderación ({{ itemsEnRevision.length }})
          </button>
          <button
            type="button"
            class="as-admin-tab-btn"
            :class="{ 'is-active': tabActiva === 'publicaciones' }"
            @click="tabActiva = 'publicaciones'"
          >
            📰 Contenidos y Noticias ({{ proyectosLista.length + politicasLista.length }})
          </button>
          <button
            type="button"
            class="as-admin-tab-btn"
            :class="{ 'is-active': tabActiva === 'organizaciones' }"
            @click="tabActiva = 'organizaciones'"
          >
            🏛️ Organizaciones ({{ organizacionesLista.length }})
          </button>
          <button
            type="button"
            class="as-admin-tab-btn"
            :class="{ 'is-active': tabActiva === 'auditoria' }"
            @click="tabActiva = 'auditoria'"
          >
            🛡️ Auditoría ({{ auditoriaLista.length }})
          </button>
        </div>

        <!-- ================================================================= -->
        <!-- TAB 1: USUARIOS Y GESTIÓN DE ROLES                                -->
        <!-- ================================================================= -->
        <div v-if="tabActiva === 'usuarios'">
          <!-- Solicitudes de Rol Pendientes -->
          <div v-if="solicitudesPendientes.length > 0" class="as-card" style="margin-bottom:1.5rem;border-left:5px solid #f59e0b;">
            <h3 style="color:#b45309;font-size:1.1rem;margin:0 0 0.75rem;">
              🔔 Solicitudes de Rol Pendientes ({{ solicitudesPendientes.length }})
            </h3>
            <div class="as-table-wrap">
              <table class="as-admin-table">
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>País solicitado</th>
                    <th>Institución</th>
                    <th>Motivo y Enlace</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="sol in solicitudesPendientes" :key="sol.id">
                    <td>
                      <strong>{{ sol.usuarioNombre }}</strong><br />
                      <span style="font-size:0.75rem;color:#64748b;">{{ sol.usuarioCorreo }}</span>
                    </td>
                    <td><span class="as-badge as-badge--proyecto">{{ sol.paisIso }}</span></td>
                    <td>{{ sol.institucion || 'Particular' }}</td>
                    <td style="max-width:280px;font-size:0.8rem;">
                      {{ sol.motivo }}<br />
                      <a v-if="sol.enlaceRespaldo" :href="sol.enlaceRespaldo" target="_blank" rel="noopener" style="color:#0284c7;text-decoration:underline;">Ver respaldo ↗</a>
                    </td>
                    <td>
                      <button type="button" class="as-btn as-btn--primary as-btn--sm" style="margin-right:0.35rem;" @click="onResolverSolicitud(sol.id, 'aprobada')">
                        ✅ Aprobar Rol
                      </button>
                      <button type="button" class="as-btn as-btn--danger as-btn--sm" @click="onResolverSolicitud(sol.id, 'rechazada')">
                        ❌ Rechazar
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Tabla de Todos los Usuarios -->
          <div class="as-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem;margin-bottom:1.25rem;">
              <div>
                <h2 style="font-size:1.35rem;margin:0;">Listado General de Usuarios</h2>
                <p style="font-size:0.82rem;color:#64748b;margin:0.25rem 0 0;">
                  Cambia roles al instante, asigna países y suspende o activa cuentas.
                </p>
              </div>
              <input
                v-model="busquedaUsuarios"
                type="search"
                class="as-input"
                placeholder="Buscar por nombre, correo, país o rol..."
                style="max-width:320px;"
              />
            </div>

            <div class="as-table-wrap">
              <table class="as-admin-table">
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>Correo</th>
                    <th>País Base</th>
                    <th>Rol en el Sistema</th>
                    <th>Países Asignados</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="u in usuariosFiltrados" :key="u.uid">
                    <td>
                      <div style="display:flex;align-items:center;gap:0.6rem;">
                        <img
                          v-if="u.fotoUrl"
                          :src="u.fotoUrl"
                          :alt="u.nombre"
                          style="width:34px;height:34px;border-radius:50%;object-fit:cover;"
                        />
                        <div v-else style="width:34px;height:34px;border-radius:50%;background:#e2e8f0;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:0.8rem;color:#475569;">
                          {{ u.nombre.charAt(0) }}
                        </div>
                        <div>
                          <strong>{{ u.nombre }} {{ u.apellido }}</strong>
                          <span v-if="u.correo.toLowerCase() === SUPERADMIN_MASTER_EMAIL" style="font-size:0.7rem;color:#0284c7;font-weight:800;display:block;">⭐ Superadmin Principal</span>
                        </div>
                      </div>
                    </td>
                    <td>{{ u.correo }}</td>
                    <td><strong>{{ u.paisIso }}</strong></td>
                    <td>
                      <!-- Dropdown de cambio rápido de rol -->
                      <select
                        class="as-select"
                        style="padding:0.25rem 0.5rem;font-size:0.82rem;font-weight:700;"
                        :value="u.rol"
                        :disabled="u.correo.toLowerCase() === SUPERADMIN_MASTER_EMAIL"
                        @change="onCambiarRol(u, $event)"
                      >
                        <option value="visitante">Visitante</option>
                        <option value="miembro">Miembro</option>
                        <option value="colaborador_pais">Colaborador de País</option>
                        <option value="editor">Editor Regional</option>
                        <option value="admin">Administrador</option>
                        <option value="superadmin">Superadministrador</option>
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        class="as-btn as-btn--sm"
                        style="background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;padding:0.25rem 0.6rem;font-size:0.75rem;"
                        @click="abrirModalPaises(u)"
                      >
                        📍 {{ u.paisesAsignados.length > 0 ? u.paisesAsignados.join(', ') : 'Ninguno' }} (Editar)
                      </button>
                    </td>
                    <td>
                      <span
                        class="as-badge"
                        :class="u.estado === 'activo' ? 'as-badge--avance' : 'as-badge--critico'"
                      >
                        {{ u.estado }}
                      </span>
                    </td>
                    <td>
                      <div style="display:flex;gap:0.35rem;">
                        <button
                          type="button"
                          class="as-btn as-btn--sm"
                          style="font-size:0.75rem;padding:0.25rem 0.5rem;"
                          :title="u.estado === 'activo' ? 'Suspender cuenta' : 'Activar cuenta'"
                          @click="onToggleEstado(u)"
                        >
                          {{ u.estado === 'activo' ? '⏸️' : '▶️' }}
                        </button>
                        <button
                          v-if="u.correo.toLowerCase() !== SUPERADMIN_MASTER_EMAIL"
                          type="button"
                          class="as-btn as-btn--danger as-btn--sm"
                          style="font-size:0.75rem;padding:0.25rem 0.5rem;"
                          title="Eliminar usuario"
                          @click="onEliminarUsuario(u)"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- ================================================================= -->
        <!-- TAB 2: COLA DE MODERACIÓN Y APROBACIÓN                            -->
        <!-- ================================================================= -->
        <div v-else-if="tabActiva === 'moderacion'">
          <div class="as-card">
            <h2 style="font-size:1.35rem;margin:0 0 0.5rem;">Cola de Publicaciones en Revisión</h2>
            <p style="font-size:0.85rem;color:#64748b;margin:0 0 1.25rem;">
              Aprueba directamente para que aparezcan en el mapa público y en noticias, o ábrelas en el Post Editor para ajustar coordenadas o contenidos.
            </p>

            <div v-if="itemsEnRevision.length === 0" style="padding:3rem 1rem;text-align:center;color:#64748b;">
              <div style="font-size:2.5rem;margin-bottom:0.5rem;">🎉</div>
              <strong>¡No hay publicaciones pendientes de revisión!</strong>
              <p style="font-size:0.82rem;margin:0.25rem 0 0;">Todos los proyectos y políticas se encuentran aprobados y públicos.</p>
            </div>

            <div v-else class="as-table-wrap">
              <table class="as-admin-table">
                <thead>
                  <tr>
                    <th>Capa / Tipo</th>
                    <th>Título</th>
                    <th>País</th>
                    <th>Código</th>
                    <th>Fecha</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in itemsEnRevision" :key="item.id">
                    <td>
                      <span
                        class="as-badge"
                        :class="item.tipo === 'proyecto' ? 'as-badge--proyecto' : 'as-badge--politica'"
                      >
                        {{ item.tipo.toUpperCase() }}
                      </span>
                    </td>
                    <td><strong>{{ item.titulo }}</strong></td>
                    <td><strong>{{ item.paisIso }}</strong></td>
                    <td><code>{{ item.codigo }}</code></td>
                    <td style="font-size:0.78rem;">{{ item.fecha.slice(0, 10) }}</td>
                    <td>
                      <div style="display:flex;gap:0.35rem;flex-wrap:wrap;">
                        <button
                          type="button"
                          class="as-btn as-btn--primary as-btn--sm"
                          style="font-size:0.75rem;padding:0.25rem 0.55rem;"
                          @click="onAprobarRevision(item)"
                        >
                          ✅ Aprobar y Publicar
                        </button>
                        <RouterLink
                          :to="`/post-editor?edit=${encodeURIComponent(item.slug)}`"
                          class="as-btn as-btn--secondary as-btn--sm"
                          style="font-size:0.75rem;padding:0.25rem 0.55rem;"
                        >
                          ✍️ Editar
                        </RouterLink>
                        <button
                          type="button"
                          class="as-btn as-btn--danger as-btn--sm"
                          style="font-size:0.75rem;padding:0.25rem 0.55rem;"
                          @click="onDescartarPublicacion(item)"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- ================================================================= -->
        <!-- TAB 3: CONTENIDOS Y NOTICIAS TOTALES                              -->
        <!-- ================================================================= -->
        <div v-else-if="tabActiva === 'publicaciones'">
          <div class="as-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem;margin-bottom:1.25rem;">
              <div>
                <h2 style="font-size:1.35rem;margin:0;">Catálogo Global de Contenidos</h2>
                <p style="font-size:0.85rem;color:#64748b;margin:0.25rem 0 0;">
                  Edita o elimina cualquier noticia, proyecto o ley del portal.
                </p>
              </div>

              <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
                <select v-model="filtroPaisPublicacion" class="as-select" style="max-width:160px;font-size:0.82rem;">
                  <option value="">Todos los países</option>
                  <option v-for="p in paises" :key="p.iso2" :value="p.iso2">{{ p.nombre }} ({{ p.iso2 }})</option>
                </select>
                <input
                  v-model="busquedaPublicaciones"
                  type="search"
                  class="as-input"
                  placeholder="Buscar publicación..."
                  style="max-width:240px;"
                />
              </div>
            </div>

            <div class="as-table-wrap">
              <table class="as-admin-table">
                <thead>
                  <tr>
                    <th>Capa</th>
                    <th>Título</th>
                    <th>País</th>
                    <th>Código</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="pub in todasLasPublicaciones" :key="pub.id">
                    <td>
                      <span
                        class="as-badge"
                        :class="pub.tipo === 'proyecto' ? 'as-badge--proyecto' : 'as-badge--politica'"
                      >
                        {{ pub.tipo.toUpperCase() }}
                      </span>
                    </td>
                    <td><strong>{{ pub.titulo }}</strong></td>
                    <td><strong>{{ pub.paisIso }}</strong></td>
                    <td><code>{{ pub.codigo }}</code></td>
                    <td>
                      <span
                        class="as-badge"
                        :class="pub.estado === 'publicado' ? 'as-badge--avance' : 'as-badge--alerta'"
                      >
                        {{ pub.estado }}
                      </span>
                    </td>
                    <td>
                      <div style="display:flex;gap:0.35rem;">
                        <RouterLink
                          :to="`/post-editor?edit=${encodeURIComponent(pub.slug)}`"
                          class="as-btn as-btn--secondary as-btn--sm"
                          style="font-size:0.75rem;padding:0.25rem 0.55rem;"
                        >
                          ✍️ Editar
                        </RouterLink>
                        <button
                          type="button"
                          class="as-btn as-btn--danger as-btn--sm"
                          style="font-size:0.75rem;padding:0.25rem 0.55rem;"
                          title="Eliminar publicación"
                          @click="onDescartarPublicacion(pub)"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- ================================================================= -->
        <!-- TAB 4: ORGANIZACIONES Y ALIANZAS                                  -->
        <!-- ================================================================= -->
        <div v-else-if="tabActiva === 'organizaciones'">
          <div class="as-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.25rem;flex-wrap:wrap;gap:0.75rem;">
              <div>
                <h2 style="font-size:1.35rem;margin:0;">Organizaciones y Alianzas Estratégicas</h2>
                <p style="font-size:0.84rem;color:#64748b;margin:0.25rem 0 0;">
                  Administra las redes, ONGs, ministerios y aliados institucionales que forman parte de Agua Segura.
                </p>
              </div>
              <button
                type="button"
                class="as-btn as-btn--primary as-btn--sm"
                style="background:#0284c7;display:flex;align-items:center;gap:0.4rem;"
                @click="abrirModalNuevaOrg"
              >
                ➕ Nueva Organización / Alianza
              </button>
            </div>

            <div class="as-table-wrap">
              <table class="as-admin-table">
                <thead>
                  <tr>
                    <th>Organización</th>
                    <th>Tipo</th>
                    <th>País</th>
                    <th>Contacto / Web</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="org in organizacionesLista" :key="org.id">
                    <td>
                      <div style="display:flex;align-items:center;gap:0.65rem;">
                        <img
                          v-if="org.logoUrl"
                          :src="org.logoUrl"
                          :alt="org.nombre"
                          style="width:32px;height:32px;object-fit:contain;border-radius:4px;border:1px solid #e2e8f0;"
                        />
                        <div>
                          <strong>{{ org.nombre }}</strong>
                          <div v-if="org.descripcion" style="font-size:0.75rem;color:#64748b;max-width:320px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                            {{ org.descripcion }}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td><span class="as-badge as-badge--proyecto">{{ org.tipo }}</span></td>
                    <td><strong>{{ org.paisIso }}</strong></td>
                    <td style="font-size:0.8rem;">
                      <div v-if="org.contacto">{{ org.contacto }}</div>
                      <a v-if="org.web" :href="org.web" target="_blank" rel="noopener" style="color:#0284c7;text-decoration:underline;">{{ org.web }}</a>
                    </td>
                    <td>
                      <span class="as-badge" :class="org.estado === 'aprobada' ? 'as-badge--avance' : 'as-badge--alerta'">
                        {{ org.estado }}
                      </span>
                    </td>
                    <td>
                      <div style="display:flex;gap:0.35rem;align-items:center;">
                        <button
                          v-if="org.estado !== 'aprobada'"
                          type="button"
                          class="as-btn as-btn--primary as-btn--sm"
                          style="font-size:0.75rem;padding:0.25rem 0.55rem;"
                          @click="onCambiarEstadoOrg(org.id, 'aprobada')"
                        >
                          ✅ Aprobar
                        </button>
                        <button
                          v-if="org.estado !== 'rechazada'"
                          type="button"
                          class="as-btn as-btn--secondary as-btn--sm"
                          style="font-size:0.75rem;padding:0.25rem 0.55rem;color:#d97706;"
                          @click="onCambiarEstadoOrg(org.id, 'rechazada')"
                        >
                          ⏸️ Pausar
                        </button>
                        <button
                          type="button"
                          class="as-btn as-btn--danger as-btn--sm"
                          style="font-size:0.75rem;padding:0.25rem 0.55rem;"
                          title="Eliminar organización"
                          @click="onEliminarOrg(org)"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- ================================================================= -->
        <!-- TAB 5: REGISTRO DE AUDITORÍA                                      -->
        <!-- ================================================================= -->
        <div v-else-if="tabActiva === 'auditoria'">
          <div class="as-card">
            <h2 style="font-size:1.35rem;margin:0 0 1rem;">Registro de Auditoría de Acciones</h2>
            <div class="as-table-wrap">
              <table class="as-admin-table">
                <thead>
                  <tr>
                    <th>Fecha y Hora</th>
                    <th>Usuario</th>
                    <th>Acción</th>
                    <th>Colección</th>
                    <th>Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="aud in auditoriaLista" :key="aud.id">
                    <td style="font-size:0.75rem;color:#64748b;">{{ aud.fecha.slice(0, 19).replace('T', ' ') }}</td>
                    <td><strong>{{ aud.usuarioNombre }}</strong></td>
                    <td><span class="as-badge as-badge--alerta">{{ aud.accion }}</span></td>
                    <td><code>{{ aud.coleccion }}</code></td>
                    <td style="font-size:0.82rem;">{{ aud.detalle }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>
    </section>

    <!-- MODAL PARA ASIGNAR PAÍSES A UN COLABORADOR -->
    <div v-if="usuarioSeleccionadoPaises" class="as-modal-backdrop" @click.self="usuarioSeleccionadoPaises = null">
      <div class="as-modal-content">
        <h3 style="margin:0 0 0.5rem;font-size:1.2rem;">
          📍 Asignar Países a {{ usuarioSeleccionadoPaises.nombre }}
        </h3>
        <p style="font-size:0.84rem;color:#64748b;margin:0 0 1rem;">
          Selecciona en qué países puede publicar este colaborador:
        </p>

        <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(130px, 1fr));gap:0.5rem;margin-bottom:1.5rem;">
          <label
            v-for="p in paises"
            :key="p.iso2"
            style="display:flex;align-items:center;gap:0.4rem;padding:0.4rem;border:1px solid #cbd5e1;border-radius:8px;font-size:0.82rem;cursor:pointer;"
          >
            <input
              type="checkbox"
              :checked="paisesSeleccionados.includes(p.iso2)"
              @change="togglePaisSeleccion(p.iso2)"
            />
            <span>{{ p.bandera }} {{ p.iso2 }}</span>
          </label>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:0.5rem;">
          <button type="button" class="as-btn as-btn--secondary as-btn--sm" @click="usuarioSeleccionadoPaises = null">
            Cancelar
          </button>
          <button type="button" class="as-btn as-btn--primary as-btn--sm" @click="guardarPaisesAsignados">
            Guardar Países
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL PARA NUEVA ORGANIZACIÓN / ALIANZA ESTRATÉGICA -->
    <div v-if="mostrarModalOrg" class="as-modal-backdrop" @click.self="mostrarModalOrg = false">
      <div class="as-modal-content" style="max-width: 580px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
          <h3 style="margin:0;font-size:1.2rem;color:#0f2738;">
            🏢 Registrar Nueva Organización / Alianza
          </h3>
          <button type="button" class="as-btn as-btn--secondary as-btn--sm" style="padding:0.2rem 0.5rem;" @click="mostrarModalOrg = false">
            ✕
          </button>
        </div>

        <form @submit.prevent="onGuardarNuevaOrg">
          <div class="as-form-group" style="margin-bottom:0.75rem;">
            <label class="as-label">Nombre de la Organización / Alianza *</label>
            <input
              v-model="nuevaOrgNombre"
              type="text"
              class="as-input"
              required
              placeholder="Ej. Red Agua Bolivia / UNICEF Sudamérica / MMAyA"
            />
          </div>

          <div class="as-grid-2" style="gap:0.75rem;margin-bottom:0.75rem;">
            <div class="as-form-group">
              <label class="as-label">Tipo de Entidad *</label>
              <select v-model="nuevaOrgTipo" class="as-select" required>
                <option value="institucion">Institución / Red</option>
                <option value="gobierno">Gobierno / Ministerio</option>
                <option value="fundacion">Fundación / ONG</option>
                <option value="empresa">Empresa / Sector Privado</option>
                <option value="colaborador">Colaborador / Alianza</option>
              </select>
            </div>
            <div class="as-form-group">
              <label class="as-label">País Sede *</label>
              <select v-model="nuevaOrgPaisIso" class="as-select" required>
                <option v-for="p in paises" :key="p.iso2" :value="p.iso2">
                  {{ p.bandera }} {{ p.nombre }} ({{ p.iso2 }})
                </option>
              </select>
            </div>
          </div>

          <div class="as-grid-2" style="gap:0.75rem;margin-bottom:0.75rem;">
            <div class="as-form-group">
              <label class="as-label">Sitio Web Oficial</label>
              <input
                v-model="nuevaOrgWeb"
                type="url"
                class="as-input"
                placeholder="https://..."
              />
            </div>
            <div class="as-form-group">
              <label class="as-label">Contacto / Correo</label>
              <input
                v-model="nuevaOrgContacto"
                type="text"
                class="as-input"
                placeholder="contacto@organizacion.org"
              />
            </div>
          </div>

          <div class="as-form-group" style="margin-bottom:0.75rem;">
            <label class="as-label">URL del Logotipo (opcional)</label>
            <input
              v-model="nuevaOrgLogoUrl"
              type="url"
              class="as-input"
              placeholder="https://.../logo.png"
            />
          </div>

          <div class="as-form-group" style="margin-bottom:1rem;">
            <label class="as-label">Descripción / Alcance en Agua Segura</label>
            <textarea
              v-model="nuevaOrgDescripcion"
              rows="2"
              class="as-textarea"
              placeholder="Enfoque de trabajo, proyectos que apoya, cuencas donde interviene..."
            />
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #e2e8f0;padding-top:1rem;">
            <div style="display:flex;align-items:center;gap:0.4rem;">
              <label style="font-size:0.82rem;font-weight:600;color:#334155;">Estado inicial:</label>
              <select v-model="nuevaOrgEstado" class="as-select" style="padding:0.25rem 0.5rem;font-size:0.8rem;">
                <option value="aprobada">✅ Aprobada (Pública)</option>
                <option value="pendiente">⏳ Pendiente</option>
              </select>
            </div>
            <div style="display:flex;gap:0.5rem;">
              <button type="button" class="as-btn as-btn--secondary as-btn--sm" @click="mostrarModalOrg = false">
                Cancelar
              </button>
              <button type="submit" class="as-btn as-btn--primary as-btn--sm" style="background:#0284c7;">
                Guardar Organización
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.as-admin-page {
  font-family: var(--font-principal, system-ui, sans-serif);
  min-height: 80vh;
}

.as-admin-header {
  background: #0f2738;
  border-radius: 16px;
  padding: 1.5rem 1.75rem;
  margin-bottom: 1.25rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  box-shadow: 0 10px 25px rgba(15, 39, 56, 0.12);
}

.as-admin-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1.25rem;
}

.as-admin-tab-btn {
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #334155;
  padding: 0.55rem 1rem;
  border-radius: 10px;
  font-size: 0.85rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
}

.as-admin-tab-btn:hover {
  background: #f8fafc;
  border-color: #94a3b8;
}

.as-admin-tab-btn.is-active {
  background: #0284c7;
  color: #ffffff;
  border-color: #0284c7;
  box-shadow: 0 4px 12px rgba(2, 132, 199, 0.25);
}

.as-admin-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.86rem;
  text-align: left;
}

.as-admin-table th {
  background: #f8fafc;
  padding: 0.75rem 0.85rem;
  border-bottom: 2px solid #e2e8f0;
  font-size: 0.76rem;
  text-transform: uppercase;
  color: #64748b;
  font-weight: 800;
  letter-spacing: 0.03em;
}

.as-admin-table td {
  padding: 0.75rem 0.85rem;
  border-bottom: 1px solid #e2e8f0;
  vertical-align: middle;
}

.as-admin-table tr:hover td {
  background: #fdfdfd;
}

.as-toast-banner {
  padding: 0.75rem 1.25rem;
  border-radius: 12px;
  margin-bottom: 1rem;
  font-weight: 700;
  font-size: 0.88rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.as-toast-banner.is-success {
  background: #f0fdf4;
  color: #166534;
  border: 1px solid #bbf7d0;
}

.as-toast-banner.is-error {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

.as-toast-banner.is-info {
  background: #f0f9ff;
  color: #075985;
  border: 1px solid #bae6fd;
}

.as-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 39, 56, 0.6);
  backdrop-filter: blur(4px);
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.as-modal-content {
  background: #ffffff;
  border-radius: 16px;
  padding: 1.75rem;
  max-width: 520px;
  width: 100%;
  box-shadow: 0 25px 50px rgba(15, 39, 56, 0.25);
}
</style>
