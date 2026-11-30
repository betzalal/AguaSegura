/**
 * ============================================================================
 * ARCHIVO: src/core/geo-ip.ts
 * PROPOSITO: Detección de país por IP, geocodificación inversa desde Lat/Lng
 *            (online Nominatim + fallback Haversine offline) y generadores
 *            cortos de Slug y Código con abreviación de país.
 * ============================================================================
 */

export interface PaisGeoInfo {
  iso2: string;
  nombre: string;
  lat: number;
  lng: number;
  zoom: number;
  bandera: string;
}

export const CATALOGO_PAISES_GEO: PaisGeoInfo[] = [
  { iso2: 'BO', nombre: 'Bolivia', lat: -16.5, lng: -64.5, zoom: 6, bandera: 'https://flagcdn.com/bo.svg' },
  { iso2: 'PE', nombre: 'Perú', lat: -9.19, lng: -75.01, zoom: 6, bandera: 'https://flagcdn.com/pe.svg' },
  { iso2: 'AR', nombre: 'Argentina', lat: -38.41, lng: -63.61, zoom: 4, bandera: 'https://flagcdn.com/ar.svg' },
  { iso2: 'CL', nombre: 'Chile', lat: -35.67, lng: -71.54, zoom: 5, bandera: 'https://flagcdn.com/cl.svg' },
  { iso2: 'CO', nombre: 'Colombia', lat: 4.57, lng: -74.29, zoom: 6, bandera: 'https://flagcdn.com/co.svg' },
  { iso2: 'BR', nombre: 'Brasil', lat: -14.23, lng: -51.92, zoom: 4, bandera: 'https://flagcdn.com/br.svg' },
  { iso2: 'EC', nombre: 'Ecuador', lat: -1.83, lng: -78.18, zoom: 6, bandera: 'https://flagcdn.com/ec.svg' },
  { iso2: 'PY', nombre: 'Paraguay', lat: -23.44, lng: -58.44, zoom: 6, bandera: 'https://flagcdn.com/py.svg' },
  { iso2: 'UY', nombre: 'Uruguay', lat: -32.52, lng: -55.76, zoom: 6, bandera: 'https://flagcdn.com/uy.svg' },
  { iso2: 'VE', nombre: 'Venezuela', lat: 6.42, lng: -66.58, zoom: 6, bandera: 'https://flagcdn.com/ve.svg' },
  { iso2: 'GY', nombre: 'Guyana', lat: 4.86, lng: -58.93, zoom: 6, bandera: 'https://flagcdn.com/gy.svg' },
  { iso2: 'SR', nombre: 'Surinam', lat: 3.91, lng: -56.02, zoom: 6, bandera: 'https://flagcdn.com/sr.svg' },
  { iso2: 'MX', nombre: 'México', lat: 23.63, lng: -102.55, zoom: 5, bandera: 'https://flagcdn.com/mx.svg' },
  { iso2: 'CR', nombre: 'Costa Rica', lat: 9.74, lng: -83.75, zoom: 7, bandera: 'https://flagcdn.com/cr.svg' },
  { iso2: 'PA', nombre: 'Panamá', lat: 8.53, lng: -80.78, zoom: 7, bandera: 'https://flagcdn.com/pa.svg' },
  { iso2: 'GT', nombre: 'Guatemala', lat: 15.78, lng: -90.23, zoom: 7, bandera: 'https://flagcdn.com/gt.svg' },
  { iso2: 'HN', nombre: 'Honduras', lat: 15.19, lng: -86.24, zoom: 7, bandera: 'https://flagcdn.com/hn.svg' },
  { iso2: 'SV', nombre: 'El Salvador', lat: 13.79, lng: -88.89, zoom: 8, bandera: 'https://flagcdn.com/sv.svg' },
  { iso2: 'NI', nombre: 'Nicaragua', lat: 12.86, lng: -85.2, zoom: 7, bandera: 'https://flagcdn.com/ni.svg' },
  { iso2: 'DO', nombre: 'República Dominicana', lat: 18.73, lng: -70.16, zoom: 7, bandera: 'https://flagcdn.com/do.svg' },
  { iso2: 'CU', nombre: 'Cuba', lat: 21.52, lng: -77.78, zoom: 6, bandera: 'https://flagcdn.com/cu.svg' },
  { iso2: 'ES', nombre: 'España', lat: 40.46, lng: -3.74, zoom: 6, bandera: 'https://flagcdn.com/es.svg' },
  { iso2: 'US', nombre: 'Estados Unidos', lat: 37.09, lng: -95.71, zoom: 4, bandera: 'https://flagcdn.com/us.svg' }
];

export function obtenerInfoPais(iso2: string, nombreFallback?: string): PaisGeoInfo {
  const code = (iso2 || 'BO').trim().toUpperCase().slice(0, 2);
  const encontrado = CATALOGO_PAISES_GEO.find((p) => p.iso2 === code);
  if (encontrado) return encontrado;
  const nuevo: PaisGeoInfo = {
    iso2: code,
    nombre: nombreFallback || code,
    lat: -16.5,
    lng: -64.5,
    zoom: 6,
    bandera: `https://flagcdn.com/${code.toLowerCase()}.svg`
  };
  CATALOGO_PAISES_GEO.push(nuevo);
  return nuevo;
}

/** Detecta el país actual por IP (con fallback al país del usuario o BO). */
export async function detectarPaisPorIp(fallbackIso = 'BO'): Promise<PaisGeoInfo> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1800);
    const res = await fetch('https://ipwho.is/', { signal: ctrl.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      if (data && data.country_code) {
        const info = obtenerInfoPais(data.country_code, data.country);
        if (typeof data.latitude === 'number') info.lat = data.latitude;
        if (typeof data.longitude === 'number') info.lng = data.longitude;
        return info;
      }
    }
  } catch {
    // Fallback silencioso si no hay red o bloqueador
  }
  return obtenerInfoPais(fallbackIso);
}

/** Calcula país más cercano offline mediante distancia euclidiana rápida. */
function resolverPaisMasCercanoOffline(lat: number, lng: number): PaisGeoInfo {
  let mejor = CATALOGO_PAISES_GEO[0];
  let menorDist = Infinity;
  for (const p of CATALOGO_PAISES_GEO) {
    const d = Math.hypot(lat - p.lat, lng - p.lng);
    if (d < menorDist) {
      menorDist = d;
      mejor = p;
    }
  }
  return mejor;
}

/**
 * Cuando el usuario ingresa Lat/Lng o hace clic en el Minimapa Popout,
 * obtiene automáticamente el país exacto y el nombre de la localidad.
 */
export async function resolverPaisYLugarPorCoordenadas(
  lat: number,
  lng: number
): Promise<{ pais: PaisGeoInfo; nombreLugar: string }> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2200);
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=es`;
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      const addr = data?.address || {};
      const iso = String(addr.country_code || '').toUpperCase();
      const paisNombre = addr.country || iso;
      const localidad =
        addr.city || addr.town || addr.village || addr.municipality || addr.county || addr.state || '';
      if (iso) {
        const pais = obtenerInfoPais(iso, paisNombre);
        const nombreLugar = localidad ? `${localidad}, ${pais.nombre}` : pais.nombre;
        return { pais, nombreLugar };
      }
    }
  } catch {
    // Si está offline, resuelve con el catálogo geográfico local
  }
  const pais = resolverPaisMasCercanoOffline(lat, lng);
  return { pais, nombreLugar: `${pais.nombre} (${lat.toFixed(3)}, ${lng.toFixed(3)})` };
}

const STOPWORDS_SLUG = new Set([
  'de', 'la', 'el', 'los', 'las', 'en', 'y', 'a', 'para', 'por', 'con', 'del', 'al', 'un', 'una', 'sobre', 'que', 'se'
]);

/** Genera un slug corto, limpio y con la abreviación del país (ej: bo-cosecha-lluvia-tarata). */
export function generarSlugCorto(titulo: string, paisIso: string): string {
  const iso = (paisIso || 'bo').toLowerCase().slice(0, 2);
  const limpio = (titulo || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim();

  const palabras = limpio
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOPWORDS_SLUG.has(w))
    .slice(0, 4);

  if (palabras.length === 0) return `${iso}-reporte-hidrico`;
  return `${iso}-${palabras.join('-')}`.slice(0, 46);
}

/** Genera el código institucional corto según modo y país (ej: PRY-BO-2601, CRI-PE-2601). */
export function generarCodigoAutomatico(
  modo: 'noticia' | 'alerta' | 'proyecto' | 'politica',
  paisIso: string
): string {
  const iso = (paisIso || 'BO').toUpperCase().slice(0, 2);
  const prefijos: Record<typeof modo, string> = {
    proyecto: 'PRY',
    politica: 'POL',
    alerta: 'CRI',
    noticia: 'NOT'
  };
  const sufijo = String(Math.floor(100 + Math.random() * 899));
  return `${prefijos[modo]}-${iso}-26${sufijo}`;
}
