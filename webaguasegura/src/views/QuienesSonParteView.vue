<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import '../pages/quienes-son-parte.css';
import { renderChipPais } from '../components/chip-pais';
import {
  obtenerOrganizaciones,
  registrarOrganizacion,
  obtenerPaises,
  obtenerUsuarios
} from '../core/db';
import { sanitizarUrlSegura } from '../core/firebase';
import { fetchOrganizaciones, resolveMediaUrl, type OrganizacionDjango } from '../core/api';
import { Organizacion } from '../core/tipos';

const route = useRoute();
const paises = obtenerPaises();
const miembrosPlataforma = obtenerUsuarios().filter((u) => u.estado === 'activo');
const organizacionesApi = ref<Organizacion[] | null>(null);

function mapearOrgApi(o: OrganizacionDjango): Organizacion {
  const tipoNorm = (['gobierno', 'institucion', 'empresa', 'fundacion', 'colaborador'].includes(o.tipo)
    ? o.tipo
    : 'institucion') as Organizacion['tipo'];
  return {
    id: `org-api-${o.id}`,
    nombre: o.nombre,
    tipo: tipoNorm,
    paisIso: (o.pais_iso || 'BO').toUpperCase(),
    logoUrl: resolveMediaUrl(o.logo_url) || '💧',
    descripcion: o.descripcion || '',
    web: o.web || '',
    contacto: o.contacto_correo || '',
    estado: 'aprobada'
  };
}

const filtroTipo = ref('');
const filtroPais = ref('');

const orgNombre = ref('');
const orgTipo = ref('institucion');
const orgPaisIso = ref(paises[0]?.iso2 || 'BO');
const orgWeb = ref('');
const orgContacto = ref('');
const orgLogoUrl = ref('');
const orgDescripcion = ref('');
const enviada = ref(false);

const organizaciones = computed(() => {
  const base =
    organizacionesApi.value && organizacionesApi.value.length > 0
      ? organizacionesApi.value
      : obtenerOrganizaciones({ soloAprobadas: true });
  return base.filter((o) => {
    if (filtroTipo.value && o.tipo !== filtroTipo.value) return false;
    if (filtroPais.value && o.paisIso.toUpperCase() !== filtroPais.value.toUpperCase()) return false;
    return true;
  });
});

function syncFromRoute(): void {
  filtroTipo.value = typeof route.query.tipo === 'string' ? route.query.tipo : '';
  filtroPais.value = typeof route.query.pais === 'string' ? route.query.pais.toUpperCase() : '';
}

function onOrgSubmit(): void {
  registrarOrganizacion({
    nombre: orgNombre.value.trim(),
    tipo: (orgTipo.value as 'gobierno' | 'institucion' | 'empresa' | 'fundacion' | 'colaborador') || 'institucion',
    paisIso: orgPaisIso.value || 'BO',
    web: orgWeb.value.trim(),
    contacto: orgContacto.value.trim(),
    logoUrl: orgLogoUrl.value.trim() || '💧',
    descripcion: orgDescripcion.value.trim().slice(0, 280)
  });

  enviada.value = true;
  orgNombre.value = '';
  orgWeb.value = '';
  orgContacto.value = '';
  orgLogoUrl.value = '';
  orgDescripcion.value = '';
}

watch(() => route.query, syncFromRoute);
onMounted(async () => {
  syncFromRoute();
  const apiOrgs = await fetchOrganizaciones();
  if (apiOrgs && apiOrgs.length > 0) {
    organizacionesApi.value = apiOrgs.map(mapearOrgApi);
  }
});
</script>

<template>
  <div>
    <section class="as-section as-section--white" style="padding-bottom:2rem;">
      <div class="as-container">
        <span class="as-eyebrow">RED REGIONAL DE COOPERACIÓN HÍDRICA</span>
        <h1>Quiénes son parte</h1>
        <p class="as-section-subtitle">
          Personas, instituciones, empresas y gobiernos que están haciendo posible el agua segura.
        </p>

        <div
          class="as-card"
          style="margin-top:2rem;padding:1.15rem;display:flex;flex-wrap:wrap;gap:1rem;align-items:center;justify-content:space-between;"
        >
          <div style="display:flex;flex-wrap:wrap;gap:0.75rem;">
            <select id="org-filter-tipo" v-model="filtroTipo" class="as-select" style="width:auto;min-width:210px;" aria-label="Filtrar por tipo">
              <option value="">🏛️ Tipo: Todos los actores</option>
              <option value="gobierno">Gobiernos</option>
              <option value="institucion">Instituciones / Academia</option>
              <option value="empresa">Empresas</option>
              <option value="fundacion">Fundaciones / ONGs</option>
              <option value="colaborador">Colaboradores territoriales</option>
            </select>

            <select id="org-filter-pais" v-model="filtroPais" class="as-select" style="width:auto;min-width:190px;" aria-label="Filtrar por país">
              <option value="">🌎 País: Todos</option>
              <option v-for="p in paises" :key="p.iso2" :value="p.iso2">
                {{ p.nombre }}
              </option>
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
        <div id="org-directory-grid" class="as-grid-3">
          <div v-if="organizaciones.length === 0" class="as-card" style="grid-column:1/-1;text-align:center;padding:2.5rem;">
            <h3>No hay organizaciones aprobadas con estos filtros todavía.</h3>
          </div>

          <article
            v-for="o in organizaciones"
            :key="o.id"
            class="as-card"
            style="display:flex;flex-direction:column;justify-content:space-between;"
          >
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.85rem;">
                <div
                  style="width:48px;height:48px;border-radius:12px;background:var(--color-verde-agua-suave);display:flex;align-items:center;justify-content:center;font-size:1.5rem;"
                >
                  <img
                    v-if="o.logoUrl.startsWith('http') || o.logoUrl.startsWith('/')"
                    :src="o.logoUrl"
                    alt=""
                    style="width:100%;height:100%;object-fit:contain;"
                  />
                  <span v-else>{{ o.logoUrl || '💧' }}</span>
                </div>
                <div style="display:flex;align-items:center;gap:0.4rem;">
                  <span class="as-badge as-badge--avance">{{ o.tipo }}</span>
                  <span v-html="renderChipPais({ iso2: o.paisIso, href: `/mapa?pais=${o.paisIso}` })" />
                </div>
              </div>
              <h3 style="font-size:1.18rem;margin-bottom:0.5rem;">{{ o.nombre }}</h3>
              <p style="font-size:0.9rem;color:var(--color-texto-secundario);margin-bottom:1rem;">
                {{ o.descripcion }}
              </p>
            </div>
            <div
              style="border-top:1px solid var(--color-borde);padding-top:0.85rem;display:flex;justify-content:space-between;align-items:center;"
            >
              <span style="font-size:0.78rem;color:var(--color-texto-secundario);">{{ o.contacto }}</span>
              <a
                :href="sanitizarUrlSegura(o.web)"
                target="_blank"
                rel="noopener noreferrer"
                style="font-size:0.84rem;font-weight:700;"
              >
                Visitar web ↗
              </a>
            </div>
          </article>
        </div>

        <div v-if="miembrosPlataforma.length > 0" style="margin-top:2.5rem;">
          <span class="as-eyebrow">EQUIPO Y COLABORADORES</span>
          <h2 style="margin-bottom:1rem;">Miembros activos en la plataforma</h2>
          <div class="as-grid-4">
            <article v-for="m in miembrosPlataforma" :key="m.uid" class="as-card" style="padding:1.1rem;">
              <div style="display:flex;align-items:center;gap:0.75rem;margin-bottom:0.5rem;">
                <div style="width:40px;height:40px;border-radius:50%;background:var(--color-azul-profundo);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;">
                  {{ m.nombre.charAt(0).toUpperCase() }}
                </div>
                <div>
                  <strong style="display:block;font-size:0.95rem;">{{ m.nombre }} {{ m.apellido }}</strong>
                  <span style="font-size:0.78rem;color:var(--color-texto-secundario);">{{ m.rol }} · {{ m.paisIso }}</span>
                </div>
              </div>
              <p v-if="m.institucion" style="font-size:0.82rem;color:var(--color-texto-secundario);margin:0;">
                {{ m.institucion }}
              </p>
            </article>
          </div>
        </div>
      </div>
    </section>

    <section class="as-section as-section--white">
      <div class="as-container">
        <div class="as-section-header as-section-header--center">
          <span class="as-eyebrow">CUATRO CAMINOS PARA PARTICIPAR</span>
          <h2>Súmate a la red de Agua Segura</h2>
        </div>

        <div class="as-grid-4">
          <div class="as-card">
            <h3>1. Ciudadanía</h3>
            <p style="margin:0.5rem 0 1rem;font-size:0.9rem;color:var(--color-texto-secundario);">
              Sigue los avances de tu país y comparte historias comunitarias.
            </p>
            <RouterLink to="/ingresar?tab=registro" class="as-btn as-btn--secondary as-btn--sm" style="width:100%;">
              Crear mi cuenta
            </RouterLink>
          </div>
          <div class="as-card">
            <h3>2. Instituciones</h3>
            <p style="margin:0.5rem 0 1rem;font-size:0.9rem;color:var(--color-texto-secundario);">
              Conecta universidades, escuelas, municipios y centros de estudio.
            </p>
            <a href="#registrar-organizacion" class="as-btn as-btn--secondary as-btn--sm" style="width:100%;">
              Registrar institución
            </a>
          </div>
          <div class="as-card">
            <h3>3. Empresas</h3>
            <p style="margin:0.5rem 0 1rem;font-size:0.9rem;color:var(--color-texto-secundario);">
              Mide tu huella hídrica y apadrina proyectos con impacto medible.
            </p>
            <RouterLink to="/contacto?motivo=empresa" class="as-btn as-btn--secondary as-btn--sm" style="width:100%;">
              Quiero asesoría
            </RouterLink>
          </div>
          <div class="as-card">
            <h3>4. Colaboradores</h3>
            <p style="margin:0.5rem 0 1rem;font-size:0.9rem;color:var(--color-texto-secundario);">
              Carga proyectos y políticas verificadas de tu país en el mapa.
            </p>
            <RouterLink to="/cuenta#solicitar-rol" class="as-btn as-btn--primary as-btn--sm" style="width:100%;">
              Ser colaborador
            </RouterLink>
          </div>
        </div>
      </div>
    </section>

    <section id="registrar-organizacion" class="as-section">
      <div class="as-container">
        <div class="as-card" style="max-width:760px;margin:0 auto;">
          <span class="as-eyebrow">DIRECTORIO OFICIAL</span>
          <h2>Registrar mi organización</h2>
          <p style="color:var(--color-texto-secundario);margin:0.4rem 0 1.5rem;">
            Completa los datos de tu institución, empresa, fundación o entidad pública. La solicitud entra como pendiente hasta que un administrador la verifique.
          </p>

          <form id="org-register-form" @submit.prevent="onOrgSubmit">
            <div class="as-grid-2" style="gap:1rem;">
              <div class="as-form-group">
                <label class="as-label">Nombre de la organización *</label>
                <input v-model="orgNombre" type="text" name="nombre" class="as-input" required placeholder="Ej. Fundación Cuenca Viva" />
              </div>

              <div class="as-form-group">
                <label class="as-label">Tipo de organización *</label>
                <select v-model="orgTipo" name="tipo" class="as-select" required>
                  <option value="institucion">Institución / Escuela / Universidad</option>
                  <option value="fundacion">Fundación / ONG</option>
                  <option value="empresa">Empresa</option>
                  <option value="gobierno">Gobierno / Entidad Pública</option>
                  <option value="colaborador">Red de Colaboradores</option>
                </select>
              </div>

              <div class="as-form-group">
                <label class="as-label">País *</label>
                <select v-model="orgPaisIso" name="paisIso" class="as-select" required>
                  <option v-for="p in paises" :key="p.iso2" :value="p.iso2">{{ p.nombre }}</option>
                </select>
              </div>

              <div class="as-form-group">
                <label class="as-label">Sitio web *</label>
                <input v-model="orgWeb" type="url" name="web" class="as-input" required placeholder="https://tuorganizacion.org" />
              </div>

              <div class="as-form-group">
                <label class="as-label">Correo o teléfono de contacto *</label>
                <input v-model="orgContacto" type="text" name="contacto" class="as-input" required placeholder="contacto@tuorganizacion.org" />
              </div>

              <div class="as-form-group">
                <label class="as-label">Ícono o URL de logo (opcional)</label>
                <input v-model="orgLogoUrl" type="text" name="logoUrl" class="as-input" placeholder="https://... o emoji representativo" />
              </div>
            </div>

            <div class="as-form-group">
              <label class="as-label">Descripción corta (máximo 280 caracteres) *</label>
              <textarea
                v-model="orgDescripcion"
                name="descripcion"
                rows="3"
                maxlength="280"
                class="as-textarea"
                required
                placeholder="Describe brevemente cómo tu organización contribuye al cuidado o acceso al agua segura..."
              />
            </div>

            <button type="submit" class="as-btn as-btn--primary">
              Enviar solicitud de registro
            </button>
            <div id="org-register-feedback" aria-live="polite">
              <div v-if="enviada" class="as-alert as-alert--success">
                Recibimos tu solicitud. La revisaremos y te escribiremos.
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  </div>
</template>
