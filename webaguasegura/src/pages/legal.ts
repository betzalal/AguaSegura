/**
 * ============================================================================
 * ARCHIVO: src/pages/legal.ts
 * PROPOSITO: Controlador reutilizable para las 4 páginas legales obligatorias
 *            (Parte 1.11 del Documento Maestro, Regla 5 de no repetir vistas):
 *            - Términos de uso (/terminos.html)
 *            - Política de privacidad (/privacidad.html)
 *            - Política de cookies (/cookies.html)
 *            - Política de moderación y fuentes (/moderacion.html)
 * ============================================================================
 */

import '../styles/compartido.css';
import './legal.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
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
    subtitulo: 'Reglas de publicación, licencia abierta y responsabilidad en aguasegura.org',
    actualizado: 'Octubre 2026',
    cuerpoHtml: `
      <h3>1. Propósito del Portal Agua Segura</h3>
      <p><strong>Agua Segura (aguasegura.org)</strong> es un observatorio abierto que reúne, ordena y comparte información sobre proyectos, políticas públicas, estudios e historias vinculadas a la seguridad hídrica en Sudamérica y el mundo.</p>
      <h3>2. Reglas de publicación para colaboradores</h3>
      <p>Los usuarios con rol de <strong>Colaborador de País</strong> o superior se comprometen a publicar únicamente información veraz, respaldada por fuentes oficiales, académicas, comunitarias o periodísticas verificables. Todo envío entra inicialmente en estado <code>en_revision</code> antes de su publicación pública.</p>
      <h3>3. Licencia de uso de datos y textos</h3>
      <p>Salvo que se indique lo contrario en un documento específico de terceros, los textos, fichas y resúmenes de Agua Segura se publican bajo licencia <strong>Creative Commons Atribución 4.0 Internacional (CC BY 4.0)</strong>. Puedes compartir, copiar y adaptar el material citando a <em>aguasegura.org</em> y la fuente original.</p>
      <h3>4. Derecho a retirar o rectificar contenido</h3>
      <p>Agua Segura se reserva el derecho de archivar, corregir o retirar cualquier publicación que carezca de sustento documental, vulnere derechos de terceros o incumpla nuestra Política de Moderación.</p>
      <h3>5. Deslinde de emergencias</h3>
      <p>La información publicada tiene fines educativos, comparativos y de articulación institucional. Agua Segura no constituye un servicio de emergencias sanitarias ni de protección civil.</p>
    `
  },
  privacidad: {
    titulo: 'Política de Privacidad y Protección de Datos',
    subtitulo: 'Qué datos guardamos, para qué los usamos y cómo puedes borrar tu cuenta o correo en cualquier momento',
    actualizado: 'Octubre 2026',
    cuerpoHtml: `
      <h3>1. Datos que recopilamos</h3>
      <p>Recopilamos únicamente los datos estrictamente necesarios según tu forma de interactuar con Agua Segura:</p>
      <ul>
        <li><strong>Suscriptores del boletín:</strong> Nombre, apellido, correo electrónico, país (opcional) y constancia de consentimiento explícito.</li>
        <li><strong>Usuarios registrados y colaboradores:</strong> Nombre, apellido, correo electrónico, país, institución (opcional) y registro de contribuciones en la plataforma.</li>
        <li><strong>Formulario de contacto:</strong> Nombre, correo electrónico, motivo y mensaje para responder a tu consulta.</li>
      </ul>
      <h3>2. Finalidad del tratamiento</h3>
      <p>Tus datos se utilizan exclusivamente para gestionar tu cuenta en el observatorio, atribuir la autoría de tus publicaciones como colaborador, enviarte novedades hídricas si te suscribiste voluntariamente, y responder tus consultas.</p>
      <h3>3. Cómo borrar tu cuenta o dar de baja tu correo electrónico</h3>
      <p>Respetamos tu soberanía sobre tus datos personales. En cualquier momento puedes:</p>
      <ul>
        <li>Entrar a <a href="/cuenta.html">Mi cuenta</a> y pulsar <strong>"Borrar mi cuenta definitivamente"</strong>.</li>
        <li>Usar nuestra herramienta directa de <a href="/cuenta.html#baja-correo">Autogestión de Baja de Correo</a> o el formulario integrado a continuación sin necesidad de contraseña para eliminar tu email de nuestras listas de suscripción y contacto de forma inmediata.</li>
      </ul>
      <div style="margin-top:1.75rem;padding:1.5rem;border:1px solid var(--color-borde);background:var(--color-blanco-hueso);border-radius:var(--radius-md);">
        <h4 style="margin-bottom:0.5rem;">🗑️ Formulario directo para dar de baja o borrar mi correo electrónico</h4>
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
    subtitulo: 'Uso transparente de almacenamiento técnico para el funcionamiento del mapa y tu sesión',
    actualizado: 'Octubre 2026',
    cuerpoHtml: `
      <h3>1. ¿Qué tecnologías de almacenamiento utilizamos?</h3>
      <p>Agua Segura utiliza cookies técnicas y almacenamiento local del navegador (<code>localStorage</code>) estrictamente necesarios para:</p>
      <ul>
        <li>Mantener activa tu sesión de usuario (Firebase Authentication).</li>
        <li>Guardar en caché la capa liviana de puntos del mapa (<code>puntos_mapa</code> con control de versión <code>versionMapa</code>) para que el mapa cargue rápido y consuma menos datos en tu dispositivo.</li>
      </ul>
      <h3>2. Sin rastreo publicitario invasivo</h3>
      <p>No vendemos datos a terceros ni utilizamos cookies de seguimiento publicitario comportamental.</p>
    `
  },
  moderacion: {
    titulo: 'Política de Moderación y Verificación de Fuentes',
    subtitulo: 'Estándares editoriales para el mapa y la barra de adopción regional',
    actualizado: 'Octubre 2026',
    cuerpoHtml: `
      <h3>1. Revisión editorial previa</h3>
      <p>Ningún proyecto, política, historia comunitaria o documento subido por un visitante o colaborador se publica de forma directa sin pasar por la revisión de un Editor Regional o Administrador.</p>
      <h3>2. Regla de Evidencia en la Barra de Adopción</h3>
      <p>Para evitar que el comparador regional ("Ground News del agua") se llene de opiniones subjetivas, rige la <strong>Regla de Evidencia</strong>: ningún país puede ser clasificado en <strong>Nivel 3 (Implementado)</strong> ni <strong>Nivel 4 (Referente)</strong> en una idea sin tener al menos un Proyecto o una Política Pública verificada y publicada como sustento.</p>
      <h3>3. Historial y Auditoría</h3>
      <p>Cada cambio en el nivel de adopción de un país queda registrado en la colección inmutable <code>adopciones_historial</code> indicando el nivel anterior, el nivel nuevo, el motivo, la evidencia asociada y el editor responsable.</p>
    `
  }
};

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
        <div style="max-width:860px;margin:0 auto;">
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:1.5rem;">
            <a href="/terminos.html" class="as-btn ${docType === 'terminos' ? 'as-btn--primary' : 'as-btn--secondary'} as-btn--sm">Términos y condiciones</a>
            <a href="/privacidad.html" class="as-btn ${docType === 'privacidad' ? 'as-btn--primary' : 'as-btn--secondary'} as-btn--sm">Política de privacidad</a>
            <a href="/cookies.html" class="as-btn ${docType === 'cookies' ? 'as-btn--primary' : 'as-btn--secondary'} as-btn--sm">Política de cookies</a>
            <a href="/moderacion.html" class="as-btn ${docType === 'moderacion' ? 'as-btn--primary' : 'as-btn--secondary'} as-btn--sm">Moderación y fuentes</a>
          </div>

          <article class="as-card" style="padding:2.5rem;">
            <span class="as-eyebrow">DOCUMENTACIÓN LEGAL · ÚLTIMA ACTUALIZACIÓN: ${doc.actualizado}</span>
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

