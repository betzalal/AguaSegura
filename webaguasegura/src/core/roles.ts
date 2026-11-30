/**
 * ============================================================================
 * ARCHIVO: src/core/roles.ts
 * PROPOSITO: Reglas de permisos y autorización para los 6 roles definidos en
 *            la Parte 4 del Documento Maestro:
 *            visitante | miembro | colaborador_pais | editor | admin | superadmin
 *            Pasa a Vue.js sin cambios.
 * ============================================================================
 */

import { RolUsuario, Usuario } from './tipos';

const JERARQUIA_ROLES: Record<RolUsuario, number> = {
  visitante: 0,
  miembro: 1,
  colaborador_pais: 2,
  editor: 3,
  admin: 4,
  superadmin: 5
};

export const ETIQUETAS_ROL: Record<RolUsuario, string> = {
  visitante: 'Visitante',
  miembro: 'Miembro Verificado',
  colaborador_pais: 'Colaborador de País',
  editor: 'Editor Regional',
  admin: 'Administrador',
  superadmin: 'Superadministrador'
};

export function tieneRolMinimo(usuario: Usuario | null, rolRequerido: RolUsuario): boolean {
  if (!usuario) return rolRequerido === 'visitante';
  return JERARQUIA_ROLES[usuario.rol] >= JERARQUIA_ROLES[rolRequerido];
}

export function puedeAccederAlPanel(usuario: Usuario | null): boolean {
  return tieneRolMinimo(usuario, 'colaborador_pais');
}

export function puedeCargarEnPais(usuario: Usuario | null, paisIso: string): boolean {
  if (!usuario) return false;
  if (tieneRolMinimo(usuario, 'editor')) return true;
  if (usuario.rol === 'colaborador_pais') {
    return usuario.paisesAsignados.includes(paisIso.toUpperCase());
  }
  return false;
}

export function puedePublicarDirecto(usuario: Usuario | null): boolean {
  return tieneRolMinimo(usuario, 'editor');
}

export function puedeGestionarUsuariosYRoles(usuario: Usuario | null): boolean {
  return tieneRolMinimo(usuario, 'admin');
}

export function puedeEditarContenido(
  usuario: Usuario | null,
  creadorUid?: string,
  creadorNombre?: string
): boolean {
  if (!usuario) return false;
  if (tieneRolMinimo(usuario, 'editor')) return true;
  if (creadorUid && usuario.uid === creadorUid) return true;
  const nombreCompleto = `${usuario.nombre} ${usuario.apellido}`.trim().toLowerCase();
  if (creadorNombre && creadorNombre.trim().toLowerCase() === nombreCompleto) return true;
  return false;
}

