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
  return `
    <svg class="as-brand__logo" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="asHeartGrad" x1="8" y1="8" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#0B1F33"/>
          <stop offset="55%" stop-color="#0A8F7A"/>
          <stop offset="100%" stop-color="#3FB8D4"/>
        </linearGradient>
      </defs>
      <path d="M32 56C32 56 8 41.2 8 22.5C8 13.8 14.9 8 22.4 8C27.1 8 30.3 10.5 32 13.5C33.7 10.5 36.9 8 41.6 8C49.1 8 56 13.8 56 22.5C56 41.2 32 56 32 56Z" fill="url(#asHeartGrad)"/>
      <path d="M32 18C32 18 22 30.2 22 36.5C22 42 26.5 46.5 32 46.5C37.5 46.5 42 42 42 36.5C42 30.2 32 18 32 18Z" fill="#F7F9F8"/>
      <path d="M28 37.5C28 39.8 29.8 41.6 32 41.6" stroke="#0A8F7A" stroke-width="2.5" stroke-linecap="round"/>
    </svg>
  `;
}

export function montarHeader(
  paginaActiva: string,
  opciones: { ocultarHastaScroll?: boolean } = {}
): void {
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
      { id: 'nosotros', label: 'Nosotros', href: '/nosotros.html' },
      { id: 'noticias', label: 'Noticias', href: '/noticias.html' },
      { id: 'biblioteca', label: 'Biblioteca', href: '/biblioteca.html' },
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
            ${renderLogoSvg(42)}
            <span class="as-brand__text">AGUA <span>SEGURA</span></span>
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

