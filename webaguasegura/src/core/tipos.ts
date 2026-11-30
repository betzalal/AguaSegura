/**
 * ============================================================================
 * ARCHIVO: src/core/tipos.ts
 * PROPOSITO: Contratos e interfaces TypeScript que reflejan las 15 colecciones
 *            de Firestore (Parte 3 del Documento Maestro) y el puente con el
 *            microservicio del Mapa (PM2 / VPS).
 *            Pasa a Vue.js sin ningún cambio.
 * ============================================================================
 */

export type EstadoPublicacion = 'borrador' | 'en_revision' | 'publicado' | 'archivado';

export type RolUsuario =
  | 'visitante'
  | 'miembro'
  | 'colaborador_pais'
  | 'editor'
  | 'admin'
  | 'superadmin';

export type NivelAdopcion = 0 | 1 | 2 | 3 | 4;

export type CategoriaHidrica =
  | 'lluvia'
  | 'riego'
  | 'filtracion'
  | 'saneamiento'
  | 'reuso'
  | 'cuencas'
  | 'monitoreo'
  | 'otros';

export interface Usuario {
  uid: string;
  nombre: string;
  apellido: string;
  correo: string;
  contrasena?: string;
  fotoUrl?: string;
  paisIso: string;
  rol: RolUsuario;
  paisesAsignados: string[];
  institucion?: string;
  estado: 'activo' | 'suspendido';
  aceptoTerminos: boolean;
  creadoEn: string;
  ultimoAcceso: string;
}

export interface Pais {
  iso2: string;
  iso3: string;
  nombre: string;
  region: string;
  capital: string;
  centro: { lat: number; lng: number };
  zoom: number;
  bandera: string;
  cobertura: 'cubierto' | 'en_carga' | 'sin_datos';
  totales: {
    proyectos: number;
    politicas: number;
  };
}

export interface EspectroIdea {
  n0: number;
  n1: number;
  n2: number;
  n3: number;
  n4: number;
  total: number;
}

export interface Idea {
  id: string;
  nombre: string;
  slug: string;
  descripcion: string;
  categoria: CategoriaHidrica;
  icono: string;
  espectro: EspectroIdea;
  activa: boolean;
}

export interface FuenteReferencia {
  titulo: string;
  url: string;
}

export interface Proyecto {
  id: string;
  codigo: string; // ej. PRY-BO-0001
  titulo: string;
  slug: string;
  resumen: string;
  descripcion: string;
  paisIso: string;
  ubicacion: {
    lat: number;
    lng: number;
    lugar: string;
  };
  ubicacionesExtras?: {
    nombreLugar: string;
    latitud: number;
    longitud: number;
  }[];
  categoria: CategoriaHidrica;
  ideaId: string;
  estadoProyecto: 'planificado' | 'en_ejecucion' | 'finalizado';
  fechaInicio: string;
  fechaFin?: string;
  entidadResponsable: string;
  beneficiarios: string;
  imagenPortada: string;
  galeria: string[];
  fuentes: FuenteReferencia[];
  noticiaId: string;
  estadoPublicacion: EstadoPublicacion;
  creadoPor: string;
  creadoEn: string;
  actualizadoEn: string;
}

export interface Politica {
  id: string;
  codigo: string; // ej. POL-PE-0001
  titulo: string;
  slug: string;
  resumen: string;
  descripcion: string;
  paisIso: string;
  ambito: 'nacional' | 'regional' | 'local';
  ubicacion: {
    lat: number;
    lng: number;
    lugar: string;
  };
  ubicacionesExtras?: {
    nombreLugar: string;
    latitud: number;
    longitud: number;
  }[];
  organismo: string;
  normativa: string;
  fechaPromulgacion: string;
  vigencia: 'vigente' | 'derogada' | 'en_discusion';
  categoria: CategoriaHidrica;
  ideaId: string;
  documentoUrl?: string;
  imagenPortada: string;
  fuentes: FuenteReferencia[];
  noticiaId: string;
  estadoPublicacion: EstadoPublicacion;
  creadoPor: string;
  creadoEn: string;
  actualizadoEn: string;
}

export interface Noticia {
  id: string;
  codigo: string; // ej. NOT-2026-0145
  titulo: string;
  slug: string;
  bajada: string;
  cuerpo: string; // HTML limpio
  portada: string;
  tipo: 'proyecto' | 'politica' | 'avance' | 'opinion' | 'historia' | 'alerta';
  refTipo: 'proyecto' | 'politica' | 'ninguno';
  refId?: string;
  paisIso: string;
  ideaId: string;
  etiquetas: string[];
  autorUid: string;
  autorNombre: string;
  destacado: boolean;
  publicadoEn: string;
  estadoPublicacion: EstadoPublicacion;
  videoUrl?: string;
  fuentes?: FuenteReferencia[];
}

export interface ComentarioNoticia {
  id: string;
  noticiaSlug: string;
  autorNombre: string;
  autorInstitucion: string;
  paisIso: string;
  texto: string;
  creadoEn: string;
}

export interface PuntoMapa {
  id: string;
  capa: 'proyectos' | 'politicas';
  refId: string;
  codigo: string;
  noticiaSlug: string;
  paisIso: string;
  lugar: string;
  lat: number;
  lng: number;
  titulo: string;
  resumen: string;
  thumbUrl: string;
  categoria: CategoriaHidrica;
  ideaId: string;
  estadoProyecto: string;
  anio: number;
}

export interface EvidenciaAdopcion {
  tipo: 'proyecto' | 'politica';
  id: string;
  codigo: string;
  titulo: string;
  noticiaSlug: string;
}

export interface Adopcion {
  id: string; // ideaId_paisIso
  ideaId: string;
  paisIso: string;
  nivel: NivelAdopcion; // 0: Sin acción, 1: En análisis, 2: En piloto, 3: Implementado, 4: Referente
  puntajeEscala11: number; // -5 a +5 (compatible con C:\apps\aguasegura\mapa)
  evidencias: EvidenciaAdopcion[];
  actualizadoPor: string;
  actualizadoEn: string;
}

export interface AdopcionHistorial {
  id: string;
  ideaId: string;
  paisIso: string;
  nivelAnterior: NivelAdopcion;
  nivelNuevo: NivelAdopcion;
  motivo: string;
  evidenciaId: string;
  cambiadoPor: string;
  fecha: string;
}

export interface DetalleLibroBiblioteca {
  etiqueta: string;
  texto: string;
}

export interface DocumentoBiblioteca {
  id: string;
  titulo: string;
  slug: string;
  tipo: 'documento' | 'ley' | 'informe' | 'estudio' | 'hito';
  paisIso: string;
  anio: number;
  fechaExacta: string;
  tema: string; // 'metodos' | 'familia' | 'comunidad' | 'ciudad' | 'trabajo' | ideaId
  resumen: string;
  cuerpoLibro?: string;
  imagenFondo?: string;
  detallesRectangulos?: DetalleLibroBiblioteca[];
  archivoUrl?: string;
  enlaceExterno?: string;
  fuente: string;
  etiquetas: string[];
  relacionados: { tipo: 'proyecto' | 'politica' | 'noticia'; id: string; titulo: string; slug: string }[];
  estadoPublicacion: EstadoPublicacion;
  creadoPor: string;
}

export interface Organizacion {
  id: string;
  nombre: string;
  tipo: 'gobierno' | 'institucion' | 'empresa' | 'fundacion' | 'colaborador';
  paisIso: string;
  logoUrl: string;
  descripcion: string;
  web: string;
  contacto: string;
  estado: 'pendiente' | 'aprobada' | 'rechazada';
  solicitadoPor?: string;
}

export interface HistoriaUsuario {
  id: string;
  uid: string;
  autorNombre: string;
  titulo: string;
  texto: string;
  paisIso: string;
  fotoUrl?: string;
  estado: 'pendiente' | 'aprobada' | 'rechazada';
  noticiaIdGenerada?: string;
  creadoEn: string;
}

export interface SolicitudRol {
  id: string;
  uid: string;
  usuarioNombre: string;
  usuarioCorreo: string;
  paisIso: string;
  institucion: string;
  motivo: string;
  enlaceRespaldo: string;
  estado: 'pendiente' | 'aprobada' | 'rechazada';
  revisadoPor?: string;
  fecha: string;
}

export interface Suscriptor {
  id: string;
  nombre: string;
  apellido: string;
  correo: string;
  paisIso?: string;
  consentimiento: boolean;
  confirmado: boolean;
  creadoEn: string;
}

export interface ContactoMensaje {
  id: string;
  nombre: string;
  correo: string;
  motivo: 'consultoria' | 'reporte' | 'empresa' | 'error_ficha' | 'otro';
  mensaje: string;
  paisIso?: string;
  estado: 'nuevo' | 'atendido';
  creadoEn: string;
}

export interface RegistroAuditoria {
  id: string;
  uid: string;
  usuarioNombre: string;
  accion: string;
  coleccion: string;
  docId: string;
  fecha: string;
  detalle: string;
}

export interface AvisoRecienteHero {
  id: string;
  paisIso: string;
  paisNombre: string;
  bandera: string;
  tipo: 'proyecto' | 'politica';
  titulo: string;
  tiempoRelativo: string;
  noticiaSlug: string;
}

export interface ConfigSitio {
  versionMapa: number;
  urlServicioMapaVps: string; // ej. http://localhost:3000 en dev o https://mapa.aguasegura.org en prod
  usarIframeVps: boolean;
  videoFondoBibliotecaUrl?: string;
  posterFondoBibliotecaUrl?: string;
  cifrasHero: {
    valor: string;
    descripcion: string;
    verificar: boolean;
  }[];
  fuenteCifras: string;
}

