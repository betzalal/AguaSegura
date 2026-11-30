<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue';
import { useRoute } from 'vue-router';
import '../pages/post-editor.css';
import { obtenerUsuarioActual, iniciarSesionDemoPorRol } from '../core/auth';
import { puedeEditarContenido } from '../core/roles';
import { obtenerIdeas, obtenerProyectos, obtenerPoliticas } from '../core/db';
import {
  detectarPaisPorIp,
  generarCodigoAutomatico,
  generarSlugCorto,
  obtenerInfoPais,
  type PaisGeoInfo
} from '../core/geo-ip';
import { prepararMetadatosAudio, alternarNarracionEnVivo } from '../core/audio-noticia';
import {
  cargarPublicacionParaEditar,
  publicarDesdePostEditor,
  type BloqueImagenSeccion,
  type HitoDocumentoInput,
  type UbicacionPuntoInput,
  type PayloadPostEditor,
  type ResultadoPublicacionPost
} from '../core/post-editor-service';

// Componentes modulares
import PostEditorHeader from '../components/post-editor/PostEditorHeader.vue';
import PostEditorImageSlots from '../components/post-editor/PostEditorImageSlots.vue';
import PostEditorPdfLibrary from '../components/post-editor/PostEditorPdfLibrary.vue';
import PostEditorGeoSources from '../components/post-editor/PostEditorGeoSources.vue';
import PostEditorPreviewModal from '../components/post-editor/PostEditorPreviewModal.vue';
import PostEditorMinimapModal from '../components/post-editor/PostEditorMinimapModal.vue';

interface IniciativaOpcion {
  ref: string;
  slug: string;
  label: string;
}

interface FuenteItem {
  titulo: string;
  url: string;
}

interface IdeaItem {
  id: string;
  nombre: string;
  icono: string;
}

const route = useRoute();

// 1. Sesión y Autor
if (!obtenerUsuarioActual()) {
  iniciarSesionDemoPorRol('colaborador_pais');
}
const usuario = obtenerUsuarioActual()!;
const autorNombre = `${usuario.nombre || ''} ${usuario.apellido || ''}`.trim() || 'Colaborador';

// 2. Estado Reactivo del Post Editor
const modoActual = ref<PayloadPostEditor['modo']>('proyecto');
const paisActual = ref<PaisGeoInfo>(obtenerInfoPais(usuario.paisIso || 'BO'));
const geoTexto = ref('Detectando país por IP...');
const geoBandera = ref<string | undefined>(undefined);

const titulo = ref('');
const resumenTarjeta90 = ref('');
const bajadaResumen = ref('');
const cuerpoHtml = ref('');
const codigo = ref(generarCodigoAutomatico('proyecto', paisActual.value.iso2));
const slug = ref('');
const slugEditadoManual = ref(false);

const severidadAlerta = ref<'alta' | 'critica'>('critica');
const escogerTipo = ref(modoActual.value === 'politica' ? 'leyes_decretos' : 'cosecha_lluvia');
const ideaId = ref('cosecha_lluvia');
const ideaNuevaNombre = ref('');
const iniciativaRelacionadaRef = ref('');
const entidadResponsable = ref(usuario.institucion || 'Alianza Agua Segura');
const estadoEjecucion = ref<PayloadPostEditor['estadoEjecucion']>('en_ejecucion');
const videoUrl = ref('');

// Ubicación Principal y Extras
const nombreLugar = ref(paisActual.value.nombre);
const latitud = ref(paisActual.value.lat);
const longitud = ref(paisActual.value.lng);
const ubicacionesExtras = ref<UbicacionPuntoInput[]>([]);

// Fuentes
const fuentePrincipalNombre = ref('Redacción Agua Segura');
const fuentePrincipalUrl = ref('https://aguasegura.org');
const fuentesExtras = ref<FuenteItem[]>([]);

// Imágenes por slots
const bloquesImagenes = ref<BloqueImagenSeccion[]>([]);
const slotImagenActivo = ref<BloqueImagenSeccion['posicion']>('inicio');

// PDF e Hitos
const subirABiblioteca = ref(true);
const pdfTipo = ref('proyecto');
const pdfPeriodoAnos = ref('2026 - 2030');
const pdfNombre = ref('');
const pdfBase64 = ref('');
const hitosPdf = ref<HitoDocumentoInput[]>([]);

// Estado de UI
const editTargetKey = ref<string | undefined>(undefined);
const publicando = ref(false);
const audioActivo = ref(false);
const mostrarPreviewModal = ref(false);
const mostrarMinimapaModal = ref(false);
const puntoIndexParaMapa = ref<number | undefined>(undefined);
const feedbackMensaje = ref<{ tipo: 'exito' | 'error' | 'info'; texto: string; resultado?: ResultadoPublicacionPost } | null>(null);

// Referencia al textarea para insertar formato
const cuerpoTextareaRef = ref<HTMLTextAreaElement | null>(null);

// Colecciones de Ideas e Iniciativas
const ideas = ref<IdeaItem[]>(obtenerIdeas());
const iniciativasExistentes = computed<IniciativaOpcion[]>(() => {
  const todosProyectos = obtenerProyectos({ soloPublicados: false }).filter((p) =>
    puedeEditarContenido(usuario, p.creadoPor)
  );
  const todasPoliticas = obtenerPoliticas({ soloPublicados: false }).filter((p) =>
    puedeEditarContenido(usuario, p.creadoPor)
  );
  return [
    ...todosProyectos.map((p) => ({
      ref: p.codigo,
      slug: p.slug,
      label: `[PROYECTO · ${p.paisIso} · ${p.estadoPublicacion.toUpperCase()}] ${p.titulo}`
    })),
    ...todasPoliticas.map((p) => ({
      ref: p.codigo,
      slug: p.slug,
      label: `[POLÍTICA · ${p.paisIso} · ${p.estadoPublicacion.toUpperCase()}] ${p.titulo}`
    }))
  ];
});

// Metadatos de Audio en vivo
const audioMeta = computed(() => {
  return prepararMetadatosAudio(titulo.value, bajadaResumen.value, cuerpoHtml.value, paisActual.value.iso2);
});

// Sincronizaciones automáticas
function onTituloInput() {
  if (!resumenTarjeta90.value) {
    resumenTarjeta90.value = titulo.value.slice(0, 90);
  }
  if (!slugEditadoManual.value) {
    slug.value = generarSlugCorto(titulo.value, paisActual.value.iso2);
  }
}

function cambiarModo(nuevoModo: PayloadPostEditor['modo']) {
  modoActual.value = nuevoModo;
  codigo.value = generarCodigoAutomatico(nuevoModo, paisActual.value.iso2);
  escogerTipo.value = nuevoModo === 'politica' ? 'leyes_decretos' : 'cosecha_lluvia';
}

function actualizarPais(nuevoPais: PaisGeoInfo, reasignarCoordenadas = false) {
  paisActual.value = nuevoPais;
  if (reasignarCoordenadas) {
    latitud.value = nuevoPais.lat;
    longitud.value = nuevoPais.lng;
  }
  if (!nombreLugar.value || nombreLugar.value === 'Ubicación verificada') {
    nombreLugar.value = nuevoPais.nombre;
  }
  codigo.value = generarCodigoAutomatico(modoActual.value, nuevoPais.iso2);
  if (!slugEditadoManual.value) {
    slug.value = generarSlugCorto(titulo.value, nuevoPais.iso2);
  }
}

// Toolbar de formato en textarea
function insertarSnippet(snippet: string) {
  const el = cuerpoTextareaRef.value;
  if (!el) {
    cuerpoHtml.value += snippet;
    return;
  }
  const start = el.selectionStart || el.value.length;
  cuerpoHtml.value = el.value.slice(0, start) + snippet + el.value.slice(start);
  nextTick(() => {
    el.focus();
    el.selectionStart = el.selectionEnd = start + snippet.length;
  });
}

// Cargar publicación existente
async function cargarExistente(refKey: string) {
  if (!refKey) {
    editTargetKey.value = undefined;
    feedbackMensaje.value = null;
    return;
  }
  const cargado = await cargarPublicacionParaEditar(refKey);
  if (!cargado) return;

  editTargetKey.value = refKey;
  modoActual.value = cargado.modo || 'proyecto';
  if (cargado.escogerTipo) escogerTipo.value = cargado.escogerTipo;
  if (cargado.paisIso) {
    paisActual.value = obtenerInfoPais(cargado.paisIso, cargado.paisNombre);
  }
  titulo.value = cargado.titulo || '';
  resumenTarjeta90.value = cargado.resumenTarjeta90 || '';
  bajadaResumen.value = cargado.bajadaResumen || '';
  cuerpoHtml.value = cargado.cuerpoHtml || '';
  slug.value = cargado.slug || '';
  slugEditadoManual.value = true;
  codigo.value = cargado.codigo || generarCodigoAutomatico(modoActual.value, paisActual.value.iso2);
  nombreLugar.value = cargado.nombreLugar || paisActual.value.nombre;
  latitud.value = cargado.latitud ?? paisActual.value.lat;
  longitud.value = cargado.longitud ?? paisActual.value.lng;

  if (cargado.ubicacionesLista && cargado.ubicacionesLista.length > 1) {
    ubicacionesExtras.value = cargado.ubicacionesLista.slice(1);
  } else {
    ubicacionesExtras.value = [];
  }

  // Ideas
  ideas.value = obtenerIdeas();
  if (cargado.ideaNuevaNombre && !ideas.value.some((i) => i.id === cargado.ideaId)) {
    ideaId.value = '__nueva__';
    ideaNuevaNombre.value = cargado.ideaNuevaNombre;
  } else if (cargado.ideaId) {
    ideaId.value = cargado.ideaId;
  }

  if (cargado.entidadResponsable) entidadResponsable.value = cargado.entidadResponsable;
  if (cargado.estadoEjecucion) estadoEjecucion.value = cargado.estadoEjecucion;
  if (cargado.videoUrl) videoUrl.value = cargado.videoUrl;

  if (cargado.fuentesLista && cargado.fuentesLista.length > 0) {
    fuentePrincipalNombre.value = cargado.fuentesLista[0].titulo;
    fuentePrincipalUrl.value = cargado.fuentesLista[0].url;
    fuentesExtras.value = cargado.fuentesLista.slice(1);
  }

  if (cargado.bloquesImagenes && cargado.bloquesImagenes.length > 0) {
    bloquesImagenes.value = cargado.bloquesImagenes;
  }

  if (cargado.hitosPdf && cargado.hitosPdf.length > 0) {
    hitosPdf.value = cargado.hitosPdf;
  }
  if (cargado.pdfPeriodoAnos) pdfPeriodoAnos.value = cargado.pdfPeriodoAnos;
  if (cargado.pdfTipo) pdfTipo.value = cargado.pdfTipo;
  if (cargado.pdfBase64 || cargado.pdfNombre) {
    pdfBase64.value = cargado.pdfBase64 || '';
    pdfNombre.value = cargado.pdfNombre || 'Documento PDF';
  }

  feedbackMensaje.value = {
    tipo: 'info',
    texto: `✏️ Modo Edición activo: Todos tus datos (imágenes, video, idea matriz, ubicaciones y PDF) fueron restaurados para "${cargado.titulo || refKey}".`
  };
}

// Cargar PDF desde el componente hijo
function onCargarPdf(archivo: { nombre: string; base64: string }) {
  pdfNombre.value = archivo.nombre;
  pdfBase64.value = archivo.base64;
  subirABiblioteca.value = true;
}

// Recolectar Payload completo
function recolectarPayload(): PayloadPostEditor {
  const fNom = fuentePrincipalNombre.value.trim() || 'Fuente Oficial';
  const fUrl = fuentePrincipalUrl.value.trim() || 'https://aguasegura.org';
  const todasFuentes = [
    { titulo: fNom, url: fUrl },
    ...fuentesExtras.value
      .map((f) => ({ titulo: f.titulo.trim() || 'Enlace de respaldo', url: f.url.trim() }))
      .filter((f) => f.url && f.url !== 'https://')
  ];

  const lugPrin = nombreLugar.value.trim() || paisActual.value.nombre;
  const latPrin = Number(latitud.value) || paisActual.value.lat;
  const lngPrin = Number(longitud.value) || paisActual.value.lng;
  const todasUbicaciones: UbicacionPuntoInput[] = [
    { nombreLugar: lugPrin, latitud: latPrin, longitud: lngPrin },
    ...ubicacionesExtras.value.filter((u) => !Number.isNaN(u.latitud) && !Number.isNaN(u.longitud))
  ];

  return {
    modo: modoActual.value,
    severidadAlerta: severidadAlerta.value,
    titulo: titulo.value.trim(),
    slug: slug.value.trim() || generarSlugCorto(titulo.value, paisActual.value.iso2),
    codigo: codigo.value.trim() || generarCodigoAutomatico(modoActual.value, paisActual.value.iso2),
    bajadaResumen: bajadaResumen.value.trim() || resumenTarjeta90.value.trim(),
    resumenTarjeta90: resumenTarjeta90.value.trim().slice(0, 90),
    cuerpoHtml: cuerpoHtml.value.trim(),
    paisIso: paisActual.value.iso2,
    paisNombre: paisActual.value.nombre,
    nombreLugar: lugPrin,
    latitud: latPrin,
    longitud: lngPrin,
    ubicacionesLista: todasUbicaciones,
    escogerTipo: escogerTipo.value,
    ideaId: ideaId.value === '__nueva__' ? generarSlugCorto(ideaNuevaNombre.value, paisActual.value.iso2) : ideaId.value,
    ideaNuevaNombre: ideaId.value === '__nueva__' ? ideaNuevaNombre.value.trim() : undefined,
    iniciativaRelacionadaRef: iniciativaRelacionadaRef.value || undefined,
    entidadResponsable: entidadResponsable.value.trim(),
    estadoEjecucion: estadoEjecucion.value,
    nombreFuente: fNom,
    urlFuente: fUrl,
    fuentesLista: todasFuentes,
    videoUrl: videoUrl.value.trim() || undefined,
    destacada: true,
    bloquesImagenes: bloquesImagenes.value,
    pdfBase64: pdfBase64.value || undefined,
    pdfNombre: pdfNombre.value || undefined,
    pdfTipo: pdfTipo.value,
    pdfPeriodoAnos: pdfPeriodoAnos.value.trim(),
    hitosPdf: hitosPdf.value,
    subirABiblioteca: subirABiblioteca.value,
    editTargetKey: editTargetKey.value
  };
}

// Audio IA Test
function toggleAudioTest() {
  const p = recolectarPayload();
  const meta = prepararMetadatosAudio(p.titulo, p.bajadaResumen, p.cuerpoHtml, p.paisIso);
  alternarNarracionEnVivo(meta, (activo) => {
    audioActivo.value = activo;
  });
}

// Minimapa Modal Popout
function abrirMinimapa(puntoIdx?: number) {
  puntoIndexParaMapa.value = puntoIdx;
  mostrarMinimapaModal.value = true;
}

function onMinimapaConfirmado(data: { lat: number; lng: number; pais: PaisGeoInfo; nombreLugar: string; indexPunto?: number }) {
  mostrarMinimapaModal.value = false;
  if (data.indexPunto !== undefined && ubicacionesExtras.value[data.indexPunto]) {
    ubicacionesExtras.value[data.indexPunto] = {
      nombreLugar: data.nombreLugar,
      latitud: data.lat,
      longitud: data.lng
    };
  } else {
    actualizarPais(data.pais, false);
    latitud.value = data.lat;
    longitud.value = data.lng;
    nombreLugar.value = data.nombreLugar;
    geoTexto.value = `Mapa → ${data.pais.nombre} (${data.pais.iso2})`;
    geoBandera.value = data.pais.bandera;
  }
}

// Publicar / Guardar en BD
async function dispararPublicacion() {
  const datos = recolectarPayload();
  if (!datos.titulo || !datos.nombreLugar || Number.isNaN(datos.latitud) || Number.isNaN(datos.longitud)) {
    feedbackMensaje.value = {
      tipo: 'error',
      texto: '⚠️ Por favor completa el Título y la Ubicación obligatoria (Lat/Lng o Minimapa).'
    };
    return;
  }

  publicando.value = true;
  feedbackMensaje.value = null;

  try {
    const res = await publicarDesdePostEditor(datos);
    editTargetKey.value = res.slugNoticia;
    feedbackMensaje.value = {
      tipo: 'exito',
      texto: res.mensaje,
      resultado: res
    };
  } catch (err: any) {
    feedbackMensaje.value = {
      tipo: 'error',
      texto: `❌ Error al publicar: ${err.message || 'Error desconocido'}`
    };
  } finally {
    publicando.value = false;
  }
}

onMounted(() => {
  // Autodetección de País por IP
  detectarPaisPorIp(usuario.paisIso || 'BO').then((infoIp) => {
    paisActual.value = infoIp;
    latitud.value = infoIp.lat;
    longitud.value = infoIp.lng;
    if (!nombreLugar.value) nombreLugar.value = infoIp.nombre;
    codigo.value = generarCodigoAutomatico(modoActual.value, infoIp.iso2);
    geoTexto.value = `IP detectada: ${infoIp.nombre} (${infoIp.iso2})`;
    geoBandera.value = infoIp.bandera;
    if (!slugEditadoManual.value && titulo.value) {
      slug.value = generarSlugCorto(titulo.value, infoIp.iso2);
    }
  });

  // Si la URL trae parámetro ?edit=...
  const queryEdit = (route.query.edit as string) || new URLSearchParams(window.location.search).get('edit');
  if (queryEdit) {
    setTimeout(() => cargarExistente(queryEdit), 100);
  }
});

onUnmounted(() => {
  window.speechSynthesis?.cancel();
});
</script>

<template>
  <section class="pe-shell">
    <div class="as-container">
      <!-- 1. Header con Autor, Modos, Existentes y Botones de Acción -->
      <PostEditorHeader
        :modo="modoActual"
        :autor-nombre="autorNombre"
        :geo-texto="geoTexto"
        :geo-bandera="geoBandera"
        :iniciativas="iniciativasExistentes"
        :edit-target-key="editTargetKey"
        :publicando="publicando"
        :audio-activo="audioActivo"
        @update:modo="cambiarModo"
        @audio-test="toggleAudioTest"
        @preview="mostrarPreviewModal = true"
        @publicar="dispararPublicacion"
        @cargar-existente="cargarExistente"
      />

      <!-- Banner de Feedback -->
      <div v-if="feedbackMensaje" aria-live="polite">
        <!-- Éxito -->
        <div
          v-if="feedbackMensaje.tipo === 'exito'"
          class="as-alert as-alert--success pe-feedback-alert"
        >
          <div>
            ✅ <strong>{{ feedbackMensaje.texto }}</strong><br />
            Código: <code>{{ feedbackMensaje.resultado?.codigoGenerado }}</code> · Puntos GPS: <strong>{{ ubicacionesExtras.length + 1 }}</strong> · Audio: <strong>{{ feedbackMensaje.resultado?.audioDuracion }}</strong>
          </div>
          <div class="pe-feedback-actions">
            <RouterLink
              :to="`/noticia/${encodeURIComponent(feedbackMensaje.resultado?.slugNoticia || slug)}`"
              class="as-btn as-btn--primary as-btn--sm"
            >
              📰 Ver Noticia →
            </RouterLink>
            <RouterLink
              :to="`/biblioteca?libro=${encodeURIComponent(feedbackMensaje.resultado?.slugLibro || feedbackMensaje.resultado?.slugNoticia || slug)}`"
              class="as-btn as-btn--secondary as-btn--sm"
            >
              📚 Leer Libro PDF en Biblioteca →
            </RouterLink>
            <RouterLink
              to="/mapa"
              class="as-btn as-btn--secondary as-btn--sm"
            >
              🗺️ Ver en el Mapa
            </RouterLink>
          </div>
        </div>

        <!-- Error -->
        <div
          v-else-if="feedbackMensaje.tipo === 'error'"
          class="as-alert"
          style="background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; margin-bottom: 1rem;"
        >
          {{ feedbackMensaje.texto }}
        </div>

        <!-- Info / Modo Edición -->
        <div
          v-else
          class="as-alert"
          style="background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; margin-bottom: 1rem;"
        >
          {{ feedbackMensaje.texto }}
        </div>
      </div>

      <!-- Workspace 2 Columnas -->
      <form class="pe-workspace" @submit.prevent="dispararPublicacion">
        <!-- COLUMNA IZQUIERDA: Lienzo Editorial + Galería Inicio/Medio/Final + PDF -->
        <div>
          <!-- Tarjeta Lienzo Editorial -->
          <div class="pe-card">
            <input
              v-model="titulo"
              type="text"
              class="pe-title-input"
              placeholder="Escribe el título del proyecto, política, noticia o alerta..."
              maxlength="250"
              required
              @input="onTituloInput"
            />

            <!-- Resumen Tarjeta 90 y Bajada Periodística -->
            <div class="as-grid-2" style="gap: 0.75rem; margin-bottom: 0.85rem;">
              <div>
                <label class="as-label" style="display: flex; justify-content: space-between;">
                  <span>Resumen Tarjeta Mapa (estricto máx 90) *</span>
                  <span style="font-size: 0.75rem; color: #0284c7;">
                    {{ resumenTarjeta90.length }} / 90
                  </span>
                </label>
                <input
                  v-model="resumenTarjeta90"
                  type="text"
                  class="as-input"
                  maxlength="90"
                  required
                  placeholder="Síntesis corta para el pin del mapa..."
                />
              </div>
              <div>
                <label class="as-label">Bajada periodística para Noticia (máx 300) *</label>
                <input
                  v-model="bajadaResumen"
                  type="text"
                  class="as-input"
                  maxlength="300"
                  required
                  placeholder="Resumen ejecutivo de 2 líneas para portada..."
                />
              </div>
            </div>

            <!-- Barra de Formato Rápido -->
            <div class="pe-toolbar">
              <button type="button" class="pe-tool-btn" @click="insertarSnippet('<h2>Subtítulo de Sección</h2>\n')">H1</button>
              <button type="button" class="pe-tool-btn" @click="insertarSnippet('<h3>Subtítulo Técnico</h3>\n')">H2</button>
              <button type="button" class="pe-tool-btn" @click="insertarSnippet('<strong>texto destacado</strong>')"><b>B</b></button>
              <button type="button" class="pe-tool-btn" @click="insertarSnippet('<em>énfasis</em>')"><i>I</i></button>
              <button type="button" class="pe-tool-btn" @click="insertarSnippet('<blockquote>«Cita o testimonio clave de la comunidad»</blockquote>\n')">❝ Cita</button>
              <button type="button" class="pe-tool-btn" @click="insertarSnippet('<ul>\n  <li>Dato verificable 1</li>\n  <li>Dato verificable 2</li>\n</ul>\n')">• Lista</button>
            </div>

            <textarea
              ref="cuerpoTextareaRef"
              v-model="cuerpoHtml"
              class="pe-editor-textarea"
              placeholder="Desarrolla aquí la historia completa, impacto hídrico, costos y pasos para que otro país o comunidad pueda replicarlo..."
              required
            />
          </div>

          <!-- Galería de 4 Slots de Imágenes -->
          <PostEditorImageSlots
            v-model="bloquesImagenes"
            v-model:slot-activo="slotImagenActivo"
          />

          <!-- Módulo PDF y Cronología de Biblioteca -->
          <PostEditorPdfLibrary
            v-model:subir-a-biblioteca="subirABiblioteca"
            v-model:pdf-tipo="pdfTipo"
            v-model:pdf-periodo-anos="pdfPeriodoAnos"
            v-model:hitos="hitosPdf"
            :pdf-nombre="pdfNombre"
            @cargar-pdf="onCargarPdf"
          />
        </div>

        <!-- COLUMNA DERECHA: Ajustes de URL/Código, Ubicación Obligatoria y Datos BD -->
        <div>
          <PostEditorGeoSources
            :modo="modoActual"
            :severidad-alerta="severidadAlerta"
            :codigo="codigo"
            :slug="slug"
            :pais-iso="paisActual.iso2"
            :nombre-lugar="nombreLugar"
            :latitud="latitud"
            :longitud="longitud"
            :ubicaciones-extras="ubicacionesExtras"
            :escoger-tipo="escogerTipo"
            :idea-id="ideaId"
            :idea-nueva-nombre="ideaNuevaNombre"
            :ideas="ideas"
            :iniciativas-existentes="iniciativasExistentes"
            :iniciativa-relacionada-ref="iniciativaRelacionadaRef"
            :entidad-responsable="entidadResponsable"
            :estado-ejecucion="estadoEjecucion"
            :fuente-principal-nombre="fuentePrincipalNombre"
            :fuente-principal-url="fuentePrincipalUrl"
            :fuentes-extras="fuentesExtras"
            :video-url="videoUrl"
            :audio-duracion="audioMeta.duracionLegible"
            :audio-palabras="audioMeta.palabras"
            @update:codigo="codigo = $event"
            @update:slug="slug = $event; slugEditadoManual = true"
            @update:pais="actualizarPais($event, true)"
            @update:nombre-lugar="nombreLugar = $event"
            @update:latitud="latitud = $event"
            @update:longitud="longitud = $event"
            @update:ubicaciones-extras="ubicacionesExtras = $event"
            @update:severidad-alerta="severidadAlerta = $event"
            @update:escoger-tipo="escogerTipo = $event"
            @update:idea-id="ideaId = $event"
            @update:idea-nueva-nombre="ideaNuevaNombre = $event"
            @update:iniciativa-relacionada-ref="iniciativaRelacionadaRef = $event"
            @update:entidad-responsable="entidadResponsable = $event"
            @update:estado-ejecucion="estadoEjecucion = $event"
            @update:fuente-principal-nombre="fuentePrincipalNombre = $event"
            @update:fuente-principal-url="fuentePrincipalUrl = $event"
            @update:fuentes-extras="fuentesExtras = $event"
            @update:video-url="videoUrl = $event"
            @abrir-mapa="abrirMinimapa"
          />
        </div>
      </form>
    </div>

    <!-- Modal de Visualización Dual Celular / Web -->
    <PostEditorPreviewModal
      v-if="mostrarPreviewModal"
      :datos="recolectarPayload()"
      @cerrar="mostrarPreviewModal = false"
    />

    <!-- Modal Popout de Minimapa -->
    <PostEditorMinimapModal
      v-if="mostrarMinimapaModal"
      :pais-iso="paisActual.iso2"
      :lat-inicial="puntoIndexParaMapa !== undefined ? ubicacionesExtras[puntoIndexParaMapa]?.latitud || paisActual.lat : latitud"
      :lng-inicial="puntoIndexParaMapa !== undefined ? ubicacionesExtras[puntoIndexParaMapa]?.longitud || paisActual.lng : longitud"
      :index-punto="puntoIndexParaMapa"
      @confirmar="onMinimapaConfirmado"
      @cerrar="mostrarMinimapaModal = false"
    />
  </section>
</template>

<style scoped>
.pe-feedback-alert {
  margin-bottom: 1.25rem;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
}

.pe-feedback-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
</style>
