/**
 * ============================================================================
 * ARCHIVO: src/pages/legal.ts
 * PROPOSITO: Controlador integral para las 4 páginas legales e institucionales
 *            obligatorias de Agua Segura (aguasegura.org):
 *            1. Términos y Condiciones de Uso (/terminos.html y /terminos-y-condiciones.html)
 *            2. Política de Privacidad Internacional (/privacidad.html)
 *            3. Política de Cookies para Sudamérica, España y Unión Europea (/cookies.html)
 *            4. Política de Moderación Editorial y Verificación de Fuentes (/moderacion.html)
 *
 *            Incluye controles interactivos en vivo para revisar, modificar o
 *            revocar el consentimiento de cookies (RGPD / LSSI-CE / LGPD) y
 *            dar de baja el correo electrónico de inmediato.
 * ============================================================================
 */

import '../styles/compartido.css';
import './legal.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
import {
  obtenerPreferenciasCookies,
  guardarPreferenciasCookies,
  revocarConsentimientoCookies,
  abrirModalConfiguracionCookies
} from '../components/banner-cookies';
import { eliminarSuscripcionYDatosPorCorreo } from '../core/db';
import { escaparTexto } from '../core/firebase';

interface DocLegal {
  titulo: string;
  subtitulo: string;
  actualizado: string;
  cuerpoHtml: string;
}

const DOCUMENTOS_LEGALES: Record<string, DocLegal> = {
  terminos: {
    titulo: 'Términos y Condiciones de Uso',
    subtitulo:
      'Marco jurídico de publicación abierta, propiedad intelectual y responsabilidad institucional en aguasegura.org para Sudamérica, España y la Unión Europea',
    actualizado: 'Noviembre 2026',
    cuerpoHtml: `
      <h3>1. Objeto y alcance del Portal Agua Segura</h3>
      <p><strong>Agua Segura (aguasegura.org)</strong> es un observatorio técnico, cartográfico y periodístico de acceso público que recopila, verifica, compara y difunde información sobre proyectos de infraestructura hídrica, tecnologías comunitarias, políticas públicas, legislación y biblioteca técnica en las 12 naciones de Sudamérica y a nivel internacional.</p>

      <h3>2. Condiciones de acceso y registro de usuarios</h3>
      <p>La consulta del mapa interactivo, las noticias, el comparador de países y la Biblioteca del Agua es libre y gratuita. Los usuarios que decidan crear una cuenta como <strong>Miembro</strong> o solicitar el rol de <strong>Colaborador de País</strong> garantizan la veracidad de sus datos de identificación y se comprometen a hacer un uso lícito, ético y respetuoso de las herramientas de participación y comentarios.</p>

      <h3>3. Obligaciones de los Colaboradores de País</h3>
      <p>Quienes cuenten con permisos para registrar proyectos o políticas públicas se obligan a:</p>
      <ul>
        <li>Cargar únicamente iniciativas reales con ubicación geográfica verificable y entidad u organismo responsable claramente identificado.</li>
        <li>Adjuntar al menos una fuente documental oficial, académica, institucional o periodística comprobable.</li>
        <li>Abstenerse de subir propaganda partidaria, publicidad comercial engañosa o material que infrinja derechos de autor de terceros.</li>
      </ul>

      <h3>4. Licencia abierta Creative Commons (CC BY 4.0)</h3>
      <p>Con el fin de fomentar la replicación de soluciones hídricas entre municipios, comunidades y gobiernos bajo el principio <em>"Si un país lo pudo hacer, tú también"</em>, las fichas descriptivas, síntesis comparativas y textos elaborados por el equipo de Agua Segura se publican bajo licencia <strong>Creative Commons Atribución 4.0 Internacional (CC BY 4.0)</strong>, salvo que en un documento específico de la Biblioteca se indique expresamente la titularidad de un organismo tercero. Puedes copiar, redistribuir y adaptar el material citando a <strong>aguasegura.org</strong> y la fuente primaria original.</p>

      <h3>5. Deslinde de responsabilidad ante emergencias sanitarias</h3>
      <p>La información contenida en Agua Segura tiene carácter estrictamente informativo, educativo, científico y de articulación interinstitucional. <strong>Agua Segura no es un servicio de emergencias médicas, sanitarias ni de defensa civil.</strong> Ante cualquier situación de contaminación aguda, desabastecimiento crítico o riesgo para la salud o la vida, los ciudadanos deben acudir de inmediato a las autoridades sanitarias, empresas prestadoras de agua potable o servicios de protección civil de su respectiva jurisdicción.</p>
    `
  },
  privacidad: {
    titulo: 'Política de Privacidad y Protección Internacional de Datos',
    subtitulo:
      'Cumplimiento integral para Sudamérica (LGPD, LPDP, Habeas Data) y para visitantes de España y la Unión Europea (RGPD / LOPDGDD)',
    actualizado: 'Noviembre 2026',
    cuerpoHtml: `
      <h3>1. Marco normativo multijurisdiccional</h3>
      <p>Agua Segura aplica el estándar más alto de protección de datos personales para proteger tanto a los ciudadanos de las 12 naciones sudamericanas como a los lectores e investigadores que acceden desde España y el Espacio Económico Europeo:</p>
      <ul>
        <li><strong>Unión Europea y España:</strong> Reglamento General de Protección de Datos — <strong>RGPD (Reglamento UE 2016/679)</strong> y Ley Orgánica 3/2018 de Protección de Datos Personales y garantía de los derechos digitales (<strong>LOPDGDD</strong>).</li>
        <li><strong>Brasil:</strong> Lei Geral de Proteção de Dados Pessoais (<strong>LGPD — Lei N° 13.709/2018</strong>).</li>
        <li><strong>Argentina:</strong> Ley N° 25.326 de Protección de los Datos Personales (supervisada por la AAIP).</li>
        <li><strong>Perú:</strong> Ley N° 29733 de Protección de Datos Personales y su Reglamento.</li>
        <li><strong>Colombia:</strong> Ley Estatutaria 1581 de 2012 y Decreto 1377 de 2013 (Habeas Data).</li>
        <li><strong>Chile:</strong> Ley N° 19.628 sobre Protección de la Vida Privada y su marco modernizado de Agencia de Protección de Datos.</li>
        <li><strong>Ecuador:</strong> Ley Orgánica de Protección de Datos Personales (LOPDP).</li>
        <li><strong>Uruguay:</strong> Ley N° 18.331 de Protección de Datos Personales y Acción de Habeas Data.</li>
        <li><strong>Bolivia, Paraguay, Venezuela, Guyana y Surinam:</strong> Garantías constitucionales de intimidad, autodeterminación informativa, Acción de Protección de Privacidad (Art. 130 CPE Bolivia) y Ley N° 6534/20 de Paraguay.</li>
      </ul>

      <h3>2. Datos personales que recopilamos y base de legitimación</h3>
      <ul>
        <li><strong>Suscriptores del boletín hídrico:</strong> Nombre, apellido, correo electrónico y país (opcional). <em>Base legal:</em> Consentimiento expreso del interesado (Art. 6.1.a RGPD / Art. 7.I LGPD).</li>
        <li><strong>Usuarios registrados y Colaboradores de País:</strong> Nombre, apellido, correo electrónico, país, institución (opcional) y registro de autoría de los proyectos, políticas o comentarios publicados. <em>Base legal:</em> Ejecución de la relación de uso de la plataforma y consentimiento (Art. 6.1.b RGPD).</li>
        <li><strong>Consultas de contacto y reportes de errores:</strong> Nombre, correo electrónico, motivo y mensaje. <em>Base legal:</em> Atención a solicitudes precontractuales o informativas del usuario.</li>
      </ul>

      <h3>3. Ejercicio de Derechos ARCO-POL y RGPD (Acceso, Rectificación, Supresión, Portabilidad y Oposición)</h3>
      <p>Todo usuario, sin importar su país de residencia, tiene derecho a acceder a sus datos, rectificarlos, solicitar su eliminación ("derecho al olvido"), limitar u oponerse a su tratamiento, o retirar su consentimiento en cualquier instante sin efecto retroactivo:</p>
      <ul>
        <li>Desde <a href="/cuenta.html">Mi cuenta</a> pulsando <strong>"Borrar mi cuenta definitivamente"</strong>.</li>
        <li>Mediante el formulario directo de baja inmediata situado a continuación, sin necesidad de iniciar sesión.</li>
        <li>Escribiendo a nuestro Delegado de Protección de Datos en <strong>contacto@aguasegura.org</strong>. Asimismo, los residentes en España o la Unión Europea tienen derecho a presentar una reclamación ante la <em>Agencia Española de Protección de Datos (AEPD — aepd.es)</em> o su autoridad nacional de control, y los residentes en Sudamérica ante la autoridad de protección de datos de su país (ANPD, AAIP, ANPDP, SIC, URCDP).</li>
      </ul>

      <div class="as-legal-interactive-box">
        <h4>🗑️ Baja inmediata y eliminación de correo electrónico (Autogestión ARCO / RGPD)</h4>
        <p style="font-size:0.9rem;color:var(--color-texto-secundario);margin-bottom:1rem;">
          Ingresa tu correo electrónico para eliminarlo de inmediato de nuestro boletín de novedades, registros de contacto y cuentas asociadas:
        </p>
        <form id="privacy-remove-email-form" style="display:flex;flex-wrap:wrap;gap:0.75rem;">
          <input type="email" name="correo" class="as-input" style="flex:1;min-width:240px;" required placeholder="tucorreo@ejemplo.org" />
          <button type="submit" class="as-btn" style="background:var(--color-espectro-izq);color:#ffffff;">Borrar mi correo ahora</button>
        </form>
        <div id="privacy-remove-feedback" aria-live="polite"></div>
      </div>
    `
  },
  cookies: {
    titulo: 'Política de Cookies y Almacenamiento Local',
    subtitulo:
      'Transparencia técnica y control granular conforme a la Guía de Cookies de la AEPD (España / LSSI-CE), el RGPD Europeo y las leyes de protección de datos de Sudamérica (LGPD y homólogas)',
    actualizado: 'Noviembre 2026',
    cuerpoHtml: `
      <h3>1. ¿Qué son las cookies y el almacenamiento local y para qué los usamos?</h3>
      <p>Las cookies y tecnologías similares de almacenamiento en el navegador (como <code>localStorage</code>) son pequeños archivos o registros de texto que un sitio web guarda en tu dispositivo (ordenador, móvil o tableta) al visitarlo. En <strong>Agua Segura (aguasegura.org)</strong> las utilizamos con tres principios estrictos: <strong>minimización de datos, ausencia de rastreo publicitario invasivo y control total por parte del ciudadano</strong>.</p>

      <h3>2. Cumplimiento para España, Unión Europea y Sudamérica</h3>
      <p>Esta política y nuestro banner/popout de consentimiento han sido diseñados para cumplir de forma simultánea con:</p>
      <ul>
        <li><strong>España y Unión Europea:</strong> El Artículo 22.2 de la Ley 34/2002 de Servicios de la Sociedad de la Información y de Comercio Electrónico (<strong>LSSI-CE</strong>), el <strong>Reglamento (UE) 2016/679 (RGPD)</strong>, la Directiva ePrivacy 2002/58/CE y los criterios de la <strong>Agencia Española de Protección de Datos (AEPD)</strong> (botones de <em>Aceptar</em> y <em>Rechazar</em> al mismo nivel visual, sin casillas premarcadas obligatorias para cookies no esenciales y conservación máxima del consentimiento por 12 meses).</li>
        <li><strong>Sudamérica:</strong> La <strong>LGPD de Brasil (Lei N° 13.709/2018)</strong> y las legislaciones de protección de datos personales de <strong>Argentina, Bolivia, Chile, Colombia, Ecuador, Guyana, Paraguay, Perú, Surinam, Uruguay y Venezuela</strong>.</li>
      </ul>

      <h3>3. Inventario detallado de cookies y almacenamiento utilizado en Agua Segura</h3>
      <div class="as-matrix-table-wrap">
        <table class="as-matrix-table" aria-label="Inventario técnico de cookies y almacenamiento local">
          <thead>
            <tr style="background:var(--color-blanco-hueso);">
              <th>Nombre / Clave</th>
              <th>Tipo y Categoría</th>
              <th>Proveedor</th>
              <th>Duración</th>
              <th>Finalidad exacta</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>aguasegura_cookie_consent_v1</code></td>
              <td>Cookie + LocalStorage<br><strong>Técnica / Esencial</strong></td>
              <td>Propia (aguasegura.org)</td>
              <td>12 meses</td>
              <td>Guarda tu decisión sobre aceptación, rechazo o configuración personalizada de cookies para no volver a mostrarte el popout en cada página.</td>
            </tr>
            <tr>
              <td><code>aguasegura_session_uid_v1</code></td>
              <td>LocalStorage<br><strong>Técnica / Esencial</strong></td>
              <td>Propia (aguasegura.org)</td>
              <td>Sesión activa</td>
              <td>Mantiene autenticada la sesión del usuario o colaborador de país mientras navega por el Panel Editorial o Mi Cuenta.</td>
            </tr>
            <tr>
              <td><code>aguasegura_db_v1_puntos_mapa_cache</code></td>
              <td>LocalStorage<br><strong>Técnica / Rendimiento</strong></td>
              <td>Propia (aguasegura.org)</td>
              <td>Hasta nueva versión del mapa</td>
              <td>Almacena en caché local los marcadores geográficos de proyectos y políticas para que el mapa Leaflet cargue al instante y ahorre datos móviles.</td>
            </tr>
            <tr>
              <td><code>aguasegura_visitante_conocido</code></td>
              <td>Cookie HTTP<br><strong>Preferencias</strong></td>
              <td>Propia (aguasegura.org)</td>
              <td>12 meses</td>
              <td>Recuerda si es tu primera visita al portal para no redirigirte nuevamente a la portada de recepción (<code>/bienvenida.html</code>).</td>
            </tr>
            <tr>
              <td><code>aguasegura_db_v1_noticias_guardadas</code></td>
              <td>LocalStorage<br><strong>Preferencias</strong></td>
              <td>Propia (aguasegura.org)</td>
              <td>Persistente</td>
              <td>Guarda en tu propio navegador las noticias e historias que marcaste con el botón "Guardar" (Bookmark).</td>
            </tr>
            <tr>
              <td>Reproductor YouTube Embebido</td>
              <td>Cookies de Terceros<br><strong>Multimedia</strong></td>
              <td>Google Ireland Ltd / YouTube</td>
              <td>Sesión / Hasta 6 meses</td>
              <td>Se emplea únicamente en la página de Biblioteca cuando se reproduce el video documental de fondo sobre recursos hídricos.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>4. Panel en vivo: Revisa, modifica o revoca tu consentimiento de cookies</h3>
      <p>De conformidad con el RGPD y la LGPD, retirar o cambiar tu consentimiento debe ser tan fácil como otorgarlo. Desde este panel interactivo puedes verificar el estado actual de tus cookies en este navegador y cambiarlo con un solo clic:</p>

      <div class="as-legal-interactive-box" id="cookies-live-manager-box">
        <!-- Se hidrata dinámicamente en inicializarLegal() -->
      </div>

      <h3>5. Cómo gestionar o bloquear cookies desde tu navegador</h3>
      <p>Además de nuestro panel interactivo, puedes bloquear o eliminar las cookies instaladas en tu equipo configurando las opciones de tu navegador web:</p>
      <ul>
        <li><strong>Google Chrome:</strong> Configuración → Privacidad y seguridad → Cookies y otros datos de sitios.</li>
        <li><strong>Mozilla Firefox:</strong> Ajustes → Privacidad &amp; Seguridad → Protección contra el rastreo mejorada y Cookies.</li>
        <li><strong>Safari (macOS / iOS):</strong> Ajustes → Safari → Privacidad y seguridad → Bloquear todas las cookies.</li>
        <li><strong>Microsoft Edge:</strong> Configuración → Cookies y permisos del sitio → Administrar y eliminar cookies.</li>
      </ul>
    `
  },
  moderacion: {
    titulo: 'Política de Moderación Editorial, Verificación de Fuentes e IA',
    subtitulo:
      'Estándares de rigor científico, trazabilidad documental, Regla de Evidencia (-5 a +5), transparencia en Inteligencia Artificial y derecho de rectificación para toda Sudamérica y Europa',
    actualizado: 'Noviembre 2026',
    cuerpoHtml: `
      <h3>1. Principio de rigor y trazabilidad documental</h3>
      <p><strong>Agua Segura (aguasegura.org)</strong> opera como un observatorio comparativo de políticas públicas y proyectos de ingeniería e innovación social del agua. Para garantizar la confianza de ciudadanos, alcaldías, ministerios, universidades y organismos internacionales, <strong>ningún punto en el mapa ni movimiento en la barra de adopción regional se publica como rumor o opinión sin respaldo</strong>.</p>

      <h3>2. Jerarquía y clasificación de fuentes admitidas</h3>
      <p>Todo registro cargado en el sistema (identificado con un código único como <code>PRY-BO-0001</code> para Proyectos o <code>POL-PE-0001</code> para Políticas) debe enlazar al menos una fuente verificable perteneciente a las siguientes categorías:</p>
      <ul>
        <li><strong>Fuentes Primarias Oficiales (Nivel A):</strong> Gacetas y boletines oficiales de los Estados sudamericanos, leyes nacionales, decretos supremos, ordenanzas municipales, resoluciones de entes reguladores de agua potable y saneamiento (ej. SUNASS en Perú, ANA en Brasil, DGA en Chile, MMAyA en Bolivia, MinAmbiente en Colombia) y estadísticas de ONU-Agua / OMS-UNICEF (JMP).</li>
        <li><strong>Fuentes Técnicas y Académicas (Nivel B):</strong> Memorias técnicas de proyectos ejecutados, artículos científicos revisados por pares, informes de universidades públicas o privadas, y reportes auditados de fideicomisos o fondos de agua (ej. FONAG, ASA Brasil).</li>
        <li><strong>Fuentes Comunitarias y Periodísticas Verificadas (Nivel C):</strong> Crónicas y reportes de cooperativas de agua, juntas vecinales o medios periodísticos reconocidos que incluyan ubicación geográfica precisa, fotografías de la obra o sistema en terreno y entidad responsable contactable.</li>
      </ul>

      <h3>3. La "Regla de Evidencia" en la Barra de Adopción Regional (Niveles 0 a 4 / Escala -5 a +5)</h3>
      <p>Para evitar sesgos políticos o valoraciones arbitrarias en nuestro comparador estilo <em>Ground News</em> y en el índice de la página de Países, el sistema informático de Agua Segura aplica una validación obligatoria denominada <strong>Regla de Evidencia</strong>:</p>
      <ul>
        <li><strong>Nivel 0 (Puntaje -5 a -3 · Sin acción registrada):</strong> No existen aún proyectos piloto ni marcos normativos verificados en la base de datos para esa solución en el país.</li>
        <li><strong>Nivel 1 (Puntaje 0 · En análisis) y Nivel 2 (Puntaje +1 a +2 · En piloto):</strong> Requieren al menos un estudio técnico o un proyecto piloto comunitario/municipal verificado en ejecución o finalizado.</li>
        <li><strong>Nivel 3 (Puntaje +3 a +4 · Implementado) y Nivel 4 (Puntaje +5 · Referente Regional):</strong> El software <strong>bloquea automáticamente</strong> el ascenso de cualquier país a Nivel 3 o Nivel 4 si el editor no vincula al menos un Proyecto (<code>PRY</code>) o Política Pública vigente (<code>POL</code>) previamente verificado y publicado como evidencia empírica.</li>
      </ul>

      <h3>4. Flujo de moderación en 4 etapas y registro de auditoría inmutable</h3>
      <ol>
        <li><strong>Envío por Colaborador Territorial:</strong> Un usuario con rol verificado de <em>Colaborador de País</em> carga un proyecto, política o documento desde el Panel Editorial con sus coordenadas y fuente. El registro ingresa con estado <code>en_revision</code> (no visible aún en el mapa público).</li>
        <li><strong>Verificación Editorial Cruzada:</strong> Un <em>Editor Regional</em> o <em>Administrador</em> comprueba la autenticidad del enlace oficial, la exactitud de las coordenadas geográficas y la neutralidad técnica de la redacción.</li>
        <li><strong>Publicación y Etiqueta [VERIFICAR]:</strong> Al aprobarse, pasa a estado <code>publicado</code> y se actualiza la versión de caché del mapa. Si una cifra macroeconómica o estadística global está en proceso de actualización anual por parte del organismo internacional emisor, se señala públicamente con la etiqueta preventiva <code>[VERIFICAR]</code>.</li>
        <li><strong>Trazabilidad en <code>adopciones_historial</code> y <code>auditoria</code>:</strong> Cada aprobación o cambio de nivel de un país queda grabado con fecha, hora, nivel anterior, nivel nuevo, código de evidencia y nombre del editor responsable.</li>
      </ol>

      <h3>5. Transparencia en el uso de Inteligencia Artificial (Cumplimiento EU AI Act y Ética Algorítmica)</h3>
      <p>En cumplimiento con las obligaciones de transparencia del <strong>Reglamento Europeo de Inteligencia Artificial (EU AI Act — Reglamento UE 2024/1689)</strong> y las recomendaciones de ética de IA de UNESCO para América Latina:</p>
      <ul>
        <li>Declaramos explícitamente que el <strong>Informe Semanal de los Miércoles</strong> que aparece en la sección <a href="/paises.html">Países</a> es asistido por modelos de Inteligencia Artificial que sintetizan los proyectos, políticas y puntajes cargados durante la semana.</li>
        <li><strong>Supervisión Humana Obligatoria (Human-in-the-loop):</strong> Ningún informe generado por la IA se publica de manera automática. Todo corte semanal se genera primero como borrador privado y requiere la revisión, edición y aprobación expresa de la Dirección Editorial de Agua Segura antes de hacerse público.</li>
      </ul>

      <h3>6. Moderación de comentarios comunitarios y Mecanismo de Notificación y Acción (DSA Europeo / Derecho de Rectificación)</h3>
      <p>Los comentarios publicados al pie de las noticias y las historias enviadas por lectores están sujetos a moderación para preservar un debate técnico y constructivo. Se retirarán aquellos comentarios que contengan insultos, desinformación sanitaria peligrosa, spam comercial o datos personales de terceros sin autorización.</p>
      <p>Conforme al <strong>Reglamento de Servicios Digitales de la Unión Europea (DSA)</strong> y al derecho constitucional de rectificación y respuesta vigente en las legislaciones de Sudamérica, cualquier ciudadano, institución o gobierno que detecte un dato inexacto, desactualizado o erróneo en una ficha puede:</p>
      <ul>
        <li>Pulsar el botón <strong>"⚠️ Reportar un error en esta ficha"</strong> presente al pie de cada noticia e historia.</li>
        <li>Utilizar nuestro canal oficial de rectificación en <a href="/contacto.html?motivo=error_ficha">Contacto → Reportar un error en una ficha</a> adjuntando el código de la iniciativa (ej. <code>PRY-BO-0001</code>) y el documento oficial respaldatorio. Nuestro comité editorial se compromete a revisar y resolver toda solicitud fundada en un plazo máximo de <strong>72 horas hábiles</strong>.</li>
      </ul>
    `
  }
};

function renderGestorCookiesEnVivo(): string {
  const actual = obtenerPreferenciasCookies();
  const estadoTexto = actual
    ? `Consentimiento registrado el ${new Date(actual.fechaConsentimiento).toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })} (Versión ${actual.versionPolitica})`
    : 'Aún no has guardado una preferencia personalizada (solo cookies técnicas activas por defecto).';

  return `
    <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem;margin-bottom:1rem;">
      <div>
        <strong style="font-size:1.02rem;color:var(--color-azul-profundo);">🍪 Estado actual de tus cookies en este navegador</strong>
        <div style="font-size:0.84rem;color:var(--color-texto-secundario);margin-top:0.2rem;">
          ${escaparTexto(estadoTexto)}
        </div>
      </div>
      <span class="as-badge ${actual ? 'as-badge--avance' : 'as-badge--politica'}">
        ${actual ? '✓ Preferencia guardada' : '⏳ Pendiente de elección'}
      </span>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(180px, 1fr));gap:0.75rem;margin-bottom:1.15rem;font-size:0.84rem;">
      <div style="padding:0.65rem 0.85rem;background:#ffffff;border:1px solid var(--color-borde);border-radius:8px;">
        <strong>1. Técnicas / Esenciales:</strong><br>
        <span style="color:var(--color-verde-agua);font-weight:700;">● Siempre activas</span>
      </div>
      <div style="padding:0.65rem 0.85rem;background:#ffffff;border:1px solid var(--color-borde);border-radius:8px;">
        <strong>2. Preferencias:</strong><br>
        <span style="color:${actual?.preferencias ? 'var(--color-verde-agua)' : 'var(--color-texto-secundario)'};font-weight:700;">
          ${actual?.preferencias ? '● Permitidas' : '○ Desactivadas'}
        </span>
      </div>
      <div style="padding:0.65rem 0.85rem;background:#ffffff;border:1px solid var(--color-borde);border-radius:8px;">
        <strong>3. Analítica Anónima:</strong><br>
        <span style="color:${actual?.analiticas ? 'var(--color-verde-agua)' : 'var(--color-texto-secundario)'};font-weight:700;">
          ${actual?.analiticas ? '● Permitidas' : '○ Desactivadas'}
        </span>
      </div>
      <div style="padding:0.65rem 0.85rem;background:#ffffff;border:1px solid var(--color-borde);border-radius:8px;">
        <strong>4. Multimedia (YouTube):</strong><br>
        <span style="color:${actual?.multimedia ? 'var(--color-verde-agua)' : 'var(--color-texto-secundario)'};font-weight:700;">
          ${actual?.multimedia ? '● Permitidas' : '○ Desactivadas'}
        </span>
      </div>
    </div>

    <div style="display:flex;flex-wrap:wrap;gap:0.65rem;">
      <button type="button" class="as-btn as-btn--primary as-btn--sm" id="legal-btn-accept-all">
        ✓ Aceptar todas
      </button>
      <button type="button" class="as-btn as-btn--secondary as-btn--sm" id="legal-btn-reject-opt">
        Rechazar no esenciales
      </button>
      <button type="button" class="as-btn as-btn--secondary as-btn--sm" id="legal-btn-open-modal">
        ⚙️ Abrir configurador detallado
      </button>
      <button type="button" class="as-btn as-btn--sm" id="legal-btn-revoke" style="background:var(--color-espectro-izq-bg);color:var(--color-espectro-izq);border:1px solid rgba(200,85,61,0.35);">
        🗑️ Revocar y borrar cookie de consentimiento
      </button>
    </div>
  `;
}

function inicializarLegal(): void {
  montarHeader('');
  montarFooter({ mostrarBandaSuscripcion: false });

  const mainEl = document.getElementById('app-main');
  if (!mainEl) return;

  const docType = document.body.getAttribute('data-legal-doc') || 'terminos';
  const doc = DOCUMENTOS_LEGALES[docType] || DOCUMENTOS_LEGALES.terminos;

  mainEl.innerHTML = `
    <section class="as-section">
      <div class="as-container">
        <div class="as-legal-doc-card">
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:1.5rem;">
            <a href="/terminos.html" class="as-btn ${docType === 'terminos' ? 'as-btn--primary' : 'as-btn--secondary'} as-btn--sm">Términos y condiciones</a>
            <a href="/privacidad.html" class="as-btn ${docType === 'privacidad' ? 'as-btn--primary' : 'as-btn--secondary'} as-btn--sm">Política de privacidad</a>
            <a href="/cookies.html" class="as-btn ${docType === 'cookies' ? 'as-btn--primary' : 'as-btn--secondary'} as-btn--sm">Política de cookies</a>
            <a href="/moderacion.html" class="as-btn ${docType === 'moderacion' ? 'as-btn--primary' : 'as-btn--secondary'} as-btn--sm">Moderación y fuentes</a>
          </div>

          <article class="as-card" style="padding:2.5rem;">
            <span class="as-eyebrow">MARCO LEGAL INTERNACIONAL (SUDAMÉRICA · ESPAÑA · UNIÓN EUROPEA) · ACTUALIZADO: ${doc.actualizado}</span>
            <h1>${doc.titulo}</h1>
            <p style="color:var(--color-texto-secundario);font-size:1.05rem;margin:0.5rem 0 2rem;">
              ${doc.subtitulo}
            </p>
            <div class="as-story-body">
              ${doc.cuerpoHtml}
            </div>
          </article>
        </div>
      </div>
    </section>
  `;

  // Hidratar gestor en vivo si estamos en /cookies.html
  const cookiesManagerBox = document.getElementById('cookies-live-manager-box');
  const actualizarCajaCookies = () => {
    if (!cookiesManagerBox) return;
    cookiesManagerBox.innerHTML = renderGestorCookiesEnVivo();

    document.getElementById('legal-btn-accept-all')?.addEventListener('click', () => {
      guardarPreferenciasCookies({ preferencias: true, analiticas: true, multimedia: true });
      actualizarCajaCookies();
    });

    document.getElementById('legal-btn-reject-opt')?.addEventListener('click', () => {
      guardarPreferenciasCookies({ preferencias: false, analiticas: false, multimedia: false });
      actualizarCajaCookies();
    });

    document.getElementById('legal-btn-open-modal')?.addEventListener('click', () => {
      abrirModalConfiguracionCookies();
    });

    document.getElementById('legal-btn-revoke')?.addEventListener('click', () => {
      revocarConsentimientoCookies();
      actualizarCajaCookies();
      abrirModalConfiguracionCookies();
    });
  };

  if (cookiesManagerBox) {
    actualizarCajaCookies();
    window.addEventListener('aguasegura:cookies-actualizadas', actualizarCajaCookies);
  }

  // Evento de borrado directo de correo en /privacidad.html
  const privacyForm = document.getElementById('privacy-remove-email-form') as HTMLFormElement | null;
  const privacyFeedback = document.getElementById('privacy-remove-feedback');
  privacyForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(privacyForm);
    const correo = String(fd.get('correo') || '').trim();
    if (!correo) return;
    const res = eliminarSuscripcionYDatosPorCorreo(correo);
    if (privacyFeedback) {
      privacyFeedback.innerHTML = `
        <div class="as-alert as-alert--success" style="margin-top:0.85rem;">
          ✅ El correo <strong>${escaparTexto(correo)}</strong> fue eliminado correctamente (${res.eliminados.join(', ') || 'Dado de baja'}).
        </div>
      `;
    }
    privacyForm.reset();
  });
}

document.addEventListener('DOMContentLoaded', inicializarLegal);
