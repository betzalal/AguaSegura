/**
 * ============================================================================
 * ARCHIVO: src/core/seeds/adopciones-comunidad.seed.ts
 * PROPOSITO: Semilla de matriz de adopción regional (Niveles 0 a 4 + Escala
 *            -5 a +5), Biblioteca del Agua, Organizaciones y Usuarios de prueba.
 * ============================================================================
 */

import { Adopcion, DocumentoBiblioteca, Organizacion, Usuario } from '../tipos';

export const ADOPCIONES_INICIALES: Adopcion[] = [
  // Idea 1: cosecha_lluvia
  {
    id: 'cosecha_lluvia_BR',
    ideaId: 'cosecha_lluvia',
    paisIso: 'BR',
    nivel: 4,
    puntajeEscala11: 5,
    evidencias: [
      { tipo: 'politica', id: 'pt-br-0001', codigo: 'POL-BR-0001', titulo: 'Ley Nacional de Cisternas y Acceso Universal al Agua de Lluvia', noticiaSlug: 'ley-nacional-cisternas-acceso-universal-br' },
      { tipo: 'proyecto', id: 'pt-br-0002', codigo: 'PRY-BR-0001', titulo: 'Red Masiva de 1.2 Millones de Cisternas de Placa en el Semiárido', noticiaSlug: 'red-masiva-cisternas-placa-semiarido-br' }
    ],
    actualizadoPor: 'usr-admin',
    actualizadoEn: '2026-02-01T10:00:00Z'
  },
  {
    id: 'cosecha_lluvia_PE',
    ideaId: 'cosecha_lluvia',
    paisIso: 'PE',
    nivel: 3,
    puntajeEscala11: 3,
    evidencias: [
      { tipo: 'proyecto', id: 'pt-pe-0002', codigo: 'PRY-PE-0001', titulo: 'Programa Regional de Qochas y Siembra de Agua en Cusco', noticiaSlug: 'programa-regional-qochas-siembra-agua-cusco' }
    ],
    actualizadoPor: 'usr-editor',
    actualizadoEn: '2026-03-12T10:00:00Z'
  },
  {
    id: 'cosecha_lluvia_BO',
    ideaId: 'cosecha_lluvia',
    paisIso: 'BO',
    nivel: 2,
    puntajeEscala11: -1,
    evidencias: [
      { tipo: 'proyecto', id: 'pt-bo-0001', codigo: 'PRY-BO-0001', titulo: 'Cisternas Escolares Comunitarias en el Valle Alto', noticiaSlug: 'cisternas-escolares-comunitarias-valle-alto-bo' }
    ],
    actualizadoPor: 'usr-colab-bo',
    actualizadoEn: '2026-02-10T10:00:00Z'
  },
  {
    id: 'cosecha_lluvia_CO',
    ideaId: 'cosecha_lluvia',
    paisIso: 'CO',
    nivel: 2,
    puntajeEscala11: 1,
    evidencias: [
      { tipo: 'proyecto', id: 'pt-co-0002', codigo: 'PRY-CO-0001', titulo: 'Piloto Municipal de Techos Hídricos en Escuelas Públicas de Medellín', noticiaSlug: 'piloto-municipal-techos-hidricos-medellin' }
    ],
    actualizadoPor: 'usr-editor',
    actualizadoEn: '2026-03-04T10:00:00Z'
  },
  { id: 'cosecha_lluvia_CL', ideaId: 'cosecha_lluvia', paisIso: 'CL', nivel: 1, puntajeEscala11: 0, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-01-15T10:00:00Z' },
  { id: 'cosecha_lluvia_AR', ideaId: 'cosecha_lluvia', paisIso: 'AR', nivel: 1, puntajeEscala11: 0, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-01-15T10:00:00Z' },
  { id: 'cosecha_lluvia_PY', ideaId: 'cosecha_lluvia', paisIso: 'PY', nivel: 0, puntajeEscala11: -5, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-01-15T10:00:00Z' },
  { id: 'cosecha_lluvia_UY', ideaId: 'cosecha_lluvia', paisIso: 'UY', nivel: 0, puntajeEscala11: -4, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-01-15T10:00:00Z' },
  { id: 'cosecha_lluvia_EC', ideaId: 'cosecha_lluvia', paisIso: 'EC', nivel: 0, puntajeEscala11: -3, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-01-15T10:00:00Z' },

  // Idea 2: riego_goteo
  {
    id: 'riego_goteo_AR',
    ideaId: 'riego_goteo',
    paisIso: 'AR',
    nivel: 4,
    puntajeEscala11: 4,
    evidencias: [
      { tipo: 'politica', id: 'pt-ar-0001', codigo: 'POL-AR-0001', titulo: 'Plan Provincial de Eficiencia de Riego y Entubado de Cauces en Mendoza', noticiaSlug: 'plan-provincial-eficiencia-riego-mendoza-ar' }
    ],
    actualizadoPor: 'usr-editor',
    actualizadoEn: '2026-02-22T10:00:00Z'
  },
  {
    id: 'riego_goteo_PE',
    ideaId: 'riego_goteo',
    paisIso: 'PE',
    nivel: 3,
    puntajeEscala11: 3,
    evidencias: [
      { tipo: 'proyecto', id: 'pt-pe-0002', codigo: 'PRY-PE-0001', titulo: 'Programa Regional de Qochas y Siembra de Agua en Cusco', noticiaSlug: 'programa-regional-qochas-siembra-agua-cusco' }
    ],
    actualizadoPor: 'usr-editor',
    actualizadoEn: '2026-02-10T10:00:00Z'
  },
  {
    id: 'riego_goteo_CL',
    ideaId: 'riego_goteo',
    paisIso: 'CL',
    nivel: 3,
    puntajeEscala11: 3,
    evidencias: [
      { tipo: 'politica', id: 'pt-cl-0001', codigo: 'POL-CL-0001', titulo: 'Ley Nacional de Reúso de Aguas Grises y Regeneración Urbana', noticiaSlug: 'ley-nacional-reuso-aguas-grises-cl' }
    ],
    actualizadoPor: 'usr-editor',
    actualizadoEn: '2026-02-10T10:00:00Z'
  },
  {
    id: 'riego_goteo_BO',
    ideaId: 'riego_goteo',
    paisIso: 'BO',
    nivel: 2,
    puntajeEscala11: 2,
    evidencias: [
      { tipo: 'proyecto', id: 'pt-bo-0006', codigo: 'PRY-BO-0004', titulo: 'Piloto de Riego Presurizado Solar para Pequeños Productores en Tarija', noticiaSlug: 'piloto-riego-presurizado-solar-tarija' }
    ],
    actualizadoPor: 'usr-colab-bo',
    actualizadoEn: '2026-03-01T10:00:00Z'
  },
  { id: 'riego_goteo_BR', ideaId: 'riego_goteo', paisIso: 'BR', nivel: 2, puntajeEscala11: 1, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'riego_goteo_CO', ideaId: 'riego_goteo', paisIso: 'CO', nivel: 1, puntajeEscala11: 0, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'riego_goteo_UY', ideaId: 'riego_goteo', paisIso: 'UY', nivel: 1, puntajeEscala11: -1, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'riego_goteo_PY', ideaId: 'riego_goteo', paisIso: 'PY', nivel: 0, puntajeEscala11: -4, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'riego_goteo_EC', ideaId: 'riego_goteo', paisIso: 'EC', nivel: 0, puntajeEscala11: -3, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },

  // Idea 3: filtracion_domestica
  {
    id: 'filtracion_domestica_BO',
    ideaId: 'filtracion_domestica',
    paisIso: 'BO',
    nivel: 3,
    puntajeEscala11: 3,
    evidencias: [
      { tipo: 'proyecto', id: 'pt-bo-0007', codigo: 'PRY-BO-0005', titulo: 'Biofiltros de Arena y Carbón Activado en Comunidades de la Chiquitanía', noticiaSlug: 'biofiltros-arena-carbon-chiquitania-bo' }
    ],
    actualizadoPor: 'usr-colab-bo',
    actualizadoEn: '2026-01-10T10:00:00Z'
  },
  {
    id: 'filtracion_domestica_AR',
    ideaId: 'filtracion_domestica',
    paisIso: 'AR',
    nivel: 3,
    puntajeEscala11: 3,
    evidencias: [
      { tipo: 'proyecto', id: 'pt-ar-0002', codigo: 'PRY-AR-0001', titulo: 'Filtros de Abatimiento de Arsénico para Escuelas Rurales en Salta', noticiaSlug: 'filtros-abatimiento-arsenico-salta-ar' }
    ],
    actualizadoPor: 'usr-editor',
    actualizadoEn: '2026-02-25T10:00:00Z'
  },
  { id: 'filtracion_domestica_CO', ideaId: 'filtracion_domestica', paisIso: 'CO', nivel: 2, puntajeEscala11: 1, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'filtracion_domestica_BR', ideaId: 'filtracion_domestica', paisIso: 'BR', nivel: 2, puntajeEscala11: 2, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'filtracion_domestica_PE', ideaId: 'filtracion_domestica', paisIso: 'PE', nivel: 1, puntajeEscala11: 0, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'filtracion_domestica_EC', ideaId: 'filtracion_domestica', paisIso: 'EC', nivel: 1, puntajeEscala11: -1, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'filtracion_domestica_CL', ideaId: 'filtracion_domestica', paisIso: 'CL', nivel: 0, puntajeEscala11: -3, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'filtracion_domestica_PY', ideaId: 'filtracion_domestica', paisIso: 'PY', nivel: 0, puntajeEscala11: -4, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'filtracion_domestica_UY', ideaId: 'filtracion_domestica', paisIso: 'UY', nivel: 0, puntajeEscala11: -4, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },

  // Idea 4: saneamiento_comunitario
  {
    id: 'saneamiento_comunitario_BR',
    ideaId: 'saneamiento_comunitario',
    paisIso: 'BR',
    nivel: 4,
    puntajeEscala11: 4,
    evidencias: [
      { tipo: 'politica', id: 'pt-br-0001', codigo: 'POL-BR-0001', titulo: 'Ley Nacional de Cisternas y Acceso Universal al Agua de Lluvia', noticiaSlug: 'ley-nacional-cisternas-acceso-universal-br' }
    ],
    actualizadoPor: 'usr-editor',
    actualizadoEn: '2026-02-10T10:00:00Z'
  },
  {
    id: 'saneamiento_comunitario_PY',
    ideaId: 'saneamiento_comunitario',
    paisIso: 'PY',
    nivel: 3,
    puntajeEscala11: 3,
    evidencias: [
      { tipo: 'proyecto', id: 'pt-py-0001', codigo: 'PRY-PY-0001', titulo: 'Biodigestores Comunitarios en Barrios Ribereños de Asunción', noticiaSlug: 'biodigestores-comunitarios-ribera-asuncion-py' }
    ],
    actualizadoPor: 'usr-editor',
    actualizadoEn: '2026-02-18T10:00:00Z'
  },
  { id: 'saneamiento_comunitario_BO', ideaId: 'saneamiento_comunitario', paisIso: 'BO', nivel: 2, puntajeEscala11: 1, evidencias: [], actualizadoPor: 'usr-colab-bo', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'saneamiento_comunitario_PE', ideaId: 'saneamiento_comunitario', paisIso: 'PE', nivel: 2, puntajeEscala11: 1, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'saneamiento_comunitario_CO', ideaId: 'saneamiento_comunitario', paisIso: 'CO', nivel: 1, puntajeEscala11: 0, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'saneamiento_comunitario_CL', ideaId: 'saneamiento_comunitario', paisIso: 'CL', nivel: 1, puntajeEscala11: 0, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'saneamiento_comunitario_AR', ideaId: 'saneamiento_comunitario', paisIso: 'AR', nivel: 0, puntajeEscala11: -3, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'saneamiento_comunitario_UY', ideaId: 'saneamiento_comunitario', paisIso: 'UY', nivel: 0, puntajeEscala11: -3, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'saneamiento_comunitario_EC', ideaId: 'saneamiento_comunitario', paisIso: 'EC', nivel: 0, puntajeEscala11: -4, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },

  // Idea 5: reuso_aguas
  {
    id: 'reuso_aguas_CL',
    ideaId: 'reuso_aguas',
    paisIso: 'CL',
    nivel: 4,
    puntajeEscala11: 5,
    evidencias: [
      { tipo: 'politica', id: 'pt-cl-0001', codigo: 'POL-CL-0001', titulo: 'Ley Nacional de Reúso de Aguas Grises y Regeneración Urbana', noticiaSlug: 'ley-nacional-reuso-aguas-grises-cl' },
      { tipo: 'proyecto', id: 'pt-cl-0002', codigo: 'PRY-CL-0001', titulo: 'Biofactorías de Agua Regenerada Cero Descarga en el Norte Grande', noticiaSlug: 'biofactorias-agua-regenerada-norte-grande-cl' }
    ],
    actualizadoPor: 'usr-editor',
    actualizadoEn: '2026-02-14T10:00:00Z'
  },
  {
    id: 'reuso_aguas_PE',
    ideaId: 'reuso_aguas',
    paisIso: 'PE',
    nivel: 3,
    puntajeEscala11: 3,
    evidencias: [
      { tipo: 'politica', id: 'pt-pe-0001', codigo: 'POL-PE-0001', titulo: 'Mecanismo Nacional de Retribución por Servicios Ecosistémicos Hídricos (MERESE)', noticiaSlug: 'mecanismo-nacional-retribucion-ecosistemicos-pe' }
    ],
    actualizadoPor: 'usr-editor',
    actualizadoEn: '2026-02-01T10:00:00Z'
  },
  { id: 'reuso_aguas_BR', ideaId: 'reuso_aguas', paisIso: 'BR', nivel: 2, puntajeEscala11: 1, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'reuso_aguas_AR', ideaId: 'reuso_aguas', paisIso: 'AR', nivel: 1, puntajeEscala11: 0, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'reuso_aguas_BO', ideaId: 'reuso_aguas', paisIso: 'BO', nivel: 1, puntajeEscala11: -1, evidencias: [], actualizadoPor: 'usr-colab-bo', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'reuso_aguas_CO', ideaId: 'reuso_aguas', paisIso: 'CO', nivel: 0, puntajeEscala11: -3, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'reuso_aguas_PY', ideaId: 'reuso_aguas', paisIso: 'PY', nivel: 0, puntajeEscala11: -5, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'reuso_aguas_UY', ideaId: 'reuso_aguas', paisIso: 'UY', nivel: 0, puntajeEscala11: -3, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'reuso_aguas_EC', ideaId: 'reuso_aguas', paisIso: 'EC', nivel: 0, puntajeEscala11: -4, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },

  // Idea 6: gestion_cuencas
  {
    id: 'gestion_cuencas_PE',
    ideaId: 'gestion_cuencas',
    paisIso: 'PE',
    nivel: 4,
    puntajeEscala11: 5,
    evidencias: [
      { tipo: 'politica', id: 'pt-pe-0001', codigo: 'POL-PE-0001', titulo: 'Mecanismo Nacional de Retribución por Servicios Ecosistémicos Hídricos (MERESE)', noticiaSlug: 'mecanismo-nacional-retribucion-ecosistemicos-pe' }
    ],
    actualizadoPor: 'usr-editor',
    actualizadoEn: '2026-01-18T10:00:00Z'
  },
  {
    id: 'gestion_cuencas_CO',
    ideaId: 'gestion_cuencas',
    paisIso: 'CO',
    nivel: 4,
    puntajeEscala11: 5,
    evidencias: [
      { tipo: 'politica', id: 'pt-co-0001', codigo: 'POL-CO-0001', titulo: 'Ley de Delimitación y Protección Integral de Páramos y Fábricas de Agua', noticiaSlug: 'ley-delimitacion-proteccion-paramos-co' }
    ],
    actualizadoPor: 'usr-editor',
    actualizadoEn: '2026-01-28T10:00:00Z'
  },
  {
    id: 'gestion_cuencas_BO',
    ideaId: 'gestion_cuencas',
    paisIso: 'BO',
    nivel: 3,
    puntajeEscala11: 4,
    evidencias: [
      { tipo: 'proyecto', id: 'pt-bo-0003', codigo: 'PRY-BO-0003', titulo: 'Restauración de Bofedales Altoandinos en Cabecera de Cuenca', noticiaSlug: 'restauracion-bofedales-altoandinos-la-paz' },
      { tipo: 'politica', id: 'pt-bo-0004', codigo: 'POL-BO-0001', titulo: 'Reglamento Departamental de Protección de Cabeceras Hídricas y Bofedales', noticiaSlug: 'reglamento-departamental-cabeceras-hidricas-bo' }
    ],
    actualizadoPor: 'usr-colab-bo',
    actualizadoEn: '2026-02-15T10:00:00Z'
  },
  {
    id: 'gestion_cuencas_UY',
    ideaId: 'gestion_cuencas',
    paisIso: 'UY',
    nivel: 3,
    puntajeEscala11: 4,
    evidencias: [
      { tipo: 'politica', id: 'pt-uy-0001', codigo: 'POL-UY-0001', titulo: 'Sistema Nacional Abierto de Telemetría y Calidad de Agua en Tiempo Real', noticiaSlug: 'sistema-nacional-telemetria-calidad-agua-uy' }
    ],
    actualizadoPor: 'usr-editor',
    actualizadoEn: '2026-02-04T10:00:00Z'
  },
  {
    id: 'gestion_cuencas_EC',
    ideaId: 'gestion_cuencas',
    paisIso: 'EC',
    nivel: 3,
    puntajeEscala11: 3,
    evidencias: [
      { tipo: 'proyecto', id: 'pt-ec-0001', codigo: 'PRY-EC-0001', titulo: 'Fondo Fideicomiso de Conservación de Páramos Andinos en Quito', noticiaSlug: 'fondo-conservacion-paramos-quito-ec' }
    ],
    actualizadoPor: 'usr-editor',
    actualizadoEn: '2026-03-08T10:00:00Z'
  },
  { id: 'gestion_cuencas_BR', ideaId: 'gestion_cuencas', paisIso: 'BR', nivel: 2, puntajeEscala11: 2, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'gestion_cuencas_CL', ideaId: 'gestion_cuencas', paisIso: 'CL', nivel: 2, puntajeEscala11: 1, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'gestion_cuencas_AR', ideaId: 'gestion_cuencas', paisIso: 'AR', nivel: 1, puntajeEscala11: 0, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },
  { id: 'gestion_cuencas_PY', ideaId: 'gestion_cuencas', paisIso: 'PY', nivel: 0, puntajeEscala11: -3, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' }
];

export const BIBLIOTECA_INICIAL: DocumentoBiblioteca[] = [
  {
    id: 'bib-001',
    titulo: 'Manual Práctico de Cosecha de Agua de Lluvia para Escuelas y Comunidades',
    slug: 'manual-cosecha-agua-lluvia-escuelas-comunidades',
    tipo: 'documento',
    paisIso: 'BO',
    anio: 2026,
    fechaExacta: '2026-02-10',
    tema: 'comunidad',
    resumen: 'Guía paso a paso para dimensionar techos de captación, instalar filtros de primeras aguas y construir cisternas de ferrocemento de bajo costo.',
    archivoUrl: '/mock/estudio-demo.pdf',
    fuente: 'Red Agua Bolivia / Agua Segura',
    etiquetas: ['cosecha_lluvia', 'comunidad', 'metodos', 'cisternas'],
    relacionados: [
      { tipo: 'proyecto', id: 'pt-bo-0001', titulo: 'Cisternas Escolares Comunitarias en el Valle Alto', slug: 'cisternas-escolares-comunitarias-valle-alto-bo' }
    ],
    estadoPublicacion: 'publicado',
    creadoPor: 'usr-colab-bo'
  },
  {
    id: 'bib-002',
    titulo: 'Guía de Filtración Doméstica y Purificación Segura para la Familia',
    slug: 'guia-filtracion-domestica-purificacion-familia',
    tipo: 'estudio',
    paisIso: 'BO',
    anio: 2025,
    fechaExacta: '2025-11-18',
    tema: 'familia',
    resumen: 'Comparativa técnica de biofiltros de arena lenta, carbón activado, velas cerámicas y desinfección solar para hogares rurales y urbanos.',
    archivoUrl: '/mock/estudio-demo.pdf',
    fuente: 'Instituto de Salud Hídrica / Sawalife',
    etiquetas: ['filtracion_domestica', 'familia', 'metodos', 'salud'],
    relacionados: [
      { tipo: 'proyecto', id: 'pt-bo-0007', titulo: 'Biofiltros de Arena y Carbón Activado en Comunidades de la Chiquitanía', slug: 'biofiltros-arena-carbon-chiquitania-bo' }
    ],
    estadoPublicacion: 'publicado',
    creadoPor: 'usr-editor'
  },
  {
    id: 'bib-003',
    titulo: 'Compendio de Leyes de Retribución por Servicios Ecosistémicos Hídricos en los Andes',
    slug: 'compendio-leyes-merese-hidrico-andes',
    tipo: 'ley',
    paisIso: 'PE',
    anio: 2025,
    fechaExacta: '2025-05-20',
    tema: 'ciudad',
    resumen: 'Texto comparado de la legislación peruana MERESE, fondos de agua en Ecuador y protección de páramos en Colombia para gobiernos municipales.',
    archivoUrl: '/mock/estudio-demo.pdf',
    fuente: 'Observatorio Legislativo Agua Segura',
    etiquetas: ['gestion_cuencas', 'ciudad', 'politicas', 'MERESE'],
    relacionados: [
      { tipo: 'politica', id: 'pt-pe-0001', titulo: 'Mecanismo Nacional de Retribución por Servicios Ecosistémicos Hídricos (MERESE)', slug: 'mecanismo-nacional-retribucion-ecosistemicos-pe' }
    ],
    estadoPublicacion: 'publicado',
    creadoPor: 'usr-editor'
  },
  {
    id: 'bib-004',
    titulo: 'Protocolo de Eficiencia Hídrica y Huella de Agua para Empresas y Lugares de Trabajo',
    slug: 'protocolo-eficiencia-hidrica-empresas-trabajo',
    tipo: 'informe',
    paisIso: 'CL',
    anio: 2026,
    fechaExacta: '2026-01-30',
    tema: 'trabajo',
    resumen: 'Metodología para auditar el consumo en oficinas e industrias, implementar reúso de aguas grises e integrar metas de neutralidad hídrica.',
    archivoUrl: '/mock/estudio-demo.pdf',
    fuente: 'Agua Segura Consultoría',
    etiquetas: ['reuso_aguas', 'trabajo', 'metodos', 'huella_hidrica'],
    relacionados: [
      { tipo: 'politica', id: 'pt-cl-0001', titulo: 'Ley Nacional de Reúso de Aguas Grises y Regeneración Urbana', slug: 'ley-nacional-reuso-aguas-grises-cl' }
    ],
    estadoPublicacion: 'publicado',
    creadoPor: 'usr-admin'
  },
  {
    id: 'bib-005',
    titulo: 'Hito Histórico (2000): La Guerra del Agua de Cochabamba y el Reconocimiento del Agua como Derecho Humano',
    slug: 'hito-historico-guerra-del-agua-cochabamba-2000',
    tipo: 'hito',
    paisIso: 'BO',
    anio: 2000,
    fechaExacta: '2000-04-10',
    tema: 'comunidad',
    resumen: 'Memoria histórica del movimiento ciudadano en Bolivia que sentó las bases para la Declaración de la ONU de 2010 sobre el derecho humano al agua potable y el saneamiento.',
    fuente: 'Archivo Histórico del Agua en Sudamérica',
    etiquetas: ['hito', 'derecho_humano', 'comunidad', 'BO'],
    relacionados: [],
    estadoPublicacion: 'publicado',
    creadoPor: 'usr-admin'
  },
  {
    id: 'bib-006',
    titulo: 'Hito Histórico (2013): Institucionalización del Programa Nacional de Cisternas en el Semiárido Brasileño',
    slug: 'hito-historico-programa-cisternas-brasil-2013',
    tipo: 'hito',
    paisIso: 'BR',
    anio: 2013,
    fechaExacta: '2013-09-17',
    tema: 'metodos',
    resumen: 'Promulgación de la política federal que escaló la construcción comunitaria de más de un millón de cisternas de agua de lluvia.',
    fuente: 'Archivo Histórico del Agua en Sudamérica',
    etiquetas: ['hito', 'cosecha_lluvia', 'metodos', 'BR'],
    relacionados: [
      { tipo: 'politica', id: 'pt-br-0001', titulo: 'Ley Nacional de Cisternas y Acceso Universal al Agua de Lluvia', slug: 'ley-nacional-cisternas-acceso-universal-br' }
    ],
    estadoPublicacion: 'publicado',
    creadoPor: 'usr-admin'
  }
];

export const ORGANIZACIONES_INICIALES: Organizacion[] = [
  {
    id: 'org-001',
    nombre: 'Red Agua Segura Bolivia',
    tipo: 'fundacion',
    paisIso: 'BO',
    logoUrl: '💧',
    descripcion: 'Articulación de ingenieros, voluntarios y comunidades dedicada a implementar cosecha de agua de lluvia y biofiltración en zonas periurbanas y rurales.',
    web: 'https://aguasegura.org',
    contacto: 'bolivia@aguasegura.org',
    estado: 'aprobada'
  },
  {
    id: 'org-002',
    nombre: 'Sawalife · Impulsor Tecnológico y Sostenibilidad',
    tipo: 'empresa',
    paisIso: 'BO',
    logoUrl: '🌿',
    descripcion: 'Organización aliada que impulsa el desarrollo tecnológico, la educación ambiental y las soluciones de filtración doméstica para un futuro sostenible.',
    web: 'https://sawalife.com',
    contacto: 'contacto@sawalife.com',
    estado: 'aprobada'
  },
  {
    id: 'org-003',
    nombre: 'Observatorio Andino de Cuencas y Glaciares',
    tipo: 'institucion',
    paisIso: 'PE',
    logoUrl: '🏔️',
    descripcion: 'Centro de investigación interuniversitario enfocado en siembra y cosecha de agua (qochas) y monitoreo de bofedales altoandinos.',
    web: 'https://ejemplo-andino.org',
    contacto: 'info@ejemplo-andino.org',
    estado: 'aprobada'
  },
  {
    id: 'org-004',
    nombre: 'Secretaría Regional de Recursos Hídricos Cuyo (Red Cooperación)',
    tipo: 'gobierno',
    paisIso: 'AR',
    logoUrl: '🏛️',
    descripcion: 'Entidad gubernamental participante en el intercambio de normativas de riego tecnificado y eficiencia de cuencas áridas.',
    web: 'https://ejemplo-cuyo.gob.ar',
    contacto: 'cooperacion@ejemplo-cuyo.gob.ar',
    estado: 'aprobada'
  },
  {
    id: 'org-005',
    nombre: 'Alianza Semiárido Vivo',
    tipo: 'colaborador',
    paisIso: 'BR',
    logoUrl: '🌧️',
    descripcion: 'Equipo de colaboradores territoriales que documenta tecnologías sociales de captación pluvial y reúso agrícola en el Nordeste.',
    web: 'https://ejemplo-semiarido.org.br',
    contacto: 'rede@ejemplo-semiarido.org.br',
    estado: 'aprobada'
  },
  {
    id: 'org-006',
    nombre: 'Red de Escuelas Hídricas de Medellín',
    tipo: 'institucion',
    paisIso: 'CO',
    logoUrl: '🏫',
    descripcion: 'Comunidad educativa que implementa techos hídricos y formación ciudadana en el cuidado de microcuencas urbanas.',
    web: 'https://ejemplo-escuelasagua.edu.co',
    contacto: 'escuelas@ejemplo-escuelasagua.edu.co',
    estado: 'aprobada'
  }
];

export const USUARIOS_DEMO: Usuario[] = [
  {
    uid: 'usr-superadmin',
    nombre: 'Dirección',
    apellido: 'Agua Segura (Superadmin)',
    correo: 'admin@aguasegura.org',
    paisIso: 'BO',
    rol: 'superadmin',
    paisesAsignados: ['BO', 'PE', 'BR', 'CL', 'CO', 'AR', 'PY', 'UY', 'EC', 'VE', 'GY', 'SR'],
    institucion: 'Agua Segura Internacional',
    estado: 'activo',
    aceptoTerminos: true,
    creadoEn: '2025-01-01T00:00:00Z',
    ultimoAcceso: '2026-10-30T10:00:00Z'
  },
  {
    uid: 'usr-editor',
    nombre: 'Valeria',
    apellido: 'Mendoza (Editora Regional)',
    correo: 'editor@aguasegura.org',
    paisIso: 'PE',
    rol: 'editor',
    paisesAsignados: ['PE', 'BO', 'CL', 'CO', 'EC'],
    institucion: 'Observatorio Editorial Agua Segura',
    estado: 'activo',
    aceptoTerminos: true,
    creadoEn: '2025-03-10T00:00:00Z',
    ultimoAcceso: '2026-10-30T09:30:00Z'
  },
  {
    uid: 'usr-colab-bo',
    nombre: 'Carlos',
    apellido: 'Quispe (Colaborador Bolivia)',
    correo: 'bolivia@aguasegura.org',
    paisIso: 'BO',
    rol: 'colaborador_pais',
    paisesAsignados: ['BO'],
    institucion: 'Red Agua Bolivia',
    estado: 'activo',
    aceptoTerminos: true,
    creadoEn: '2025-06-15T00:00:00Z',
    ultimoAcceso: '2026-10-29T18:00:00Z'
  },
  {
    uid: 'usr-miembro',
    nombre: 'Lucía',
    apellido: 'Fernández (Ciudadana)',
    correo: 'lucia@ejemplo.org',
    paisIso: 'AR',
    rol: 'miembro',
    paisesAsignados: [],
    institucion: 'Vecinos por el Agua',
    estado: 'activo',
    aceptoTerminos: true,
    creadoEn: '2026-01-20T00:00:00Z',
    ultimoAcceso: '2026-10-28T14:00:00Z'
  }
];

