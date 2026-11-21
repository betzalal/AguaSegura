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

const SESSION_KEY = 'aguasegura_session_uid_v1';

export function obtenerUsuarioActual(): Usuario | null {
  try {
    const uid = localStorage.getItem(SESSION_KEY);
    if (!uid) return null;
    const usuarios = obtenerUsuarios();
    return usuarios.find((u) => u.uid === uid && u.estado === 'activo') || null;
  } catch {
    return null;
  }
}

export function iniciarSesionConCorreo(
  correo: string,
  _contrasena: string
): { ok: boolean; usuario?: Usuario; error?: string } {
  const cleanEmail = correo.trim().toLowerCase();
  const usuarios = obtenerUsuarios();
  const encontrado = usuarios.find((u) => u.correo.toLowerCase() === cleanEmail);

  if (!encontrado) {
    return {
      ok: false,
      error: 'No encontramos una cuenta con ese correo. Puedes crear una gratis o usar los accesos rápidos de prueba.'
    };
  }
  if (encontrado.estado === 'suspendido') {
    return {
      ok: false,
      error: 'Esta cuenta se encuentra suspendida temporalmente.'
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

