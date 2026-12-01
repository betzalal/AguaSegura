/**
 * ============================================================================
 * ARCHIVO: src/core/db.ts
 * PROPOSITO: Capa central de lectura y escritura de datos (Firestore Mock
 *            persistente en localStorage + caché de puntos_mapa con versión).
 *            No toca el DOM ni el HTML. Lista para copiarse directo a Vue.js.
 * ============================================================================
 */

import {
  Pais,
  Idea,
  Proyecto,
  Politica,
  Noticia,
  PuntoMapa,
  Adopcion,
  AdopcionHistorial,
  DocumentoBiblioteca,
  Organizacion,
  HistoriaUsuario,
  SolicitudRol,
  Suscriptor,
  ContactoMensaje,
  RegistroAuditoria,
  Usuario,
  RolUsuario,
  ConfigSitio,
  AvisoRecienteHero,
  NivelAdopcion,
  CategoriaHidrica,
  ComentarioNoticia
} from './tipos';

import {
  CONFIG_SITIO_INICIAL,
  PAISES_INICIALES,
  IDEAS_INICIALES,
  PROYECTOS_INICIALES,
  POLITICAS_INICIALES,
  NOTICIAS_INICIALES,
  ADOPCIONES_INICIALES,
  BIBLIOTECA_INICIAL,
  ORGANIZACIONES_INICIALES,
  USUARIOS_DEMO,
  AVISOS_HERO_INICIALES
} from './mock-data';

const STORAGE_PREFIX = 'aguasegura_db_v1_';

function leerColeccion<T>(clave: string, valorInicial: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + clave);
    const sinMock = import.meta.env?.VITE_USE_MOCK_DB === 'false';
    if (!raw) {
      const estaEnCero = sinMock || localStorage.getItem(`${STORAGE_PREFIX}db_limpia_cero`) === 'true';
      if (estaEnCero && ['proyectos', 'politicas', 'noticias', 'biblioteca'].includes(clave)) {
        localStorage.setItem(STORAGE_PREFIX + clave, JSON.stringify([]));
        return ([] as unknown) as T;
      }
      localStorage.setItem(STORAGE_PREFIX + clave, JSON.stringify(valorInicial));
      return valorInicial;
    }
    return JSON.parse(raw) as T;
  } catch {
    return valorInicial;
  }
}

function guardarColeccion<T>(clave: string, datos: T): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + clave, JSON.stringify(datos));
  } catch (e) {
    console.warn('[DB] No se pudo guardar en localStorage:', e);
  }
}

export function registrarAuditoria(
  uid: string,
  usuarioNombre: string,
  accion: string,
  coleccion: string,
  docId: string,
  detalle: string
): void {
  const lista = leerColeccion<RegistroAuditoria[]>('auditoria', []);
  lista.unshift({
    id: `aud-${Date.now()}`,
    uid,
    usuarioNombre,
    accion,
    coleccion,
    docId,
    fecha: new Date().toISOString(),
    detalle
  });
  guardarColeccion('auditoria', lista.slice(0, 200));
}

export function obtenerAuditoria(): RegistroAuditoria[] {
  return leerColeccion<RegistroAuditoria[]>('auditoria', []);
}

export function obtenerConfigSitio(): ConfigSitio {
  const cfg = leerColeccion<ConfigSitio>('config_sitio', CONFIG_SITIO_INICIAL);
  if (
    !cfg.videoFondoBibliotecaUrl ||
    cfg.videoFondoBibliotecaUrl.includes('mixkit.co')
  ) {
    cfg.videoFondoBibliotecaUrl = CONFIG_SITIO_INICIAL.videoFondoBibliotecaUrl;
    guardarColeccion('config_sitio', cfg);
  }
  return cfg;
}

export function actualizarConfigSitio(parcial: Partial<ConfigSitio>): ConfigSitio {
  const actual = obtenerConfigSitio();
  const nuevo = { ...actual, ...parcial };
  guardarColeccion('config_sitio', nuevo);
  return nuevo;
}

export function obtenerPaises(): Pais[] {
  const paises = leerColeccion<Pais[]>('paises', PAISES_INICIALES);
  const proyectos = obtenerProyectos({ soloPublicados: true });
  const politicas = obtenerPoliticas({ soloPublicados: true });

  return paises.map((p) => ({
    ...p,
    totales: {
      proyectos: proyectos.filter((pr) => pr.paisIso === p.iso2).length,
      politicas: politicas.filter((po) => po.paisIso === p.iso2).length
    }
  }));
}

export function obtenerPaisPorIso(iso2: string): Pais | undefined {
  return obtenerPaises().find((p) => p.iso2.toUpperCase() === iso2.toUpperCase());
}

export function obtenerIdeas(): Idea[] {
  const ideas = leerColeccion<Idea[]>('ideas', IDEAS_INICIALES);
  if (!ideas.some((i) => i.nombre.toLowerCase().includes('desalinizaci'))) {
    ideas.push({
      id: 'cl-ley-desalinizacion',
      slug: 'cl-ley-desalinizacion',
      nombre: 'Ley de Desalinización',
      descripcion: 'Estrategia y normativa hídrica de desalinización multipropósito.',
      categoria: 'filtracion',
      icono: '🌊',
      espectro: { n0: 1, n1: 2, n2: 3, n3: 2, n4: 1, total: 9 },
      activa: true
    });
    guardarColeccion('ideas', ideas);
  }
  const adopciones = obtenerAdopciones();

  return ideas.map((idea) => {
    const adIdea = adopciones.filter((a) => a.ideaId === idea.id);
    const n0 = adIdea.filter((a) => a.nivel === 0).length;
    const n1 = adIdea.filter((a) => a.nivel === 1).length;
    const n2 = adIdea.filter((a) => a.nivel === 2).length;
    const n3 = adIdea.filter((a) => a.nivel === 3).length;
    const n4 = adIdea.filter((a) => a.nivel === 4).length;
    return {
      ...idea,
      espectro: {
        n0,
        n1,
        n2,
        n3,
        n4,
        total: n0 + n1 + n2 + n3 + n4
      }
    };
  });
}

export function obtenerProyectos(opciones: {
  soloPublicados?: boolean;
  paisIso?: string;
  ideaId?: string;
  categoria?: string;
} = {}): Proyecto[] {
  const { soloPublicados = true, paisIso, ideaId, categoria } = opciones;
  let lista = leerColeccion<Proyecto[]>('proyectos', PROYECTOS_INICIALES);

  if (soloPublicados) {
    lista = lista.filter((p) => p.estadoPublicacion === 'publicado');
  }
  if (paisIso) {
    lista = lista.filter((p) => p.paisIso.toUpperCase() === paisIso.toUpperCase());
  }
  if (ideaId) {
    lista = lista.filter((p) => p.ideaId === ideaId);
  }
  if (categoria) {
    lista = lista.filter((p) => p.categoria === categoria);
  }
  return lista;
}

export function obtenerPoliticas(opciones: {
  soloPublicados?: boolean;
  paisIso?: string;
  ideaId?: string;
  categoria?: string;
} = {}): Politica[] {
  const { soloPublicados = true, paisIso, ideaId, categoria } = opciones;
  let lista = leerColeccion<Politica[]>('politicas', POLITICAS_INICIALES);

  if (soloPublicados) {
    lista = lista.filter((p) => p.estadoPublicacion === 'publicado');
  }
  if (paisIso) {
    lista = lista.filter((p) => p.paisIso.toUpperCase() === paisIso.toUpperCase());
  }
  if (ideaId) {
    lista = lista.filter((p) => p.ideaId === ideaId);
  }
  if (categoria) {
    lista = lista.filter((p) => p.categoria === categoria);
  }
  return lista;
}

/**
 * Colección liviana puntos_mapa con caché por versión (Parte 2.2 y Parte 3).
 */
export function obtenerPuntosMapa(filtros: {
  capa?: 'proyectos' | 'politicas' | 'ambos';
  paisIso?: string;
  categoria?: string;
  estado?: string;
  anio?: number;
  busqueda?: string;
} = {}): PuntoMapa[] {
  const config = obtenerConfigSitio();
  const cacheVersionKey = `${STORAGE_PREFIX}puntos_mapa_ver`;
  const cacheDataKey = `${STORAGE_PREFIX}puntos_mapa_cache`;

  let puntos: PuntoMapa[] = [];
  const cachedVer = Number(localStorage.getItem(cacheVersionKey) || '0');

  if (cachedVer === config.versionMapa) {
    try {
      const raw = localStorage.getItem(cacheDataKey);
      if (raw) puntos = JSON.parse(raw);
    } catch {
      puntos = [];
    }
  }

  if (puntos.length === 0) {
    const proyectos = obtenerProyectos({ soloPublicados: true });
    const politicas = obtenerPoliticas({ soloPublicados: true });

    const ptsProyectos: PuntoMapa[] = [];
    proyectos.forEach((pry) => {
      const not = obtenerNoticiaPorId(pry.noticiaId);
      ptsProyectos.push({
        id: pry.id,
        capa: 'proyectos',
        refId: pry.id,
        codigo: pry.codigo,
        noticiaSlug: not ? not.slug : pry.slug,
        paisIso: pry.paisIso,
        lugar: pry.ubicacion.lugar,
        lat: pry.ubicacion.lat,
        lng: pry.ubicacion.lng,
        titulo: pry.titulo,
        resumen: pry.resumen,
        thumbUrl: pry.imagenPortada,
        categoria: pry.categoria,
        ideaId: pry.ideaId,
        estadoProyecto: pry.estadoProyecto,
        anio: Number(pry.fechaInicio.slice(0, 4)) || 2025
      });
      if (Array.isArray(pry.ubicacionesExtras)) {
        pry.ubicacionesExtras.forEach((extra, idx) => {
          ptsProyectos.push({
            id: `${pry.id}-sub-${idx + 1}`,
            capa: 'proyectos',
            refId: pry.id,
            codigo: `${pry.codigo}-${idx + 1}`,
            noticiaSlug: not ? not.slug : pry.slug,
            paisIso: pry.paisIso,
            lugar: extra.nombreLugar || pry.ubicacion.lugar,
            lat: extra.latitud,
            lng: extra.longitud,
            titulo: `${pry.titulo} · ${extra.nombreLugar}`,
            resumen: pry.resumen,
            thumbUrl: pry.imagenPortada,
            categoria: pry.categoria,
            ideaId: pry.ideaId,
            estadoProyecto: pry.estadoProyecto,
            anio: Number(pry.fechaInicio.slice(0, 4)) || 2025
          });
        });
      }
    });

    const ptsPoliticas: PuntoMapa[] = [];
    politicas.forEach((pol) => {
      const not = obtenerNoticiaPorId(pol.noticiaId);
      ptsPoliticas.push({
        id: pol.id,
        capa: 'politicas',
        refId: pol.id,
        codigo: pol.codigo,
        noticiaSlug: not ? not.slug : pol.slug,
        paisIso: pol.paisIso,
        lugar: pol.ubicacion.lugar,
        lat: pol.ubicacion.lat,
        lng: pol.ubicacion.lng,
        titulo: pol.titulo,
        resumen: pol.resumen,
        thumbUrl: pol.imagenPortada,
        categoria: pol.categoria,
        ideaId: pol.ideaId,
        estadoProyecto: pol.vigencia,
        anio: Number(pol.fechaPromulgacion.slice(0, 4)) || 2025
      });
      if (Array.isArray(pol.ubicacionesExtras)) {
        pol.ubicacionesExtras.forEach((extra, idx) => {
          ptsPoliticas.push({
            id: `${pol.id}-sub-${idx + 1}`,
            capa: 'politicas',
            refId: pol.id,
            codigo: `${pol.codigo}-${idx + 1}`,
            noticiaSlug: not ? not.slug : pol.slug,
            paisIso: pol.paisIso,
            lugar: extra.nombreLugar || pol.ubicacion.lugar,
            lat: extra.latitud,
            lng: extra.longitud,
            titulo: `${pol.titulo} · ${extra.nombreLugar}`,
            resumen: pol.resumen,
            thumbUrl: pol.imagenPortada,
            categoria: pol.categoria,
            ideaId: pol.ideaId,
            estadoProyecto: pol.vigencia,
            anio: Number(pol.fechaPromulgacion.slice(0, 4)) || 2025
          });
        });
      }
    });

    puntos = [...ptsProyectos, ...ptsPoliticas];
    localStorage.setItem(cacheVersionKey, String(config.versionMapa));
    localStorage.setItem(cacheDataKey, JSON.stringify(puntos));
  }

  return puntos.filter((pt) => {
    if (filtros.capa && filtros.capa !== 'ambos' && pt.capa !== filtros.capa) return false;
    if (filtros.paisIso && pt.paisIso.toUpperCase() !== filtros.paisIso.toUpperCase()) return false;
    if (filtros.categoria && pt.categoria !== filtros.categoria) return false;
    if (filtros.estado && pt.estadoProyecto !== filtros.estado) return false;
    if (filtros.anio && pt.anio !== filtros.anio) return false;
    if (filtros.busqueda) {
      const q = filtros.busqueda.toLowerCase();
      const match =
        pt.titulo.toLowerCase().includes(q) ||
        pt.lugar.toLowerCase().includes(q) ||
        pt.codigo.toLowerCase().includes(q) ||
        pt.resumen.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });
}

export function invalidarCacheMapa(): void {
  const cfg = obtenerConfigSitio();
  actualizarConfigSitio({ versionMapa: cfg.versionMapa + 1 });
}

export function obtenerNoticias(filtros: {
  soloPublicadas?: boolean;
  paisIso?: string;
  tipo?: string;
  ideaId?: string;
  anio?: number;
  busqueda?: string;
} = {}): Noticia[] {
  const { soloPublicadas = true, paisIso, tipo, ideaId, anio, busqueda } = filtros;
  const estaEnCero = localStorage.getItem(`${STORAGE_PREFIX}db_limpia_cero`) === 'true';
  let lista = leerColeccion<Noticia[]>('noticias', estaEnCero ? [] : NOTICIAS_INICIALES);
  if (!estaEnCero) {
    const slugsExistentes = new Set(lista.map((n) => n.slug));
    const faltantes = NOTICIAS_INICIALES.filter((n) => !slugsExistentes.has(n.slug));
    if (faltantes.length > 0) {
      lista = [...faltantes, ...lista];
      guardarColeccion('noticias', lista);
    }
  }
  lista = lista
    .slice()
    .sort((a, b) => Date.parse(b.publicadoEn || '') - Date.parse(a.publicadoEn || ''));

  if (soloPublicadas) {
    lista = lista.filter((n) => n.estadoPublicacion === 'publicado');
  }
  if (paisIso) {
    lista = lista.filter((n) => n.paisIso.toUpperCase() === paisIso.toUpperCase());
  }
  if (tipo) {
    lista = lista.filter((n) => n.tipo === tipo);
  }
  if (ideaId) {
    lista = lista.filter((n) => n.ideaId === ideaId);
  }
  if (anio) {
    lista = lista.filter((n) => Number(n.publicadoEn.slice(0, 4)) === anio);
  }
  if (busqueda && busqueda.trim()) {
    // Normalizamos separadores comunes como guiones, puntos medios y barras
    const rawTokens = busqueda
      .toLowerCase()
      .replace(/[-·/]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);

    const paisesSudamerica = ['AR', 'BO', 'BR', 'CL', 'CO', 'EC', 'GY', 'PY', 'PE', 'SR', 'UY', 'VE'];
    let paisFiltroToken: string | null = null;
    let tipoFiltroToken: string | null = null;
    const terminosLibres: string[] = [];

    for (const token of rawTokens) {
      const upper = token.toUpperCase();
      if (paisesSudamerica.includes(upper) && !paisFiltroToken) {
        paisFiltroToken = upper;
      } else if (['POL', 'POLITICA', 'POLITICAS'].includes(upper) && !tipoFiltroToken) {
        tipoFiltroToken = 'politica';
      } else if (['PRY', 'PRO', 'PROYECTO', 'PROYECTOS'].includes(upper) && !tipoFiltroToken) {
        tipoFiltroToken = 'proyecto';
      } else if (['AVN', 'AVANCE', 'AVANCES'].includes(upper) && !tipoFiltroToken) {
        tipoFiltroToken = 'avance';
      } else {
        terminosLibres.push(token);
      }
    }

    lista = lista.filter((n) => {
      // 1. Coincidencia con país si se especificó en la fórmula
      if (paisFiltroToken && n.paisIso.toUpperCase() !== paisFiltroToken) {
        return false;
      }
      // 2. Coincidencia con tipo si se especificó en la fórmula
      if (tipoFiltroToken && n.tipo !== tipoFiltroToken) {
        return false;
      }
      // 3. Coincidencia con los términos libres (slug, título, bajada, código BD, etiquetas)
      if (terminosLibres.length > 0) {
        const textoBusqueda = [
          n.slug,
          n.titulo,
          n.bajada,
          n.codigo,
          ...n.etiquetas
        ].join(' ').toLowerCase();

        const coincideTodosLosTerminos = terminosLibres.every((term) =>
          textoBusqueda.includes(term)
        );
        if (!coincideTodosLosTerminos) return false;
      }
      return true;
    });
  }

  return lista.sort((a, b) => Date.parse(b.publicadoEn) - Date.parse(a.publicadoEn));
}

export function obtenerNoticiaPorId(id: string): Noticia | undefined {
  const lista = leerColeccion<Noticia[]>('noticias', NOTICIAS_INICIALES);
  return lista.find((n) => n.id === id);
}

export function obtenerNoticiaPorSlug(slug: string): Noticia | undefined {
  const lista = leerColeccion<Noticia[]>('noticias', NOTICIAS_INICIALES);
  return lista.find((n) => n.slug === slug) || lista[0];
}

export function obtenerAdopciones(ideaId?: string, paisIso?: string): Adopcion[] {
  let lista = leerColeccion<Adopcion[]>('adopciones', ADOPCIONES_INICIALES);
  if (ideaId) lista = lista.filter((a) => a.ideaId === ideaId);
  if (paisIso) lista = lista.filter((a) => a.paisIso.toUpperCase() === paisIso.toUpperCase());
  return lista;
}

export function obtenerHistorialAdopciones(): AdopcionHistorial[] {
  return leerColeccion<AdopcionHistorial[]>('adopciones_historial', [
    {
      id: 'hist-1',
      ideaId: 'cosecha_lluvia',
      paisIso: 'PE',
      nivelAnterior: 2,
      nivelNuevo: 3,
      motivo: 'Escalamiento regional verificable del Programa de Qochas y Siembra de Agua en Cusco (PRY-PE-0001).',
      evidenciaId: 'pt-pe-0002',
      cambiadoPor: 'Valeria Mendoza (Editora Regional)',
      fecha: '2026-03-12T10:00:00Z'
    },
    {
      id: 'hist-2',
      ideaId: 'reuso_aguas',
      paisIso: 'CL',
      nivelAnterior: 3,
      nivelNuevo: 4,
      motivo: 'Entrada en operación de las Biofactorías Cero Descarga en el Norte Grande junto a la Ley Nacional 21.075.',
      evidenciaId: 'pt-cl-0002',
      cambiadoPor: 'Dirección Agua Segura',
      fecha: '2026-02-14T11:30:00Z'
    }
  ]);
}

/**
 * Regla de evidencia (Parte 2.4): Ningún nivel 3 o 4 se publica sin al menos un proyecto o política enlazados.
 */
export function actualizarNivelAdopcion(params: {
  ideaId: string;
  paisIso: string;
  nuevoNivel: NivelAdopcion;
  motivo: string;
  evidenciaCodigo?: string;
  usuario: Usuario;
}): { ok: boolean; mensaje: string } {
  const { ideaId, paisIso, nuevoNivel, motivo, evidenciaCodigo, usuario } = params;
  const adopciones = leerColeccion<Adopcion[]>('adopciones', ADOPCIONES_INICIALES);
  const idx = adopciones.findIndex(
    (a) => a.ideaId === ideaId && a.paisIso.toUpperCase() === paisIso.toUpperCase()
  );

  const actual = idx >= 0 ? adopciones[idx] : null;
  const evidenciasActuales = actual ? [...actual.evidencias] : [];

  if (evidenciaCodigo) {
    const pry = obtenerProyectos({ soloPublicados: false }).find((p) => p.codigo === evidenciaCodigo);
    const pol = obtenerPoliticas({ soloPublicados: false }).find((p) => p.codigo === evidenciaCodigo);
    if (pry && !evidenciasActuales.some((e) => e.codigo === pry.codigo)) {
      evidenciasActuales.push({
        tipo: 'proyecto',
        id: pry.id,
        codigo: pry.codigo,
        titulo: pry.titulo,
        noticiaSlug: pry.slug
      });
    } else if (pol && !evidenciasActuales.some((e) => e.codigo === pol.codigo)) {
      evidenciasActuales.push({
        tipo: 'politica',
        id: pol.id,
        codigo: pol.codigo,
        titulo: pol.titulo,
        noticiaSlug: pol.slug
      });
    }
  }

  if ((nuevoNivel === 3 || nuevoNivel === 4) && evidenciasActuales.length === 0) {
    return {
      ok: false,
      mensaje:
        'Regla de Evidencia: Ningún país puede pasar a Nivel 3 (Implementado) o Nivel 4 (Referente) sin al menos un Proyecto o Política verificado enlazado.'
    };
  }

  const mapaPuntaje11: Record<NivelAdopcion, number> = {
    0: -4,
    1: 0,
    2: 1,
    3: 3,
    4: 5
  };

  const nivelAnterior: NivelAdopcion = actual ? actual.nivel : 0;
  const nuevoRegistro: Adopcion = {
    id: `${ideaId}_${paisIso.toUpperCase()}`,
    ideaId,
    paisIso: paisIso.toUpperCase(),
    nivel: nuevoNivel,
    puntajeEscala11: mapaPuntaje11[nuevoNivel],
    evidencias: evidenciasActuales,
    actualizadoPor: usuario.uid,
    actualizadoEn: new Date().toISOString()
  };

  if (idx >= 0) {
    adopciones[idx] = nuevoRegistro;
  } else {
    adopciones.push(nuevoRegistro);
  }
  guardarColeccion('adopciones', adopciones);

  const historial = obtenerHistorialAdopciones();
  historial.unshift({
    id: `hist-${Date.now()}`,
    ideaId,
    paisIso: paisIso.toUpperCase(),
    nivelAnterior,
    nivelNuevo: nuevoNivel,
    motivo,
    evidenciaId: evidenciasActuales[0]?.codigo || 'SIN-REF',
    cambiadoPor: `${usuario.nombre} ${usuario.apellido}`,
    fecha: new Date().toISOString()
  });
  guardarColeccion('adopciones_historial', historial);

  registrarAuditoria(
    usuario.uid,
    `${usuario.nombre} ${usuario.apellido}`,
    'ACTUALIZAR_ADOPCION',
    'adopciones',
    nuevoRegistro.id,
    `Nivel ${nivelAnterior} -> ${nuevoNivel} (${motivo})`
  );

  return { ok: true, mensaje: 'Nivel de adopción actualizado y guardado en el historial.' };
}

export function registrarEvidenciaEnAdopcion(
  paisIso: string,
  ideaId: string,
  evidencia: { tipo: 'proyecto' | 'politica'; id: string; codigo: string; titulo: string; noticiaSlug: string },
  esNacionalVigente = false
): void {
  const adopciones = leerColeccion<Adopcion[]>('adopciones', ADOPCIONES_INICIALES);
  const iso = paisIso.toUpperCase();
  const idNormalizado = ideaId || 'general';
  let reg = adopciones.find(
    (a) => a.paisIso === iso && (a.ideaId === idNormalizado || (idNormalizado.includes('desalin') && a.ideaId === 'desalinizacion'))
  );

  const nuevoNivel: NivelAdopcion = esNacionalVigente ? 3 : 2;
  const mapaPuntaje11: Record<NivelAdopcion, number> = {
    0: -5,
    1: -1,
    2: 1,
    3: 3,
    4: 5
  };

  if (!reg) {
    reg = {
      id: `${idNormalizado}_${iso}`,
      ideaId: idNormalizado,
      paisIso: iso,
      nivel: nuevoNivel,
      puntajeEscala11: mapaPuntaje11[nuevoNivel],
      evidencias: [evidencia],
      actualizadoPor: 'sistema',
      actualizadoEn: new Date().toISOString()
    };
    adopciones.push(reg);
  } else {
    if (reg.nivel < nuevoNivel) {
      reg.nivel = nuevoNivel;
      reg.puntajeEscala11 = mapaPuntaje11[nuevoNivel];
    }
    if (!reg.evidencias) reg.evidencias = [];
    if (!reg.evidencias.some((e) => e.codigo === evidencia.codigo || e.noticiaSlug === evidencia.noticiaSlug)) {
      reg.evidencias.unshift(evidencia);
    }
    reg.actualizadoEn = new Date().toISOString();
  }
  guardarColeccion('adopciones', adopciones);
}

export function crearProyectoConNoticia(
  datos: {
    titulo: string;
    resumen: string;
    descripcion: string;
    paisIso: string;
    lugar: string;
    lat: number;
    lng: number;
    categoria: CategoriaHidrica;
    ideaId: string;
    estadoProyecto: 'planificado' | 'en_ejecucion' | 'finalizado';
    entidadResponsable: string;
    beneficiarios: string;
    fuenteTitulo: string;
    fuenteUrl: string;
    slug?: string;
    codigo?: string;
    portadaUrl?: string;
    galeriaUrls?: string[];
    fuentesLista?: { titulo: string; url: string }[];
    videoUrl?: string;
    ubicacionesExtras?: { nombreLugar: string; latitud: number; longitud: number }[];
  },
  usuario: Usuario
): { proyecto: Proyecto; noticia: Noticia } {
  const proyectos = leerColeccion<Proyecto[]>('proyectos', PROYECTOS_INICIALES);
  const noticias = leerColeccion<Noticia[]>('noticias', NOTICIAS_INICIALES);

  const conteoPais = proyectos.filter((p) => p.paisIso === datos.paisIso).length + 1;
  const codigo = datos.codigo || `PRY-${datos.paisIso.toUpperCase()}-${String(conteoPais).padStart(4, '0')}`;
  const slug =
    datos.slug ||
    datos.titulo
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

  const esSuper = usuario.rol === 'superadmin' || usuario.correo.toLowerCase() === 'xophera@gmail.com';
  const estadoPub = esSuper ? 'publicado' : 'en_revision';

  const pryId = `pt-${datos.paisIso.toLowerCase()}-${Date.now()}`;
  const notId = `not-${Date.now()}`;
  const ahora = new Date().toISOString();
  const portadaFinal = datos.portadaUrl || '/mock/img-cosecha-1.svg';
  const galeriaFinal =
    datos.galeriaUrls && datos.galeriaUrls.length > 0 ? datos.galeriaUrls : [portadaFinal];
  const fuentesFinal =
    datos.fuentesLista && datos.fuentesLista.length > 0
      ? datos.fuentesLista
      : [{ titulo: datos.fuenteTitulo || 'Fuente Oficial', url: datos.fuenteUrl || 'https://aguasegura.org' }];

  const cuerpoLimpio = datos.descripcion.trim().startsWith('<')
    ? datos.descripcion
    : `<p>${datos.descripcion}</p>`;

  const nuevoProyecto: Proyecto = {
    id: pryId,
    codigo,
    titulo: datos.titulo,
    slug,
    resumen: datos.resumen,
    descripcion: cuerpoLimpio,
    paisIso: datos.paisIso.toUpperCase(),
    ubicacion: {
      lat: datos.lat,
      lng: datos.lng,
      lugar: datos.lugar
    },
    ubicacionesExtras: datos.ubicacionesExtras || [],
    categoria: datos.categoria,
    ideaId: datos.ideaId,
    estadoProyecto: datos.estadoProyecto,
    fechaInicio: ahora.slice(0, 10),
    entidadResponsable: datos.entidadResponsable,
    beneficiarios: datos.beneficiarios,
    imagenPortada: portadaFinal,
    galeria: galeriaFinal,
    fuentes: fuentesFinal,
    noticiaId: notId,
    estadoPublicacion: estadoPub,
    creadoPor: usuario.uid,
    creadoEn: ahora,
    actualizadoEn: ahora
  };

  const nuevaNoticia: Noticia = {
    id: notId,
    codigo,
    titulo: datos.titulo,
    slug,
    bajada: datos.resumen,
    cuerpo: `${cuerpoLimpio}<p>Iniciativa registrada en <strong>${datos.lugar} (${datos.paisIso})</strong> por <strong>${datos.entidadResponsable}</strong>, beneficiando a ${datos.beneficiarios}.</p>`,
    portada: portadaFinal,
    tipo: 'proyecto',
    refTipo: 'proyecto',
    refId: pryId,
    paisIso: datos.paisIso.toUpperCase(),
    ideaId: datos.ideaId,
    etiquetas: [datos.categoria, datos.paisIso.toUpperCase(), 'Proyecto'],
    autorUid: usuario.uid,
    autorNombre: `${usuario.nombre} ${usuario.apellido}`,
    destacado: true,
    publicadoEn: ahora,
    estadoPublicacion: estadoPub,
    videoUrl: datos.videoUrl,
    fuentes: fuentesFinal
  };

  proyectos.unshift(nuevoProyecto);
  noticias.unshift(nuevaNoticia);

  guardarColeccion('proyectos', proyectos);
  guardarColeccion('noticias', noticias);
  invalidarCacheMapa();

  if (estadoPub === 'publicado') {
    registrarEvidenciaEnAdopcion(
      datos.paisIso,
      datos.ideaId,
      {
        tipo: 'proyecto',
        id: pryId,
        codigo,
        titulo: datos.titulo,
        noticiaSlug: slug
      },
      false
    );
  }

  registrarAuditoria(
    usuario.uid,
    `${usuario.nombre} ${usuario.apellido}`,
    'CREAR_PROYECTO',
    'proyectos',
    codigo,
    `${datos.titulo} (${estadoPub})`
  );

  return { proyecto: nuevoProyecto, noticia: nuevaNoticia };
}

export function crearPoliticaConNoticia(
  datos: {
    titulo: string;
    resumen: string;
    descripcion: string;
    paisIso: string;
    ambito: 'nacional' | 'regional' | 'local';
    lugar: string;
    lat: number;
    lng: number;
    organismo: string;
    normativa: string;
    categoria: CategoriaHidrica;
    ideaId: string;
    vigencia: 'vigente' | 'derogada' | 'en_discusion';
    fuenteTitulo: string;
    fuenteUrl: string;
    slug?: string;
    codigo?: string;
    portadaUrl?: string;
    fuentesLista?: { titulo: string; url: string }[];
    videoUrl?: string;
    ubicacionesExtras?: { nombreLugar: string; latitud: number; longitud: number }[];
  },
  usuario: Usuario
): { politica: Politica; noticia: Noticia } {
  const politicas = leerColeccion<Politica[]>('politicas', POLITICAS_INICIALES);
  const noticias = leerColeccion<Noticia[]>('noticias', NOTICIAS_INICIALES);

  const conteoPais = politicas.filter((p) => p.paisIso === datos.paisIso).length + 1;
  const codigo = datos.codigo || `POL-${datos.paisIso.toUpperCase()}-${String(conteoPais).padStart(4, '0')}`;
  const slug =
    datos.slug ||
    datos.titulo
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

  const esSuper = usuario.rol === 'superadmin' || usuario.correo.toLowerCase() === 'xophera@gmail.com';
  const estadoPub = esSuper ? 'publicado' : 'en_revision';

  const polId = `pol-${datos.paisIso.toLowerCase()}-${Date.now()}`;
  const notId = `not-${Date.now()}`;
  const ahora = new Date().toISOString();
  const portadaFinal = datos.portadaUrl || '/mock/img-politica-1.svg';
  const fuentesFinal =
    datos.fuentesLista && datos.fuentesLista.length > 0
      ? datos.fuentesLista
      : [{ titulo: datos.fuenteTitulo || 'Gaceta Oficial', url: datos.fuenteUrl || 'https://aguasegura.org' }];

  const cuerpoLimpio = datos.descripcion.trim().startsWith('<')
    ? datos.descripcion
    : `<p>${datos.descripcion}</p>`;

  const nuevaPolitica: Politica = {
    id: polId,
    codigo,
    titulo: datos.titulo,
    slug,
    resumen: datos.resumen,
    descripcion: cuerpoLimpio,
    paisIso: datos.paisIso.toUpperCase(),
    ambito: datos.ambito,
    ubicacion: {
      lat: datos.lat,
      lng: datos.lng,
      lugar: datos.lugar
    },
    ubicacionesExtras: datos.ubicacionesExtras || [],
    organismo: datos.organismo,
    normativa: datos.normativa,
    fechaPromulgacion: ahora.slice(0, 10),
    vigencia: datos.vigencia,
    categoria: datos.categoria,
    ideaId: datos.ideaId,
    imagenPortada: portadaFinal,
    fuentes: fuentesFinal,
    noticiaId: notId,
    estadoPublicacion: estadoPub,
    creadoPor: usuario.uid,
    creadoEn: ahora,
    actualizadoEn: ahora
  };

  const nuevaNoticia: Noticia = {
    id: notId,
    codigo,
    titulo: datos.titulo,
    slug,
    bajada: datos.resumen,
    cuerpo: `${cuerpoLimpio}<p>Normativa <strong>${datos.normativa}</strong> impulsada por <strong>${datos.organismo}</strong> en ${datos.lugar} (${datos.paisIso}).</p>`,
    portada: portadaFinal,
    tipo: 'politica',
    refTipo: 'politica',
    refId: polId,
    paisIso: datos.paisIso.toUpperCase(),
    ideaId: datos.ideaId,
    etiquetas: ['Política', datos.ambito, datos.paisIso.toUpperCase()],
    autorUid: usuario.uid,
    autorNombre: `${usuario.nombre} ${usuario.apellido}`,
    destacado: true,
    publicadoEn: ahora,
    estadoPublicacion: estadoPub,
    videoUrl: datos.videoUrl,
    fuentes: fuentesFinal
  };

  politicas.unshift(nuevaPolitica);
  noticias.unshift(nuevaNoticia);

  guardarColeccion('politicas', politicas);
  guardarColeccion('noticias', noticias);
  invalidarCacheMapa();

  if (estadoPub === 'publicado') {
    registrarEvidenciaEnAdopcion(
      datos.paisIso,
      datos.ideaId,
      {
        tipo: 'politica',
        id: polId,
        codigo,
        titulo: datos.titulo,
        noticiaSlug: slug
      },
      datos.ambito === 'nacional' && datos.vigencia === 'vigente'
    );
  }

  registrarAuditoria(
    usuario.uid,
    `${usuario.nombre} ${usuario.apellido}`,
    'CREAR_POLITICA',
    'politicas',
    codigo,
    `${datos.titulo} (${estadoPub})`
  );

  return { politica: nuevaPolitica, noticia: nuevaNoticia };
}

export function aprobarContenidoEnRevision(
  tipo: 'proyecto' | 'politica',
  id: string,
  usuario: Usuario
): boolean {
  if (tipo === 'proyecto') {
    const proyectos = leerColeccion<Proyecto[]>('proyectos', PROYECTOS_INICIALES);
    const pry = proyectos.find((p) => p.id === id);
    if (!pry) return false;
    pry.estadoPublicacion = 'publicado';
    guardarColeccion('proyectos', proyectos);

    const noticias = leerColeccion<Noticia[]>('noticias', NOTICIAS_INICIALES);
    const not = noticias.find((n) => n.id === pry.noticiaId);
    if (not) {
      not.estadoPublicacion = 'publicado';
      guardarColeccion('noticias', noticias);
    }
    invalidarCacheMapa();
    registrarEvidenciaEnAdopcion(
      pry.paisIso,
      pry.ideaId,
      {
        tipo: 'proyecto',
        id: pry.id,
        codigo: pry.codigo,
        titulo: pry.titulo,
        noticiaSlug: pry.slug
      },
      false
    );
    registrarAuditoria(usuario.uid, usuario.nombre, 'PUBLICAR_PROYECTO', 'proyectos', pry.codigo, pry.titulo);
    return true;
  } else {
    const politicas = leerColeccion<Politica[]>('politicas', POLITICAS_INICIALES);
    const pol = politicas.find((p) => p.id === id);
    if (!pol) return false;
    pol.estadoPublicacion = 'publicado';
    guardarColeccion('politicas', politicas);

    const noticias = leerColeccion<Noticia[]>('noticias', NOTICIAS_INICIALES);
    const not = noticias.find((n) => n.id === pol.noticiaId);
    if (not) {
      not.estadoPublicacion = 'publicado';
      guardarColeccion('noticias', noticias);
    }
    invalidarCacheMapa();
    registrarEvidenciaEnAdopcion(
      pol.paisIso,
      pol.ideaId,
      {
        tipo: 'politica',
        id: pol.id,
        codigo: pol.codigo,
        titulo: pol.titulo,
        noticiaSlug: pol.slug
      },
      pol.ambito === 'nacional' && pol.vigencia === 'vigente'
    );
    registrarAuditoria(usuario.uid, usuario.nombre, 'PUBLICAR_POLITICA', 'politicas', pol.codigo, pol.titulo);
    return true;
  }
}

export function obtenerBiblioteca(filtros: {
  tipo?: string;
  paisIso?: string;
  tema?: string;
  anio?: number;
  busqueda?: string;
} = {}): DocumentoBiblioteca[] {
  let lista = leerColeccion<DocumentoBiblioteca[]>('biblioteca', BIBLIOTECA_INICIAL).filter(
    (d) => d.estadoPublicacion === 'publicado'
  );

  // Enriquecemos registros guardados en localStorage previo con los nuevos campos de la semilla (imagenFondo, detallesRectangulos, cuerpoLibro)
  lista = lista.map((doc) => {
    const seedMatch = BIBLIOTECA_INICIAL.find((s) => s.id === doc.id || s.slug === doc.slug);
    if (!seedMatch) return doc;
    return {
      ...seedMatch,
      ...doc
    };
  });

  if (filtros.tipo) lista = lista.filter((d) => d.tipo === filtros.tipo);
  if (filtros.paisIso) lista = lista.filter((d) => d.paisIso.toUpperCase() === filtros.paisIso!.toUpperCase());
  if (filtros.tema) {
    lista = lista.filter(
      (d) => d.tema === filtros.tema || d.etiquetas.includes(filtros.tema!)
    );
  }
  if (filtros.anio) lista = lista.filter((d) => d.anio === filtros.anio);
  if (filtros.busqueda) {
    const q = filtros.busqueda.toLowerCase();
    lista = lista.filter(
      (d) =>
        d.titulo.toLowerCase().includes(q) ||
        d.resumen.toLowerCase().includes(q) ||
        d.fuente.toLowerCase().includes(q)
    );
  }

  return lista.sort((a, b) => b.anio - a.anio);
}

export function obtenerDocumentoBibliotecaPorSlug(slug: string): DocumentoBiblioteca | undefined {
  const todos = obtenerBiblioteca();
  return todos.find((d) => d.slug === slug) || todos[0];
}

export function crearDocumentoBiblioteca(
  doc: Omit<DocumentoBiblioteca, 'id' | 'slug' | 'estadoPublicacion' | 'creadoPor'>,
  usuario: Usuario
): DocumentoBiblioteca {
  const lista = leerColeccion<DocumentoBiblioteca[]>('biblioteca', BIBLIOTECA_INICIAL);
  const slug = doc.titulo
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-');

  const nuevo: DocumentoBiblioteca = {
    ...doc,
    id: `bib-${Date.now()}`,
    slug,
    estadoPublicacion: 'publicado',
    creadoPor: usuario.uid
  };
  lista.unshift(nuevo);
  guardarColeccion('biblioteca', lista);
  return nuevo;
}

export function obtenerOrganizaciones(filtros: {
  soloAprobadas?: boolean;
  tipo?: string;
  paisIso?: string;
} = {}): Organizacion[] {
  const { soloAprobadas = true, tipo, paisIso } = filtros;
  let lista = leerColeccion<Organizacion[]>('organizaciones', ORGANIZACIONES_INICIALES);
  if (soloAprobadas) lista = lista.filter((o) => o.estado === 'aprobada');
  if (tipo) lista = lista.filter((o) => o.tipo === tipo);
  if (paisIso) lista = lista.filter((o) => o.paisIso.toUpperCase() === paisIso.toUpperCase());
  return lista;
}

export function registrarOrganizacion(
  datos: Omit<Organizacion, 'id' | 'estado'>
): Organizacion {
  const lista = leerColeccion<Organizacion[]>('organizaciones', ORGANIZACIONES_INICIALES);
  const nueva: Organizacion = {
    ...datos,
    id: `org-${Date.now()}`,
    estado: 'pendiente'
  };
  lista.unshift(nueva);
  guardarColeccion('organizaciones', lista);
  return nueva;
}

export function cambiarEstadoOrganizacion(
  id: string,
  estado: 'aprobada' | 'rechazada',
  usuario: Usuario
): void {
  const lista = leerColeccion<Organizacion[]>('organizaciones', ORGANIZACIONES_INICIALES);
  const org = lista.find((o) => o.id === id);
  if (org) {
    org.estado = estado;
    guardarColeccion('organizaciones', lista);
    registrarAuditoria(usuario.uid, usuario.nombre, `ORG_${estado.toUpperCase()}`, 'organizaciones', id, org.nombre);
  }
}

export function crearOrganizacionPorAdmin(
  datos: Omit<Organizacion, 'id'>,
  admin: Usuario
): Organizacion {
  const lista = leerColeccion<Organizacion[]>('organizaciones', ORGANIZACIONES_INICIALES);
  const nueva: Organizacion = {
    ...datos,
    id: `org-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`
  };
  lista.unshift(nueva);
  guardarColeccion('organizaciones', lista);
  registrarAuditoria(admin.uid, admin.nombre, 'ORG_CREADA_ADMIN', 'organizaciones', nueva.id, nueva.nombre);
  return nueva;
}

export function eliminarOrganizacionPorId(id: string, admin: Usuario): boolean {
  let lista = leerColeccion<Organizacion[]>('organizaciones', ORGANIZACIONES_INICIALES);
  const org = lista.find((o) => o.id === id);
  if (!org) return false;
  lista = lista.filter((o) => o.id !== id);
  guardarColeccion('organizaciones', lista);
  registrarAuditoria(admin.uid, admin.nombre, 'ORG_ELIMINADA', 'organizaciones', id, org.nombre);
  return true;
}

export function guardarSuscriptor(datos: {
  nombre: string;
  apellido: string;
  correo: string;
  paisIso?: string;
  consentimiento: boolean;
}): { ok: boolean; mensaje: string } {
  if (!datos.correo || !datos.correo.includes('@') || !datos.consentimiento) {
    return {
      ok: false,
      mensaje: 'No pudimos suscribirte. Revisa tu email e inténtalo de nuevo.'
    };
  }
  const lista = leerColeccion<Suscriptor[]>('suscriptores', []);
  const existe = lista.find((s) => s.correo.toLowerCase() === datos.correo.toLowerCase());
  if (!existe) {
    lista.push({
      id: `sub-${Date.now()}`,
      nombre: datos.nombre,
      apellido: datos.apellido,
      correo: datos.correo.toLowerCase(),
      paisIso: datos.paisIso,
      consentimiento: true,
      confirmado: true,
      creadoEn: new Date().toISOString()
    });
    guardarColeccion('suscriptores', lista);
  }
  return {
    ok: true,
    mensaje: '¡Listo! Revisa tu correo para confirmar tu suscripción.'
  };
}

export function eliminarSuscripcionYDatosPorCorreo(correo: string): {
  ok: boolean;
  eliminados: string[];
} {
  const emailClean = correo.trim().toLowerCase();
  const eliminados: string[] = [];

  const subs = leerColeccion<Suscriptor[]>('suscriptores', []);
  const subsRestantes = subs.filter((s) => s.correo.toLowerCase() !== emailClean);
  if (subsRestantes.length < subs.length) {
    guardarColeccion('suscriptores', subsRestantes);
    eliminados.push('Boletín de novedades (suscriptores)');
  }

  const contactos = leerColeccion<ContactoMensaje[]>('contactos', []);
  const contRestantes = contactos.filter((c) => c.correo.toLowerCase() !== emailClean);
  if (contRestantes.length < contactos.length) {
    guardarColeccion('contactos', contRestantes);
    eliminados.push('Mensajes de contacto');
  }

  const usuarios = leerColeccion<Usuario[]>('usuarios', USUARIOS_DEMO);
  const usr = usuarios.find((u) => u.correo.toLowerCase() === emailClean);
  if (usr && usr.rol !== 'superadmin') {
    const usrsRestantes = usuarios.filter((u) => u.correo.toLowerCase() !== emailClean);
    guardarColeccion('usuarios', usrsRestantes);
    eliminados.push('Cuenta de usuario registrada');
  }

  return {
    ok: true,
    eliminados
  };
}

export function enviarContacto(datos: {
  nombre: string;
  correo: string;
  motivo: 'consultoria' | 'reporte' | 'empresa' | 'error_ficha' | 'otro';
  mensaje: string;
  paisIso?: string;
}): ContactoMensaje {
  const lista = leerColeccion<ContactoMensaje[]>('contactos', []);
  const nuevo: ContactoMensaje = {
    ...datos,
    id: `cnt-${Date.now()}`,
    estado: 'nuevo',
    creadoEn: new Date().toISOString()
  };
  lista.unshift(nuevo);
  guardarColeccion('contactos', lista);
  return nuevo;
}

export function obtenerContactos(): ContactoMensaje[] {
  return leerColeccion<ContactoMensaje[]>('contactos', []);
}

export function enviarHistoriaUsuario(
  datos: { titulo: string; texto: string; paisIso: string; fotoUrl?: string },
  usuario: Usuario
): HistoriaUsuario {
  const lista = leerColeccion<HistoriaUsuario[]>('historias_usuarios', []);
  const nueva: HistoriaUsuario = {
    id: `his-${Date.now()}`,
    uid: usuario.uid,
    autorNombre: `${usuario.nombre} ${usuario.apellido}`,
    titulo: datos.titulo,
    texto: datos.texto,
    paisIso: datos.paisIso,
    fotoUrl: datos.fotoUrl,
    estado: 'pendiente',
    creadoEn: new Date().toISOString()
  };
  lista.unshift(nueva);
  guardarColeccion('historias_usuarios', lista);
  return nueva;
}

export function obtenerHistoriasUsuario(uid?: string): HistoriaUsuario[] {
  const lista = leerColeccion<HistoriaUsuario[]>('historias_usuarios', []);
  if (uid) return lista.filter((h) => h.uid === uid);
  return lista;
}

export function solicitarRolColaborador(
  datos: { paisIso: string; institucion: string; motivo: string; enlaceRespaldo: string },
  usuario: Usuario
): SolicitudRol {
  const lista = leerColeccion<SolicitudRol[]>('solicitudes_rol', []);
  const nueva: SolicitudRol = {
    id: `sol-${Date.now()}`,
    uid: usuario.uid,
    usuarioNombre: `${usuario.nombre} ${usuario.apellido}`,
    usuarioCorreo: usuario.correo,
    paisIso: datos.paisIso.toUpperCase(),
    institucion: datos.institucion,
    motivo: datos.motivo,
    enlaceRespaldo: datos.enlaceRespaldo,
    estado: 'pendiente',
    fecha: new Date().toISOString()
  };
  lista.unshift(nueva);
  guardarColeccion('solicitudes_rol', lista);
  return nueva;
}

export function obtenerSolicitudesRol(): SolicitudRol[] {
  return leerColeccion<SolicitudRol[]>('solicitudes_rol', []);
}

export function resolverSolicitudRol(
  id: string,
  estado: 'aprobada' | 'rechazada',
  admin: Usuario
): void {
  const solicitudes = obtenerSolicitudesRol();
  const sol = solicitudes.find((s) => s.id === id);
  if (!sol) return;
  sol.estado = estado;
  sol.revisadoPor = `${admin.nombre} ${admin.apellido}`;
  guardarColeccion('solicitudes_rol', solicitudes);

  if (estado === 'aprobada') {
    const usuarios = obtenerUsuarios();
    const usr = usuarios.find((u) => u.uid === sol.uid);
    if (usr) {
      usr.rol = 'colaborador_pais';
      usr.institucion = sol.institucion || usr.institucion;
      if (!usr.paisesAsignados.includes(sol.paisIso)) {
        usr.paisesAsignados.push(sol.paisIso);
      }
      guardarColeccion('usuarios', usuarios);
    }

    // Registrar o aprobar automáticamente la Organización/Alianza en la colección
    if (sol.institucion && sol.institucion.trim()) {
      const nombreOrg = sol.institucion.trim();
      const orgs = leerColeccion<Organizacion[]>('organizaciones', ORGANIZACIONES_INICIALES);
      const existeOrg = orgs.find(
        (o) => o.nombre.toLowerCase() === nombreOrg.toLowerCase() && o.paisIso.toLowerCase() === sol.paisIso.toLowerCase()
      );
      if (!existeOrg) {
        const nuevaOrg: Organizacion = {
          id: `org-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          nombre: nombreOrg,
          tipo: 'institucion',
          paisIso: sol.paisIso,
          logoUrl: '',
          descripcion: `Organización e institución aliada representada por ${sol.usuarioNombre}. ${sol.motivo ? 'Enfoque: ' + sol.motivo : ''}`.trim(),
          web: sol.enlaceRespaldo && sol.enlaceRespaldo.startsWith('http') ? sol.enlaceRespaldo : '',
          contacto: sol.usuarioCorreo,
          estado: 'aprobada',
          solicitadoPor: sol.uid
        };
        orgs.unshift(nuevaOrg);
        guardarColeccion('organizaciones', orgs);
        registrarAuditoria(admin.uid, admin.nombre, 'ORG_AUTO_CREADA', 'organizaciones', nuevaOrg.id, nuevaOrg.nombre);
      } else if (existeOrg.estado !== 'aprobada') {
        existeOrg.estado = 'aprobada';
        guardarColeccion('organizaciones', orgs);
      }
    }
  }
  registrarAuditoria(admin.uid, admin.nombre, `SOLICITUD_ROL_${estado.toUpperCase()}`, 'solicitudes_rol', id, `${sol.usuarioCorreo} -> ${sol.paisIso}`);
}

export function obtenerUsuarios(): Usuario[] {
  return leerColeccion<Usuario[]>('usuarios', USUARIOS_DEMO);
}

export function guardarUsuarios(usuarios: Usuario[]): void {
  guardarColeccion('usuarios', usuarios);
}

export function cambiarRolUsuario(uid: string, nuevoRol: RolUsuario, paisesAsignados?: string[]): boolean {
  const usuarios = obtenerUsuarios();
  const usr = usuarios.find((u) => u.uid === uid);
  if (!usr) return false;
  usr.rol = nuevoRol;
  if (paisesAsignados) {
    usr.paisesAsignados = paisesAsignados;
  }
  guardarUsuarios(usuarios);
  return true;
}

export function cambiarEstadoUsuario(uid: string, nuevoEstado: 'activo' | 'suspendido'): boolean {
  const usuarios = obtenerUsuarios();
  const usr = usuarios.find((u) => u.uid === uid);
  if (!usr) return false;
  usr.estado = nuevoEstado;
  guardarUsuarios(usuarios);
  return true;
}

export function eliminarUsuarioPorUid(uid: string): boolean {
  let usuarios = obtenerUsuarios();
  const existe = usuarios.some((u) => u.uid === uid);
  if (!existe) return false;
  usuarios = usuarios.filter((u) => u.uid !== uid);
  guardarUsuarios(usuarios);
  return true;
}

export function eliminarPublicacionPorId(tipo: 'proyecto' | 'politica' | 'noticia', id: string): boolean {
  if (tipo === 'proyecto') {
    let proyectos = obtenerProyectos({ soloPublicados: false });
    proyectos = proyectos.filter((p) => p.id !== id && p.codigo !== id);
    guardarColeccion('proyectos', proyectos);
    invalidarCacheMapa();
    return true;
  } else if (tipo === 'politica') {
    let politicas = obtenerPoliticas({ soloPublicados: false });
    politicas = politicas.filter((p) => p.id !== id && p.codigo !== id);
    guardarColeccion('politicas', politicas);
    invalidarCacheMapa();
    return true;
  } else {
    let noticias = obtenerNoticias();
    noticias = noticias.filter((n) => n.id !== id && n.slug !== id && n.codigo !== id);
    guardarColeccion('noticias', noticias);
    return true;
  }
}

export function obtenerAvisosHero(): AvisoRecienteHero[] {
  return leerColeccion<AvisoRecienteHero[]>('avisos_hero', AVISOS_HERO_INICIALES);
}

const COMENTARIOS_SEMILLA_POR_DEFECTO: Omit<ComentarioNoticia, 'id' | 'noticiaSlug'>[] = [
  {
    autorNombre: 'Ing. Carlos Aramayo',
    autorInstitucion: 'Red Agua Bolivia · Cochabamba',
    paisIso: 'BO',
    texto: 'Excelente documentación técnica. En las escuelas del Valle Alto comprobamos que el mantenimiento preventivo del primer filtro pluvial antes de noviembre duplica la vida útil del reservorio.',
    creadoEn: '2026-03-14T14:20:00Z'
  },
  {
    autorNombre: 'Dra. Mariana Paredes',
    autorInstitucion: 'Observatorio Andino de Cuencas',
    paisIso: 'PE',
    texto: 'Esta articulación entre normativa nacional e infraestructura comunitaria es exactamente lo que permite escalar los pilotos locales a política pública sostenible.',
    creadoEn: '2026-03-13T09:45:00Z'
  },
  {
    autorNombre: 'Sebastián Valdivia',
    autorInstitucion: 'Consorcio Hídrico del Norte',
    paisIso: 'CL',
    texto: 'Muy valioso contar con las fuentes oficiales y los datos de beneficiarios para poder presentar este caso ante nuestro concejo municipal.',
    creadoEn: '2026-03-11T17:10:00Z'
  }
];

export function obtenerComentariosNoticia(noticiaSlug: string): ComentarioNoticia[] {
  const todos = leerColeccion<ComentarioNoticia[]>('comentarios_noticias', []);
  const propios = todos.filter((c) => c.noticiaSlug === noticiaSlug);
  if (propios.length > 0) return propios;

  return COMENTARIOS_SEMILLA_POR_DEFECTO.map((c, idx) => ({
    ...c,
    id: `com-seed-${noticiaSlug}-${idx}`,
    noticiaSlug
  }));
}

export function agregarComentarioNoticia(datos: {
  noticiaSlug: string;
  autorNombre: string;
  autorInstitucion?: string;
  paisIso: string;
  texto: string;
}): ComentarioNoticia {
  const todos = leerColeccion<ComentarioNoticia[]>('comentarios_noticias', []);
  const yaTiene = todos.some((c) => c.noticiaSlug === datos.noticiaSlug);
  if (!yaTiene) {
    COMENTARIOS_SEMILLA_POR_DEFECTO.forEach((c, idx) => {
      todos.push({
        ...c,
        id: `com-seed-${datos.noticiaSlug}-${idx}`,
        noticiaSlug: datos.noticiaSlug
      });
    });
  }

  const nuevo: ComentarioNoticia = {
    id: `com-${Date.now()}`,
    noticiaSlug: datos.noticiaSlug,
    autorNombre: datos.autorNombre.trim() || 'Ciudadano Agua Segura',
    autorInstitucion: datos.autorInstitucion?.trim() || 'Comunidad Agua Segura',
    paisIso: (datos.paisIso || 'BO').toUpperCase(),
    texto: datos.texto.trim(),
    creadoEn: new Date().toISOString()
  };

  todos.unshift(nuevo);
  guardarColeccion('comentarios_noticias', todos);
  return nuevo;
}

export function toggleNoticiaGuardada(noticiaSlug: string): boolean {
  const guardadas = leerColeccion<string[]>('noticias_guardadas', []);
  const idx = guardadas.indexOf(noticiaSlug);
  if (idx >= 0) {
    guardadas.splice(idx, 1);
    guardarColeccion('noticias_guardadas', guardadas);
    return false;
  }
  guardadas.push(noticiaSlug);
  guardarColeccion('noticias_guardadas', guardadas);
  return true;
}

export function esNoticiaGuardada(noticiaSlug: string): boolean {
  const guardadas = leerColeccion<string[]>('noticias_guardadas', []);
  return guardadas.includes(noticiaSlug);
}

export function limpiarBaseDeDatosA0(admin: Usuario): boolean {
  guardarColeccion('proyectos', []);
  guardarColeccion('politicas', []);
  guardarColeccion('noticias', []);
  guardarColeccion('biblioteca', []);
  guardarColeccion('solicitudes_rol', []);
  guardarColeccion('comentarios_noticias', []);
  localStorage.setItem(`${STORAGE_PREFIX}db_limpia_cero`, 'true');
  invalidarCacheMapa();
  registrarAuditoria(
    admin.uid,
    `${admin.nombre} ${admin.apellido}`,
    'LIMPIEZA_TOTAL_BD_CERO',
    'sistema',
    'all',
    'Se vaciaron todas las publicaciones demo para inicio limpio de la plataforma'
  );
  return true;
}

export function restaurarDatosDemo(admin: Usuario): boolean {
  localStorage.removeItem(`${STORAGE_PREFIX}db_limpia_cero`);
  guardarColeccion('proyectos', PROYECTOS_INICIALES);
  guardarColeccion('politicas', POLITICAS_INICIALES);
  guardarColeccion('noticias', NOTICIAS_INICIALES);
  guardarColeccion('biblioteca', BIBLIOTECA_INICIAL);
  invalidarCacheMapa();
  registrarAuditoria(
    admin.uid,
    `${admin.nombre} ${admin.apellido}`,
    'RESTAURAR_DATOS_DEMO',
    'sistema',
    'all',
    'Se restauraron los datos iniciales de demostración'
  );
  return true;
}


