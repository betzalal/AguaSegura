/**
 * ============================================================================
 * ARCHIVO: src/pages/quienes-son-parte.ts
 * PROPOSITO: Página Quiénes son parte (Parte 1.8 del Documento Maestro):
 *            - Directorio con filtros por tipo (Gobiernos, Instituciones,
 *              Empresas, Fundaciones, Colaboradores) y por país.
 *            - Bloque "Súmate": las cuatro rutas de participación.
 *            - Formulario "Registrar mi organización": nombre, tipo, país, web,
 *              logo, descripción de hasta 280 caracteres, contacto. Entra como
 *              "pendiente" hasta aprobación de admin.
 * ============================================================================
 */

import '../styles/compartido.css';
import './quienes-son-parte.css';

import { montarHeader } from '../components/header';
import { montarFooter } from '../components/footer';
import { renderChipPais } from '../components/chip-pais';
import {
  obtenerOrganizaciones,
  registrarOrganizacion,
  obtenerPaises
} from '../core/db';
import { escaparTexto, sanitizarUrlSegura } from '../core/firebase';

function inicializarQuienesSonParte(): void {
  montarHeader('quienes');
  montarFooter({ mostrarBandaSuscripcion: true });

  const mainEl = document.getElementById('app-main');
  if (!mainEl) return;

  const params = new URLSearchParams(window.location.search);
  let filtroTipo = params.get('tipo') || '';
  let filtroPais = (params.get('pais') || '').toUpperCase();
  const paises = obtenerPaises();

  mainEl.innerHTML = `
    <section class="as-section as-section--white" style="padding-bottom:2rem;">
      <div class="as-container">
        <span class="as-eyebrow">RED REGIONAL DE COOPERACIÓN HÍDRICA</span>
        <h1>Quiénes son parte</h1>
        <p class="as-section-subtitle">
          Personas, instituciones, empresas y gobiernos que están haciendo posible el agua segura.
        </p>

        <div class="as-card" style="margin-top:2rem;padding:1.15rem;display:flex;flex-wrap:wrap;gap:1rem;align-items:center;justify-content:space-between;">
          <div style="display:flex;flex-wrap:wrap;gap:0.75rem;">
            <select id="org-filter-tipo" class="as-select" style="width:auto;min-width:210px;" aria-label="Filtrar por tipo">
              <option value="">🏛️ Tipo: Todos los actores</option>
              <option value="gobierno" ${filtroTipo === 'gobierno' ? 'selected' : ''}>Gobiernos</option>
              <option value="institucion" ${filtroTipo === 'institucion' ? 'selected' : ''}>Instituciones / Academia</option>
              <option value="empresa" ${filtroTipo === 'empresa' ? 'selected' : ''}>Empresas</option>
              <option value="fundacion" ${filtroTipo === 'fundacion' ? 'selected' : ''}>Fundaciones / ONGs</option>
              <option value="colaborador" ${filtroTipo === 'colaborador' ? 'selected' : ''}>Colaboradores territoriales</option>
            </select>

            <select id="org-filter-pais" class="as-select" style="width:auto;min-width:190px;" aria-label="Filtrar por país">
              <option value="">🌎 País: Todos</option>
              ${paises
                .map(
                  (p) =>
                    `<option value="${p.iso2}" ${filtroPais === p.iso2 ? 'selected' : ''}>${escaparTexto(p.nombre)}</option>`
                )
                .join('')}
            </select>
          </div>

          <a href="#registrar-organizacion" class="as-btn as-btn--primary as-btn--sm">
            ➕ Registrar mi organización
          </a>
        </div>
      </div>
    </section>

    <section class="as-section" style="padding-top:2rem;">
      <div class="as-container">
        <div id="org-directory-grid" class="as-grid-3"></div>
      </div>
    </section>

    <!-- Bloque Súmate (las 4 rutas) -->
    <section class="as-section as-section--white">
      <div class="as-container">
        <div class="as-section-header as-section-header--center">
          <span class="as-eyebrow">CUATRO CAMINOS PARA PARTICIPAR</span>
          <h2>Súmate a la red de Agua Segura</h2>
        </div>

        <div class="as-grid-4">
          <div class="as-card">
            <h3>1. Ciudadanía</h3>
            <p style="margin:0.5rem 0 1rem;font-size:0.9rem;color:var(--color-texto-secundario);">Sigue los avances de tu país y comparte historias comunitarias.</p>
            <a href="/ingresar.html?tab=registro" class="as-btn as-btn--secondary as-btn--sm" style="width:100%;">Crear mi cuenta</a>
          </div>
          <div class="as-card">
            <h3>2. Instituciones</h3>
            <p style="margin:0.5rem 0 1rem;font-size:0.9rem;color:var(--color-texto-secundario);">Conecta universidades, escuelas, municipios y centros de estudio.</p>
            <a href="#registrar-organizacion" class="as-btn as-btn--secondary as-btn--sm" style="width:100%;">Registrar institución</a>
          </div>
          <div class="as-card">
            <h3>3. Empresas</h3>
            <p style="margin:0.5rem 0 1rem;font-size:0.9rem;color:var(--color-texto-secundario);">Mide tu huella hídrica y apadrina proyectos con impacto medible.</p>
            <a href="/contacto.html?motivo=empresa" class="as-btn as-btn--secondary as-btn--sm" style="width:100%;">Quiero asesoría</a>
          </div>
          <div class="as-card">
            <h3>4. Colaboradores</h3>
            <p style="margin:0.5rem 0 1rem;font-size:0.9rem;color:var(--color-texto-secundario);">Carga proyectos y políticas verificadas de tu país en el mapa.</p>
            <a href="/cuenta.html#solicitar-rol" class="as-btn as-btn--primary as-btn--sm" style="width:100%;">Ser colaborador</a>
          </div>
        </div>
      </div>
    </section>

    <!-- Formulario Registrar mi organización (Parte 1.8) -->
    <section class="as-section" id="registrar-organizacion">
      <div class="as-container">
        <div class="as-card" style="max-width:760px;margin:0 auto;">
          <span class="as-eyebrow">DIRECTORIO OFICIAL</span>
          <h2>Registrar mi organización</h2>
          <p style="color:var(--color-texto-secundario);margin:0.4rem 0 1.5rem;">
            Completa los datos de tu institución, empresa, fundación o entidad pública. La solicitud entra como pendiente hasta que un administrador la verifique.
          </p>

          <form id="org-register-form">
            <div class="as-grid-2" style="gap:1rem;">
              <div class="as-form-group">
                <label class="as-label">Nombre de la organización *</label>
                <input type="text" name="nombre" class="as-input" required placeholder="Ej. Fundación Cuenca Viva" />
              </div>

              <div class="as-form-group">
                <label class="as-label">Tipo de organización *</label>
                <select name="tipo" class="as-select" required>
                  <option value="institucion">Institución / Escuela / Universidad</option>
                  <option value="fundacion">Fundación / ONG</option>
                  <option value="empresa">Empresa</option>
                  <option value="gobierno">Gobierno / Entidad Pública</option>
                  <option value="colaborador">Red de Colaboradores</option>
                </select>
              </div>

              <div class="as-form-group">
                <label class="as-label">País *</label>
                <select name="paisIso" class="as-select" required>
                  ${paises.map((p) => `<option value="${p.iso2}">${escaparTexto(p.nombre)}</option>`).join('')}
                </select>
              </div>

              <div class="as-form-group">
                <label class="as-label">Sitio web *</label>
                <input type="url" name="web" class="as-input" required placeholder="https://tuorganizacion.org" />
              </div>

              <div class="as-form-group">
                <label class="as-label">Correo o teléfono de contacto *</label>
                <input type="text" name="contacto" class="as-input" required placeholder="contacto@tuorganizacion.org" />
              </div>

              <div class="as-form-group">
                <label class="as-label">Ícono o URL de logo (opcional)</label>
                <input type="text" name="logoUrl" class="as-input" placeholder="https://... o emoji representativo" />
              </div>
            </div>

            <div class="as-form-group">
              <label class="as-label">Descripción corta (máximo 280 caracteres) *</label>
              <textarea
                name="descripcion"
                rows="3"
                maxlength="280"
                class="as-textarea"
                required
                placeholder="Describe brevemente cómo tu organización contribuye al cuidado o acceso al agua segura..."
              ></textarea>
            </div>

            <button type="submit" class="as-btn as-btn--primary">
              Enviar solicitud de registro
            </button>
            <div id="org-register-feedback" aria-live="polite"></div>
          </form>
        </div>
      </div>
    </section>
  `;

  const gridEl = document.getElementById('org-directory-grid');

  const pintarDirectorio = () => {
    if (!gridEl) return;
    const orgs = obtenerOrganizaciones({
      soloAprobadas: true,
      tipo: filtroTipo || undefined,
      paisIso: filtroPais || undefined
    });

    if (orgs.length === 0) {
      gridEl.innerHTML = `
        <div class="as-card" style="grid-column:1/-1;text-align:center;padding:2.5rem;">
          <h3>No hay organizaciones aprobadas con estos filtros todavía.</h3>
        </div>
      `;
      return;
    }

    gridEl.innerHTML = orgs
      .map(
        (o) => `
        <article class="as-card" style="display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.85rem;">
              <div style="width:48px;height:48px;border-radius:12px;background:var(--color-verde-agua-suave);display:flex;align-items:center;justify-content:center;font-size:1.5rem;">
                ${o.logoUrl.startsWith('http') ? `<img src="${escaparTexto(o.logoUrl)}" alt="" style="width:100%;height:100%;object-fit:contain;" />` : escaparTexto(o.logoUrl || '💧')}
              </div>
              <div style="display:flex;align-items:center;gap:0.4rem;">
                <span class="as-badge as-badge--avance">${escaparTexto(o.tipo)}</span>
                ${renderChipPais({ iso2: o.paisIso, href: `/mapa.html?pais=${o.paisIso}` })}
              </div>
            </div>
            <h3 style="font-size:1.18rem;margin-bottom:0.5rem;">${escaparTexto(o.nombre)}</h3>
            <p style="font-size:0.9rem;color:var(--color-texto-secundario);margin-bottom:1rem;">
              ${escaparTexto(o.descripcion)}
            </p>
          </div>
          <div style="border-top:1px solid var(--color-borde);padding-top:0.85rem;display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:0.78rem;color:var(--color-texto-secundario);">${escaparTexto(o.contacto)}</span>
            <a href="${sanitizarUrlSegura(o.web)}" target="_blank" rel="noopener noreferrer" style="font-size:0.84rem;font-weight:700;">
              Visitar web ↗
            </a>
          </div>
        </article>
      `
      )
      .join('');
  };

  pintarDirectorio();

  document.getElementById('org-filter-tipo')?.addEventListener('change', (e) => {
    filtroTipo = (e.target as HTMLSelectElement).value;
    pintarDirectorio();
  });

  document.getElementById('org-filter-pais')?.addEventListener('change', (e) => {
    filtroPais = (e.target as HTMLSelectElement).value;
    pintarDirectorio();
  });

  const orgForm = document.getElementById('org-register-form') as HTMLFormElement | null;
  const feedbackEl = document.getElementById('org-register-feedback');
  orgForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(orgForm);
    registrarOrganizacion({
      nombre: String(fd.get('nombre') || '').trim(),
      tipo: (fd.get('tipo') as any) || 'institucion',
      paisIso: String(fd.get('paisIso') || 'BO').trim(),
      web: String(fd.get('web') || '').trim(),
      contacto: String(fd.get('contacto') || '').trim(),
      logoUrl: String(fd.get('logoUrl') || '💧').trim() || '💧',
      descripcion: String(fd.get('descripcion') || '').trim().slice(0, 280)
    });

    if (feedbackEl) {
      feedbackEl.innerHTML = `
        <div class="as-alert as-alert--success">
          Recibimos tu solicitud. La revisaremos y te escribiremos.
        </div>
      `;
    }
    orgForm.reset();
  });
}

document.addEventListener('DOMContentLoaded', inicializarQuienesSonParte);

