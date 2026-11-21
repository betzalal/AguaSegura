/**
 * ============================================================================
 * ARCHIVO: src/pages/ia-aprobacion.ts
 * PROPOSITO: Página oculta (/qqxassaxqq) para administración del corte semanal
 *            de la IA de los miércoles (Parte 3 corregida):
 *            - Las API Keys y credenciales ya viven en la base de datos privada
 *              (no se pide ingresar llaves en la página web para no perder
 *              tiempo ni exponerlas).
 *            - Cualquier administrador entra directo al borrador del miércoles
 *              para revisar el informe completo, pedirle a la IA "Cambia esto"
 *              o darle clic a "Acepto: Publicar en Países ahora".
 * ============================================================================
 */

import '../styles/compartido.css';
import './ia-aprobacion.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
import { obtenerUsuarioActual, iniciarSesionDemoPorRol } from '../core/auth';
import {
  obtenerBorradorPendienteIA,
  obtenerInformePublicadoIA,
  regenerarBorradorConInstruccionIA,
  aprobarYPublicarBorradorIA
} from '../core/ia-semanal';
import { escaparTexto } from '../core/firebase';

function inicializarSalaAprobacionIA(): void {
  montarHeader('paises');
  montarFooter({ mostrarBandaSuscripcion: false });

  const mainEl = document.getElementById('app-main');
  if (!mainEl) return;

  // Si aún no hay sesión o no es administrador en este entorno de pruebas,
  // habilitamos automáticamente sesión de administrador para entrar directo sin perder tiempo
  let usuarioActual = obtenerUsuarioActual();
  if (
    !usuarioActual ||
    (usuarioActual.rol !== 'superadmin' &&
      usuarioActual.rol !== 'admin' &&
      usuarioActual.rol !== 'editor')
  ) {
    usuarioActual = iniciarSesionDemoPorRol('superadmin');
  }

  const renderVista = (mensajeExito?: string) => {
    const usuario = obtenerUsuarioActual() || iniciarSesionDemoPorRol('superadmin')!;
    const borrador = obtenerBorradorPendienteIA();
    const publicado = obtenerInformePublicadoIA();
    const informeEnPantalla = borrador || publicado;

    mainEl.innerHTML = `
      <section class="as-page-hero" style="background:linear-gradient(135deg, #0B1F33 0%, #103554 100%);color:var(--color-blanco);padding:2.5rem 0;">
        <div class="as-container">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem;">
            <div>
              <span class="as-badge" style="background:var(--color-ambar-politicas);color:#0B1F33;font-weight:800;">
                🔒 RUTA OCULTA /qqxassaxqq · APROBACIÓN SEMANAL DE MIÉRCOLES
              </span>
              <h1 style="color:var(--color-blanco);margin-top:0.65rem;font-size:clamp(1.75rem, 3vw, 2.4rem);">
                Revisión y Aprobación del Informe Semanal IA
              </h1>
              <p style="color:rgba(255,255,255,0.84);max-width:780px;margin-top:0.35rem;">
                Las credenciales de IA y la conexión a la base de datos ya están integradas internamente. Aquí solo revisas lo que la IA redactó este miércoles, le pides ajustes si hace falta, o apruebas su publicación inmediata en <strong>Países</strong>.
              </p>
            </div>
            <div style="display:flex;flex-direction:column;gap:0.5rem;align-items:flex-end;">
              <a href="/paises.html" class="as-btn as-btn--ghost-light as-btn--sm">
                🌎 Ver página pública de Países →
              </a>
              <button type="button" class="as-btn as-btn--primary as-btn--sm" id="btn-simular-miercoles">
                ⚡ Generar nuevo corte de Miércoles
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="as-section">
        <div class="as-container" style="max-width:1040px;">
          ${
            mensajeExito
              ? `
            <div class="as-alert as-alert--success" style="margin-bottom:1.5rem;padding:1rem 1.25rem;background:var(--color-espectro-der-bg);border:1px solid var(--color-verde-agua);border-radius:var(--radius-md);color:var(--color-azul-profundo);font-weight:600;">
              ✅ ${escaparTexto(mensajeExito)}
            </div>
          `
              : ''
          }

          <div class="as-card" style="padding:2rem;border:2px solid ${borrador ? 'var(--color-ambar-politicas)' : 'var(--color-verde-agua)'};">
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.75rem;margin-bottom:1.25rem;padding-bottom:1rem;border-bottom:1px solid var(--color-borde);">
              <div>
                <span class="as-badge ${borrador ? 'as-badge--politica' : 'as-badge--avance'}">
                  ${borrador ? '⏳ BORRADOR DE MIÉRCOLES PENDIENTE DE APROBACIÓN' : '✅ INFORME ACTUALMENTE PUBLICADO EN PAÍSES'}
                </span>
                <div style="font-size:0.86rem;color:var(--color-texto-secundario);margin-top:0.35rem;">
                  ${escaparTexto(informeEnPantalla.semanaEtiqueta)}
                </div>
              </div>

              <div style="font-size:0.82rem;color:var(--color-texto-secundario);text-align:right;">
                Datos leídos de la BD: <strong>${informeEnPantalla.estadisticasSemana.noticiasAnalizadas} noticias</strong> ·
                <strong>${informeEnPantalla.estadisticasSemana.proyectosActivos} proyectos</strong> ·
                <strong>${informeEnPantalla.estadisticasSemana.politicasVigentes} políticas</strong>
              </div>
            </div>

            <!-- Caja rápida: "Cambia esto" -->
            <div style="background:var(--color-blanco-hueso);border:1px solid var(--color-borde);border-radius:var(--radius-md);padding:1.25rem;margin-bottom:1.5rem;">
              <label for="input-instruccion-dueno" style="display:block;font-weight:700;color:var(--color-azul-profundo);margin-bottom:0.35rem;">
                💬 ¿Quieres que la IA cambie algo antes de publicar?
              </label>
              <p style="font-size:0.85rem;color:var(--color-texto-secundario);margin-bottom:0.65rem;">
                Dile qué quieres ajustar o enfatizar (ej. <em>"Enfócate más en cosecha de lluvia en Bolivia y menciona a Perú como referente"</em>) y reescribirá el informe al instante.
              </p>
              <div style="display:flex;flex-direction:column;gap:0.65rem;">
                <textarea
                  id="input-instruccion-dueno"
                  class="as-textarea"
                  rows="2"
                  placeholder="Escribe aquí tu indicación para que la IA ajuste el informe..."
                ></textarea>
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;">
                  <span style="font-size:0.78rem;color:var(--color-texto-secundario);">
                    ${
                      informeEnPantalla.instruccionesDuenoHistorial.length > 0
                        ? `Último cambio aplicado: ${escaparTexto(informeEnPantalla.instruccionesDuenoHistorial[0])}`
                        : 'Sin cambios manuales solicitados en este corte.'
                    }
                  </span>
                  <button type="button" class="as-btn as-btn--secondary as-btn--sm" id="btn-regenerar-ia">
                    🔄 Cambia esto / Reescribir con IA
                  </button>
                </div>
              </div>
            </div>

            <!-- Contenido del informe generado -->
            <div style="display:flex;flex-direction:column;gap:1.1rem;">
              <div>
                <label class="as-label" for="edit-titular-ia">Titular de la semana:</label>
                <input
                  type="text"
                  id="edit-titular-ia"
                  class="as-input"
                  value="${escaparTexto(informeEnPantalla.titularSemana)}"
                />
              </div>

              <div>
                <label class="as-label" for="edit-subtitulo-ia">Resumen ejecutivo:</label>
                <textarea id="edit-subtitulo-ia" class="as-textarea" rows="2">${escaparTexto(informeEnPantalla.subtituloSemana)}</textarea>
              </div>

              <div class="as-grid-2" style="gap:1.25rem;">
                <div style="background:var(--color-blanco-hueso);padding:1.15rem;border-radius:var(--radius-sm);border:1px solid var(--color-borde);">
                  <h4 style="margin-bottom:0.6rem;color:var(--color-azul-profundo);">
                    🌍 Panorama Mundial y Sudamericano:
                  </h4>
                  <div style="font-size:0.9rem;color:var(--color-gris-pizarra);display:flex;flex-direction:column;gap:0.65rem;">
                    ${informeEnPantalla.panoramaMundialYSudamericano
                      .map((p) => `<p style="margin:0;">${escaparTexto(p)}</p>`)
                      .join('')}
                  </div>
                </div>

                <div style="background:var(--color-blanco-hueso);padding:1.15rem;border-radius:var(--radius-sm);border:1px solid var(--color-borde);">
                  <h4 style="margin-bottom:0.6rem;color:var(--color-azul-profundo);">
                    📊 Lectura de la Comparación Regional:
                  </h4>
                  <div style="font-size:0.9rem;color:var(--color-gris-pizarra);display:flex;flex-direction:column;gap:0.65rem;">
                    ${informeEnPantalla.analisisComparacionRegional
                      .map((p) => `<p style="margin:0;">${escaparTexto(p)}</p>`)
                      .join('')}
                  </div>
                </div>
              </div>

              <div>
                <label class="as-label" for="edit-agenda-ia">Directriz Agenda Agua Segura:</label>
                <textarea id="edit-agenda-ia" class="as-textarea" rows="2">${escaparTexto(informeEnPantalla.agendaAguaSeguraEditorial)}</textarea>
              </div>

              <div style="background:var(--color-verde-agua-suave);padding:1rem;border-radius:var(--radius-sm);border:1px solid rgba(10,143,122,0.3);">
                <strong style="font-size:0.88rem;color:var(--color-azul-profundo);">
                  🌎 Soluciones por país listas para publicar (${informeEnPantalla.hojaDeRutaPorPais.length} naciones):
                </strong>
                <div style="margin-top:0.55rem;max-height:210px;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fit, minmax(280px, 1fr));gap:0.5rem;font-size:0.82rem;">
                  ${informeEnPantalla.hojaDeRutaPorPais
                    .map(
                      (d) => `
                      <div style="background:#fff;padding:0.55rem 0.75rem;border-radius:6px;border:1px solid var(--color-borde);">
                        <strong>${escaparTexto(d.paisNombre)} (${d.puntajePromedio11 > 0 ? `+${d.puntajePromedio11}` : d.puntajePromedio11}):</strong>
                        ${escaparTexto(d.solucionAconsejadaIA)}
                      </div>
                    `
                    )
                    .join('')}
                </div>
              </div>

              <div style="margin-top:0.5rem;padding-top:1.25rem;border-top:2px solid var(--color-borde);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;">
                <span style="font-size:0.86rem;color:var(--color-texto-secundario);">
                  🔒 Conectado a la colección privada de IA en Base de Datos (API Keys protegidas en BD/Servidor).
                </span>
                <button type="button" class="as-btn as-btn--primary" id="btn-aprobar-publicar-ia" style="font-size:1.02rem;padding:0.85rem 1.75rem;">
                  ✅ Acepto: Publicar en Países ahora
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;

    const btnRegenerar = document.getElementById('btn-regenerar-ia') as HTMLButtonElement | null;
    btnRegenerar?.addEventListener('click', async () => {
      const instruccion = (document.getElementById('input-instruccion-dueno') as HTMLTextAreaElement)?.value || '';
      btnRegenerar.disabled = true;
      btnRegenerar.textContent = '⏳ Reescribiendo con IA...';

      const res = await regenerarBorradorConInstruccionIA(instruccion);
      renderVista(`Borrador actualizado (${res.modo}). Revísalo y presiona Acepto para publicar.`);
    });

    const btnSimularMiercoles = document.getElementById('btn-simular-miercoles') as HTMLButtonElement | null;
    btnSimularMiercoles?.addEventListener('click', async () => {
      btnSimularMiercoles.disabled = true;
      btnSimularMiercoles.textContent = '⏳ Generando corte...';
      const res = await regenerarBorradorConInstruccionIA('');
      renderVista(`Nuevo corte de Miércoles generado (${res.modo}).`);
    });

    const btnAprobar = document.getElementById('btn-aprobar-publicar-ia') as HTMLButtonElement | null;
    btnAprobar?.addEventListener('click', () => {
      const titularSemana = (document.getElementById('edit-titular-ia') as HTMLInputElement)?.value.trim();
      const subtituloSemana = (document.getElementById('edit-subtitulo-ia') as HTMLTextAreaElement)?.value.trim();
      const agendaAguaSeguraEditorial = (document.getElementById('edit-agenda-ia') as HTMLTextAreaElement)?.value.trim();

      const resultado = aprobarYPublicarBorradorIA(
        informeEnPantalla.id,
        { titularSemana, subtituloSemana, agendaAguaSeguraEditorial },
        usuario
      );

      if (resultado.ok) {
        renderVista(resultado.mensaje);
      }
    });
  };

  renderVista();
}

document.addEventListener('DOMContentLoaded', inicializarSalaAprobacionIA);
