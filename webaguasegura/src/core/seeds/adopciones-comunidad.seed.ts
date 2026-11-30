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
  { id: 'gestion_cuencas_PY', ideaId: 'gestion_cuencas', paisIso: 'PY', nivel: 0, puntajeEscala11: -3, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-02-01T10:00:00Z' },

  // Idea 7: desalinizacion
  {
    id: 'desalinizacion_CL',
    ideaId: 'desalinizacion',
    paisIso: 'CL',
    nivel: 3,
    puntajeEscala11: 4,
    evidencias: [
      { tipo: 'politica', id: 'pt-cl-0002', codigo: 'POL-CL-0002', titulo: 'Ley de Desalinización y Concesiones Marítimas Multipropósito', noticiaSlug: 'chile-promulga-primera-ley-desalinizacion-us-23914-millones' }
    ],
    actualizadoPor: 'usr-admin',
    actualizadoEn: '2026-11-30T10:00:00Z'
  },
  { id: 'desalinizacion_PE', ideaId: 'desalinizacion', paisIso: 'PE', nivel: 2, puntajeEscala11: 1, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-11-30T10:00:00Z' },
  { id: 'desalinizacion_AR', ideaId: 'desalinizacion', paisIso: 'AR', nivel: 1, puntajeEscala11: 0, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-11-30T10:00:00Z' },
  { id: 'desalinizacion_BR', ideaId: 'desalinizacion', paisIso: 'BR', nivel: 1, puntajeEscala11: 0, evidencias: [], actualizadoPor: 'usr-editor', actualizadoEn: '2026-11-30T10:00:00Z' }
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
    imagenFondo: '/mock/img-cosecha-1.svg',
    detallesRectangulos: [
      {
        etiqueta: '2026 – 2030',
        texto: 'Se inicia todo el proyecto, dimensionamiento de techos escolares y se alista todo para la construcción.'
      },
      {
        etiqueta: '2030',
        texto: 'Se tienen las lagunas y cisternas de ferrocemento funcionando para toda la población escolar.'
      },
      {
        etiqueta: '2033',
        texto: 'Se termina la construcción de las lagunas artificiales subterráneas y recarga acuífera fase 3.'
      }
    ],
    cuerpoLibro: `
      <p class="lead">Este manual técnico reúne la experiencia de campo acumulada en escuelas periurbanas y comunidades rurales, donde la cosecha de agua de lluvia garantiza autonomía hídrica durante los ocho meses secos del año.</p>
      <h3>1. Cálculo del potencial de captación pluvial</h3>
      <p>Todo techo limpio de calamina, teja o losa es una microcuenca lista para operar. Para estimar el volumen anual capturable se multiplica el área del techo por la precipitación anual local y por un coeficiente de escorrentía de 0.85.</p>
      <p>Un techo escolar estándar de 400 m² en una zona de 550 mm anuales permite cosechar más de 187.000 litros de agua segura cada temporada de lluvias, cubriendo baterías sanitarias, lavado de manos y riego del huerto escolar.</p>
      <blockquote>"Cada milímetro de lluvia que cae sobre un metro cuadrado de techo equivale a un litro de agua que puede almacenarse para la escuela o perderse por escorrentía."</blockquote>
      <h3>2. Sistema interceptor de primeras aguas</h3>
      <p>Los primeros 1.5 milímetros de cada lluvia lavan el polvo y hojas depositadas sobre la cubierta. El manual detalla cómo ensamblar con tubería PVC un desviador automático que bloquea el paso de esa primera agua hacia la cisterna principal.</p>
      <p>Una vez lleno el tubo interceptor, una bola flotante sella la cámara de descarte y desvía automáticamente el flujo limpio hacia el filtro de grava, arena sílice y carbón activado.</p>
      <h3>3. Cisternas de ferrocemento de 52.000 litros</h3>
      <p>A diferencia del hormigón armado tradicional, el ferrocemento emplea malla electrosoldada, alambre tejido y mortero rico en cemento, reduciendo los costos hasta en un 45% y permitiendo levantar el reservorio en 12 jornadas comunitarias.</p>
      <p>El curado húmedo durante los primeros 14 días y el enlucido interior impermeable garantizan una estructura monolítica libre de fisuras con una vida útil superior a los 35 años.</p>
      <h3>4. Gobernanza escolar y mantenimiento anual</h3>
      <p>Cada unidad educativa conforma su Brigada del Agua integrada por docentes, estudiantes y padres de familia. Antes del inicio de la época de lluvias en octubre, la brigada limpia canaletas, purga la válvula inferior del interceptor y verifica la cubierta protectora del reservorio.</p>
      <p>Al finalizar este recorrido técnico, puedes descargar el plano constructivo completo y la lista de materiales desde el botón lateral para replicarlo en tu municipio.</p>
    `,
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
    imagenFondo: '/mock/img-filtro-1.svg',
    detallesRectangulos: [
      {
        etiqueta: 'Detalle Único · Biofiltración Familiar',
        texto: 'Comparativa verificada de remoción microbiológica (99.4%) mediante arena sílice, carbón activado granulado y velas cerámicas.'
      }
    ],
    cuerpoLibro: `
      <p class="lead">Obtener agua microbiológicamente segura en el punto de consumo es la barrera sanitaria más efectiva para proteger la salud infantil y reducir el gasto familiar en agua embotellada o combustible para hervir agua.</p>
      <h3>1. Biofiltros de arena lenta y capa biológica</h3>
      <p>El filtro de arena de flujo intermitente opera mediante cuatro zonas hidráulicas y una biopelícula superficial que consume patógenos, combinada con arena fina lavada y grava de soporte.</p>
      <p>Su mantenimiento requiere únicamente un raspado superficial húmedo cada vez que el caudal disminuye, sin necesidad de electricidad ni repuestos importados.</p>
      <blockquote>"La combinación de arena sílice graduada con una etapa posterior de carbón activado elimina tanto turbidez y bacterias como olores, cloro residual y compuestos orgánicos."</blockquote>
      <h3>2. Selección y lavado de los medios filtrantes</h3>
      <p>La eficacia del biofiltro depende de la granulometría de la arena (0.15 a 0.35 mm) y del lavado previo hasta obtener agua completamente cristalina. Abajo se colocan dos capas de grava graduada que impiden la migración de granos finos hacia el tubo difusor de salida.</p>
      <h3>3. Protocolo de mantenimiento en el hogar</h3>
      <p>Esta guía incluye las tablas ilustradas de limpieza quincenal, pruebas sencillas de turbidez y recomendaciones de almacenamiento seguro en recipientes cerrados con grifo para evitar la recontaminación dentro de la vivienda.</p>
      <h3>4. Resultados verificados en comunidades</h3>
      <p>En las 500 familias monitoreadas en la Chiquitanía y el Chaco, la incidencia de enfermedades gastrointestinales disminuyó en un 68% tras los primeros seis meses de uso continuo del biofiltro familiar.</p>
    `,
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
    imagenFondo: '/mock/img-cuenca-1.svg',
    detallesRectangulos: [
      {
        etiqueta: '2014 – 2018 · Marco Legal',
        texto: 'Promulgación de la Ley N° 30215 en Perú y creación de los primeros fideicomisos tarifarios para conservar cabeceras de cuenca.'
      },
      {
        etiqueta: '2019 – 2023 · Qochas y Páramos',
        texto: 'Escalamiento regional de siembra y cosecha de agua en Cusco, Quito y Bogotá con participación directa de comunidades altoandinas.'
      },
      {
        etiqueta: '2024 – 2026 · Modelo Regional',
        texto: 'Consolidación de directivas para que cualquier municipio sudamericano vincule un porcentaje de su tarifa a infraestructura natural.'
      }
    ],
    cuerpoLibro: `
      <p class="lead">Este compendio legislativo reúne y compara las tres normativas más avanzadas de Sudamérica para financiar la protección de las fuentes naturales de agua: el mecanismo MERESE del Perú, los Fideicomisos de Agua de Ecuador y la Ley de Páramos de Colombia.</p>
      <h3>1. Cómo funciona la retribución hídrica en la tarifa</h3>
      <p>El principio jurídico y económico es directo: las ciudades e industrias ubicadas en la cuenca baja destinan entre el 1% y el 3% de la recaudación tarifaria a un fondo intangible dedicado exclusivamente a financiar acciones de restauración hidrológica en la cuenca alta (cierre de pastoreo en bofedales, construcción de qochas, reforestación con especies nativas y monitoreo comunitario).</p>
      <h3>2. Plantillas de ordenanza municipal listas para adaptar</h3>
      <p>En los anexos del libro se incluyen borradores jurídicos adaptables para gobiernos departamentales, provinciales y municipales que deseen crear su propio fondo de protección de cabeceras hídricas sin depender de largos procesos legislativos nacionales.</p>
    `,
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
    imagenFondo: '/mock/img-saneamiento-1.svg',
    detallesRectangulos: [
      {
        etiqueta: 'Paso 01 · Auditoría de Huella',
        texto: 'Medición por telemetría del consumo directo e indirecto en procesos productivos, sanitarios y áreas verdes.'
      },
      {
        etiqueta: 'Paso 02 · Reúso de Aguas Grises',
        texto: 'Separación y tratamiento in situ conforme a estándares de la Ley N° 21.075 para recirculación del 65% del caudal.'
      },
      {
        etiqueta: 'Paso 03 · Neutralidad Hídrica',
        texto: 'Compensación verificada apadrinando sistemas de agua segura en escuelas y comunidades de la misma cuenca.'
      }
    ],
    cuerpoLibro: `
      <p class="lead">Basado en la experiencia de las biofactorías del Norte Grande de Chile y la Ley N° 21.075 de Aguas Grises, este protocolo guía a empresas, parques industriales, hoteles y edificios públicos hacia la regeneración y recirculación del agua.</p>
      <h3>1. Diagnóstico y balance hídrico por sectores</h3>
      <p>El primer capítulo establece los indicadores de consumo específico por trabajador o por tonelada producida, permitiendo detectar fugas ocultas y pérdidas por evaporación en torres de enfriamiento y riego ornamental.</p>
      <h3>2. Ingeniería de reúso en edificaciones</h3>
      <p>Se detallan los diagramas de doble red hidráulica y los trenes de tratamiento compacto (filtración por membranas, biofiltros aireados y desinfección UV) que permiten reutilizar el agua de lavamanos y duchas en fluxómetros, limpieza y riego sin riesgo sanitario.</p>
    `,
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
    imagenFondo: '/mock/img-politica-1.svg',
    detallesRectangulos: [
      {
        etiqueta: 'Abril 2000 · Hito Sudamericano',
        texto: 'Defensa de los sistemas comunitarios de agua y cooperativas vecinales que inspiró el reconocimiento constitucional e internacional del derecho al agua.'
      }
    ],
    cuerpoLibro: `
      <p class="lead">En abril del año 2000, la ciudad y los valles de Cochabamba protagonizaron uno de los acontecimientos más trascendentales en la historia mundial de la gobernanza hídrica: la defensa ciudadana de las fuentes comunitarias, pozos cooperativos y usos consuetudinarios del agua.</p>
      <h3>1. Los comités de agua y la gestión participativa</h3>
      <p>Este documento histórico analiza cómo los regantes del Valle Central y los comités de agua potable de la zona sur habían construido durante décadas su propia infraestructura autogestionada, y cómo su articulación pacífica logró modificar la Ley N° 2029 para proteger la gestión social del recurso.</p>
      <h3>2. De Cochabamba a la Resolución 64/292 de las Naciones Unidas</h3>
      <p>Diez años después, el 28 de julio de 2010, la Asamblea General de las Naciones Unidas reconoció explícitamente el derecho humano al agua y al saneamiento, reafirmando que el acceso a agua limpia y segura es indispensable para la realización de todos los derechos humanos.</p>
    `,
    archivoUrl: '/mock/estudio-demo.pdf',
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
    imagenFondo: '/mock/img-cosecha-1.svg',
    detallesRectangulos: [
      {
        etiqueta: '1999 – 2003 · Nacimiento ASA',
        texto: 'La Articulación del Semiárido Brasileño diseña la cisterna de placas de cemento de 16.000 litros junto a familias rurales.'
      },
      {
        etiqueta: '2003 – 2013 · Escala de 1 Millón',
        texto: 'Despliegue masivo en nueve estados del Nordeste demostrando reducción del 70% en enfermedades de origen hídrico.'
      },
      {
        etiqueta: '2013 – Hoy · Ley Federal 12.873',
        texto: 'Blindaje legislativo del programa e incorporación de cisternas productivas de 52.000 litros para soberanía alimentaria.'
      }
    ],
    cuerpoLibro: `
      <p class="lead">La historia del Programa Un Millón de Cisternas (P1MC) en el semiárido de Brasil demuestra cómo una tecnología social nacida desde las organizaciones comunitarias puede transformarse en política de Estado de alcance continental.</p>
      <h3>1. De la emergencia de los camiones cisterna a la autonomía</h3>
      <p>Durante más de un siglo, las sequías cíclicas del Nordeste brasileño se atendían con distribución de agua en camiones cisterna (carros-pipa) de alto costo y baja calidad sanitaria. La construcción de cisternas cilíndricas de placas prefabricadas de cemento conectadas al techo de cada vivienda cambió para siempre la relación de las familias con su territorio.</p>
      <h3>2. Segunda agua: Cisternas para producir alimentos</h3>
      <p>Una vez garantizada el agua de beber ("primera agua"), la Ley Federal N° 12.873 impulsó la "segunda agua": reservorios de 52.000 litros, barreiros trincheira y bombas populares que permiten a cada familia mantener una huerta diversificada y animales menores durante toda la estación seca.</p>
    `,
    archivoUrl: '/mock/estudio-demo.pdf',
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

