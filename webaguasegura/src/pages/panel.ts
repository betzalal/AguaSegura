/**
 * ============================================================================
 * ARCHIVO: src/pages/panel.ts
 * PROPOSITO: Panel de Colaboradores, Editores y Administradores (Parte 2.1,
 *            Parte 2.2 Modo Editor del Mapa, Parte 2.4 Barra de Adopción con
 *            Regla de Evidencia, y Parte 4 Flujo del Colaborador):
 *            - Pestañas:
 *              1. Cargar Proyecto (+ Mapa Editor para elegir coordenadas + Noticia automática)
 *              2. Cargar Política (+ Mapa Editor + Noticia automática)
 *              3. Revisión Editorial (Aprobar y publicar borradores/en_revision)
 *              4. Adopción e Historial (Actualizar niveles 0-4 con Regla de Evidencia)
 *              5. Organizaciones y Solicitudes de Rol (solo Admin/Superadmin)
 *              6. Registro de Auditoría
 * ============================================================================
 */

import './panel.css';

import { montarMapa } from '../modules/mapa';
import {
  obtenerUsuarioActual,
  iniciarSesionDemoPorRol,
  sincronizarPerfilConBackend
} from '../core/auth';
import { getFirebaseIdToken } from '../core/api';
import {
  puedeAccederAlPanel,
  puedePublicarDirecto,
  puedeGestionarUsuariosYRoles,
  puedeEditarContenido,
  ETIQUETAS_ROL
} from '../core/roles';
import {
  obtenerPaises,
  obtenerIdeas,
  obtenerProyectos,
  obtenerPoliticas,
  crearProyectoConNoticia,
  crearPoliticaConNoticia,
  aprobarContenidoEnRevision,
  actualizarNivelAdopcion,
  obtenerHistorialAdopciones,
  obtenerOrganizaciones,
  cambiarEstadoOrganizacion,
  obtenerSolicitudesRol,
  resolverSolicitudRol,
  obtenerAuditoria,
  crearDocumentoBiblioteca
} from '../core/db';
import { escaparTexto } from '../core/firebase';
import { NivelAdopcion } from '../core/tipos';

export function inicializarPanel(mainEl: HTMLElement): void {

  const params = new URLSearchParams(window.location.search);
  let tabActiva = params.get('tab') || 'nuevo-proyecto';

  const renderPanel = () => {
    const usuario = obtenerUsuarioActual();

    if (!usuario || !puedeAccederAlPanel(usuario)) {
      mainEl.innerHTML = `
        <section class="as-section">
          <div class="as-container">
            <div class="as-card" style="max-width:640px;margin:0 auto;text-align:center;padding:2.5rem;">
              <span class="as-eyebrow">ACCESO RESTRINGIDO</span>
              <h2>Panel de Colaboradores y Editores</h2>
              <p style="color:var(--color-texto-secundario);margin:0.75rem 0 1.5rem;">
                Para entrar al Panel necesitas iniciar sesión con una cuenta que tenga el rol de <strong>Colaborador de País</strong>, <strong>Editor</strong> o <strong>Administrador</strong>.
              </p>
              <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:0.75rem;">
                <button type="button" id="quick-colab-btn" class="as-btn as-btn--primary as-btn--sm">
                  🇧🇴 Probar como Colaborador Bolivia
                </button>
                <button type="button" id="quick-editor-btn" class="as-btn as-btn--secondary as-btn--sm">
                  ✍️ Probar como Editora Regional
                </button>
                <button type="button" id="quick-admin-btn" class="as-btn as-btn--secondary as-btn--sm">
                  👑 Probar como Superadmin
                </button>
              </div>
            </div>
          </div>
        </section>
      `;

      document.getElementById('quick-colab-btn')?.addEventListener('click', () => {
        iniciarSesionDemoPorRol('colaborador_pais');
        renderPanel();
      });
      document.getElementById('quick-editor-btn')?.addEventListener('click', () => {
        iniciarSesionDemoPorRol('editor');
        renderPanel();
      });
      document.getElementById('quick-admin-btn')?.addEventListener('click', () => {
        iniciarSesionDemoPorRol('superadmin');
        renderPanel();
      });
      return;
    }

    const paises = obtenerPaises();
    const paisesPermitidos =
      usuario.rol === 'colaborador_pais'
        ? paises.filter((p) => usuario.paisesAsignados.includes(p.iso2))
        : paises;

    const ideas = obtenerIdeas();
    const todosProyectos = obtenerProyectos({ soloPublicados: false });
    const todasPoliticas = obtenerPoliticas({ soloPublicados: false });
    const pendientesProyectos = todosProyectos.filter((p) => p.estadoPublicacion !== 'publicado');
    const pendientesPoliticas = todasPoliticas.filter((p) => p.estadoPublicacion !== 'publicado');

    mainEl.innerHTML = `
      <section class="as-section" style="padding-top:2rem;">
        <div class="as-container">
          <!-- Cabecera del Panel -->
          <div class="as-card" style="background:var(--color-azul-profundo);color:var(--color-blanco);margin-bottom:1.75rem;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;">
            <div>
              <span class="as-eyebrow" style="color:var(--color-cian-proyectos);">CENTRO DE CONTROL EDITORIAL Y GEOESPACIAL</span>
              <h1 style="color:var(--color-blanco);font-size:1.85rem;">Panel de Agua Segura</h1>
              <p style="font-size:0.9rem;color:rgba(255,255,255,0.82);margin-top:0.25rem;">
                Sesión activa: <strong>${escaparTexto(usuario.nombre)} ${escaparTexto(usuario.apellido)}</strong> · Rol: <span class="as-badge as-badge--proyecto">${escaparTexto(ETIQUETAS_ROL[usuario.rol])}</span> · Países asignados: <strong>${escaparTexto(usuario.paisesAsignados.join(', ') || 'Todos')}</strong>
              </p>
            </div>
            <div style="display:flex;gap:0.5rem;">
              <a href="/post-editor.html" class="as-btn as-btn--primary as-btn--sm">✍️ Post Editor Universal</a>
              <a href="/mapa.html" class="as-btn as-btn--ghost-light as-btn--sm">🗺️ Ver Mapa Público</a>
              <a href="/cuenta.html" class="as-btn as-btn--ghost-light as-btn--sm">👤 Mi Cuenta</a>
            </div>
          </div>

          <!-- Navegación de pestañas del Panel -->
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:1.5rem;">
            <button type="button" class="as-btn as-btn--sm ${tabActiva === 'nuevo-proyecto' ? 'as-btn--primary' : 'as-btn--secondary'}" data-panel-tab="nuevo-proyecto">
              💧 + Cargar Proyecto
            </button>
            <button type="button" class="as-btn as-btn--sm ${tabActiva === 'nueva-politica' ? 'as-btn--primary' : 'as-btn--secondary'}" data-panel-tab="nueva-politica">
              ⚖️ + Cargar Política
            </button>
            <button type="button" class="as-btn as-btn--sm ${tabActiva === 'revision' ? 'as-btn--primary' : 'as-btn--secondary'}" data-panel-tab="revision">
              📋 En Revisión (${pendientesProyectos.length + pendientesPoliticas.length})
            </button>
            <button type="button" class="as-btn as-btn--sm ${tabActiva === 'adopcion' ? 'as-btn--primary' : 'as-btn--secondary'}" data-panel-tab="adopcion">
              📊 Barra de Adopción (0 a 4)
            </button>
            <button type="button" class="as-btn as-btn--sm ${tabActiva === 'biblioteca' ? 'as-btn--primary' : 'as-btn--secondary'}" data-panel-tab="biblioteca">
              📚 + Biblioteca
            </button>
            ${
              puedeGestionarUsuariosYRoles(usuario)
                ? `
              <button type="button" class="as-btn as-btn--sm ${tabActiva === 'admin' ? 'as-btn--primary' : 'as-btn--secondary'}" data-panel-tab="admin">
                🏛️ Organizaciones y Roles
              </button>
              <button type="button" class="as-btn as-btn--sm ${tabActiva === 'auditoria' ? 'as-btn--primary' : 'as-btn--secondary'}" data-panel-tab="auditoria">
                🛡️ Auditoría
              </button>
            `
                : ''
            }
          </div>

          <div id="panel-tab-content"></div>
        </div>
      </section>
    `;

    mainEl.querySelectorAll('[data-panel-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tabActiva = btn.getAttribute('data-panel-tab') || 'nuevo-proyecto';
        renderPanel();
      });
    });

    const contentEl = document.getElementById('panel-tab-content');
    if (!contentEl) return;

    if (tabActiva === 'nuevo-proyecto' || tabActiva === 'nueva-politica') {
      const esPol = tabActiva === 'nueva-politica';
      contentEl.innerHTML = `
        <div class="as-grid-2" style="align-items:start;">
          <div class="as-card">
            <span class="as-eyebrow">${esPol ? 'CAPA POLÍTICAS (ÁMBAR)' : 'CAPA PROYECTOS (CIAN)'}</span>
            <h2>${esPol ? 'Cargar nueva Política Hídrica' : 'Cargar nuevo Proyecto de Agua'}</h2>
            <p style="font-size:0.88rem;color:var(--color-texto-secundario);margin:0.35rem 0 1.25rem;">
              Al guardar, se creará automáticamente la ficha geoespacial y su historia asociada. ${puedePublicarDirecto(usuario) ? 'Como eres Editor/Admin, se publicará de inmediato.' : 'Como eres Colaborador de país, quedará en estado "en_revision" para que un editor la apruebe.'}
            </p>

            <form id="panel-create-form">
              <div class="as-grid-2" style="gap:0.75rem;">
                <div class="as-form-group">
                  <label class="as-label">País (según tu permiso) *</label>
                  <select name="paisIso" id="editor-pais-select" class="as-select" required>
                    ${paisesPermitidos.map((p) => `<option value="${p.iso2}">${escaparTexto(p.nombre)} (${p.iso2})</option>`).join('')}
                  </select>
                </div>
                <div class="as-form-group">
                  <label class="as-label">Idea vinculada (Barra Ground News) *</label>
                  <select name="ideaId" class="as-select" required>
                    ${ideas.map((i) => `<option value="${i.id}">${escaparTexto(i.icono)} ${escaparTexto(i.nombre)}</option>`).join('')}
                  </select>
                </div>
              </div>

              <div class="as-form-group">
                <label class="as-label">Título del ${esPol ? 'marco normativo / política' : 'proyecto'} *</label>
                <input type="text" name="titulo" class="as-input" required placeholder="${esPol ? 'Ej. Ley Departamental de Cosecha de Agua en Escuelas' : 'Ej. Sistema Comunitario de Captación de Lluvia en Tarata'}" />
              </div>

              <div class="as-grid-2" style="gap:0.75rem;">
                <div class="as-form-group">
                  <label class="as-label">Ciudad / Región / Lugar *</label>
                  <input type="text" name="lugar" class="as-input" required placeholder="Ej. Cochabamba (Valle Alto)" />
                </div>
                <div class="as-form-group">
                  <label class="as-label">Categoría técnica *</label>
                  <select name="categoria" class="as-select" required>
                    <option value="lluvia">Cosecha de lluvia</option>
                    <option value="riego">Riego por goteo</option>
                    <option value="filtracion">Filtración doméstica</option>
                    <option value="saneamiento">Saneamiento comunitario</option>
                    <option value="reuso">Reúso de aguas</option>
                    <option value="cuencas">Gestión de cuencas y monitoreo</option>
                  </select>
                </div>
              </div>

              <div class="as-grid-2" style="gap:0.75rem;">
                <div class="as-form-group">
                  <label class="as-label">Latitud (haz clic en el mapa) *</label>
                  <input type="number" step="any" name="lat" id="editor-lat-input" class="as-input" required />
                </div>
                <div class="as-form-group">
                  <label class="as-label">Longitud (haz clic en el mapa) *</label>
                  <input type="number" step="any" name="lng" id="editor-lng-input" class="as-input" required />
                </div>
              </div>

              ${
                esPol
                  ? `
                <div class="as-grid-3" style="gap:0.75rem;">
                  <div class="as-form-group">
                    <label class="as-label">Ámbito *</label>
                    <select name="ambito" class="as-select">
                      <option value="nacional">Nacional</option>
                      <option value="regional">Regional</option>
                      <option value="local">Local / Municipal</option>
                    </select>
                  </div>
                  <div class="as-form-group">
                    <label class="as-label">Vigencia *</label>
                    <select name="vigencia" class="as-select">
                      <option value="vigente">Vigente</option>
                      <option value="en_discusion">En discusión</option>
                      <option value="derogada">Derogada</option>
                    </select>
                  </div>
                  <div class="as-form-group">
                    <label class="as-label">Normativa (Ley/Decreto) *</label>
                    <input type="text" name="normativa" class="as-input" required placeholder="Ley N° 450" />
                  </div>
                </div>
                <div class="as-form-group">
                  <label class="as-label">Organismo responsable *</label>
                  <input type="text" name="organismo" class="as-input" required placeholder="Ministerio del Agua / Gobernación" />
                </div>
              `
                  : `
                <div class="as-grid-3" style="gap:0.75rem;">
                  <div class="as-form-group">
                    <label class="as-label">Estado del proyecto *</label>
                    <select name="estadoProyecto" class="as-select">
                      <option value="en_ejecucion">En ejecución</option>
                      <option value="finalizado">Finalizado</option>
                      <option value="planificado">Planificado</option>
                    </select>
                  </div>
                  <div class="as-form-group">
                    <label class="as-label">Entidad responsable *</label>
                    <input type="text" name="entidadResponsable" class="as-input" required placeholder="Red Agua / Municipio" />
                  </div>
                  <div class="as-form-group">
                    <label class="as-label">Beneficiarios *</label>
                    <input type="text" name="beneficiarios" class="as-input" required placeholder="Ej. 450 familias" />
                  </div>
                </div>
              `
              }

              <div class="as-form-group">
                <label class="as-label">Resumen corto (bajada de 2 líneas) *</label>
                <input type="text" name="resumen" class="as-input" required placeholder="Resumen ejecutivo para la tarjeta del mapa y noticias..." />
              </div>

              <div class="as-form-group">
                <label class="as-label">Historia completa y detalles replicables *</label>
                <textarea name="descripcion" rows="4" class="as-textarea" required placeholder="Explica cómo funciona, cuánto costó y cómo otra comunidad o gobierno puede replicarlo..."></textarea>
              </div>

              <div class="as-grid-2" style="gap:0.75rem;">
                <div class="as-form-group">
                  <label class="as-label">Nombre de la fuente oficial *</label>
                  <input type="text" name="fuenteTitulo" class="as-input" required placeholder="Ej. Memoria Técnica 2026" />
                </div>
                <div class="as-form-group">
                  <label class="as-label">URL de respaldo *</label>
                  <input type="url" name="fuenteUrl" class="as-input" required value="https://aguasegura.org" />
                </div>
              </div>

              <button type="submit" class="as-btn as-btn--primary" style="width:100%;">
                💾 Guardar ${esPol ? 'Política' : 'Proyecto'} e Historia
              </button>
              <div id="panel-create-feedback" aria-live="polite"></div>
            </form>
          </div>

          <!-- Modo Editor del Mapa (Parte 2.2) -->
          <div class="as-card">
            <span class="as-eyebrow">MODO EDITOR DEL MAPA (PARTE 2.2)</span>
            <h3>Selecciona la ubicación exacta</h3>
            <p style="font-size:0.86rem;color:var(--color-texto-secundario);margin:0.35rem 0 1rem;">
              Haz clic en cualquier punto del mapa o arrastra el marcador para rellenar automáticamente la Latitud y Longitud del formulario.
            </p>
            <div id="as-editor-map-canvas" style="width:100%;height:460px;border-radius:var(--radius-sm);border:1px solid var(--color-borde);"></div>
          </div>
        </div>
      `;

      const latInput = document.getElementById('editor-lat-input') as HTMLInputElement | null;
      const lngInput = document.getElementById('editor-lng-input') as HTMLInputElement | null;
      const paisSelect = document.getElementById('editor-pais-select') as HTMLSelectElement | null;

      const { centrarEnPais } = montarMapa('as-editor-map-canvas', {
        modo: 'editor',
        pais: paisSelect?.value || 'BO',
        onCoordenadasEditor: (lat, lng) => {
          if (latInput) latInput.value = String(lat);
          if (lngInput) lngInput.value = String(lng);
        }
      });

      paisSelect?.addEventListener('change', () => {
        if (centrarEnPais) centrarEnPais(paisSelect.value);
      });

      const createForm = document.getElementById('panel-create-form') as HTMLFormElement | null;
      const createFeedback = document.getElementById('panel-create-feedback');
      createForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(createForm);
        if (esPol) {
          const { politica, noticia } = crearPoliticaConNoticia(
            {
              titulo: String(fd.get('titulo') || ''),
              resumen: String(fd.get('resumen') || ''),
              descripcion: String(fd.get('descripcion') || ''),
              paisIso: String(fd.get('paisIso') || 'BO'),
              ambito: (fd.get('ambito') as any) || 'nacional',
              lugar: String(fd.get('lugar') || ''),
              lat: Number(fd.get('lat') || -16.5),
              lng: Number(fd.get('lng') || -68.1),
              organismo: String(fd.get('organismo') || ''),
              normativa: String(fd.get('normativa') || ''),
              categoria: (fd.get('categoria') as any) || 'lluvia',
              ideaId: String(fd.get('ideaId') || 'cosecha_lluvia'),
              vigencia: (fd.get('vigencia') as any) || 'vigente',
              fuenteTitulo: String(fd.get('fuenteTitulo') || ''),
              fuenteUrl: String(fd.get('fuenteUrl') || '')
            },
            usuario
          );
          if (createFeedback) {
            createFeedback.innerHTML = `
              <div class="as-alert as-alert--success">
                ✅ Creado con código <strong>${politica.codigo}</strong> (estado: <code>${politica.estadoPublicacion}</code>).
                <a href="/noticia.html?slug=${encodeURIComponent(noticia.slug)}" style="font-weight:700;margin-left:0.5rem;">Ver historia generada →</a>
              </div>
            `;
          }
        } else {
          const { proyecto, noticia } = crearProyectoConNoticia(
            {
              titulo: String(fd.get('titulo') || ''),
              resumen: String(fd.get('resumen') || ''),
              descripcion: String(fd.get('descripcion') || ''),
              paisIso: String(fd.get('paisIso') || 'BO'),
              lugar: String(fd.get('lugar') || ''),
              lat: Number(fd.get('lat') || -16.5),
              lng: Number(fd.get('lng') || -68.1),
              categoria: (fd.get('categoria') as any) || 'lluvia',
              ideaId: String(fd.get('ideaId') || 'cosecha_lluvia'),
              estadoProyecto: (fd.get('estadoProyecto') as any) || 'en_ejecucion',
              entidadResponsable: String(fd.get('entidadResponsable') || ''),
              beneficiarios: String(fd.get('beneficiarios') || ''),
              fuenteTitulo: String(fd.get('fuenteTitulo') || ''),
              fuenteUrl: String(fd.get('fuenteUrl') || '')
            },
            usuario
          );
          if (createFeedback) {
            createFeedback.innerHTML = `
              <div class="as-alert as-alert--success">
                ✅ Creado con código <strong>${proyecto.codigo}</strong> (estado: <code>${proyecto.estadoPublicacion}</code>).
                <a href="/noticia.html?slug=${encodeURIComponent(noticia.slug)}" style="font-weight:700;margin-left:0.5rem;">Ver historia generada →</a>
              </div>
            `;
          }
        }
      });
      return;
    }

    if (tabActiva === 'revision') {
      contentEl.innerHTML = `
        <div class="as-card">
          <span class="as-eyebrow">COLA DE MODERACIÓN EDITORIAL (PARTE 4)</span>
          <h2>Proyectos y Políticas en revisión</h2>
          <p style="color:var(--color-texto-secundario);margin:0.35rem 0 1.5rem;">
            Los registros enviados por colaboradores permanecen en estado <code>en_revision</code> hasta que un Editor o Administrador los aprueba. Al aprobarse, aparecen en el mapa, en Noticias y actualizan los contadores por país.
          </p>

          <div style="display:flex;flex-direction:column;gap:0.85rem;">
            ${
              pendientesProyectos.length === 0 && pendientesPoliticas.length === 0
                ? `<div class="as-alert as-alert--success">🎉 Todo al día: no hay proyectos ni políticas pendientes de revisión editorial.</div>`
                : ''
            }
            ${pendientesProyectos
              .map(
                (p) => `
              <div style="padding:1rem;border:1px solid var(--color-borde);border-radius:var(--radius-sm);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;">
                <div>
                  <span class="as-badge as-badge--proyecto">PROYECTO · ${escaparTexto(p.codigo)} · ${escaparTexto(p.estadoPublicacion)}</span>
                  <h4 style="margin-top:0.35rem;">${escaparTexto(p.titulo)} (${escaparTexto(p.paisIso)})</h4>
                  <p style="font-size:0.86rem;color:var(--color-texto-secundario);">${escaparTexto(p.resumen)}</p>
                </div>
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem;">
                  ${
                    puedeEditarContenido(usuario, p.creadoPor)
                      ? `<a href="/post-editor?edit=${encodeURIComponent(p.slug)}" class="as-btn as-btn--secondary as-btn--sm">✏️ Editar en Post Editor</a>`
                      : ''
                  }
                  <a href="/noticia/${encodeURIComponent(p.slug)}" class="as-btn as-btn--secondary as-btn--sm">
                    👁️ Ver noticia
                  </a>
                  <button type="button" class="as-btn as-btn--primary as-btn--sm" data-approve-type="proyecto" data-approve-id="${p.id}">
                    ✅ Aprobar y publicar
                  </button>
                </div>
              </div>
            `
              )
              .join('')}
            ${pendientesPoliticas
              .map(
                (p) => `
              <div style="padding:1rem;border:1px solid var(--color-borde);border-radius:var(--radius-sm);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;">
                <div>
                  <span class="as-badge as-badge--politica">POLÍTICA · ${escaparTexto(p.codigo)} · ${escaparTexto(p.estadoPublicacion)}</span>
                  <h4 style="margin-top:0.35rem;">${escaparTexto(p.titulo)} (${escaparTexto(p.paisIso)})</h4>
                  <p style="font-size:0.86rem;color:var(--color-texto-secundario);">${escaparTexto(p.resumen)}</p>
                </div>
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem;">
                  ${
                    puedeEditarContenido(usuario, p.creadoPor)
                      ? `<a href="/post-editor?edit=${encodeURIComponent(p.slug)}" class="as-btn as-btn--secondary as-btn--sm">✏️ Editar en Post Editor</a>`
                      : ''
                  }
                  <a href="/noticia/${encodeURIComponent(p.slug)}" class="as-btn as-btn--secondary as-btn--sm">
                    👁️ Ver noticia
                  </a>
                  <button type="button" class="as-btn as-btn--primary as-btn--sm" data-approve-type="politica" data-approve-id="${p.id}">
                    ✅ Aprobar y publicar
                  </button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `;

      contentEl.querySelectorAll('[data-approve-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tipo = btn.getAttribute('data-approve-type') as 'proyecto' | 'politica';
          const id = btn.getAttribute('data-approve-id') || '';
          aprobarContenidoEnRevision(tipo, id, usuario);
          renderPanel();
        });
      });
      return;
    }

    if (tabActiva === 'adopcion') {
      const historial = obtenerHistorialAdopciones();
      const todosCodigos = [
        ...todosProyectos.map((p) => ({ codigo: p.codigo, titulo: p.titulo })),
        ...todasPoliticas.map((p) => ({ codigo: p.codigo, titulo: p.titulo }))
      ];

      contentEl.innerHTML = `
        <div class="as-grid-2" style="align-items:start;">
          <div class="as-card">
            <span class="as-eyebrow">GESTIÓN DEL ESPECTRO (PARTE 2.4)</span>
            <h2>Actualizar Nivel de Adopción (0 a 4)</h2>
            <p style="font-size:0.88rem;color:var(--color-texto-secundario);margin:0.35rem 0 1.25rem;">
              <strong>Regla de Evidencia:</strong> Ningún nivel 3 (Implementado) o 4 (Referente) se publica sin al menos un proyecto o política enlazados. Cada cambio queda guardado en <code>adopciones_historial</code>.
            </p>

            <form id="adoption-update-form">
              <div class="as-grid-2" style="gap:0.75rem;">
                <div class="as-form-group">
                  <label class="as-label">Idea *</label>
                  <select name="ideaId" class="as-select" required>
                    ${ideas.map((i) => `<option value="${i.id}">${escaparTexto(i.icono)} ${escaparTexto(i.nombre)}</option>`).join('')}
                  </select>
                </div>
                <div class="as-form-group">
                  <label class="as-label">País *</label>
                  <select name="paisIso" class="as-select" required>
                    ${paisesPermitidos.map((p) => `<option value="${p.iso2}">${escaparTexto(p.nombre)} (${p.iso2})</option>`).join('')}
                  </select>
                </div>
              </div>

              <div class="as-form-group">
                <label class="as-label">Nuevo Nivel de Adopción (0 a 4) *</label>
                <select name="nuevoNivel" class="as-select" required>
                  <option value="0">Nivel 0 · Sin acción (Izquierda)</option>
                  <option value="1">Nivel 1 · En análisis (Centro)</option>
                  <option value="2">Nivel 2 · En piloto (Centro)</option>
                  <option value="3">Nivel 3 · Implementado (Derecha - Requiere evidencia)</option>
                  <option value="4">Nivel 4 · Referente (Derecha total - Requiere evidencia)</option>
                </select>
              </div>

              <div class="as-form-group">
                <label class="as-label">Vincular Proyecto o Política de evidencia</label>
                <select name="evidenciaCodigo" class="as-select">
                  <option value="">-- Seleccionar registro de respaldo --</option>
                  ${todosCodigos.map((c) => `<option value="${c.codigo}">${escaparTexto(c.codigo)} · ${escaparTexto(c.titulo.slice(0, 50))}</option>`).join('')}
                </select>
              </div>

              <div class="as-form-group">
                <label class="as-label">Motivo del cambio *</label>
                <input type="text" name="motivo" class="as-input" required placeholder="Ej. Promulgación de nueva normativa nacional verificada" />
              </div>

              <button type="submit" class="as-btn as-btn--primary">Guardar en adopción e historial</button>
              <div id="adoption-feedback" aria-live="polite"></div>
            </form>
          </div>

          <div class="as-card">
            <span class="as-eyebrow">COLECCIÓN ADOPCIONES_HISTORIAL</span>
            <h3>El movimiento guardado</h3>
            <div style="display:flex;flex-direction:column;gap:0.75rem;margin-top:1rem;">
              ${historial
                .map(
                  (h) => `
                <div style="padding:0.85rem;border:1px solid var(--color-borde);border-radius:var(--radius-sm);font-size:0.85rem;">
                  <div style="display:flex;justify-content:space-between;font-weight:700;">
                    <span>${escaparTexto(h.paisIso)} · ${escaparTexto(h.ideaId)}</span>
                    <span style="color:var(--color-verde-agua);">Nivel ${h.nivelAnterior} → Nivel ${h.nivelNuevo}</span>
                  </div>
                  <p style="margin:0.35rem 0;color:var(--color-gris-pizarra);">${escaparTexto(h.motivo)}</p>
                  <div style="font-size:0.75rem;color:var(--color-texto-secundario);">
                    Evidencia: <code>${escaparTexto(h.evidenciaId)}</code> · Por ${escaparTexto(h.cambiadoPor)}
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        </div>
      `;

      const adForm = document.getElementById('adoption-update-form') as HTMLFormElement | null;
      const adFeedback = document.getElementById('adoption-feedback');
      adForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(adForm);
        const res = actualizarNivelAdopcion({
          ideaId: String(fd.get('ideaId') || 'cosecha_lluvia'),
          paisIso: String(fd.get('paisIso') || 'BO'),
          nuevoNivel: Number(fd.get('nuevoNivel') || 0) as NivelAdopcion,
          motivo: String(fd.get('motivo') || ''),
          evidenciaCodigo: String(fd.get('evidenciaCodigo') || '') || undefined,
          usuario
        });

        if (adFeedback) {
          adFeedback.innerHTML = `
            <div class="as-alert ${res.ok ? 'as-alert--success' : 'as-alert--error'}">
              ${escaparTexto(res.mensaje)}
            </div>
          `;
        }
        if (res.ok) setTimeout(() => renderPanel(), 900);
      });
      return;
    }

    if (tabActiva === 'biblioteca') {
      contentEl.innerHTML = `
        <div class="as-card" style="max-width:720px;">
          <span class="as-eyebrow">COLECCIÓN BIBLIOTECA (PARTE 1.7)</span>
          <h2>Subir documento, ley o hito histórico a la Biblioteca</h2>
          <p style="font-size:0.88rem;color:var(--color-texto-secundario);margin:0.35rem 0 1.25rem;">
            Comparte manuales técnicos, leyes hídricas, estudios o hitos para la vista Lista y Línea de Tiempo.
          </p>
          <form id="bib-create-form">
            <div class="as-form-group">
              <label class="as-label">Título del documento o hito *</label>
              <input type="text" name="titulo" class="as-input" required placeholder="Ej. Guía Técnica de Biofiltros Familiares" />
            </div>
            <div class="as-grid-3" style="gap:0.75rem;">
              <div class="as-form-group">
                <label class="as-label">Tipo *</label>
                <select name="tipo" class="as-select">
                  <option value="documento">Documento / Manual</option>
                  <option value="ley">Ley / Política</option>
                  <option value="informe">Informe</option>
                  <option value="estudio">Estudio</option>
                  <option value="hito">Hito histórico (Línea de tiempo)</option>
                </select>
              </div>
              <div class="as-form-group">
                <label class="as-label">País *</label>
                <select name="paisIso" class="as-select">
                  ${paisesPermitidos.map((p) => `<option value="${p.iso2}">${escaparTexto(p.nombre)}</option>`).join('')}
                </select>
              </div>
              <div class="as-form-group">
                <label class="as-label">Fecha exacta *</label>
                <input type="date" name="fechaExacta" class="as-input" value="2026-03-15" required />
              </div>
            </div>
            <div class="as-grid-2" style="gap:0.75rem;">
              <div class="as-form-group">
                <label class="as-label">Tema (Footer Agua Segura) *</label>
                <select name="tema" class="as-select">
                  <option value="metodos">Métodos</option>
                  <option value="familia">Para mi familia</option>
                  <option value="comunidad">Para mi comunidad</option>
                  <option value="ciudad">Para mi ciudad</option>
                  <option value="trabajo">Para mi lugar de trabajo</option>
                </select>
              </div>
              <div class="as-form-group">
                <label class="as-label">Fuente / Institución autora *</label>
                <input type="text" name="fuente" class="as-input" required placeholder="Ej. Red Agua Segura" />
              </div>
            </div>
            <div class="as-form-group">
              <label class="as-label">Resumen *</label>
              <textarea name="resumen" rows="3" class="as-textarea" required placeholder="Describe el contenido y utilidad práctica del documento..."></textarea>
            </div>
            <button type="submit" class="as-btn as-btn--primary">Publicar en Biblioteca</button>
            <div id="bib-create-feedback" aria-live="polite"></div>
          </form>
        </div>
      `;

      const bibForm = document.getElementById('bib-create-form') as HTMLFormElement | null;
      const bibFeedback = document.getElementById('bib-create-feedback');
      bibForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(bibForm);
        const fecha = String(fd.get('fechaExacta') || '2026-03-15');
        crearDocumentoBiblioteca(
          {
            titulo: String(fd.get('titulo') || ''),
            tipo: (fd.get('tipo') as any) || 'documento',
            paisIso: String(fd.get('paisIso') || 'BO'),
            anio: Number(fecha.slice(0, 4)) || 2026,
            fechaExacta: fecha,
            tema: String(fd.get('tema') || 'metodos'),
            resumen: String(fd.get('resumen') || ''),
            archivoUrl: '/mock/estudio-demo.pdf',
            fuente: String(fd.get('fuente') || ''),
            etiquetas: [String(fd.get('tema') || 'metodos')],
            relacionados: []
          },
          usuario
        );
        if (bibFeedback) {
          bibFeedback.innerHTML = `<div class="as-alert as-alert--success">✅ Documento publicado en la <a href="/biblioteca.html" style="font-weight:700;">Biblioteca del agua</a>.</div>`;
        }
        bibForm.reset();
      });
      return;
    }

    if (tabActiva === 'admin') {
      const orgsPendientes = obtenerOrganizaciones({ soloAprobadas: false }).filter(
        (o) => o.estado === 'pendiente'
      );
      const solicitudes = obtenerSolicitudesRol().filter((s) => s.estado === 'pendiente');

      contentEl.innerHTML = `
        <div class="as-grid-2">
          <div class="as-card">
            <span class="as-eyebrow">SOLICITUDES DE ROL COLABORADOR</span>
            <h3>Solicitudes pendientes (${solicitudes.length})</h3>
            <div style="display:flex;flex-direction:column;gap:0.75rem;margin-top:1rem;">
              ${
                solicitudes.length === 0
                  ? `<p style="font-size:0.88rem;color:var(--color-texto-secundario);">No hay solicitudes de rol pendientes.</p>`
                  : solicitudes
                      .map(
                        (s) => `
                    <div style="padding:0.9rem;border:1px solid var(--color-borde);border-radius:var(--radius-sm);">
                      <strong>${escaparTexto(s.usuarioNombre)}</strong> (${escaparTexto(s.usuarioCorreo)}) solicita país: <strong>${escaparTexto(s.paisIso)}</strong>
                      <p style="font-size:0.84rem;margin:0.35rem 0;">Institución: ${escaparTexto(s.institucion)} · Motivo: ${escaparTexto(s.motivo)}</p>
                      <div style="display:flex;gap:0.5rem;margin-top:0.5rem;">
                        <button type="button" class="as-btn as-btn--primary as-btn--sm" data-sol-approve="${s.id}">Aprobar</button>
                        <button type="button" class="as-btn as-btn--secondary as-btn--sm" data-sol-reject="${s.id}">Rechazar</button>
                      </div>
                    </div>
                  `
                      )
                      .join('')
              }
            </div>
          </div>

          <div class="as-card">
            <span class="as-eyebrow">DIRECTORIO QUIÉNES SON PARTE</span>
            <h3>Organizaciones pendientes (${orgsPendientes.length})</h3>
            <div style="display:flex;flex-direction:column;gap:0.75rem;margin-top:1rem;">
              ${
                orgsPendientes.length === 0
                  ? `<p style="font-size:0.88rem;color:var(--color-texto-secundario);">No hay organizaciones pendientes de aprobación.</p>`
                  : orgsPendientes
                      .map(
                        (o) => `
                    <div style="padding:0.9rem;border:1px solid var(--color-borde);border-radius:var(--radius-sm);">
                      <strong>${escaparTexto(o.nombre)}</strong> (${escaparTexto(o.tipo)} · ${escaparTexto(o.paisIso)})
                      <p style="font-size:0.84rem;margin:0.35rem 0;">${escaparTexto(o.descripcion)}</p>
                      <div style="display:flex;gap:0.5rem;margin-top:0.5rem;">
                        <button type="button" class="as-btn as-btn--primary as-btn--sm" data-org-approve="${o.id}">Aprobar</button>
                        <button type="button" class="as-btn as-btn--secondary as-btn--sm" data-org-reject="${o.id}">Rechazar</button>
                      </div>
                    </div>
                  `
                      )
                      .join('')
              }
            </div>
          </div>
        </div>
      `;

      contentEl.querySelectorAll('[data-sol-approve]').forEach((b) => {
        b.addEventListener('click', () => {
          resolverSolicitudRol(b.getAttribute('data-sol-approve')!, 'aprobada', usuario);
          renderPanel();
        });
      });
      contentEl.querySelectorAll('[data-sol-reject]').forEach((b) => {
        b.addEventListener('click', () => {
          resolverSolicitudRol(b.getAttribute('data-sol-reject')!, 'rechazada', usuario);
          renderPanel();
        });
      });
      contentEl.querySelectorAll('[data-org-approve]').forEach((b) => {
        b.addEventListener('click', () => {
          cambiarEstadoOrganizacion(b.getAttribute('data-org-approve')!, 'aprobada', usuario);
          renderPanel();
        });
      });
      contentEl.querySelectorAll('[data-org-reject]').forEach((b) => {
        b.addEventListener('click', () => {
          cambiarEstadoOrganizacion(b.getAttribute('data-org-reject')!, 'rechazada', usuario);
          renderPanel();
        });
      });
      return;
    }

    if (tabActiva === 'auditoria') {
      const logs = obtenerAuditoria();
      contentEl.innerHTML = `
        <div class="as-card">
          <span class="as-eyebrow">COLECCIÓN INMUTABLE AUDITORIA (PARTE 2.8)</span>
          <h2>Registro de auditoría del sistema</h2>
          <div style="margin-top:1rem;display:flex;flex-direction:column;gap:0.5rem;">
            ${
              logs.length === 0
                ? `<p style="color:var(--color-texto-secundario);">Aún no hay acciones registradas en esta sesión.</p>`
                : logs
                    .map(
                      (l) => `
                  <div style="padding:0.65rem 0.85rem;background:var(--color-blanco-hueso);border-radius:var(--radius-sm);font-size:0.84rem;display:flex;justify-content:space-between;">
                    <span><strong>[${escaparTexto(l.accion)}]</strong> ${escaparTexto(l.coleccion)}/${escaparTexto(l.docId)} — ${escaparTexto(l.detalle)}</span>
                    <span style="color:var(--color-texto-secundario);">${escaparTexto(l.usuarioNombre)} · ${new Date(l.fecha).toLocaleTimeString()}</span>
                  </div>
                `
                    )
                    .join('')
            }
          </div>
        </div>
      `;
    }
  };

  renderPanel();
  if (getFirebaseIdToken()) {
    sincronizarPerfilConBackend().then((u) => {
      if (u) renderPanel();
    });
  }
}

