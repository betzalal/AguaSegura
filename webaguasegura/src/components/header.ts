/**
 * ============================================================================
 * ARCHIVO: src/components/header.ts
 * PROPOSITO: Header institucional compartido por todas las páginas (Parte 1.2).
 *            Logo corazón con gota + "Agua Segura", Menú (Inicio | Mapa |
 *            Nosotros | Noticias | Biblioteca | Quiénes son parte), buscador
 *            y botón Ingresar o Avatar con menú (Mi cuenta, Mi panel, Salir).
 * ============================================================================
 */

import './header.css';
import { obtenerUsuarioActual, cerrarSesion } from '../core/auth';
import { ETIQUETAS_ROL, puedeAccederAlPanel } from '../core/roles';
import { escaparTexto } from '../core/firebase';

export function renderLogoSvg(size = 42): string {
  const src = size <= 44 ? '/logos/logo-peque.png' : '/logos/logo-grande.png';
  return `
    <img
      src="${src}"
      alt="Agua Segura"
      class="as-brand__logo"
      width="${size}"
      height="${size}"
      style="width:${size}px;height:${size}px;object-fit:contain;"
    />
  `;
}

export function renderBrandConLetras(height = 42): string {
  return `
    <img
      src="/logos/logoconletras.png"
      alt="Agua Segura"
      class="as-brand__logo-full"
      style="height:${height}px;width:auto;object-fit:contain;display:block;"
    />
  `;
}

function inyectarFaviconsOficiales(): void {
  if (typeof document === 'undefined' || !document.head) return;
  if (document.getElementById('as-official-favicon')) return;

  const links: { id?: string; rel: string; href: string; type?: string; sizes?: string }[] = [
    { id: 'as-official-favicon', rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
    { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' },
    { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' },
    { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
    { rel: 'manifest', href: '/site.webmanifest' }
  ];

  links.forEach((cfg) => {
    const linkEl = document.createElement('link');
    if (cfg.id) linkEl.id = cfg.id;
    linkEl.rel = cfg.rel;
    linkEl.href = cfg.href;
    if (cfg.type) linkEl.type = cfg.type;
    if (cfg.sizes) linkEl.setAttribute('sizes', cfg.sizes);
    document.head.appendChild(linkEl);
  });
}

export function montarHeader(
  paginaActiva: string,
  opciones: { ocultarHastaScroll?: boolean } = {}
): void {
  inyectarFaviconsOficiales();
  const { ocultarHastaScroll = false } = opciones;
  const contenedor = document.getElementById('app-header');
  if (!contenedor) return;

  const render = () => {
    const usuario = obtenerUsuarioActual();
    const iniciales = usuario
      ? `${usuario.nombre.charAt(0)}${usuario.apellido.charAt(0)}`.toUpperCase()
      : '';

    const navItems = [
      { id: 'inicio', label: 'Inicio', href: '/index.html' },
      { id: 'mapa', label: 'Mapa', href: '/mapa.html' },
      { id: 'paises', label: 'Países', href: '/paises.html' },
      { id: 'noticias', label: 'Noticias', href: '/noticias.html' },
      { id: 'quienes', label: 'Quiénes son parte', href: '/quienes-son-parte.html' }
    ];

    const navHtml = navItems
      .map(
        (item) => `
        <a
          href="${item.href}"
          class="as-nav__link ${paginaActiva === item.id ? 'is-active' : ''}"
        >
          ${item.label}
        </a>
      `
      )
      .join('');

    const authHtml = usuario
      ? `
        <div class="as-user-menu" id="header-user-menu">
          <button type="button" class="as-user-trigger" id="header-user-trigger" aria-expanded="false">
            <span class="as-user-avatar">${escaparTexto(iniciales)}</span>
            <span>${escaparTexto(usuario.nombre)}</span>
            <span style="font-size:0.7rem;color:var(--color-texto-secundario);">▼</span>
          </button>
          <div class="as-user-dropdown" role="menu">
            <div class="as-user-dropdown__head">
              <div style="font-weight:700;font-size:0.88rem;color:var(--color-azul-profundo);">
                ${escaparTexto(usuario.nombre)} ${escaparTexto(usuario.apellido)}
              </div>
              <div style="font-size:0.76rem;color:var(--color-texto-secundario);">
                ${escaparTexto(usuario.correo)}
              </div>
              <span class="as-user-dropdown__role">${escaparTexto(ETIQUETAS_ROL[usuario.rol])}</span>
            </div>
            <a href="/cuenta.html" class="as-user-dropdown__item">👤 Mi cuenta</a>
            <a href="/post-editor.html" class="as-user-dropdown__item" style="font-weight:700;color:var(--color-azul-profundo);">✍️ Crear publicación (Editor)</a>
            ${
              puedeAccederAlPanel(usuario)
                ? `<a href="/panel.html" class="as-user-dropdown__item">🎛️ Mi panel (${escaparTexto(usuario.paisesAsignados.join(', ') || 'Global')})</a>`
                : `<a href="/cuenta.html#solicitar-rol" class="as-user-dropdown__item">🌍 Ser colaborador de mi país</a>`
            }
            <button type="button" class="as-user-dropdown__item" id="header-logout-btn" style="color:var(--color-espectro-izq);">
              🚪 Salir
            </button>
          </div>
        </div>
      `
      : `
        <a href="/ingresar.html" class="as-btn as-btn--primary as-btn--sm">
          Ingresar
        </a>
      `;

    const scrolledClass =
      ocultarHastaScroll && window.scrollY > 36 ? 'is-scrolled-visible' : '';

    contenedor.innerHTML = `
      <header class="as-header ${ocultarHastaScroll ? 'as-header--reveal-on-scroll' : ''} ${scrolledClass}" id="site-header">
        <div class="as-container as-header__inner">
          <a href="/index.html" class="as-brand" aria-label="Agua Segura - Inicio">
            ${renderBrandConLetras(42)}
          </a>

          <nav class="as-nav" aria-label="Navegación principal">
            ${navHtml}
          </nav>

          <div class="as-header__actions">
            <form class="as-header-search" id="header-search-form" role="search">
              <span class="as-header-search__icon">🔍</span>
              <input
                type="search"
                name="q"
                class="as-header-search__input"
                placeholder="Buscar país, proyecto..."
                aria-label="Buscar en Agua Segura"
              />
            </form>
            ${authHtml}
            <button type="button" class="as-mobile-toggle" id="mobile-nav-toggle" aria-label="Abrir menú">
              ☰
            </button>
          </div>
        </div>
      </header>
    `;

    // Eventos del Header
    const searchForm = contenedor.querySelector('#header-search-form') as HTMLFormElement | null;
    searchForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = searchForm.querySelector('input[name="q"]') as HTMLInputElement | null;
      const q = input?.value.trim() || '';
      window.location.href = `/buscar.html?q=${encodeURIComponent(q)}`;
    });

    const userMenu = contenedor.querySelector('#header-user-menu');
    const userTrigger = contenedor.querySelector('#header-user-trigger');
    userTrigger?.addEventListener('click', (e) => {
      e.stopPropagation();
      userMenu?.classList.toggle('is-open');
    });

    document.addEventListener('click', () => {
      userMenu?.classList.remove('is-open');
    });

    const logoutBtn = contenedor.querySelector('#header-logout-btn');
    logoutBtn?.addEventListener('click', () => {
      cerrarSesion();
      window.location.href = '/index.html';
    });

    const mobileToggle = contenedor.querySelector('#mobile-nav-toggle');
    const siteHeader = contenedor.querySelector('#site-header');
    mobileToggle?.addEventListener('click', () => {
      siteHeader?.classList.toggle('is-mobile-open');
    });
  };

  render();
  window.addEventListener('aguasegura:auth-change', render);

  if (ocultarHastaScroll) {
    const actualizarVisibilidadPorScroll = () => {
      const siteHeader = contenedor.querySelector('#site-header');
      if (!siteHeader) return;
      siteHeader.classList.toggle('is-scrolled-visible', window.scrollY > 36);
    };
    window.addEventListener('scroll', actualizarVisibilidadPorScroll, { passive: true });
    actualizarVisibilidadPorScroll();
  }
}

