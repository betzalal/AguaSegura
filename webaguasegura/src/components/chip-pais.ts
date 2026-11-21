/**
 * ============================================================================
 * ARCHIVO: src/components/chip-pais.ts
 * PROPOSITO: Componente puro que devuelve el HTML de un chip de país (bandera
 *            + código ISO o nombre). Equivalente directo a <ChipPais.vue>.
 * ============================================================================
 */

import { escaparTexto } from '../core/firebase';
import { obtenerPaisPorIso } from '../core/db';

export interface ChipPaisProps {
  iso2: string;
  mostrarNombre?: boolean;
  activo?: boolean;
  href?: string;
  dataAttr?: string;
}

export function renderChipPais(props: ChipPaisProps): string {
  const pais = obtenerPaisPorIso(props.iso2);
  const iso = escaparTexto(props.iso2.toUpperCase());
  const nombre = pais ? escaparTexto(pais.nombre) : iso;
  const bandera = pais ? pais.bandera : `https://flagcdn.com/w80/${iso.toLowerCase()}.png`;
  const activeClass = props.activo ? 'is-active' : '';
  const texto = props.mostrarNombre ? `${nombre} (${iso})` : iso;

  if (props.href) {
    return `
      <a href="${escaparTexto(props.href)}" class="as-chip-pais ${activeClass}" title="${nombre}" ${props.dataAttr || ''}>
        <img src="${bandera}" alt="${nombre}" class="as-chip-pais__flag" loading="lazy" />
        <span>${texto}</span>
      </a>
    `;
  }

  return `
    <button type="button" class="as-chip-pais ${activeClass}" data-pais-iso="${iso}" title="${nombre}" ${props.dataAttr || ''}>
      <img src="${bandera}" alt="${nombre}" class="as-chip-pais__flag" loading="lazy" />
      <span>${texto}</span>
    </button>
  `;
}

