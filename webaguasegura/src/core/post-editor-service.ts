/**
 * ============================================================================
 * ARCHIVO: src/core/post-editor-service.ts
 * PROPOSITO: Servicio híbrido Online (Django API / IP 144.91.118.73) + Offline
 *            (localStorage db.ts + IndexedDB sin límite de 5MB para PDFs pesados
 *            y snapshots completos de edición).
 * ============================================================================
 */

import { apiPost, resolveMediaUrl } from './api';
import {
  crearProyectoConNoticia,
  crearPoliticaConNoticia,
  crearDocumentoBiblioteca,
  obtenerPaises,
  obtenerIdeas,
  obtenerProyectos,
  obtenerPoliticas,
  obtenerNoticias
} from './db';
import { obtenerUsuarioActual } from './auth';
import { obtenerInfoPais } from './geo-ip';
import { prepararMetadatosAudio } from './audio-noticia';
import {
  guardarPdfEnIdb,
  guardarSnapshotEditorIdb,
  obtenerSnapshotEditorIdb
} from './idb-storage';

export const OPCIONES_PROYECTO_BD = [
  { id: 'cosecha_lluvia', label: '🌧️ Cosecha de agua de lluvia', cat: 'lluvia' },
  { id: 'pozos', label: '🕳️ Pozos', cat: 'filtracion' },
  { id: 'pozos_subterraneos', label: '💧 Pozos de agua subterránea', cat: 'filtracion' },
  { id: 'represas', label: '🏗️ Represas', cat: 'cuencas' },
  { id: 'embalses', label: '🏞️ Embalses', cat: 'cuencas' },
  { id: 'planta_tratamiento', label: '🧪 Planta de tratamiento', cat: 'saneamiento' },
  { id: 'planta_potabilizadora', label: '🚰 Planta potabilizadora PTAR', cat: 'reuso' },
  { id: 'microrriego', label: '🌱 Microrriego', cat: 'riego' },
  { id: 'sistemas_riego', label: '🌾 Sistemas de riego', cat: 'riego' },
  { id: 'proteccion_cuencas', label: '⛰️ Protección de cuencas y vertientes', cat: 'cuencas' },
  { id: 'desalinizador', label: '🌊 Desalinizador', cat: 'filtracion' },
  { id: 'plantas_desalinizadoras', label: '🏭 Plantas desalinizadoras', cat: 'filtracion' }
] as const;

export const OPCIONES_POLITICA_BD = [
  { id: 'leyes_decretos', label: '⚖️ Leyes y decretos', cat: 'cuencas' },
  { id: 'programas', label: '📋 Programas hídricos', cat: 'lluvia' },
  { id: 'planes_estatales', label: '🏛️ Planes estatales', cat: 'saneamiento' },
  { id: 'participacion_ciudadana', label: '🤝 Procesos de participación ciudadana', cat: 'cuencas' },
  { id: 'juicios_litigios', label: '🔨 Juicios y litigios ambientales', cat: 'cuencas' },
  { id: 'ordenanzas_municipales', label: '🏙️ Ordenanzas municipales', cat: 'reuso' },
  { id: 'convenios_nacionales', label: '🇧🇴 Convenios nacionales', cat: 'riego' },
  { id: 'convenios_internacionales', label: '🌎 Convenios internacionales', cat: 'cuencas' }
] as const;

export interface BloqueImagenSeccion {
  id: string;
  posicion: 'inicio' | 'medio' | 'siguiente' | 'final';
  etiquetaPosicion: string;
  dataUrl: string;
  pie: string;
}

export interface HitoDocumentoInput {
  periodo: string;
  titulo_etapa: string;
  contexto: string;
}

export interface UbicacionPuntoInput {
  nombreLugar: string;
  latitud: number;
  longitud: number;
}

export interface PayloadPostEditor {
  modo: 'noticia' | 'alerta' | 'proyecto' | 'politica';
  severidadAlerta: 'alta' | 'critica';
  titulo: string;
  slug: string;
  codigo: string;
  bajadaResumen: string;
  resumenTarjeta90: string;
  cuerpoHtml: string;
  paisIso: string;
  paisNombre: string;
  nombreLugar: string;
  latitud: number;
  longitud: number;
  ubicacionesLista?: UbicacionPuntoInput[];
  escogerTipo: string;
  ideaId: string;
  ideaNuevaNombre?: string;
  iniciativaRelacionadaRef?: string;
  entidadResponsable: string;
  estadoEjecucion: 'planificado' | 'en_ejecucion' | 'finalizado';
  nombreFuente: string;
  urlFuente: string;
  fuentesLista: { titulo: string; url: string }[];
  videoUrl?: string;
  destacada: boolean;
  bloquesImagenes: BloqueImagenSeccion[];
  pdfBase64?: string;
  pdfNombre?: string;
  pdfTipo?: string;
  pdfPeriodoAnos?: string;
  hitosPdf: HitoDocumentoInput[];
  subirABiblioteca?: boolean;
  editTargetKey?: string;
}

export interface ResultadoPublicacionPost {
  ok: boolean;
  modoOnline: boolean;
  slugNoticia: string;
  slugLibro?: string;
  codigoGenerado: string;
  audioUrl: string | null;
  audioDuracion: string;
  mensaje: string;
}

function asegurarPaisEnLocalStorage(iso2: string, nombre: string, lat: number, lng: number): void {
  try {
    const lista = obtenerPaises();
    if (!lista.some((p) => p.iso2.toUpperCase() === iso2.toUpperCase())) {
      const info = obtenerInfoPais(iso2, nombre);
      lista.push({
        iso2: info.iso2,
        iso3: `${info.iso2}X`,
        nombre: info.nombre,
        region: 'Latinoamérica / Global',
        capital: info.nombre,
        centro: { lat, lng },
        zoom: 6,
        bandera: info.bandera,
        cobertura: 'cubierto',
        totales: { proyectos: 1, politicas: 0 }
      });
      localStorage.setItem('aguasegura_db_v1_paises', JSON.stringify(lista));
    }
  } catch {
    // Ignorar error de almacenamiento
  }
}

export function asegurarIdeaEnLocalStorage(ideaId: string, ideaNombre?: string): string {
  const idLimpio = (ideaId || 'cosecha_lluvia').trim();
  const nombreLimpio = (ideaNombre || '').trim();
  if (!nombreLimpio) return idLimpio;
  try {
    const ideas = obtenerIdeas();
    const existente = ideas.find(
      (i) => i.id.toLowerCase() === idLimpio.toLowerCase() || i.nombre.toLowerCase() === nombreLimpio.toLowerCase()
    );
    if (existente) return existente.id;
    ideas.push({
      id: idLimpio,
      slug: idLimpio,
      nombre: nombreLimpio,
      descripcion: `Iniciativas, leyes y proyectos verificados sobre ${nombreLimpio}.`,
      categoria: 'cuencas',
      icono: '💧',
      espectro: { n0: 1, n1: 2, n2: 3, n3: 2, n4: 1, total: 9 },
      activa: true
    });
    localStorage.setItem('aguasegura_db_v1_ideas', JSON.stringify(ideas));
  } catch {
    // Ignorar error
  }
  return idLimpio;
}

export async function cargarPublicacionParaEditar(refKey: string): Promise<Partial<PayloadPostEditor> | null> {
  if (!refKey) return null;
  const key = refKey.trim().toLowerCase();

  // 1. Primero buscamos el snapshot exacto en IndexedDB (conserva PDF de 6MB+, hitos, todas las fotos, ubicaciones, video e idea nueva)
  const snapIdb = await obtenerSnapshotEditorIdb<PayloadPostEditor>(key);
  if (snapIdb && snapIdb.titulo) {
    return { ...snapIdb, editTargetKey: refKey };
  }

  // 2. Fallback: reconstruir desde las colecciones de localStorage
  const proyectos = obtenerProyectos({ soloPublicados: false });
  const politicas = obtenerPoliticas({ soloPublicados: false });
  const noticias = obtenerNoticias();

  const pry = proyectos.find(
    (p) => p.slug.toLowerCase() === key || p.codigo.toLowerCase() === key || p.id.toLowerCase() === key
  );
  const pol = politicas.find(
    (p) => p.slug.toLowerCase() === key || p.codigo.toLowerCase() === key || p.id.toLowerCase() === key
  );
  const not =
    noticias.find(
      (n) =>
        n.slug.toLowerCase() === key ||
        n.codigo.toLowerCase() === key ||
        n.id === pry?.noticiaId ||
        n.id === pol?.noticiaId
    ) || undefined;

  if (!pry && !pol && !not) return null;

  // Intentar también buscar snapshot por el código o slug cruzado
  const crossKey = (pry?.codigo || pol?.codigo || not?.slug || '').toLowerCase();
  if (crossKey && crossKey !== key) {
    const snapCross = await obtenerSnapshotEditorIdb<PayloadPostEditor>(crossKey);
    if (snapCross && snapCross.titulo) {
      return { ...snapCross, editTargetKey: refKey };
    }
  }

  const htmlBruto = not?.cuerpo || pry?.descripcion || pol?.descripcion || '';
  const bloquesRecuperados: BloqueImagenSeccion[] = [];
  const portadaUrl = not?.portada || pry?.imagenPortada || pol?.imagenPortada || '';

  if (portadaUrl && !portadaUrl.startsWith('/mock/')) {
    bloquesRecuperados.push({
      id: 'img-inicio-edit',
      posicion: 'inicio',
      etiquetaPosicion: '1. Inicio (Portada)',
      dataUrl: portadaUrl,
      pie: 'Portada principal'
    });
  }

  const posicionesOrden: BloqueImagenSeccion['posicion'][] = ['medio', 'siguiente', 'final'];
  let posIdx = 0;
  const regexFig = /<figure[^>]*>[\s\S]*?<img[^>]+src=["']([^"']+)["'][^>]*>[\s\S]*?<\/figure>/gi;
  let match: RegExpExecArray | null;
  while ((match = regexFig.exec(htmlBruto)) !== null) {
    const src = match[1];
    if (src && src !== portadaUrl && posIdx < posicionesOrden.length) {
      const pos = posicionesOrden[posIdx++];
      bloquesRecuperados.push({
        id: `img-${pos}-edit`,
        posicion: pos,
        etiquetaPosicion:
          pos === 'medio' ? '2. Medio del texto' : pos === 'siguiente' ? '3. Siguientes partes' : '4. Cierre / Final',
        dataUrl: src,
        pie: 'Imagen del artículo'
      });
    }
  }

  const textoLimpio = htmlBruto
    .replace(/<figure[\s\S]*?<\/figure>/gi, '')
    .replace(/<p>Normativa <strong>[\s\S]*?<\/p>/gi, '')
    .replace(/<p>Iniciativa registrada en <strong>[\s\S]*?<\/p>/gi, '')
    .replace(/<\/p>\s*<p[^>]*>/gi, '\n\n')
    .replace(/<\/?p[^>]*>/gi, '')
    .trim();

  const paisIso = (pry?.paisIso || pol?.paisIso || not?.paisIso || 'BO').toUpperCase();
  const infoPais = obtenerInfoPais(paisIso);
  const fuentes = not?.fuentes || pry?.fuentes || pol?.fuentes || [{ titulo: 'Fuente Oficial', url: 'https://aguasegura.org' }];
  const latPrincipal = pry?.ubicacion.lat ?? pol?.ubicacion.lat ?? infoPais.lat;
  const lngPrincipal = pry?.ubicacion.lng ?? pol?.ubicacion.lng ?? infoPais.lng;
  const lugarPrincipal = pry?.ubicacion.lugar || pol?.ubicacion.lugar || infoPais.nombre;

  return {
    modo: pol ? 'politica' : pry ? 'proyecto' : not?.tipo === 'alerta' ? 'alerta' : 'noticia',
    titulo: pry?.titulo || pol?.titulo || not?.titulo || '',
    slug: not?.slug || pry?.slug || pol?.slug || '',
    codigo: pry?.codigo || pol?.codigo || not?.codigo || '',
    bajadaResumen: not?.bajada || pry?.resumen || pol?.resumen || '',
    resumenTarjeta90: (pry?.resumen || pol?.resumen || not?.bajada || '').slice(0, 90),
    cuerpoHtml: textoLimpio,
    paisIso,
    paisNombre: infoPais.nombre,
    nombreLugar: lugarPrincipal,
    latitud: latPrincipal,
    longitud: lngPrincipal,
    ubicacionesLista: [{ nombreLugar: lugarPrincipal, latitud: latPrincipal, longitud: lngPrincipal }],
    ideaId: pry?.ideaId || pol?.ideaId || not?.ideaId || 'cosecha_lluvia',
    entidadResponsable: pry?.entidadResponsable || pol?.organismo || 'Alianza Agua Segura',
    estadoEjecucion: pry?.estadoProyecto || 'en_ejecucion',
    nombreFuente: fuentes[0]?.titulo || 'Fuente Oficial',
    urlFuente: fuentes[0]?.url || 'https://aguasegura.org',
    fuentesLista: fuentes,
    videoUrl: not?.videoUrl,
    bloquesImagenes: bloquesRecuperados,
    editTargetKey: refKey
  };
}

function eliminarRegistroAnteriorSiEdita(refKey?: string, slugActual?: string, codigoActual?: string): void {
  const keys = [refKey, slugActual, codigoActual]
    .filter(Boolean)
    .map((k) => k!.trim().toLowerCase());
  if (keys.length === 0) return;

  try {
    const limpiar = <T extends { id?: string; slug?: string; codigo?: string; noticiaId?: string }>(
      storageKey: string
    ): string[] => {
      const raw = localStorage.getItem('aguasegura_db_v1_' + storageKey);
      if (!raw) return [];
      const lista = JSON.parse(raw) as T[];
      const eliminados = lista.filter(
        (x) =>
          (x.slug && keys.includes(x.slug.toLowerCase())) ||
          (x.codigo && keys.includes(x.codigo.toLowerCase())) ||
          (x.id && keys.includes(x.id.toLowerCase()))
      );
      if (eliminados.length === 0) return [];
      const filtrada = lista.filter((x) => !eliminados.includes(x));
      localStorage.setItem('aguasegura_db_v1_' + storageKey, JSON.stringify(filtrada));
      return eliminados.map((e) => e.noticiaId || e.id || '').filter(Boolean);
    };

    const notIds = [...limpiar('proyectos'), ...limpiar('politicas')];
    const rawNot = localStorage.getItem('aguasegura_db_v1_noticias');
    if (rawNot) {
      const listaNot = JSON.parse(rawNot) as { id?: string; slug?: string; codigo?: string }[];
      const filtradaNot = listaNot.filter(
        (n) =>
          !(n.slug && keys.includes(n.slug.toLowerCase())) &&
          !(n.codigo && keys.includes(n.codigo.toLowerCase())) &&
          !(n.id && notIds.includes(n.id))
      );
      localStorage.setItem('aguasegura_db_v1_noticias', JSON.stringify(filtradaNot));
    }

    const rawBib = localStorage.getItem('aguasegura_db_v1_biblioteca');
    if (rawBib) {
      const listaBib = JSON.parse(rawBib) as { id?: string; slug?: string; titulo?: string }[];
      const filtradaBib = listaBib.filter(
        (d) => !(d.slug && (keys.includes(d.slug.toLowerCase()) || keys.includes(d.slug.replace(/-doc$/, '').toLowerCase())))
      );
      localStorage.setItem('aguasegura_db_v1_biblioteca', JSON.stringify(filtradaBib));
    }
  } catch {
    // Ignorar error
  }
}

export async function publicarDesdePostEditor(
  payload: PayloadPostEditor
): Promise<ResultadoPublicacionPost> {
  const usuario = obtenerUsuarioActual();
  const metaAudio = prepararMetadatosAudio(
    payload.titulo,
    payload.bajadaResumen,
    payload.cuerpoHtml,
    payload.paisIso
  );

  asegurarPaisEnLocalStorage(payload.paisIso, payload.paisNombre, payload.latitud, payload.longitud);
  const ideaIdFinal = asegurarIdeaEnLocalStorage(payload.ideaId, payload.ideaNuevaNombre);
  payload.ideaId = ideaIdFinal;

  const todasUbicaciones: UbicacionPuntoInput[] =
    payload.ubicacionesLista && payload.ubicacionesLista.length > 0
      ? payload.ubicacionesLista
      : [{ nombreLugar: payload.nombreLugar, latitud: payload.latitud, longitud: payload.longitud }];

  const portadaBloque =
    payload.bloquesImagenes.find((b) => b.posicion === 'inicio') || payload.bloquesImagenes[0];
  const portadaDataUrl = portadaBloque?.dataUrl || undefined;
  const todasLasImagenes = payload.bloquesImagenes.map((b) => b.dataUrl).filter(Boolean);
  const fuentesCompletas =
    payload.fuentesLista && payload.fuentesLista.length > 0
      ? payload.fuentesLista
      : [{ titulo: payload.nombreFuente || 'Fuente Oficial', url: payload.urlFuente || 'https://aguasegura.org' }];
  const enlacesTextoMulti = fuentesCompletas.map((f) => `${f.titulo}: ${f.url}`).join('\n');

  const htmlConGaleria = construirHtmlConImagenesIntercaladas(
    payload.cuerpoHtml,
    payload.bloquesImagenes
  );

  let modoOnline = false;
  let audioUrlRemoto: string | null = null;
  let iniciativaIdCreada: number | string | undefined = payload.iniciativaRelacionadaRef;

  // Intentar sincronizar con el Backend Django
  await apiPost('/paises/', {
    codigo_iso: payload.paisIso,
    nombre: payload.paisNombre,
    latitud: payload.latitud,
    longitud: payload.longitud,
    zoom: 6
  });

  if (payload.ideaNuevaNombre) {
    await apiPost('/ideas/', {
      nombre: payload.ideaNuevaNombre,
      slug: ideaIdFinal,
      descripcion_corta: payload.ideaNuevaNombre.slice(0, 90),
      icono: '💧',
      activa: true
    });
  }

  if (payload.modo === 'proyecto' || payload.modo === 'politica') {
    const capa = payload.modo === 'politica' ? 'POLITICA' : 'PROYECTO';
    const resIni = await apiPost<{ id: number; slug: string }>('/iniciativas/', {
      capa,
      escoger: payload.escogerTipo,
      titulo: payload.titulo,
      slug: payload.slug,
      codigo: payload.codigo,
      pais_codigo: payload.paisIso,
      pais_nombre: payload.paisNombre,
      latitud: payload.latitud,
      longitud: payload.longitud,
      idea_slug: ideaIdFinal,
      idea_nombre: payload.ideaNuevaNombre || ideaIdFinal,
      resumen_tarjeta: (payload.resumenTarjeta90 || payload.bajadaResumen).slice(0, 90),
      datos_completos: htmlConGaleria,
      lugar: payload.nombreLugar,
      entidad_responsable: payload.entidadResponsable,
      enlaces_fuentes: enlacesTextoMulti,
      estado_ejecucion: payload.estadoEjecucion,
      estado_publicacion: 'publicado',
      ubicaciones: todasUbicaciones.map((u) => ({
        nombre_lugar: u.nombreLugar,
        latitud: u.latitud,
        longitud: u.longitud
      }))
    });
    if (resIni.ok && resIni.data) {
      modoOnline = true;
      iniciativaIdCreada = resIni.data.id;
    }
  }

  const resNoticia = await apiPost<{
    id: number;
    slug: string;
    codigo: string;
    audio_principal_url: string | null;
  }>('/noticias/', {
    codigo: payload.codigo,
    tipo_noticia: payload.modo === 'alerta' ? 'alerta' : 'normal',
    severidad_alerta: payload.severidadAlerta,
    nombre_lugar: payload.nombreLugar,
    latitud: payload.latitud,
    longitud: payload.longitud,
    titulo: payload.titulo,
    slug: payload.slug,
    bajada_resumen: payload.bajadaResumen.slice(0, 300),
    resumen_tarjeta: (payload.resumenTarjeta90 || payload.bajadaResumen).slice(0, 90),
    contenido: htmlConGaleria,
    entidad_responsable: payload.entidadResponsable || '',
    puntos: todasUbicaciones.map((u, idx) => ({
      nombre: u.nombreLugar,
      latitud: u.latitud,
      longitud: u.longitud,
      orden: idx
    })),
    fuentes: fuentesCompletas.map((f, idx) => ({
      nombre: f.titulo,
      url: f.url,
      orden: idx
    })),
    pie_foto: portadaBloque?.pie || payload.nombreLugar,
    foto_portada_base64: portadaDataUrl || null,
    imagenes_bloques: payload.bloquesImagenes,
    pais_codigo: payload.paisIso,
    pais_nombre: payload.paisNombre,
    iniciativa_id: iniciativaIdCreada,
    autor_email: usuario?.correo || 'editor@aguasegura.org',
    autor_nombre: usuario ? `${usuario.nombre} ${usuario.apellido}` : 'Equipo Agua Segura',
    autor_uid: usuario?.uid || 'uid-aguasegura',
    nombre_fuente: fuentesCompletas[0].titulo,
    url_fuente: fuentesCompletas[0].url,
    video_url: payload.videoUrl || '',
    destacada: payload.destacada,
    estado: 'publicado'
  });

  if (resNoticia.ok && resNoticia.data) {
    modoOnline = true;
    audioUrlRemoto = resolveMediaUrl(resNoticia.data.audio_principal_url);
  } else {
    const status = resNoticia.status || 0;
    const detalle = resNoticia.error ? ` — ${resNoticia.error}` : '';
    if (status === 401 || status === 403) {
      throw new Error(`No autorizado (${status}). Inicia sesión con una cuenta de administrador para guardar en la base de datos.${detalle}`);
    }
    throw new Error(`El servidor rechazó el guardado (${status || 'sin conexión'}${detalle}). Verifica que el backend esté activo.`);
  }

  if (payload.subirABiblioteca || payload.pdfBase64 || payload.hitosPdf.length > 0) {
    await apiPost('/biblioteca/', {
      codigo: `${payload.codigo}-DOC`,
      titulo: payload.pdfNombre || payload.titulo,
      slug: `${payload.slug}-doc`,
      descripcion: payload.bajadaResumen,
      tipo: payload.pdfTipo || (payload.modo === 'politica' ? 'ley_decreto' : 'proyecto'),
      archivo_base64: payload.pdfBase64 || null,
      periodo_anos: payload.pdfPeriodoAnos || '2026',
      contexto_general: payload.bajadaResumen,
      autor_institucion: payload.entidadResponsable || fuentesCompletas[0].titulo,
      pais_codigo: payload.paisIso,
      pais_nombre: payload.paisNombre,
      noticia_slug: payload.slug,
      iniciativa_slug: payload.slug,
      hitos: payload.hitosPdf
    });
  }

  // Guardar en motor local (db.ts) eliminando registro anterior si se está editando
  eliminarRegistroAnteriorSiEdita(payload.editTargetKey, payload.slug, payload.codigo);

  let slugLocalGenerado = payload.slug;
  let slugLibroGenerado: string | undefined;

  if (usuario) {
    if (payload.modo === 'politica') {
      const { noticia } = crearPoliticaConNoticia(
        {
          titulo: payload.titulo,
          resumen: payload.bajadaResumen,
          descripcion: htmlConGaleria,
          paisIso: payload.paisIso,
          ambito: 'nacional',
          lugar: payload.nombreLugar,
          lat: payload.latitud,
          lng: payload.longitud,
          organismo: payload.entidadResponsable || 'Organismo Hídrico',
          normativa: payload.codigo,
          categoria: 'cuencas',
          ideaId: ideaIdFinal,
          vigencia: 'vigente',
          fuenteTitulo: fuentesCompletas[0].titulo,
          fuenteUrl: fuentesCompletas[0].url,
          slug: payload.slug,
          codigo: payload.codigo,
          portadaUrl: portadaDataUrl,
          fuentesLista: fuentesCompletas,
          videoUrl: payload.videoUrl,
          ubicacionesExtras: todasUbicaciones.slice(1)
        },
        usuario
      );
      slugLocalGenerado = noticia.slug;
    } else {
      const { noticia } = crearProyectoConNoticia(
        {
          titulo: payload.titulo,
          resumen: payload.bajadaResumen,
          descripcion: htmlConGaleria,
          paisIso: payload.paisIso,
          lugar: payload.nombreLugar,
          lat: payload.latitud,
          lng: payload.longitud,
          categoria: 'lluvia',
          ideaId: ideaIdFinal,
          estadoProyecto: payload.estadoEjecucion,
          entidadResponsable: payload.entidadResponsable || 'Alianza Agua Segura',
          beneficiarios: 'Comunidad Regional',
          fuenteTitulo: fuentesCompletas[0].titulo,
          fuenteUrl: fuentesCompletas[0].url,
          slug: payload.slug,
          codigo: payload.codigo,
          portadaUrl: portadaDataUrl,
          galeriaUrls: todasLasImagenes,
          fuentesLista: fuentesCompletas,
          videoUrl: payload.videoUrl,
          ubicacionesExtras: todasUbicaciones.slice(1)
        },
        usuario
      );
      slugLocalGenerado = noticia.slug;
    }

    if (payload.subirABiblioteca || payload.pdfBase64 || payload.hitosPdf.length > 0) {
      const slugDocBase = `${slugLocalGenerado}-doc`;
      // Guardar PDF grande (ej. 6.4 MB - 50 MB+) en IndexedDB para NO desbordar los 5MB de localStorage
      let refArchivoFinal = '/mock/estudio-demo.pdf';
      if (payload.pdfBase64) {
        refArchivoFinal = await guardarPdfEnIdb(
          [
            slugDocBase,
            slugLocalGenerado,
            payload.slug,
            `${payload.slug}-doc`,
            payload.codigo,
            `${payload.codigo}-doc`
          ],
          payload.pdfBase64,
          payload.pdfNombre || `${slugDocBase}.pdf`
        );
      }

      const detallesLibro =
        payload.hitosPdf.length > 0
          ? payload.hitosPdf.map((h) => ({
              etiqueta: `${h.periodo} · ${h.titulo_etapa}`,
              texto: h.contexto
            }))
          : [
              {
                etiqueta: `${payload.pdfPeriodoAnos || '2026'} · ${payload.codigo}`,
                texto: payload.bajadaResumen
              }
            ];

      const docCreado = crearDocumentoBiblioteca(
        {
          titulo: payload.pdfNombre ? payload.pdfNombre.replace(/\.[^.]+$/, '') : payload.titulo,
          tipo: payload.modo === 'politica' ? 'ley' : 'informe',
          paisIso: payload.paisIso,
          anio: 2026,
          fechaExacta: new Date().toISOString().slice(0, 10),
          tema: 'metodos',
          resumen: payload.bajadaResumen,
          archivoUrl: refArchivoFinal,
          fuente: payload.entidadResponsable || fuentesCompletas[0].titulo,
          etiquetas: [payload.paisIso, slugLocalGenerado, payload.codigo],
          relacionados: [
            {
              tipo: payload.modo === 'politica' ? 'politica' : 'proyecto',
              id: payload.codigo,
              titulo: payload.titulo,
              slug: slugLocalGenerado
            }
          ],
          imagenFondo: portadaDataUrl || '/mock/img-cuenca-1.svg',
          detallesRectangulos: detallesLibro,
          cuerpoLibro: htmlConGaleria
        },
        usuario
      );
      slugLibroGenerado = docCreado.slug;
      if (payload.pdfBase64 && slugLibroGenerado !== slugDocBase) {
        await guardarPdfEnIdb(
          slugLibroGenerado,
          payload.pdfBase64,
          payload.pdfNombre || `${slugLibroGenerado}.pdf`
        );
      }
    }
  }

  // Guardar Snapshot completo en IndexedDB bajo slug, código y editTargetKey para edición sin pérdida
  await guardarSnapshotEditorIdb(
    [payload.slug, slugLocalGenerado, payload.codigo, payload.editTargetKey || ''],
    { ...payload, slug: slugLocalGenerado }
  );

  return {
    ok: true,
    modoOnline,
    slugNoticia: resNoticia.data?.slug || slugLocalGenerado,
    slugLibro: slugLibroGenerado,
    codigoGenerado: resNoticia.data?.codigo || payload.codigo,
    audioUrl: audioUrlRemoto,
    audioDuracion: metaAudio.duracionLegible,
    mensaje: payload.editTargetKey
      ? 'Publicación actualizada con éxito (Noticia, Mapa, Idea y Libro PDF sincronizados).'
      : 'Publicado con éxito (Noticia, Mapa, Idea y Libro PDF en Biblioteca listos).'
  };
}

export function construirHtmlConImagenesIntercaladas(
  textoBase: string,
  bloques: BloqueImagenSeccion[]
): string {
  const parrafos = (textoBase || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const renderImg = (b: BloqueImagenSeccion) => `
    <figure class="as-article-figure as-article-figure--${b.posicion}" style="margin:1.25rem 0;">
      <img src="${b.dataUrl}" alt="${b.pie || b.etiquetaPosicion}" style="width:100%;border-radius:12px;max-height:420px;object-fit:cover;" />
      ${b.pie ? `<figcaption style="font-size:0.8rem;color:#64748b;margin-top:0.4rem;">📷 ${b.pie}</figcaption>` : ''}
    </figure>
  `;

  const imgsMedio = bloques.filter((b) => b.posicion === 'medio').map(renderImg).join('');
  const imgsSig = bloques.filter((b) => b.posicion === 'siguiente').map(renderImg).join('');
  const imgsFinal = bloques.filter((b) => b.posicion === 'final').map(renderImg).join('');

  if (parrafos.length === 0) {
    return `${imgsMedio}${imgsSig}${imgsFinal}`;
  }

  const mitad = Math.max(1, Math.floor(parrafos.length / 2));
  const salida: string[] = [];

  parrafos.forEach((p, idx) => {
    const htmlP = p.startsWith('<') ? p : `<p>${p}</p>`;
    salida.push(htmlP);
    if (idx === 0 && imgsMedio) salida.push(imgsMedio);
    if (idx === mitad && imgsSig) salida.push(imgsSig);
  });

  if (parrafos.length === 1 && imgsSig) salida.push(imgsSig);
  if (imgsFinal) salida.push(imgsFinal);

  return salida.join('\n');
}


/**
 * D4: Migración asistida de noticias guardadas en localStorage hacia Django.
 * Solo borra la clave local si todas las peticiones POST devuelven ok (201).
 */
export async function migrarNoticiasLocalesAlServidor(): Promise<{
  total: number;
  migradas: number;
  errores: string[];
}> {
  const raw = localStorage.getItem('aguasegura_db_v1_noticias');
  if (!raw) return { total: 0, migradas: 0, errores: [] };

  let lista: any[] = [];
  try {
    lista = JSON.parse(raw);
  } catch {
    return { total: 0, migradas: 0, errores: ['Formato inválido en localStorage'] };
  }
  if (!Array.isArray(lista) || lista.length === 0) {
    return { total: 0, migradas: 0, errores: [] };
  }

  let migradas = 0;
  const errores: string[] = [];

  for (const item of lista) {
    const res = await apiPost('/noticias/', {
      titulo: item.titulo || 'Noticia migrada',
      slug: item.slug,
      bajada_resumen: (item.bajada || item.titulo || '').slice(0, 300),
      resumen_tarjeta: (item.bajada || item.titulo || '').slice(0, 90),
      contenido: item.cuerpo || item.bajada || '',
      pais_codigo: item.paisIso || 'BO',
      estado: item.estadoPublicacion === 'publicado' ? 'publicado' : 'borrador',
    });
    if (res.ok) {
      migradas++;
    } else {
      errores.push(`${item.titulo || item.slug}: HTTP ${res.status}`);
    }
  }

  if (migradas === lista.length && errores.length === 0) {
    localStorage.removeItem('aguasegura_db_v1_noticias');
  }

  return { total: lista.length, migradas, errores };
}
