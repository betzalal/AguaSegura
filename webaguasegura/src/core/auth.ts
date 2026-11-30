/**
 * ============================================================================
 * ARCHIVO: src/core/auth.ts
 * PROPOSITO: Gestión de sesión de usuarios, registro, login con correo o
 *            Google simulado, cambio rápido de rol en modo demostración y
 *            borrado total de cuenta/correo (Parte 1.9, 2.5 y 4).
 *            Pasa a Vue.js sin cambios.
 * ============================================================================
 */

import { Usuario, RolUsuario } from './tipos';
import {
  obtenerUsuarios,
  guardarUsuarios,
  eliminarSuscripcionYDatosPorCorreo,
  registrarAuditoria
} from './db';
import {
  fetchUsuarioPerfil,
  getFirebaseIdToken,
  setFirebaseIdToken,
  resolveMediaUrl
} from './api';
import { cerrarSesionFirebase } from './firebase';

export const SUPERADMIN_MASTER_EMAIL = 'xophera@gmail.com';
export const MASTER_ADMIN_PIN = '1967';

export function esUsuarioSuperadmin(usuario: Usuario | null): boolean {
  if (!usuario) return false;
  return (
    usuario.rol === 'superadmin' ||
    usuario.correo.toLowerCase() === SUPERADMIN_MASTER_EMAIL
  );
}

export function verificarPinMasterAdmin(pin: string): boolean {
  return pin.trim() === MASTER_ADMIN_PIN;
}

export function estaDesbloqueadoMasterAdmin(): boolean {
  try {
    return sessionStorage.getItem('aguasegura_admin_unlocked') === MASTER_ADMIN_PIN;
  } catch {
    return false;
  }
}

export function desbloquearMasterAdmin(pin: string): boolean {
  if (verificarPinMasterAdmin(pin)) {
    try {
      sessionStorage.setItem('aguasegura_admin_unlocked', MASTER_ADMIN_PIN);
    } catch {}
    return true;
  }
  return false;
}

export function bloquearMasterAdmin(): void {
  try {
    sessionStorage.removeItem('aguasegura_admin_unlocked');
  } catch {}
}

const SESSION_KEY = 'aguasegura_session_uid_v1';
const BACKEND_USER_KEY = 'aguasegura_backend_user_v1';

function mapearRolDjango(rol: string): RolUsuario {
  const validos: RolUsuario[] = [
    'visitante',
    'miembro',
    'colaborador_pais',
    'editor',
    'admin',
    'superadmin'
  ];
  if (validos.includes(rol as RolUsuario)) return rol as RolUsuario;
  if (rol === 'colaborador') return 'colaborador_pais';
  return 'miembro';
}

function aplicarReglasMasterAdmin(usr: Usuario): Usuario {
  if (usr.correo.toLowerCase() === SUPERADMIN_MASTER_EMAIL) {
    usr.rol = 'superadmin';
    usr.paisesAsignados = ['BO', 'PE', 'CL', 'CO', 'AR', 'BR', 'UY', 'PY', 'EC', 'VE', 'GY', 'SR'];
  }
  return usr;
}

export async function sincronizarPerfilConBackend(firebaseToken?: string): Promise<Usuario | null> {
  if (firebaseToken) {
    setFirebaseIdToken(firebaseToken);
  }
  const token = firebaseToken || getFirebaseIdToken();
  if (!token) return null;

  const perfil = await fetchUsuarioPerfil();
  if (!perfil) return null;

  const partes = (perfil.nombre_completo || perfil.email || 'Usuario').trim().split(/\s+/);
  const nombre = partes[0] || 'Usuario';
  const apellido = partes.slice(1).join(' ') || '';

  const usuarioSync: Usuario = aplicarReglasMasterAdmin({
    uid: perfil.firebase_uid || `dj-${perfil.id}`,
    nombre,
    apellido,
    correo: perfil.email,
    fotoUrl: resolveMediaUrl(perfil.foto_perfil_url) || undefined,
    paisIso: (perfil.pais_origen_iso || perfil.paises_autorizados?.[0] || 'BO').toUpperCase(),
    rol: mapearRolDjango(perfil.rol),
    paisesAsignados: Array.isArray(perfil.paises_autorizados) ? perfil.paises_autorizados : [],
    estado: 'activo',
    aceptoTerminos: true,
    creadoEn: perfil.fecha_creacion || new Date().toISOString(),
    ultimoAcceso: new Date().toISOString()
  });

  try {
    localStorage.setItem(BACKEND_USER_KEY, JSON.stringify(usuarioSync));
    localStorage.setItem(SESSION_KEY, usuarioSync.uid);
  } catch {
    // Ignorar en modo privado
  }
  window.dispatchEvent(new CustomEvent('aguasegura:auth-change', { detail: usuarioSync }));
  return usuarioSync;
}

export function obtenerUsuarioActual(): Usuario | null {
  try {
    const uid = localStorage.getItem(SESSION_KEY);
    if (!uid) return null;

    const rawBackend = localStorage.getItem(BACKEND_USER_KEY);
    if (rawBackend) {
      const parsed = JSON.parse(rawBackend) as Usuario;
      if (parsed && parsed.uid === uid && parsed.estado === 'activo') {
        return aplicarReglasMasterAdmin(parsed);
      }
    }

    const usuarios = obtenerUsuarios();
    const encontrado = usuarios.find((u) => u.uid === uid && u.estado === 'activo');
    return encontrado ? aplicarReglasMasterAdmin(encontrado) : null;
  } catch {
    return null;
  }
}

export function iniciarSesionConCorreo(
  correo: string,
  contrasena: string
): { ok: boolean; usuario?: Usuario; error?: string } {
  const cleanEmail = correo.trim().toLowerCase();
  const usuarios = obtenerUsuarios();
  const encontrado = usuarios.find((u) => u.correo.toLowerCase() === cleanEmail);

  if (!encontrado) {
    return {
      ok: false,
      error: 'No encontramos una cuenta local con ese correo. Si te registraste con Google, haz clic en "Continuar con Google".'
    };
  }
  if (encontrado.estado === 'suspendido') {
    return {
      ok: false,
      error: 'Esta cuenta se encuentra suspendida temporalmente.'
    };
  }

  // Si la cuenta fue creada con Google y no tiene contraseña local
  if (!encontrado.contrasena) {
    return {
      ok: false,
      error: `Esta cuenta (${encontrado.correo}) está vinculada a Google. Por favor ingresa haciendo clic en "Continuar con Google".`
    };
  }

  // Si la cuenta tiene contraseña registrada, verificarla
  if (contrasena && encontrado.contrasena !== contrasena) {
    return {
      ok: false,
      error: 'La contraseña ingresada es incorrecta. Por favor verifícala e intenta nuevamente.'
    };
  }

  encontrado.ultimoAcceso = new Date().toISOString();
  guardarUsuarios(usuarios);
  localStorage.setItem(SESSION_KEY, encontrado.uid);
  window.dispatchEvent(new CustomEvent('aguasegura:auth-change', { detail: encontrado }));
  return { ok: true, usuario: encontrado };
}

export function iniciarSesionDemoPorRol(rol: RolUsuario): Usuario | null {
  const usuarios = obtenerUsuarios();
  const encontrado = usuarios.find((u) => u.rol === rol);
  if (!encontrado) return null;
  localStorage.setItem(SESSION_KEY, encontrado.uid);
  window.dispatchEvent(new CustomEvent('aguasegura:auth-change', { detail: encontrado }));
  return encontrado;
}

export function registrarNuevoUsuario(datos: {
  nombre: string;
  apellido: string;
  paisIso: string;
  correo: string;
  contrasena?: string;
  institucion?: string;
  aceptoTerminos: boolean;
}): { ok: boolean; usuario?: Usuario; error?: string } {
  if (!datos.aceptoTerminos) {
    return { ok: false, error: 'Debes aceptar los términos de uso y la política de privacidad.' };
  }
  const cleanEmail = datos.correo.trim().toLowerCase();
  const usuarios = obtenerUsuarios();
  if (usuarios.some((u) => u.correo.toLowerCase() === cleanEmail)) {
    return { ok: false, error: 'Ya existe una cuenta registrada con este correo electrónico.' };
  }

  const ahora = new Date().toISOString();
  const nuevo: Usuario = {
    uid: `usr-${Date.now()}`,
    nombre: datos.nombre.trim(),
    apellido: datos.apellido.trim(),
    correo: cleanEmail,
    contrasena: datos.contrasena,
    paisIso: datos.paisIso.toUpperCase(),
    rol: 'miembro',
    paisesAsignados: [],
    institucion: datos.institucion?.trim() || '',
    estado: 'activo',
    aceptoTerminos: true,
    creadoEn: ahora,
    ultimoAcceso: ahora
  };

  usuarios.push(nuevo);
  guardarUsuarios(usuarios);
  localStorage.setItem(SESSION_KEY, nuevo.uid);
  window.dispatchEvent(new CustomEvent('aguasegura:auth-change', { detail: nuevo }));
  return { ok: true, usuario: nuevo };
}

export function actualizarPerfilUsuario(datos: {
  nombre: string;
  apellido: string;
  paisIso: string;
  institucion?: string;
}): Usuario | null {
  const actual = obtenerUsuarioActual();
  if (!actual) return null;
  const usuarios = obtenerUsuarios();
  const idx = usuarios.findIndex((u) => u.uid === actual.uid);
  if (idx < 0) return null;

  // Regla Parte 2.5: el usuario nunca puede editar su propio campo rol ni paisesAsignados aquí
  usuarios[idx] = {
    ...usuarios[idx],
    nombre: datos.nombre.trim(),
    apellido: datos.apellido.trim(),
    paisIso: datos.paisIso.toUpperCase(),
    institucion: datos.institucion?.trim() || ''
  };

  guardarUsuarios(usuarios);
  return usuarios[idx];
}

export function cerrarSesion(): void {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(BACKEND_USER_KEY);
  setFirebaseIdToken(null);
  cerrarSesionFirebase();
  window.dispatchEvent(new CustomEvent('aguasegura:auth-change', { detail: null }));
}

export function borrarMiCuentaActual(): boolean {
  const actual = obtenerUsuarioActual();
  if (!actual) return false;
  registrarAuditoria(
    actual.uid,
    `${actual.nombre} ${actual.apellido}`,
    'BORRAR_CUENTA_PROPIA',
    'usuarios',
    actual.uid,
    `Baja voluntaria del correo ${actual.correo}`
  );
  eliminarSuscripcionYDatosPorCorreo(actual.correo);
  cerrarSesion();
  return true;
}

