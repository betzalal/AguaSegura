/**
 * ============================================================================
 * ARCHIVO: src/pages/bienvenida.ts
 * PROPOSITO: Página de Recepción y Bienvenida para nuevos visitantes, campañas
 *            de publicidad, ciudadanos, empresas, políticos y gobiernos
 *            (/bienvenida.html — No aparece fija en el menú superior, pero
 *            recibe a quienes entran por primera vez).
 *            Reúne y potencia:
 *            1. Qué es Agua Segura, qué queremos y cómo lo lograremos.
 *            2. Simulador interactivo para Gobiernos y Autoridades ("Si un país
 *               vecino ya lo resolvió, copia aquí su ley y su proyecto").
 *            3. Participación Abierta mejorada ("Tu turno: así te sumas").
 *            4. Nuestros 4 Pilares ("Cuatro formas de proteger el agua").
 * ============================================================================
 */

import '../styles/compartido.css';
import './bienvenida.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
import { renderChipPais } from '../components/chip-pais';
import {
  obtenerPaises,
  obtenerProyectos,
  obtenerPoliticas,
  obtenerIdeas,
  obtenerOrganizaciones
} from '../core/db';
import { escaparTexto } from '../core/firebase';

export const CLAVE_BIENVENIDA_VISTA = 'aguasegura_bienvenida_vista_v1';

interface CasoExitoGobierno {
  id: string;
  icono: string;
  desafioCorto: string;
  preguntaAutoridad: string;
  paisReferenteIso: string;
  paisReferenteNombre: string;
  tituloSolucion: string;
  explicacion: string;
  impactoLogrado: string;
  codigoProyecto: string;
  codigoPolitica: string;
  slugHistoria: string;
  pasosParaReplicar: string[];
}

const CASOS_GOBIERNOS: CasoExitoGobierno[] = [
  {
    id: 'sequia_agricola',
    icono: '🌾',
    desafioCorto: 'Sequía agrícola y alto costo de bombeo',
    preguntaAutoridad: '«Nuestros pequeños productores pierden cosechas por falta de lluvia y el diésel para bombear agua es impagable»',
    paisReferenteIso: 'BO',
    paisReferenteNombre: 'Bolivia y Brasil',
    tituloSolucion: 'Bombeo Solar Fotovoltaico + Riego por Goteo y Cisternas Productivas',
    explicacion:
      'En lugar de depender de combustibles o grandes represas que tardan 10 años, los municipios de Tarija (Bolivia) y el Semiárido de Brasil combinaron paneles solares con reservorios familiares y riego presurizado por goteo.',
    impactoLogrado: 'Reducción del 45% en consumo de agua agrícola y costo cero en tarifa eléctrica de bombeo.',
    codigoProyecto: 'PRY-BO-0001 / PRY-BR-0001',
    codigoPolitica: 'POL-BR-0001',
    slugHistoria: 'piloto-riego-presurizado-solar-tarija-bolivia',
    pasosParaReplicar: [
      'Descargar la ficha técnica del piloto solar de Tarija y cisternas P1MC en nuestra Biblioteca.',
      'Reasignar el presupuesto de emergencia de camiones cisterna hacia kits solares comunitarios.',
      'Registrar el piloto municipal en Agua Segura para medir el avance del país en el ranking.'
    ]
  },
  {
    id: 'escuelas_barrios',
    icono: '🏫',
    desafioCorto: 'Escuelas y barrios sin agua continua',
    preguntaAutoridad: '«Tenemos escuelas rurales y barrios periurbanos donde el agua llega solo unas horas por semana»',
    paisReferenteIso: 'CO',
    paisReferenteNombre: 'Colombia y Brasil',
    tituloSolucion: 'Techos Hídricos Escolares y Decreto de Gestión Comunitaria del Agua',
    explicacion:
      'Medellín (Colombia) transformó los techos de sus escuelas públicas en plantas captadoras de agua de lluvia con triple filtración, respaldadas por el Decreto Nacional de Gestión Comunitaria y Subsidio Rural.',
    impactoLogrado: 'Autonomía hídrica durante 8 meses del año en baterías sanitarias, comedores y huertos escolares.',
    codigoProyecto: 'PRY-CO-0001',
    codigoPolitica: 'POL-CO-0001',
    slugHistoria: 'piloto-municipal-techos-hidricos-escuelas-medellin',
    pasosParaReplicar: [
      'Aprobar ordenanza municipal de Techos Hídricos para toda nueva escuela o centro de salud.',
      'Aplicar el modelo colombiano de subsidio directo a juntas y acueductos comunitarios.',
      'Capacitar a docentes y estudiantes con las guías abiertas de Cultura Hídrica.'
    ]
  },
  {
    id: 'aguas_residuales',
    icono: '♻️',
    desafioCorto: 'Ríos contaminados y desperdicio de agua',
    preguntaAutoridad: '«El 80% de las aguas residuales termina sin tratar y usamos agua potable para regar parques e industrias»',
    paisReferenteIso: 'CL',
    paisReferenteNombre: 'Chile',
    tituloSolucion: 'Ley Nacional de Reúso de Aguas Grises (N° 21.075) + Biofactorías Cero Descarga',
    explicacion:
      'Chile aprobó una ley nacional que regula y obliga la recolección y reúso de aguas grises urbanas, mientras sus biofactorías en el Norte Grande regeneran el 100% del agua residual para minería, industria y áreas verdes.',
    impactoLogrado: 'Millones de metros cúbicos de agua potable liberados exclusivamente para consumo humano.',
    codigoProyecto: 'PRY-CL-0001',
    codigoPolitica: 'POL-CL-0001',
    slugHistoria: 'ley-21075-regulacion-reuso-aguas-grises-chile',
    pasosParaReplicar: [
      'Tomar el texto de la Ley N° 21.075 de Chile como plantilla legislativa nacional o departamental.',
      'Exigir reúso de aguas tratadas en riego de parques municipales, construcción e industrias.',
      'Conectar a las universidades locales en el directorio de Agua Segura para auditar calidad.'
    ]
  },
  {
    id: 'cabeceras_cuenca',
    icono: '⛰️',
    desafioCorto: 'Secado de fuentes, páramos y glaciares',
    preguntaAutoridad: '«Las lagunas y manantiales que alimentan a nuestra ciudad se están secando cada año más rápido»',
    paisReferenteIso: 'PE',
    paisReferenteNombre: 'Perú y Ecuador',
    tituloSolucion: 'Siembra de Agua (Qochas Andinas) + Fideicomisos de Conservación de Páramos',
    explicacion:
      'Perú promulgó la Ley N° 30215 de Retribución por Servicios Ecosistémicos y construyó cientos de micro-reservorios altoandinos (Qochas) en Cusco, mientras Quito (Ecuador) blindó sus fuentes mediante un Fondo Fideicomiso (FONAG).',
    impactoLogrado: 'Recarga comprobada de acuíferos y manantiales en época seca con inversión 70% menor al cemento tradicional.',
    codigoProyecto: 'PRY-PE-0001 / PRY-EC-0001',
    codigoPolitica: 'POL-PE-0001',
    slugHistoria: 'programa-regional-qochas-siembra-agua-cusco',
    pasosParaReplicar: [
      'Destinar el 1% o 2% de la tarifa urbana de agua a un fideicomiso intangible de protección de cuenca alta.',
      'Financiar a las comunidades campesinas de altura para construir Qochas y restaurar humedales.',
      'Monitorear el caudal recuperado y publicarlo en el mapa de Agua Segura.'
    ]
  }
];

function renderPanelCasoGobierno(caso: CasoExitoGobierno): string {
  return `
    <div class="as-gov-solution-panel">
      <div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.65rem;margin-bottom:0.75rem;">
          <span class="as-badge as-badge--avance">SOLUCIÓN PROBADA EN SUDAMÉRICA</span>
          ${renderChipPais({ iso2: caso.paisReferenteIso, mostrarNombre: true, href: `/paises.html#pais-datos-${caso.paisReferenteIso}` })}
          <span style="font-size:0.8rem;color:var(--color-texto-secundario);font-weight:700;">
            Códigos: ${escaparTexto(caso.codigoProyecto)} · ${escaparTexto(caso.codigoPolitica)}
          </span>
        </div>

        <p style="font-style:italic;color:var(--color-texto-secundario);font-size:0.92rem;margin-bottom:0.5rem;">
          ${escaparTexto(caso.preguntaAutoridad)}
        </p>

        <h3 style="font-size:1.45rem;color:var(--color-azul-profundo);margin-bottom:0.65rem;">
          ${escaparTexto(caso.tituloSolucion)}
        </h3>

        <p style="font-size:0.96rem;color:var(--color-gris-pizarra);margin-bottom:0.9rem;">
          ${escaparTexto(caso.explicacion)}
        </p>

        <div style="background:var(--color-verde-agua-suave);border-left:4px solid var(--color-verde-agua);padding:0.75rem 1rem;border-radius:0 var(--radius-sm) var(--radius-sm) 0;font-size:0.9rem;color:var(--color-azul-profundo);">
          <strong>📈 Resultado verificado:</strong> ${escaparTexto(caso.impactoLogrado)}
        </div>
      </div>

      <div style="background:var(--color-blanco-hueso);border:1px solid var(--color-borde);border-radius:var(--radius-md);padding:1.35rem;">
        <div style="font-size:0.76rem;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:var(--color-verde-agua);margin-bottom:0.65rem;">
          Hoja de ruta para aplicarlo en tu país o municipio:
        </div>
        <ol style="padding-left:1.2rem;display:flex;flex-direction:column;gap:0.6rem;font-size:0.88rem;color:var(--color-gris-pizarra);margin-bottom:1.25rem;">
          ${caso.pasosParaReplicar.map((paso) => `<li>${escaparTexto(paso)}</li>`).join('')}
        </ol>
        <div style="display:flex;flex-direction:column;gap:0.55rem;">
          <a href="/noticia.html?slug=${encodeURIComponent(caso.slugHistoria)}" class="as-btn as-btn--primary as-btn--sm" style="width:100%;">
            📖 Ver historia y documentación completa →
          </a>
          <a href="/paises.html" class="as-btn as-btn--secondary as-btn--sm" style="width:100%;">
            🌎 Comparar el estado de mi país
          </a>
        </div>
      </div>
    </div>
  `;
}

function inicializarBienvenida(): void {
  // Registramos en Cookies (1 año) y en localStorage que esta IP/navegador ya ingresó
  // para que las siguientes veces que visite index.html entre directo sin volver a ver bienvenida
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

  montarHeader('');
  montarFooter({ mostrarBandaSuscripcion: true });

  const mainEl = document.getElementById('app-main');
  if (!mainEl) return;

  const paises = obtenerPaises();
  const proyectos = obtenerProyectos({ soloPublicados: true });
  const politicas = obtenerPoliticas({ soloPublicados: true });
  const ideas = obtenerIdeas();
  const organizaciones = obtenerOrganizaciones({ soloAprobadas: true });

  let casoActivoId = CASOS_GOBIERNOS[0].id;

  mainEl.innerHTML = `
    <!-- HERO DE BIENVENIDA: EL PUNTO DE RECEPCIÓN PARA NUEVOS VISITANTES Y CAMPAÑAS -->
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
              <a href="/index.html?modo=observatorio" class="as-btn as-btn--primary" id="btn-ir-al-observatorio">
                🚀 Entrar al Mapa Sísmico y Datos en Vivo
              </a>
              <a href="#como-tu-entras" class="as-btn as-btn--ghost-light">
                🤝 ¿Cómo entras tú? Ver mi lugar ↓
              </a>
            </div>
          </div>

          <div class="as-welcome-Manifesto-box">
            <span class="as-badge" style="background:rgba(94,226,255,0.16);color:#5ee2ff;border:1px solid rgba(94,226,255,0.4);">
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
                <strong>${paises.length}</strong>
                <span>Naciones sudamericanas monitoreadas</span>
              </div>
              <div class="as-welcome-kpi">
                <strong>${proyectos.length + politicas.length}</strong>
                <span>Proyectos y Políticas verificados en mapa</span>
              </div>
              <div class="as-welcome-kpi">
                <strong>${ideas.length}</strong>
                <span>Soluciones hídricas comparadas (-5 a +5)</span>
              </div>
              <div class="as-welcome-kpi">
                <strong>${organizaciones.length}+</strong>
                <span>Instituciones, gobiernos y aliados activos</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ACTO 1: QUÉ HACE AGUA SEGURA, QUÉ QUEREMOS Y CÓMO LO LOGRAREMOS -->
    <section class="as-section as-section--white" id="que-es-y-como-logramos">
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
              Nuestro inicio principal (<a href="/index.html?modo=observatorio" style="font-weight:700;">Centro de Monitoreo</a>) es una sala de comando en tiempo real pensada para quienes ya consultan datos a diario. Esta página es tu <strong>puerta de embarque</strong> para que conozcas cómo funciona cada pieza antes de explorar el mapa o sumarte como miembro.
            </p>
            <div style="display:flex;flex-wrap:wrap;gap:0.4rem;">
              ${paises
                .map((p) =>
                  renderChipPais({
                    iso2: p.iso2,
                    mostrarNombre: true,
                    href: `/paises.html#pais-datos-${p.iso2}`
                  })
                )
                .join('')}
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

    <!-- ACTO 2: SIMULADOR INTERACTIVO PARA GOBIERNOS, POLÍTICOS E INSTITUCIONES -->
    <section class="as-section" id="soluciones-gobiernos">
      <div class="as-container">
        <div class="as-gov-simulator">
          <div style="max-width:820px;">
            <span class="as-eyebrow" style="color:#5ee2ff;">
              HERRAMIENTA PARA GOBIERNOS, AUTORIDADES, INSTITUCIONES Y LÍDERES
            </span>
            <h2 style="color:var(--color-blanco);font-size:clamp(1.65rem, 2.8vw, 2.35rem);">
              ¿Qué desafío de agua enfrenta hoy tu país o municipio?
            </h2>
            <p style="color:rgba(255,255,255,0.84);margin-top:0.45rem;font-size:1rem;">
              Haz clic en un problema real. Verás al instante qué nación sudamericana ya tiene la política y el proyecto funcionando en nuestra base de datos para que puedas adoptarlo:
            </p>
          </div>

          <div class="as-gov-challenge-tabs" id="gov-simulator-tabs" role="tablist">
            ${CASOS_GOBIERNOS.map(
              (c, idx) => `
              <button
                type="button"
                class="as-gov-challenge-btn ${idx === 0 ? 'is-active' : ''}"
                data-gov-case="${escaparTexto(c.id)}"
              >
                <span style="font-size:1.45rem;">${c.icono}</span>
                <strong>${escaparTexto(c.desafioCorto)}</strong>
              </button>
            `
            ).join('')}
          </div>

          <div id="gov-simulator-body">
            ${renderPanelCasoGobierno(CASOS_GOBIERNOS[0])}
          </div>
        </div>
      </div>
    </section>

    <!-- ACTO 3: PARTICIPACIÓN ABIERTA — TU TURNO: ASÍ TE SUMAS (MEJORADO) -->
    <section class="as-section as-section--white" id="como-tu-entras">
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
            <a href="/ingresar.html?tab=registro" class="as-btn as-btn--primary as-btn--sm" style="width:100%;">
              Crear mi cuenta gratis
            </a>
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
            <a href="/quienes-son-parte.html#registrar-organizacion" class="as-btn as-btn--secondary as-btn--sm" style="width:100%;">
              Registrar mi institución
            </a>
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
            <a href="/contacto.html?motivo=empresa" class="as-btn as-btn--secondary as-btn--sm" style="width:100%;">
              Quiero asesoría o alianza
            </a>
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
            <a href="/cuenta.html#solicitar-rol" class="as-btn as-btn--primary as-btn--sm" style="width:100%;">
              Ser colaborador de mi país
            </a>
          </article>
        </div>

        <p style="text-align:center;margin-top:1.65rem;font-size:0.92rem;color:var(--color-texto-secundario);">
          💡 <strong>¿Cómo funciona el proceso?</strong> Primero creas tu cuenta gratuita en 30 segundos y desde tu perfil activas cómo quieres participar.
        </p>
      </div>
    </section>

    <!-- ACTO 4: NUESTROS 4 PILARES DE ACCIÓN (CUATRO FORMAS DE PROTEGER EL AGUA) -->
    <section class="as-section" id="cuatro-pilares">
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
              <a href="/biblioteca.html" class="as-btn as-btn--secondary as-btn--sm">📚 Explorar la Biblioteca del Agua</a>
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
              <a href="/noticias.html" class="as-btn as-btn--secondary as-btn--sm">📰 Leer las historias del agua</a>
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
              <a href="/mapa.html?capa=proyectos" class="as-btn as-btn--primary as-btn--sm">💧 Ver proyectos en el mapa</a>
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
              <a href="/mapa.html?capa=politicas" class="as-btn as-btn--primary as-btn--sm">⚖️ Ver políticas en el mapa</a>
            </div>
          </article>
        </div>

        <!-- PUERTA FINAL DE EMBARQUE AL INDEX Y COMPARADOR DE PAÍSES -->
        <div class="as-welcome-launchpad" style="margin-top:3.5rem;">
          <span class="as-eyebrow" style="color:#5ee2ff;">¿LISTO PARA EXPLORAR EN VIVO?</span>
          <h2 style="color:var(--color-blanco);margin-bottom:0.65rem;">
            Ahora que ya conoces nuestra misión, entra al Centro de Comando de Agua Segura
          </h2>
          <p style="color:rgba(255,255,255,0.88);max-width:680px;margin:0 auto 1.75rem;">
            Observa el mapa sísmico de Sudamérica prendiéndose en tiempo real con las últimas políticas y proyectos, o revisa el diagnóstico semanal de la IA para tu país.
          </p>
          <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:1rem;">
            <a href="/index.html?modo=observatorio" class="as-btn as-btn--primary" style="background:#ffffff;color:var(--color-azul-profundo);">
              🚀 Ir al Inicio (Mapa en Vivo y Noticias)
            </a>
            <a href="/paises.html" class="as-btn as-btn--ghost-light">
              🌎 Ver Comparación y Soluciones por País
            </a>
          </div>
        </div>
      </div>
    </section>
  `;

  // Interacción con el Simulador de Soluciones para Gobiernos
  const tabsContainer = document.getElementById('gov-simulator-tabs');
  const bodyContainer = document.getElementById('gov-simulator-body');
  tabsContainer?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const btn = target.closest('[data-gov-case]');
    if (!btn || !bodyContainer) return;

    casoActivoId = btn.getAttribute('data-gov-case') || CASOS_GOBIERNOS[0].id;
    tabsContainer.querySelectorAll('[data-gov-case]').forEach((el) => {
      el.classList.toggle('is-active', el === btn);
    });

    const encontrado = CASOS_GOBIERNOS.find((c) => c.id === casoActivoId) || CASOS_GOBIERNOS[0];
    bodyContainer.innerHTML = renderPanelCasoGobierno(encontrado);
  });
}

document.addEventListener('DOMContentLoaded', inicializarBienvenida);

