<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import '../pages/bienvenida.css';
import { renderChipPais } from '../components/chip-pais';
import {
  obtenerPaises,
  obtenerProyectos,
  obtenerPoliticas,
  obtenerIdeas,
  obtenerOrganizaciones
} from '../core/db';
import {
  apiGet,
  MAPA_API_BASE_URL,
  fetchPaisesDjango,
  fetchIniciativas,
  fetchOrganizaciones,
  resolveMediaUrl
} from '../core/api';

const CLAVE_BIENVENIDA_VISTA = 'aguasegura_bienvenida_vista_v1';

interface CasoExitoGobierno {
  id: string;
  icono: string;
  desafioCorto: string;
  etiquetaAlerta: string;
  paisReferenteIso: string;
  paisReferenteNombre: string;
  titularPulitzer: string;
  cronicaCritica: string;
  proyeccionFuturo: string;
  datosDuros: string[];
  ejemplosSudamerica: string;
  slugHistoria: string;
}

const CASOS_GOBIERNOS: CasoExitoGobierno[] = [
  {
    id: 'sequia_agricola',
    icono: '🌾',
    desafioCorto: 'Sequía agrícola y colapso del campo',
    etiquetaAlerta: 'CRÓNICA DE ALERTA · SEQUÍAS DE LOS ÚLTIMOS 10 AÑOS',
    paisReferenteIso: 'AR',
    paisReferenteNombre: 'Sudamérica Agrícola',
    titularPulitzer: 'La tierra que alimentaba al continente empieza a resquebrajarse antes de la siembra',
    cronicaCritica:
      'Durante la última década, la alternancia brutal entre eventos extremos de El Niño y La Niña dejó de ser una anomalía para convertirse en la nueva norma climática. En la campaña 2022–2023, la peor sequía en más de 60 años evaporó cosechas enteras en Argentina y Uruguay, pulverizando exportaciones y dejando a miles de pequeños productores atrapados entre pozos cada vez más profundos y bombas diésel impagables. En el centro de Chile la megasequía superó los 14 años consecutivos, mientras en el Gran Chaco y el Altiplano boliviano los cultivos familiares ya dependen de lluvias que llegan tarde o no llegan.',
    proyeccionFuturo:
      'Si los gobiernos siguen apostando a camiones cisterna de emergencia en lugar de cosecha de lluvia y riego tecnificado, hacia 2035 amplias franjas agrícolas perderán rentabilidad, disparando el precio de los alimentos urbanos y acelerando la migración rural hacia periferias ya sin agua.',
    datosDuros: [
      'Argentina y Uruguay perdieron más de US$ 20.000 millones en producción agropecuaria durante la sequía histórica 2022–2023.',
      'Chile acumula más de 14 años de megasequía en su zona centro-sur, reduciendo caudales agrícolas entre 30% y 70%.',
      'El riego tradicional por inundación desperdicia hasta el 60% del agua antes de llegar a la raíz.'
    ],
    ejemplosSudamerica: 'Pampa Húmeda (AR), Canelones (UY), Petorca (CL), Chaco y Tarija (BO), Semiárido (BR).',
    slugHistoria: 'piloto-riego-presurizado-solar-tarija-bolivia'
  },
  {
    id: 'escuelas_barrios',
    icono: '🏫',
    desafioCorto: 'Ciudades y escuelas al borde del Día Cero',
    etiquetaAlerta: 'CRÓNICA DE ALERTA · ABASTECIMIENTO URBANO Y RURAL',
    paisReferenteIso: 'UY',
    paisReferenteNombre: 'Ciudades en Racionamiento',
    titularPulitzer: 'Cuando abrir el grifo en la capital se vuelve un lujo por horas o sale agua salada',
    cronicaCritica:
      'El colapso ya no ocurre solo en aldeas remotas: en 2023 Montevideo —una capital rodeada de ríos— vio secarse su principal embalse y tuvo que mezclar agua salobre del estuario en la red potable. En 2024 Bogotá decretó racionamientos rotativos para millones de habitantes ante el mínimo histórico de Chingaza. En 2016 La Paz y El Alto sufrieron cortes de días enteros tras agotarse tres represas. Y mientras las clases medias miran los partes de emergencia, más de 700.000 personas en las laderas de Lima y millones en periferias y escuelas rurales de todo el continente pagan hasta cinco veces más por agua turbia en camiones cisterna.',
    proyeccionFuturo:
      'Con ciudades que crecen sin renovar tuberías ni captar lluvia en techos públicos, el racionamiento por turnos y los cierres escolares por falta de higiene sanitaria pasarán de ser noticias excepcionales a parte del calendario anual de las grandes urbes.',
    datosDuros: [
      'Montevideo (2023) y Bogotá (2024) enfrentaron crisis críticas de abastecimiento en sus sistemas metropolitanos.',
      'En barrios periurbanos sin red (ej. Lima o El Alto), una familia pobre paga hasta 5x más por metro cúbico en cisterna que un barrio conectado.',
      'Más de 1 de cada 3 escuelas rurales en América Latina carece de servicio continuo de agua segura y saneamiento.'
    ],
    ejemplosSudamerica: 'Montevideo (UY), Bogotá (CO), La Paz–El Alto (BO), Lima (PE), periferias de São Paulo (BR).',
    slugHistoria: 'piloto-municipal-techos-hidricos-escuelas-medellin'
  },
  {
    id: 'aguas_residuales',
    icono: '♻️',
    desafioCorto: 'Ríos urbanos muertos y desperdicio masivo',
    etiquetaAlerta: 'CRÓNICA DE ALERTA · CLOACAS A CIELO ABIERTO Y FUGAS',
    paisReferenteIso: 'BR',
    paisReferenteNombre: 'Ríos Metropolitanos',
    titularPulitzer: 'Usamos agua potable para lavar autos y regar cemento mientras convertimos nuestros ríos en cloacas',
    cronicaCritica:
      'Basta asomarse a los puentes del Riachuelo en Buenos Aires, el río Tietê al cruzar São Paulo, el río Bogotá, el Choqueyapu en La Paz o el Rímac en Lima para ver la misma herida continental: ciudades enteras que arrojan sus desagües domésticos e industriales casi sin tratamiento a los mismos cauces de los que dependen las poblaciones río abajo. Al mismo tiempo, las redes urbanas sudamericanas pierden entre un 35% y un 45% de agua ya potabilizada por fugas subterráneas, mientras seguimos regando parques, enfriando fábricas y descargando inodoros con agua de calidad bebible.',
    proyeccionFuturo:
      'Seguir bombeando agua limpia de cuencas cada vez más lejanas para ensuciarla en un solo uso y tirarla al río es una sentencia financiera y sanitaria: duplicará los costos de potabilización y multiplicará las enfermedades hídricas en cada cinturón metropolitano.',
    datosDuros: [
      'Cerca del 60%–70% de las aguas residuales urbanas en la región se vierte con tratamiento insuficiente o nulo.',
      'Las empresas municipales pierden entre 35% y 45% del agua potable en fugas de tuberías obsoletas (Agua No Contabilizada).',
      'Ríos icónicos como Matanza-Riachuelo (AR), Bogotá (CO), Tietê (BR) y Choqueyapu (BO) arrastran décadas de carga tóxica urbana.'
    ],
    ejemplosSudamerica: 'Riachuelo (AR), Tietê (BR), Río Bogotá (CO), Choqueyapu (BO), Rímac (PE).',
    slugHistoria: 'ley-21075-regulacion-reuso-aguas-grises-chile'
  },
  {
    id: 'cabeceras_cuenca',
    icono: '⛰️',
    desafioCorto: 'Extinción de glaciares y secado de fuentes',
    etiquetaAlerta: 'CRÓNICA DE ALERTA · PÁRAMOS, GLACIARES Y ACUÍFEROS',
    paisReferenteIso: 'PE',
    paisReferenteNombre: 'Cordillera de los Andes',
    titularPulitzer: 'Los bancos de hielo y esponjas andinas que guardaban nuestra agua están desapareciendo en silencio',
    cronicaCritica:
      'Los Andes tropicales albergan casi todos los glaciares tropicales del planeta y funcionan como la torre de agua natural de Sudamérica. Hoy esa reserva milenaria se derrite ante nuestros ojos: Perú perdió más del 50% de su superficie glaciar en el último medio siglo; Bolivia vio morir al glaciar Chacaltaya y retroceder peligrosamente el sistema Tuni-Condoriri que da de beber a La Paz y El Alto; y los páramos que alimentan a Quito y Bogotá sufren el avance de la frontera agrícola, incendios y minería. A la par, el lago Titicaca y el Poopó (que prácticamente desapareció en 2015) muestran lo que ocurre cuando se combinan calentamiento y desvío sin control.',
    proyeccionFuturo:
      'Cuando los glaciares crucen su punto de no retorno ("pico de agua"), los caudales de estiaje en la época seca caerán drásticamente de forma irreversible. Ninguna represa de cemento podrá fabricar agua si primero destruimos los páramos, bofedales y cabeceras que la captan.',
    datosDuros: [
      'Perú perdió más del 51% de su superficie glaciar en las últimas cinco décadas (INAIGEM).',
      'Bolivia perdió por completo el glaciar Chacaltaya y el lago Poopó sufrió colapso casi total en 2015.',
      'Más del 85% del agua potable de Quito y Bogotá nace en ecosistemas de páramo de alta montaña altamente vulnerables.'
    ],
    ejemplosSudamerica: 'Cordillera Blanca (PE), Chacaltaya y Poopó (BO), Páramo de Chingaza (CO), Antisana (EC).',
    slugHistoria: 'programa-regional-qochas-siembra-agua-cusco'
  }
];

const paises = ref(obtenerPaises());
const proyectosLocal = obtenerProyectos({ soloPublicados: true });
const politicasLocal = obtenerPoliticas({ soloPublicados: true });
const ideasLocal = obtenerIdeas();
const organizacionesLocal = obtenerOrganizaciones({ soloAprobadas: true });

const totalNaciones = ref(paises.value.length);
const totalProyectosPoliticas = ref(proyectosLocal.length + politicasLocal.length);
const totalSolucionesComparadas = ref(ideasLocal.length);
const totalInstituciones = ref(organizacionesLocal.length);

const casoActivoId = ref(CASOS_GOBIERNOS[0].id);
const casoActivo = computed(
  () => CASOS_GOBIERNOS.find((c) => c.id === casoActivoId.value) || CASOS_GOBIERNOS[0]
);

onMounted(async () => {
  document.cookie = 'aguasegura_visitante_conocido=1; path=/; max-age=31536000; SameSite=Lax';
  try {
    localStorage.setItem(CLAVE_BIENVENIDA_VISTA, '1');
    if (!localStorage.getItem('aguasegura_ip_registrada_v1')) {
      fetch('https://api.ipify.org?format=json')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.ip) {
            document.cookie = `aguasegura_ip_visitante=${encodeURIComponent(data.ip)}; path=/; max-age=31536000; SameSite=Lax`;
            localStorage.setItem('aguasegura_ip_registrada_v1', String(data.ip));
          }
        })
        .catch(() => {});
    }
  } catch {
    // Ignorar en modo privado restringido
  }

  // Hidratar los 4 contadores en vivo desde Django BD y la app Mapa
  const [paisesDjango, iniciativasDjango, orgsDjango, mapaCountries, mapaPoints, mapaIdeas] =
    await Promise.all([
      fetchPaisesDjango(),
      fetchIniciativas(),
      fetchOrganizaciones(),
      apiGet<{ items?: unknown[]; data?: unknown[]; countries?: unknown[] }>(`${MAPA_API_BASE_URL}/countries`, 2500),
      apiGet<{ items?: Array<{ capa?: string }>; data?: Array<{ capa?: string }>; total?: number }>(`${MAPA_API_BASE_URL}/points?limit=500`, 2500),
      apiGet<{ items?: unknown[]; data?: unknown[] }>(`${MAPA_API_BASE_URL}/ideas`, 2500)
    ]);

  if (paisesDjango && paisesDjango.length > 0) {
    totalNaciones.value = paisesDjango.length;
    paises.value = paises.value.map((pl) => {
      const m = paisesDjango.find((pa) => pa.codigo_iso.toUpperCase() === pl.iso2.toUpperCase());
      return m ? { ...pl, nombre: m.nombre || pl.nombre, bandera: resolveMediaUrl(m.bandera_url) || pl.bandera } : pl;
    });
  } else if (mapaCountries.ok && mapaCountries.data) {
    const lista = mapaCountries.data.items || mapaCountries.data.data || mapaCountries.data.countries;
    if (Array.isArray(lista) && lista.length > 0) {
      totalNaciones.value = lista.length;
    }
  }

  // Calcular total de proyectos y políticas unificando Django BD y local
  const iniciativasSet = new Set<string>();
  proyectosLocal.forEach((p) => iniciativasSet.add(p.slug || p.codigo || p.id));
  politicasLocal.forEach((p) => iniciativasSet.add(p.slug || p.codigo || p.id));

  if (iniciativasDjango && iniciativasDjango.length > 0) {
    iniciativasDjango.forEach((ini) => {
      iniciativasSet.add(ini.slug || ini.codigo || String(ini.id));
    });
  } else if (mapaPoints.ok && mapaPoints.data) {
    const pts = mapaPoints.data.items || mapaPoints.data.data || [];
    if (Array.isArray(pts) && pts.length > 0) {
      pts.forEach((pt: any) => {
        iniciativasSet.add(pt.codigo || pt.id || pt.titulo);
      });
    }
  }
  totalProyectosPoliticas.value = iniciativasSet.size;

  if (mapaIdeas.ok && mapaIdeas.data) {
    const listaIdeas = mapaIdeas.data.items || mapaIdeas.data.data || [];
    if (Array.isArray(listaIdeas) && listaIdeas.length > 0) {
      totalSolucionesComparadas.value = Math.max(ideasLocal.length, listaIdeas.length);
    }
  }

  const orgsSet = new Set<string>();
  organizacionesLocal.forEach((o) => orgsSet.add(o.nombre.toLowerCase().trim()));
  if (orgsDjango && orgsDjango.length > 0) {
    orgsDjango.forEach((o) => orgsSet.add(o.nombre.toLowerCase().trim()));
  }
  totalInstituciones.value = Math.max(organizacionesLocal.length, orgsSet.size);
});
</script>

<template>
  <div>
    <!-- HERO DE BIENVENIDA -->
    <section class="as-welcome-hero">
      <div class="as-container">
        <div class="as-welcome-hero__grid">
          <div>
            <span class="as-eyebrow" style="color:#5ee2ff;">
              BIENVENIDO A AGUASEGURA.ORG · OBSERVATORIO Y ALIANZA DE SUDAMÉRICA
            </span>
            <h1 class="as-welcome-hero__title">
              Si un país ya logró proteger su agua, <span>ningún vecino tiene por qué quedarse atrás.</span>
            </h1>
            <p class="as-welcome-hero__lead">
              Cada día en Sudamérica se aprueban leyes, se construyen sistemas de cosecha de lluvia y se diseñan proyectos que salvan comunidades enteras de la sequía; pero muchas veces el país o municipio de al lado no se entera.
              <strong>Agua Segura nace para cambiar eso:</strong> reunimos toda la evidencia en un solo lugar para transformar datos aislados en competencia sana, enseñanza mutua y soluciones listas para replicar.
            </p>

            <div class="as-welcome-hero__actions">
              <RouterLink id="btn-ir-al-observatorio" to="/?modo=observatorio" class="as-btn as-btn--primary">
                🚀 Entrar al Mapa Sísmico y Datos en Vivo
              </RouterLink>
              <a href="#como-tu-entras" class="as-btn as-btn--ghost-light">
                🤝 ¿Cómo entras tú? Ver mi lugar ↓
              </a>
            </div>
          </div>

          <div class="as-welcome-Manifesto-box">
            <span
              class="as-badge"
              style="background:rgba(94,226,255,0.16);color:#5ee2ff;border:1px solid rgba(94,226,255,0.4);"
            >
              NUESTRA FILOSOFÍA: «SI LO PUEDO HACER, TÚ TAMBIÉN»
            </span>
            <h2 style="color:var(--color-blanco);font-size:1.55rem;margin:0.85rem 0;">
              Un centro de inteligencia abierto para la ciudadanía y los gobiernos
            </h2>
            <p style="color:rgba(255,255,255,0.84);font-size:0.95rem;">
              No somos un portal de quejas: somos el registro vivo de <strong>qué sí está funcionando</strong> en cada rincón del continente. Cuando Brasil demuestra cómo llevar agua a 1.2 millones de familias en el semiárido, o cuando Perú y Chile blindan sus fuentes por ley, aquí tienes los planos, la norma y los resultados para exigirlo o aplicarlo en tu país.
            </p>

            <div class="as-welcome-kpis">
              <div class="as-welcome-kpi">
                <strong>{{ totalNaciones }}</strong>
                <span>Naciones sudamericanas monitoreadas</span>
              </div>
              <div class="as-welcome-kpi">
                <strong>{{ totalProyectosPoliticas }}</strong>
                <span>Proyectos y Políticas verificados en mapa</span>
              </div>
              <div class="as-welcome-kpi">
                <strong>{{ totalSolucionesComparadas }}</strong>
                <span>Soluciones hídricas comparadas (-5 a +5)</span>
              </div>
              <div class="as-welcome-kpi">
                <strong>{{ totalInstituciones }}+</strong>
                <span>Instituciones, gobiernos y aliados activos</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ACTO 1: QUÉ HACE AGUA SEGURA -->
    <section id="que-es-y-como-logramos" class="as-section as-section--white">
      <div class="as-container">
        <div class="as-grid-2" style="align-items:center;margin-bottom:3rem;">
          <div>
            <span class="as-eyebrow">QUÉ ES AGUA SEGURA Y QUÉ QUEREMOS</span>
            <h2>Un punto de referencia para que todo lo que sucede con el agua en Sudamérica se sepa y se multiplique</h2>
            <p style="margin-top:1rem;font-size:1.04rem;color:var(--color-gris-pizarra);">
              Agua Segura es un portal centralizado que reúne, ordena y comparte lo que está pasando con el agua: los <strong>proyectos técnicos</strong> que ya funcionan en terreno, las <strong>políticas y leyes</strong> que los respaldan y las historias reales de quienes los hacen posibles.
            </p>
            <p style="margin-top:0.85rem;font-size:1.04rem;color:var(--color-gris-pizarra);">
              <strong>¿Qué queremos lograr?</strong> Queremos despertar tanto la enseñanza como una sana competencia entre nuestras naciones. Si un gobierno ve en nuestra barra comparativa que sus vecinos ya avanzaron al nivel de implementación en cosecha de agua o reúso, tiene aquí mismo la evidencia y la asesoría para alcanzar esa misma meta sin perder años empezando de cero.
            </p>
          </div>

          <div class="as-card" style="background:var(--color-blanco-hueso);border-left:5px solid var(--color-verde-agua);">
            <h3 style="margin-bottom:0.85rem;">¿Por qué creamos esta página de bienvenida?</h3>
            <p style="font-size:0.95rem;color:var(--color-gris-pizarra);margin-bottom:1rem;">
              Nuestro inicio principal (
              <RouterLink to="/?modo=observatorio" style="font-weight:700;">Centro de Monitoreo</RouterLink>
              ) es una sala de comando en tiempo real pensada para quienes ya consultan datos a diario. Esta página es tu <strong>puerta de embarque</strong> para que conozcas cómo funciona cada pieza antes de explorar el mapa o sumarte como miembro.
            </p>
            <div style="display:flex;flex-wrap:wrap;gap:0.4rem;">
              <span
                v-for="p in paises"
                :key="p.iso2"
                v-html="renderChipPais({ iso2: p.iso2, mostrarNombre: true, href: `/paises#pais-datos-${p.iso2}` })"
              />
            </div>
          </div>
        </div>

        <div class="as-section-header as-section-header--center" style="margin-bottom:1.5rem;">
          <span class="as-eyebrow">EL MOTOR DE AGUA SEGURA</span>
          <h2>¿Cómo lo lograremos juntos? En 4 pasos</h2>
        </div>

        <div class="as-how-steps">
          <div class="as-how-step">
            <span class="as-how-step__num">1</span>
            <h3>Detectamos lo que funciona</h3>
            <p style="margin-top:0.5rem;font-size:0.91rem;color:var(--color-texto-secundario);">
              Colaboradores verificados en cada país registran proyectos hídricos y leyes promulgadas con su ubicación exacta, entidad responsable y fuentes oficiales.
            </p>
          </div>

          <div class="as-how-step">
            <span class="as-how-step__num">2</span>
            <h3>Comparamos país por país</h3>
            <p style="margin-top:0.5rem;font-size:0.91rem;color:var(--color-texto-secundario);">
              Nuestro espectro de adopción (de -5 a +5) muestra con transparencia qué países aún no actúan, cuáles están probando pilotos y cuáles ya son referentes.
            </p>
          </div>

          <div class="as-how-step">
            <span class="as-how-step__num">3</span>
            <h3>Analizamos con IA cada miércoles</h3>
            <p style="margin-top:0.5rem;font-size:0.91rem;color:var(--color-texto-secundario);">
              Cada semana procesamos todas las noticias y avances para explicar qué está pasando en el mundo y aconsejar qué solución vecina debe aplicar cada país.
            </p>
          </div>

          <div class="as-how-step">
            <span class="as-how-step__num">4</span>
            <h3>Conectamos para replicar</h3>
            <p style="margin-top:0.5rem;font-size:0.91rem;color:var(--color-texto-secundario);">
              Ponemos en contacto a alcaldías, ministerios, empresas, fundaciones y ciudadanos con los documentos técnicos y los autores de las soluciones.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- ACTO 2: SIMULADOR INTERACTIVO PARA GOBIERNOS -->
    <section id="soluciones-gobiernos" class="as-section">
      <div class="as-container">
        <div class="as-gov-simulator">
          <div style="max-width:840px;">
            <span class="as-eyebrow" style="color:#ff8a80;">
              REPORTAJE ESPECIAL · RADIOGRAFÍA CRÍTICA PARA GOBIERNOS Y CIUDADANÍA
            </span>
            <h2 style="color:var(--color-blanco);font-size:clamp(1.65rem, 2.8vw, 2.35rem);">
              Lo que nadie quiere decir en voz alta: lo que le espera a tu país si no actúa hoy
            </h2>
            <p style="color:rgba(255,255,255,0.84);margin-top:0.45rem;font-size:1rem;">
              Selecciona cada frente de crisis. Estos no son pronósticos lejanos: son los hechos documentados de los últimos 10 años en Sudamérica y el futuro inmediato que enfrentaremos si seguimos postergando decisiones:
            </p>
          </div>

          <div id="gov-simulator-tabs" class="as-gov-challenge-tabs" role="tablist">
            <button
              v-for="c in CASOS_GOBIERNOS"
              :key="c.id"
              type="button"
              class="as-gov-challenge-btn"
              :class="{ 'is-active': casoActivoId === c.id }"
              @click="casoActivoId = c.id"
            >
              <span style="font-size:1.45rem;">{{ c.icono }}</span>
              <strong>{{ c.desafioCorto }}</strong>
            </button>
          </div>

          <div id="gov-simulator-body">
            <div class="as-gov-solution-panel">
              <div>
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.65rem;margin-bottom:0.75rem;">
                  <span class="as-badge" style="background:rgba(192,57,43,0.12);color:#b02a1e;border:1px solid rgba(192,57,43,0.3);">
                    🚨 {{ casoActivo.etiquetaAlerta }}
                  </span>
                  <span
                    v-html="
                      renderChipPais({
                        iso2: casoActivo.paisReferenteIso,
                        mostrarNombre: false,
                        href: `/paises#comparacion-regional-api`
                      })
                    "
                  />
                  <span style="font-size:0.78rem;color:var(--color-texto-secundario);font-weight:700;">
                    Focos críticos: {{ casoActivo.ejemplosSudamerica }}
                  </span>
                </div>

                <h3 style="font-size:1.55rem;line-height:1.25;color:var(--color-azul-profundo);margin-bottom:0.75rem;">
                  «{{ casoActivo.titularPulitzer }}»
                </h3>

                <p style="font-size:0.97rem;line-height:1.68;color:var(--color-gris-pizarra);margin-bottom:0.95rem;">
                  {{ casoActivo.cronicaCritica }}
                </p>

                <div
                  style="background:rgba(192,57,43,0.07);border-left:4px solid #c0392b;padding:0.8rem 1rem;border-radius:0 var(--radius-sm) var(--radius-sm) 0;font-size:0.9rem;color:#781f16;"
                >
                  <strong>⏳ Si no cambiamos el rumbo:</strong> {{ casoActivo.proyeccionFuturo }}
                </div>
              </div>

              <div
                style="background:var(--color-blanco-hueso);border:1px solid var(--color-borde);border-radius:var(--radius-md);padding:1.35rem;display:flex;flex-direction:column;justify-content:space-between;"
              >
                <div>
                  <div
                    style="font-size:0.76rem;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#b02a1e;margin-bottom:0.75rem;"
                  >
                    📊 Datos que respaldan esta alerta en Sudamérica:
                  </div>
                  <ul
                    style="padding-left:1.15rem;display:flex;flex-direction:column;gap:0.65rem;font-size:0.88rem;color:var(--color-gris-pizarra);margin-bottom:1.35rem;"
                  >
                    <li v-for="(dato, idx) in casoActivo.datosDuros" :key="idx">{{ dato }}</li>
                  </ul>
                </div>

                <div style="display:flex;flex-direction:column;gap:0.6rem;">
                  <RouterLink
                    to="/paises#comparacion-regional-api"
                    class="as-btn as-btn--primary as-btn--sm"
                    style="width:100%;"
                  >
                    📊 Comparar el estado de mi país (-5 a +5) →
                  </RouterLink>
                  <RouterLink
                    :to="`/noticia?slug=${encodeURIComponent(casoActivo.slugHistoria)}`"
                    class="as-btn as-btn--secondary as-btn--sm"
                    style="width:100%;"
                  >
                    📖 Ver evidencia y solución verificada
                  </RouterLink>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ACTO 3: PARTICIPACIÓN ABIERTA -->
    <section id="como-tu-entras" class="as-section as-section--white">
      <div class="as-container">
        <div class="as-section-header as-section-header--center">
          <span class="as-eyebrow">PARTICIPACIÓN ABIERTA · CÓMO ENTRAS TÚ</span>
          <h2>Tu turno: así te sumas a Agua Segura</h2>
          <p class="as-section-subtitle">
            El cambio empieza contigo. No importa si eres un ciudadano, una escuela, una empresa, un investigador o un ministerio: hemos diseñado una ruta clara para que tu aporte cuente.
          </p>
        </div>

        <div class="as-grid-4">
          <article class="as-role-join-card">
            <div>
              <div style="font-size:2.15rem;margin-bottom:0.65rem;">🙋‍♀️</div>
              <span class="as-badge as-badge--avance">RUTA 1 · CIUDADANÍA</span>
              <h3 style="margin-top:0.55rem;">Soy ciudadano o ciudadana</h3>
              <p style="margin-top:0.5rem;font-size:0.9rem;color:var(--color-texto-secundario);">
                Infórmate con datos reales, exige soluciones probadas en tu municipio y cuenta lo que pasa en tu comunidad.
              </p>
              <ul class="as-role-checklist">
                <li><span>✔️</span> <span>Sigue de cerca el puntaje y los proyectos de tu país.</span></li>
                <li><span>✔️</span> <span>Descarga guías prácticas de ahorro y filtración familiar.</span></li>
                <li><span>✔️</span> <span>Envía historias o reportes desde tu barrio o comunidad.</span></li>
              </ul>
            </div>
            <RouterLink to="/ingresar?tab=registro" class="as-btn as-btn--primary as-btn--sm" style="width:100%;">
              Crear mi cuenta gratis
            </RouterLink>
          </article>

          <article class="as-role-join-card">
            <div>
              <div style="font-size:2.15rem;margin-bottom:0.65rem;">🏛️</div>
              <span class="as-badge as-badge--proyecto">RUTA 2 · INSTITUCIONES Y GOBIERNOS</span>
              <h3 style="margin-top:0.55rem;">Represento a una institución o gobierno</h3>
              <p style="margin-top:0.5rem;font-size:0.9rem;color:var(--color-texto-secundario);">
                Para alcaldías, ministerios, universidades, escuelas, cooperativas de agua y ONGs.
              </p>
              <ul class="as-role-checklist">
                <li><span>✔️</span> <span>Visibiliza tus programas hídricos ante toda Sudamérica.</span></li>
                <li><span>✔️</span> <span>Conecta con pares de otros países que ya resolvieron tu mismo reto.</span></li>
                <li><span>✔️</span> <span>Suma tu sello institucional al directorio oficial de aliados.</span></li>
              </ul>
            </div>
            <RouterLink
              to="/quienes-son-parte#registrar-organizacion"
              class="as-btn as-btn--secondary as-btn--sm"
              style="width:100%;"
            >
              Registrar mi institución
            </RouterLink>
          </article>

          <article class="as-role-join-card">
            <div>
              <div style="font-size:2.15rem;margin-bottom:0.65rem;">🏢</div>
              <span class="as-badge as-badge--politica">RUTA 3 · SECTOR PRIVADO</span>
              <h3 style="margin-top:0.55rem;">Tengo o dirijo una empresa</h3>
              <p style="margin-top:0.5rem;font-size:0.9rem;color:var(--color-texto-secundario);">
                La seguridad hídrica también se construye desde la industria responsable y la inversión de impacto.
              </p>
              <ul class="as-role-checklist">
                <li><span>✔️</span> <span>Recibe asesoría para reducir tu huella hídrica y reusar agua.</span></li>
                <li><span>✔️</span> <span>Apadrina techos hídricos escolares o proyectos rurales verificados.</span></li>
                <li><span>✔️</span> <span>Documenta tus metas de sostenibilidad con datos abiertos.</span></li>
              </ul>
            </div>
            <RouterLink to="/contacto?motivo=empresa" class="as-btn as-btn--secondary as-btn--sm" style="width:100%;">
              Quiero asesoría o alianza
            </RouterLink>
          </article>

          <article class="as-role-join-card as-role-join-card--highlight">
            <div>
              <div style="font-size:2.15rem;margin-bottom:0.65rem;">🌍</div>
              <span class="as-badge as-badge--avance">RUTA 4 · CORRESPONSALES DE PAÍS</span>
              <h3 style="margin-top:0.55rem;">Quiero cargar datos de mi país</h3>
              <p style="margin-top:0.5rem;font-size:0.9rem;color:var(--color-texto-secundario);">
                Conviértete en Colaborador Oficial de tu país para alimentar el mapa sísmico y el observatorio.
              </p>
              <ul class="as-role-checklist">
                <li><span>✔️</span> <span>Publica nuevos proyectos (puntos amarillos) y leyes (puntos rojos).</span></li>
                <li><span>✔️</span> <span>Aporta la evidencia que hace subir de nivel a tu país en la barra.</span></li>
                <li><span>✔️</span> <span>Accede al Panel Editorial con mapa selector de coordenadas.</span></li>
              </ul>
            </div>
            <RouterLink to="/cuenta#solicitar-rol" class="as-btn as-btn--primary as-btn--sm" style="width:100%;">
              Ser colaborador de mi país
            </RouterLink>
          </article>
        </div>

        <p style="text-align:center;margin-top:1.65rem;font-size:0.92rem;color:var(--color-texto-secundario);">
          💡 <strong>¿Cómo funciona el proceso?</strong> Primero creas tu cuenta gratuita en 30 segundos y desde tu perfil activas cómo quieres participar.
        </p>
      </div>
    </section>

    <!-- ACTO 4: NUESTROS 4 PILARES DE ACCIÓN -->
    <section id="cuatro-pilares" class="as-section">
      <div class="as-container">
        <div class="as-section-header as-section-header--center">
          <span class="as-eyebrow">NUESTROS PILARES DE ACCIÓN</span>
          <h2>Cuatro formas de proteger el agua en Agua Segura</h2>
          <p class="as-section-subtitle">
            Todo nuestro trabajo se organiza en cuatro grandes áreas abiertas al público:
          </p>
        </div>

        <div class="as-grid-2">
          <article class="as-card" style="display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <span class="as-badge as-badge--avance">1 · Biblioteca Abierta</span>
              <h3 style="margin-top:0.75rem;">Acceso a información y recursos</h3>
              <p style="margin:0.65rem 0 1.35rem;color:var(--color-texto-secundario);">
                Información clara sobre métodos de purificación y conservación del agua, guías para la familia, la escuela, la ciudad y el trabajo, diseñadas para mejorar la salud pública.
              </p>
            </div>
            <div>
              <RouterLink to="/biblioteca" class="as-btn as-btn--secondary as-btn--sm">
                📚 Explorar la Biblioteca del Agua
              </RouterLink>
            </div>
          </article>

          <article class="as-card" style="display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <span class="as-badge as-badge--avance">2 · Cultura Hídrica</span>
              <h3 style="margin-top:0.75rem;">Educación y concienciación</h3>
              <p style="margin:0.65rem 0 1.35rem;color:var(--color-texto-secundario);">
                Educamos sobre la importancia del agua potable y la gestión sostenible. Cada proyecto y cada política se publica como una historia periodística completa y fácil de entender.
              </p>
            </div>
            <div>
              <RouterLink to="/noticias" class="as-btn as-btn--secondary as-btn--sm">
                📰 Leer las historias del agua
              </RouterLink>
            </div>
          </article>

          <article class="as-card" style="display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <span class="as-badge as-badge--proyecto">3 · Capa Proyectos</span>
              <h3 style="margin-top:0.75rem;">Promoción de innovación y tecnologías</h3>
              <p style="margin:0.65rem 0 1.35rem;color:var(--color-texto-secundario);">
                Destacamos proyectos innovadores y tecnologías probadas (cosecha pluvial, riego solar, biofactorías, qochas) y ayudamos a que lleguen a regiones con pocos recursos.
              </p>
            </div>
            <div>
              <RouterLink to="/mapa?capa=proyectos" class="as-btn as-btn--primary as-btn--sm">
                💧 Ver proyectos en el mapa
              </RouterLink>
            </div>
          </article>

          <article class="as-card" style="display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <span class="as-badge as-badge--politica">4 · Capa Políticas</span>
              <h3 style="margin-top:0.75rem;">Fomento de políticas y cooperación global</h3>
              <p style="margin:0.65rem 0 1.35rem;color:var(--color-texto-secundario);">
                Promovemos políticas hídricas eficaces y la cooperación entre naciones sudamericanas para que las leyes que sí funcionan sirvan de molde en toda la región.
              </p>
            </div>
            <div>
              <RouterLink to="/mapa?capa=politicas" class="as-btn as-btn--primary as-btn--sm">
                ⚖️ Ver políticas en el mapa
              </RouterLink>
            </div>
          </article>
        </div>

        <div class="as-welcome-launchpad" style="margin-top:3.5rem;">
          <span class="as-eyebrow" style="color:#5ee2ff;">¿LISTO PARA EXPLORAR EN VIVO?</span>
          <h2 style="color:var(--color-blanco);margin-bottom:0.65rem;">
            Ahora que ya conoces nuestra misión, entra al Centro de Comando de Agua Segura
          </h2>
          <p style="color:rgba(255,255,255,0.88);max-width:680px;margin:0 auto 1.75rem;">
            Observa el mapa sísmico de Sudamérica prendiéndose en tiempo real con las últimas políticas y proyectos, o revisa el diagnóstico semanal de la IA para tu país.
          </p>
          <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:1rem;">
            <RouterLink
              to="/?modo=observatorio"
              class="as-btn as-btn--primary"
              style="background:#ffffff;color:var(--color-azul-profundo);"
            >
              🚀 Ir al Inicio (Mapa en Vivo y Noticias)
            </RouterLink>
            <RouterLink to="/paises" class="as-btn as-btn--ghost-light">
              🌎 Ver Comparación y Soluciones por País
            </RouterLink>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
