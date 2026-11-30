/**
 * ============================================================================
 * ARCHIVO: src/core/seeds/paises-ideas.seed.ts
 * PROPOSITO: Semilla de configuración del sitio, países de Sudamérica, ideas
 *            temáticas y avisos recientes del Hero Centro de Comando.
 * ============================================================================
 */

import { Pais, Idea, ConfigSitio, AvisoRecienteHero } from '../tipos';

export const CONFIG_SITIO_INICIAL: ConfigSitio = {
  versionMapa: 3,
  urlServicioMapaVps: 'http://localhost:3000',
  usarIframeVps: false,
  videoFondoBibliotecaUrl: 'https://www.youtube.com/watch?v=4PBF5izE3z0',
  posterFondoBibliotecaUrl: '/mock/img-cuenca-1.svg',
  cifrasHero: [
    {
      valor: '2.200 millones',
      descripcion: 'de personas no tienen acceso a agua potable gestionada de forma segura',
      verificar: true
    },
    {
      valor: '80%',
      descripcion: 'de las aguas residuales del mundo se devuelve al ambiente sin tratamiento',
      verificar: true
    },
    {
      valor: '3.500 millones',
      descripcion: 'de personas carecen de servicios de saneamiento seguros',
      verificar: true
    },
    {
      valor: '1.000',
      descripcion: 'niños menores de 5 años mueren cada día por causas relacionadas con agua insalubre y mala higiene',
      verificar: true
    }
  ],
  fuenteCifras: 'Fuentes: OMS/UNICEF (JMP) y ONU-Agua. Datos de 2024–2026 [VERIFICAR].'
};

export const PAISES_INICIALES: Pais[] = [
  {
    iso2: 'BO',
    iso3: 'BOL',
    nombre: 'Bolivia',
    region: 'Sudamérica',
    capital: 'La Paz / Sucre',
    centro: { lat: -16.5, lng: -64.5 },
    zoom: 6,
    bandera: 'https://flagcdn.com/w80/bo.png',
    cobertura: 'cubierto',
    totales: { proyectos: 5, politicas: 1 }
  },
  {
    iso2: 'PE',
    iso3: 'PER',
    nombre: 'Perú',
    region: 'Sudamérica',
    capital: 'Lima',
    centro: { lat: -9.19, lng: -75.0152 },
    zoom: 6,
    bandera: 'https://flagcdn.com/w80/pe.png',
    cobertura: 'cubierto',
    totales: { proyectos: 2, politicas: 1 }
  },
  {
    iso2: 'BR',
    iso3: 'BRA',
    nombre: 'Brasil',
    region: 'Sudamérica',
    capital: 'Brasilia',
    centro: { lat: -14.235, lng: -51.9253 },
    zoom: 4,
    bandera: 'https://flagcdn.com/w80/br.png',
    cobertura: 'cubierto',
    totales: { proyectos: 2, politicas: 1 }
  },
  {
    iso2: 'CL',
    iso3: 'CHL',
    nombre: 'Chile',
    region: 'Sudamérica',
    capital: 'Santiago',
    centro: { lat: -35.6751, lng: -71.543 },
    zoom: 5,
    bandera: 'https://flagcdn.com/w80/cl.png',
    cobertura: 'cubierto',
    totales: { proyectos: 1, politicas: 1 }
  },
  {
    iso2: 'CO',
    iso3: 'COL',
    nombre: 'Colombia',
    region: 'Sudamérica',
    capital: 'Bogotá',
    centro: { lat: 4.5709, lng: -74.2973 },
    zoom: 6,
    bandera: 'https://flagcdn.com/w80/co.png',
    cobertura: 'cubierto',
    totales: { proyectos: 1, politicas: 1 }
  },
  {
    iso2: 'AR',
    iso3: 'ARG',
    nombre: 'Argentina',
    region: 'Sudamérica',
    capital: 'Buenos Aires',
    centro: { lat: -38.4161, lng: -63.6167 },
    zoom: 5,
    bandera: 'https://flagcdn.com/w80/ar.png',
    cobertura: 'cubierto',
    totales: { proyectos: 1, politicas: 1 }
  },
  {
    iso2: 'PY',
    iso3: 'PRY',
    nombre: 'Paraguay',
    region: 'Sudamérica',
    capital: 'Asunción',
    centro: { lat: -23.4425, lng: -58.4438 },
    zoom: 6,
    bandera: 'https://flagcdn.com/w80/py.png',
    cobertura: 'cubierto',
    totales: { proyectos: 1, politicas: 0 }
  },
  {
    iso2: 'UY',
    iso3: 'URY',
    nombre: 'Uruguay',
    region: 'Sudamérica',
    capital: 'Montevideo',
    centro: { lat: -32.5228, lng: -55.7658 },
    zoom: 7,
    bandera: 'https://flagcdn.com/w80/uy.png',
    cobertura: 'cubierto',
    totales: { proyectos: 0, politicas: 1 }
  },
  {
    iso2: 'EC',
    iso3: 'ECU',
    nombre: 'Ecuador',
    region: 'Sudamérica',
    capital: 'Quito',
    centro: { lat: -1.8312, lng: -78.1834 },
    zoom: 7,
    bandera: 'https://flagcdn.com/w80/ec.png',
    cobertura: 'en_carga',
    totales: { proyectos: 1, politicas: 0 }
  },
  {
    iso2: 'VE',
    iso3: 'VEN',
    nombre: 'Venezuela',
    region: 'Sudamérica',
    capital: 'Caracas',
    centro: { lat: 6.4238, lng: -66.5897 },
    zoom: 6,
    bandera: 'https://flagcdn.com/w80/ve.png',
    cobertura: 'sin_datos',
    totales: { proyectos: 0, politicas: 0 }
  },
  {
    iso2: 'GY',
    iso3: 'GUY',
    nombre: 'Guyana',
    region: 'Sudamérica',
    capital: 'Georgetown',
    centro: { lat: 4.8604, lng: -58.9302 },
    zoom: 6,
    bandera: 'https://flagcdn.com/w80/gy.png',
    cobertura: 'sin_datos',
    totales: { proyectos: 0, politicas: 0 }
  },
  {
    iso2: 'SR',
    iso3: 'SUR',
    nombre: 'Surinam',
    region: 'Sudamérica',
    capital: 'Paramaribo',
    centro: { lat: 3.9193, lng: -56.0278 },
    zoom: 7,
    bandera: 'https://flagcdn.com/w80/sr.png',
    cobertura: 'sin_datos',
    totales: { proyectos: 0, politicas: 0 }
  }
];

export const IDEAS_INICIALES: Idea[] = [
  {
    id: 'cosecha_lluvia',
    nombre: 'Cosecha de agua de lluvia',
    slug: 'cosecha_lluvia',
    descripcion: 'Sistemas de captación y almacenamiento pluvial en techos, cisternas escolares, qochas altoandinas y reservorios familiares.',
    categoria: 'lluvia',
    icono: '🌧️',
    espectro: { n0: 3, n1: 2, n2: 2, n3: 1, n4: 1, total: 9 },
    activa: true
  },
  {
    id: 'riego_goteo',
    nombre: 'Riego por goteo',
    slug: 'riego_goteo',
    descripcion: 'Optimización del uso agrícola del agua mediante conducción presurizada, bombeo solar y sensores de humedad.',
    categoria: 'riego',
    icono: '🌱',
    espectro: { n0: 2, n1: 2, n2: 2, n3: 2, n4: 1, total: 9 },
    activa: true
  },
  {
    id: 'filtracion_domestica',
    nombre: 'Filtración doméstica',
    slug: 'filtracion_domestica',
    descripcion: 'Biofiltros de arena y carbón activado, abatimiento de arsénico y potabilización en punto de uso para comunidades sin red.',
    categoria: 'filtracion',
    icono: '💧',
    espectro: { n0: 3, n1: 2, n2: 2, n3: 2, n4: 0, total: 9 },
    activa: true
  },
  {
    id: 'saneamiento_comunitario',
    nombre: 'Saneamiento comunitario',
    slug: 'saneamiento_comunitario',
    descripcion: 'Baños ecológicos secos, biodigestores ribereños y plantas modulares descentralizadas para barrios periurbanos.',
    categoria: 'saneamiento',
    icono: '🛡️',
    espectro: { n0: 3, n1: 2, n2: 2, n3: 1, n4: 1, total: 9 },
    activa: true
  },
  {
    id: 'reuso_aguas',
    nombre: 'Reúso de aguas',
    slug: 'reuso_aguas',
    descripcion: 'Tratamiento y recirculación de aguas grises y biofactorías cero descarga para uso urbano, agrícola e industrial.',
    categoria: 'reuso',
    icono: '♻️',
    espectro: { n0: 4, n1: 2, n2: 1, n3: 1, n4: 1, total: 9 },
    activa: true
  },
  {
    id: 'gestion_cuencas',
    nombre: 'Otras (Protección de cuencas y monitoreo)',
    slug: 'gestion_cuencas',
    descripcion: 'Conservación de cabeceras de cuenca, bofedales, páramos, retribución ecosistémica y telemetría de calidad en tiempo real.',
    categoria: 'cuencas',
    icono: '🏔️',
    espectro: { n0: 1, n1: 1, n2: 2, n3: 3, n4: 2, total: 9 },
    activa: true
  },
  {
    id: 'desalinizacion',
    nombre: 'Desalinización y nuevas fuentes',
    slug: 'desalinizacion',
    descripcion: 'Plantas desaladoras de agua de mar y tratamiento de salmuera para consumo humano, minería y agricultura costera.',
    categoria: 'filtracion',
    icono: '🌊',
    espectro: { n0: 2, n1: 2, n2: 2, n3: 2, n4: 1, total: 9 },
    activa: true
  }
];

export const AVISOS_HERO_INICIALES: AvisoRecienteHero[] = [
  {
    id: 'av-1',
    paisIso: 'PE',
    paisNombre: 'Perú',
    bandera: 'https://flagcdn.com/w80/pe.png',
    tipo: 'proyecto',
    titulo: 'Cosecha de agua de lluvia y Qochas en Cusco',
    tiempoRelativo: 'hace 2 h',
    noticiaSlug: 'programa-regional-qochas-siembra-agua-cusco'
  },
  {
    id: 'av-2',
    paisIso: 'BO',
    paisNombre: 'Bolivia',
    bandera: 'https://flagcdn.com/w80/bo.png',
    tipo: 'proyecto',
    titulo: 'Cisternas Escolares Comunitarias en el Valle Alto',
    tiempoRelativo: 'hace 5 h',
    noticiaSlug: 'cisternas-escolares-comunitarias-valle-alto-bo'
  },
  {
    id: 'av-3',
    paisIso: 'CL',
    paisNombre: 'Chile',
    bandera: 'https://flagcdn.com/w80/cl.png',
    tipo: 'politica',
    titulo: 'Ley Nacional de Reúso de Aguas Grises y Regeneración',
    tiempoRelativo: 'hace 1 día',
    noticiaSlug: 'ley-nacional-reuso-aguas-grises-cl'
  },
  {
    id: 'av-4',
    paisIso: 'BR',
    paisNombre: 'Brasil',
    bandera: 'https://flagcdn.com/w80/br.png',
    tipo: 'politica',
    titulo: 'Ley Nacional de Cisternas y Acceso Universal al Agua',
    tiempoRelativo: 'hace 2 días',
    noticiaSlug: 'ley-nacional-cisternas-acceso-universal-br'
  },
  {
    id: 'av-5',
    paisIso: 'CO',
    paisNombre: 'Colombia',
    bandera: 'https://flagcdn.com/w80/co.png',
    tipo: 'politica',
    titulo: 'Ley de Protección Integral de Páramos y Fábricas de Agua',
    tiempoRelativo: 'hace 3 días',
    noticiaSlug: 'ley-delimitacion-proteccion-paramos-co'
  },
  {
    id: 'av-6',
    paisIso: 'UY',
    paisNombre: 'Uruguay',
    bandera: 'https://flagcdn.com/w80/uy.png',
    tipo: 'politica',
    titulo: 'Sistema Abierto de Telemetría de Agua en Tiempo Real',
    tiempoRelativo: 'hace 4 días',
    noticiaSlug: 'sistema-nacional-telemetria-calidad-agua-uy'
  }
];

