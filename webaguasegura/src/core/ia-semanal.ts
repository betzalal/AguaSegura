/**
 * ============================================================================
 * ARCHIVO: src/core/ia-semanal.ts
 * PROPOSITO: Motor Analítico Semanal de Inteligencia Artificial (Corte de los
 *            Miércoles) y Flujo de Aprobación Privada del Dueño (Parte 3).
 *            - Recopila todas las noticias, políticas, proyectos y puntajes de
 *              comparación de la base de datos.
 *            - Genera un informe profundo (panorama mundial y sudamericano,
 *              significado de la barra comparativa y recetas/soluciones país
 *              por país bajo la filosofía "Si lo puedo hacer, tú también").
 *            - Nunca publica directo: guarda primero como 'pendiente_aprobacion'
 *              para que el dueño lo revise en /ia-aprobacion.html y elija
 *              "Acepto y publicar" o "Cambia esto / Regenerar".
 * ============================================================================
 */

import {
  obtenerNoticias,
  obtenerProyectos,
  obtenerPoliticas,
  obtenerPaises,
  obtenerAdopciones,
  obtenerIdeas,
  registrarAuditoria
} from './db';
import { Usuario } from './tipos';

export interface DiagnosticoPaisIA {
  paisIso: string;
  paisNombre: string;
  bandera: string;
  puntajePromedio11: number; // Escala -5 a +5 (API / VPS)
  nivelPredominante: number; // 0 a 4
  etiquetaEstado: string;
  resumenSituacion: string;
  significadoComparacion: string;
  solucionAconsejadaIA: string;
  referenteVecinoAReplicar: {
    paisVecino: string;
    codigoEvidencia: string;
    tituloEvidencia: string;
    slugNoticia: string;
  };
}

export interface InformeSemanalIA {
  id: string;
  semanaEtiqueta: string;
  fechaCorteMiercoles: string;
  fechaPublicacion?: string;
  estado: 'pendiente_aprobacion' | 'publicado';
  titularSemana: string;
  subtituloSemana: string;
  panoramaMundialYSudamericano: string[]; // Múltiples párrafos de análisis profundo
  analisisComparacionRegional: string[]; // Explicación profunda de la barra y puntajes
  agendaAguaSeguraEditorial: string;
  estadisticasSemana: {
    noticiasAnalizadas: number;
    proyectosActivos: number;
    politicasVigentes: number;
    paisesEnAvance: number;
  };
  hojaDeRutaPorPais: DiagnosticoPaisIA[];
  instruccionesDuenoHistorial: string[];
  aprobadoPor?: string;
}

export interface ConfiguracionIA {
  proveedor: 'gemini' | 'openai' | 'motor_local';
  apiKey: string;
  modelo: string;
  diaCorte: 'Miercoles';
  horaCorte: string;
  agendaDirectriz: string;
  notificarCorreoDueno: string;
}

const STORAGE_KEY_INFORMES = 'aguasegura_db_v1_ia_informes';
const STORAGE_KEY_CONFIG_IA = 'aguasegura_db_v1_ia_config';

const CONFIG_IA_INICIAL: ConfiguracionIA = {
  proveedor: 'gemini',
  apiKey: '',
  modelo: 'gemini-2.5-flash',
  diaCorte: 'Miercoles',
  horaCorte: '08:00 (Hora Bolivia / GMT-4)',
  agendaDirectriz:
    'Priorizar siempre la filosofía "Si un país lo pudo hacer, tú también": demostrar con datos abiertos, leyes vigentes y proyectos reales que las soluciones hídricas ya existen en Sudamérica y pueden replicarse entre gobiernos vecinos sin empezar desde cero.',
  notificarCorreoDueno: 'direccion@aguasegura.org'
};

export function obtenerConfigIA(): ConfiguracionIA {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CONFIG_IA);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_CONFIG_IA, JSON.stringify(CONFIG_IA_INICIAL));
      return CONFIG_IA_INICIAL;
    }
    return JSON.parse(raw) as ConfiguracionIA;
  } catch {
    return CONFIG_IA_INICIAL;
  }
}

export function guardarConfigIA(parcial: Partial<ConfiguracionIA>): ConfiguracionIA {
  const actual = obtenerConfigIA();
  const nuevo = { ...actual, ...parcial };
  localStorage.setItem(STORAGE_KEY_CONFIG_IA, JSON.stringify(nuevo));
  return nuevo;
}

/**
 * Construye dinámicamente el diagnóstico y soluciones país por país
 * cruzando los datos reales de la base de datos (proyectos, políticas y niveles).
 */
function construirDiagnosticoPaises(enfoqueExtra?: string): DiagnosticoPaisIA[] {
  const paises = obtenerPaises();
  const adopciones = obtenerAdopciones();
  const proyectos = obtenerProyectos({ soloPublicados: true });
  const politicas = obtenerPoliticas({ soloPublicados: true });

  const recetasPorIso: Record<
    string,
    {
      resumen: string;
      significado: string;
      solucion: string;
      vecino: { paisVecino: string; codigoEvidencia: string; tituloEvidencia: string; slugNoticia: string };
    }
  > = {
    BR: {
      resumen:
        'Líder regional en infraestructura descentralizada de captación pluvial en zonas semiáridas y marco regulatorio federal de saneamiento.',
      significado:
        'Su ubicación a la derecha de la barra (+4.2 promedio) refleja que no solo tiene leyes aprobadas, sino programas con más de un millón de familias beneficiadas y presupuesto multianual protegido.',
      solucion:
        'Siguiente meta recomendada por IA: Expandir el modelo de biofactorías de reúso industrial (que hoy lidera Chile) hacia las cuencas metropolitanas de São Paulo y Belo Horizonte para reducir la presión sobre embalses.',
      vecino: {
        paisVecino: 'Chile (CL)',
        codigoEvidencia: 'PRY-CL-0001',
        tituloEvidencia: 'Red de Biofactorías de Reúso de Aguas Residuales en el Norte Grande',
        slugNoticia: 'biofactorias-reuso-aguas-norte-grande-chile'
      }
    },
    CL: {
      resumen:
        'Referente sudamericano en reúso de aguas grises urbanas, desalinización y eficiencia de riego tecnificado en zonas hiperáridas.',
      significado:
        'Su puntaje alto (+3.8) demuestra alta madurez tecnológica y normativa (Ley 21.075), aunque presenta brechas en restauración comunitaria de cuencas altoandinas.',
      solucion:
        'Siguiente meta recomendada por IA: Incorporar los mecanismos de retribución por servicios ecosistémicos e infiltración natural (Qochas) que Perú aplica con éxito para recargar acuíferos de montaña a bajo costo.',
      vecino: {
        paisVecino: 'Perú (PE)',
        codigoEvidencia: 'PRY-PE-0001',
        tituloEvidencia: 'Programa Regional de Qochas y Siembra de Agua en Cusco',
        slugNoticia: 'programa-regional-qochas-siembra-agua-cusco'
      }
    },
    PE: {
      resumen:
        'Vanguardia en infraestructura natural andina (siembra y cosecha de agua) respaldada por la Ley N° 30215 de Servicios Ecosistémicos.',
      significado:
        'Se ubica en el bloque de implementación (+3.4) porque conectó el recibo tarifario urbano con la conservación de cabeceras de cuenca campesinas.',
      solucion:
        'Siguiente meta recomendada por IA: Escalar sistemas de filtración doméstica de emergencia y captación en escuelas periurbanas siguiendo el estándar de los Techos Hídricos de Medellín (Colombia).',
      vecino: {
        paisVecino: 'Colombia (CO)',
        codigoEvidencia: 'PRY-CO-0001',
        tituloEvidencia: 'Piloto Municipal de Techos Hídricos en Escuelas Públicas de Medellín',
        slugNoticia: 'piloto-municipal-techos-hidricos-escuelas-medellin'
      }
    },
    CO: {
      resumen:
        'Fuerte articulación entre acueductos comunitarios rurales, fondos de agua en páramos y pilotos escolares de cosecha pluvial.',
      significado:
        'Su posición (+3.0) indica que pasó de la fase piloto a política nacional en gestión comunitaria, pero aún requiere acelerar el reúso de aguas residuales tratadas en la sabana y costa Caribe.',
      solucion:
        'Siguiente meta recomendada por IA: Adoptar la normativa de reúso obligatorio en minería y agroindustria de Chile y el sistema de cisternas escolares de Brasil para La Guajira.',
      vecino: {
        paisVecino: 'Brasil (BR)',
        codigoEvidencia: 'PRY-BR-0001',
        tituloEvidencia: 'Programa Un Millón de Cisternas Rurales en el Semiárido (P1MC)',
        slugNoticia: 'un-millon-cisternas-rurales-semiarido-brasil'
      }
    },
    BO: {
      resumen:
        'Avance acelerado en pilotos de riego presurizado solar en valles (Tarija) y cosecha de lluvia en el Chaco y Altiplano, con desafío pendiente en plantas de tratamiento urbano.',
      significado:
        'Bolivia se encuentra en el centro-derecha (+1.8 / Nivel 2-3): tiene proyectos técnicos sumamente exitosos en terreno, pero necesita convertirlos en Ley Nacional con fondo financiero permanente.',
      solucion:
        'Siguiente meta recomendada por IA: Replicar de inmediato el Fondo Fideicomiso de Páramos de Quito (Ecuador) y la Ley de Siembra de Agua de Perú para blindar las cuencas del Tunari, Sama y Cordillera Real.',
      vecino: {
        paisVecino: 'Perú (PE)',
        codigoEvidencia: 'POL-PE-0001',
        tituloEvidencia: 'Ley de Mecanismos de Retribución por Servicios Ecosistémicos Hídricos',
        slugNoticia: 'ley-mecanismos-retribucion-servicios-ecosistemicos-peru'
      }
    },
    EC: {
      resumen:
        'Modelo ejemplar de fideicomisos locales de conservación de fuentes de agua (FONAG en Quito), con retos en cobertura de saneamiento rural costero.',
      significado:
        'Su puntaje (+1.6) muestra que donde existen fondos de agua la seguridad hídrica sube drásticamente, pero falta replicar ese mismo esquema en municipios medianos y agrícolas.',
      solucion:
        'Siguiente meta recomendada por IA: Implementar el modelo boliviano de bombeo solar y riego por goteo para pequeños productores andinos y el decreto colombiano de acueductos comunitarios.',
      vecino: {
        paisVecino: 'Bolivia (BO)',
        codigoEvidencia: 'PRY-BO-0001',
        tituloEvidencia: 'Piloto de Riego Presurizado Solar para Pequeños Productores en Tarija',
        slugNoticia: 'piloto-riego-presurizado-solar-tarija-bolivia'
      }
    },
    AR: {
      resumen:
        'Alta capacidad técnica en riego tecnificado vitivinícola (Mendoza) y monitoreo de cuencas, pero fragmentación normativa entre provincias.',
      significado:
        'Su ubicación en el bloque intermedio (+1.4) se explica porque los avances están concentrados en Cuyo y la Pampa Húmeda, mientras el Norte Grande requiere inversión urgente en cosecha pluvial y abatimiento de arsénico.',
      solucion:
        'Siguiente meta recomendada por IA: Replicar el Programa Federal de Cisternas del Semiárido Brasileño (P1MC) en el Chaco Salteño, Formosa y Santiago del Estero.',
      vecino: {
        paisVecino: 'Brasil (BR)',
        codigoEvidencia: 'POL-BR-0001',
        tituloEvidencia: 'Marco Legal Federal de Saneamiento Básico y Universalización 2033',
        slugNoticia: 'marco-legal-federal-saneamiento-universalizacion-brasil'
      }
    },
    UY: {
      resumen:
        'Alta cobertura histórica de red de agua potable urbana, pero vulnerabilidad demostrada ante sequías extremas en la cuenca del río Santa Lucía.',
      significado:
        'Su puntaje (+1.2) refleja que confió históricamente en una sola fuente superficial y recién está iniciando pilotos de reúso y reservorios multipropósito.',
      solucion:
        'Siguiente meta recomendada por IA: Aplicar la Ley Chilena de Reúso de Aguas Grises y las Biofactorías urbanas en Montevideo y Canelones para crear una reserva hídrica independiente de las lluvias.',
      vecino: {
        paisVecino: 'Chile (CL)',
        codigoEvidencia: 'POL-CL-0001',
        tituloEvidencia: 'Ley N° 21.075 de Regulación de Recolección y Reúso de Aguas Grises',
        slugNoticia: 'ley-21075-regulacion-reuso-aguas-grises-chile'
      }
    },
    PY: {
      resumen:
        'Abundancia hídrica superficial en la región Oriental contrastada con estrés hídrico severo en el Chaco Paraguayo y déficit de alcantarillado sanitario.',
      significado:
        'Ubicado en zona de transición (-0.8): existen esfuerzos aislados de aljibes en el Chaco, pero carece de una política tarifaria e incentivos para cosecha de agua de lluvia a gran escala.',
      solucion:
        'Siguiente meta recomendada por IA: Copiar el diseño de Techos Hídricos Escolares de Colombia y las Cisternas de Placas de Brasil para garantizar agua segura todo el año en comunidades chaqueñas.',
      vecino: {
        paisVecino: 'Brasil (BR)',
        codigoEvidencia: 'PRY-BR-0001',
        tituloEvidencia: 'Programa Un Millón de Cisternas Rurales en el Semiárido (P1MC)',
        slugNoticia: 'un-millon-cisternas-rurales-semiarido-brasil'
      }
    },
    VE: {
      resumen:
        'Sin seguimiento oficial completo en la matriz actual; alta urgencia en rehabilitación de plantas potabilizadoras y sistemas autónomos de filtración familiar.',
      significado:
        'En espera de colaboradores verificados en terreno para abrir su ficha nacional de evidencia.',
      solucion:
        'Siguiente meta recomendada por IA: Desplegar sistemas descentralizados de filtración doméstica (cerámica/bioarena) y cosecha pluvial escolar con apoyo de fundaciones y universidades locales.',
      vecino: {
        paisVecino: 'Colombia (CO)',
        codigoEvidencia: 'POL-CO-0001',
        tituloEvidencia: 'Decreto de Gestión Comunitaria del Agua y Subsidio Rural Sostenible',
        slugNoticia: 'decreto-gestion-comunitaria-agua-subsidio-rural-colombia'
      }
    },
    GY: {
      resumen:
        'País en fase de apertura de datos en Agua Segura; vulnerabilidad costera ante intrusión salina e inundaciones pluviales.',
      significado:
        'Requiere registro de primeros proyectos verificados por colaboradores locales.',
      solucion:
        'Siguiente meta recomendada por IA: Integrar sistemas de captación de agua de lluvia elevada y monitoreo comunitario de calidad de agua.',
      vecino: {
        paisVecino: 'Brasil (BR)',
        codigoEvidencia: 'PRY-BR-0001',
        tituloEvidencia: 'Programa Un Millón de Cisternas Rurales en el Semiárido (P1MC)',
        slugNoticia: 'un-millon-cisternas-rurales-semiarido-brasil'
      }
    },
    SR: {
      resumen:
        'País en fase de apertura de datos en Agua Segura; necesidad de proteger acuíferos costeros y agua segura en comunidades del interior.',
      significado:
        'Requiere registro de primeros proyectos verificados por colaboradores locales.',
      solucion:
        'Siguiente meta recomendada por IA: Replicar esquemas de gestión comunitaria del agua y filtración descentralizada.',
      vecino: {
        paisVecino: 'Colombia (CO)',
        codigoEvidencia: 'POL-CO-0001',
        tituloEvidencia: 'Decreto de Gestión Comunitaria del Agua y Subsidio Rural Sostenible',
        slugNoticia: 'decreto-gestion-comunitaria-agua-subsidio-rural-colombia'
      }
    }
  };

  return paises.map((p) => {
    const adPais = adopciones.filter((a) => a.paisIso === p.iso2);
    const promedio11 =
      adPais.length > 0
        ? Number(
            (
              adPais.reduce((acc, item) => acc + item.puntajeEscala11, 0) / adPais.length
            ).toFixed(1)
          )
        : -3.0;
    const nivelMedio =
      adPais.length > 0
        ? Math.round(adPais.reduce((acc, item) => acc + item.nivel, 0) / adPais.length)
        : 0;

    const pryCount = proyectos.filter((pr) => pr.paisIso === p.iso2).length;
    const polCount = politicas.filter((po) => po.paisIso === p.iso2).length;

    const infoBase = recetasPorIso[p.iso2] || recetasPorIso['BO'];

    let etiquetaEstado = 'Sin datos suficientes';
    if (p.cobertura !== 'sin_datos') {
      if (promedio11 >= 3.0) etiquetaEstado = 'Referente / Implementación Avanzada';
      else if (promedio11 >= 0.5) etiquetaEstado = 'En Transición y Pilotos Activos';
      else etiquetaEstado = 'Acción Urgente Requerida';
    }

    const sufijoEnfoque = enfoqueExtra
      ? ` [Nota de Dirección aplicada: ${enfoqueExtra}]`
      : '';

    return {
      paisIso: p.iso2,
      paisNombre: p.nombre,
      bandera: p.bandera,
      puntajePromedio11: p.cobertura === 'sin_datos' ? -4.0 : promedio11,
      nivelPredominante: p.cobertura === 'sin_datos' ? 0 : nivelMedio,
      etiquetaEstado,
      resumenSituacion: `${infoBase.resumen} (Registros verificados: ${pryCount} proyectos y ${polCount} políticas).`,
      significadoComparacion: infoBase.significado,
      solucionAconsejadaIA: infoBase.solucion + sufijoEnfoque,
      referenteVecinoAReplicar: infoBase.vecino
    };
  });
}

function crearInformesIniciales(): InformeSemanalIA[] {
  const noticias = obtenerNoticias();
  const proyectos = obtenerProyectos();
  const politicas = obtenerPoliticas();

  const informePublicado: InformeSemanalIA = {
    id: 'ia-sem-2026-w43',
    semanaEtiqueta: 'Miércoles 28 de Octubre, 2026 · Corte Semanal #43',
    fechaCorteMiercoles: '2026-10-28T12:00:00Z',
    fechaPublicacion: '2026-10-28T14:30:00Z',
    estado: 'publicado',
    titularSemana:
      'Sudamérica acelera la cosecha de agua y la protección de cabeceras de cuenca frente al estrés hídrico estacional',
    subtituloSemana:
      'El cruce de datos de esta semana demuestra que los países que combinan infraestructura natural andina con fondos fideicomisos municipales reducen hasta en un 40% su vulnerabilidad en época seca.',
    panoramaMundialYSudamericano: [
      'Durante la última semana, el panorama global del agua estuvo marcado por una transición urgente: pasar de responder a las sequías con camiones cisterna de emergencia a construir infraestructura preventiva descentralizada. Tanto en la cuenca mediterránea como en el corredor andino y el semiárido sudamericano, los gobiernos están comprobando que las grandes represas tardan décadas, mientras que las redes de micro-reservorios, la cosecha de lluvia en techos escolares y el reúso de aguas grises dan resultados medibles en menos de 12 meses.',
      'En Sudamérica, los registros cargados en Agua Segura muestran un movimiento sumamente revelador: Perú (con la expansión de las Qochas en Cusco), Colombia (con los Techos Hídricos Escolares en Medellín y el Decreto de Gestión Comunitaria) y Bolivia (con el bombeo solar y riego por goteo en Tarija) están demostrando que la tecnología y el conocimiento comunitario ya están disponibles en nuestra propia región.',
      'Sin embargo, la brecha regulatoria sigue siendo el principal cuello de botella. Mientras Brasil y Chile mantienen el liderazgo en marcos legales nacionales que obligan a financiar el saneamiento y el reúso de aguas residuales, países con altísimo potencial como Bolivia, Paraguay y regiones del interior de Argentina y Ecuador aún tienen proyectos piloto extraordinarios que esperan convertirse en política de Estado.'
    ],
    analisisComparacionRegional: [
      '¿Qué significa la barra de comparación (-5 a +5 / Nivel 0 a Nivel 4) esta semana? La barra no busca señalar culpables, sino mostrar con total transparencia qué soluciones ya fueron probadas con éxito por un país vecino para que los demás gobiernos y municipios ahorren años de prueba y error.',
      'En el extremo derecho (Verde · Nivel 3 Implementado y Nivel 4 Referente, puntajes +3 a +5) se ubican las naciones que ya unieron presupuesto público + ley vigente + proyectos operando en terreno (como Brasil en cosecha pluvial semiárida, Chile en reúso de aguas grises y Perú en retribución por servicios ecosistémicos).',
      'En el bloque central (Gris Azulado · Nivel 1 En análisis y Nivel 2 En piloto, puntajes 0 a +2) están los países que ya demostraron que la solución funciona técnicamente en sus municipios —como Bolivia en riego solar en Tarija o Ecuador en fideicomisos de páramos—, pero que necesitan escalar esa experiencia a todo el territorio nacional. En el extremo izquierdo (Rojo Terracota · Nivel 0, puntajes -5 a -3) aparecen las áreas donde todavía no existe ley ni piloto registrado, señalando exactamente dónde deben enfocarse la cooperación internacional, las alcaldías y la ciudadanía.'
    ],
    agendaAguaSeguraEditorial:
      'Principio rector de la semana: "Si un municipio o país sudamericano ya resolvió un problema de agua, ningún vecino tiene por qué sufrirlo en silencio". Esta semana recomendamos a los ministerios y gobiernos subnacionales de Bolivia, Paraguay y Argentina adoptar de forma directa los pliegos técnicos de Cosecha de Lluvia Escolar de Medellín y el esquema de Fideicomisos de Agua de Quito.',
    estadisticasSemana: {
      noticiasAnalizadas: noticias.length,
      proyectosActivos: proyectos.length,
      politicasVigentes: politicas.length,
      paisesEnAvance: 9
    },
    hojaDeRutaPorPais: construirDiagnosticoPaises(),
    instruccionesDuenoHistorial: [
      'Aprobado por Dirección General: Destacar cómo Bolivia y Perú pueden intercambiar experiencias entre riego solar en Tarija y Qochas en Cusco.'
    ],
    aprobadoPor: 'Dirección Agua Segura (Superadmin)'
  };

  const borradorMiercolesActual: InformeSemanalIA = {
    id: 'ia-sem-2026-w44',
    semanaEtiqueta: 'Miércoles 4 de Noviembre, 2026 · Corte Semanal #44 (NUEVO)',
    fechaCorteMiercoles: new Date().toISOString(),
    estado: 'pendiente_aprobacion',
    titularSemana:
      'Alerta positiva de Miércoles: La alianza entre energía solar y riego tecnificado abre una ruta inmediata para la seguridad alimentaria e hídrica andina',
    subtituloSemana:
      'Borrador generado automáticamente por el Agente IA de Agua Segura tras analizar las últimas historias, leyes y puntajes de adopción. Pendiente de tu visto bueno antes de salir en la página pública de Países.',
    panoramaMundialYSudamericano: [
      'En el corte de este miércoles, el análisis cruzado de lo que está ocurriendo en el mundo y en Sudamérica confirma una tendencia decisiva: el estrés hídrico ya no afecta únicamente al consumo humano directo, sino a los pequeños productores agrícolas que sostienen el abastecimiento de alimentos de las ciudades. A nivel global, los programas que vinculan energías limpias (bombeo solar fotovoltaico) con riego por goteo de alta precisión están logrando reducir el consumo de agua entre un 45% y un 60% sin disminuir las cosechas.',
      'En nuestra base de datos de Agua Segura, el caso del Piloto de Riego Presurizado Solar en Tarija (Bolivia) junto con la tecnificación de cuencas en Mendoza (Argentina) y el reúso de aguas tratadas en el Norte Grande de Chile conforman un triángulo de aprendizaje urgente. Lo que antes era impagable por el costo del diésel o la electricidad rural, hoy es autosostenible gracias a paneles solares acoplados a reservorios comunitarios.',
      'Al mismo tiempo, en materia de gobernanza y políticas públicas, observamos que los países que protegen sus fuentes naturales mediante leyes de servicios ecosistémicos (Perú y Colombia) e inversiones federales vinculantes (Brasil) mantienen sus indicadores en verde, mientras que aquellos que postergan sus leyes de reúso de aguas grises pierden millones de metros cúbicos diarios que podrían recargar parques, cultivos y acuíferos.'
    ],
    analisisComparacionRegional: [
      'Lectura de la Barra de Comparación Regional para esta semana: El 23% de los registros de adopción regional ya se encuentra en fase de aplicación consolidada (derecha verde), mientras que un 44% decisivo está en fase de prueba o análisis (centro). Esto significa que casi la mitad de Sudamérica ya tiene la semilla de la solución funcionando dentro de sus fronteras.',
      '¿Por qué es tan importante este 44% en el centro de la barra? Porque pasar del Nivel 0 (Sin acción) al Nivel 2 (En piloto) es lo más difícil culturalmente; pero pasar del Nivel 2 al Nivel 3 (Implementado a escala nacional) depende exclusivamente de voluntad política y de copiar marcos normativos que ya están redactados y probados en los países vecinos.',
      'La recomendación central de la IA para los tomadores de decisión que visitan aguasegura.org esta semana es clara: revisen en la matriz inferior qué país lidera la solución que a ustedes les falta, descarguen su normativa en nuestra Biblioteca y adapten el modelo hoy mismo.'
    ],
    agendaAguaSeguraEditorial:
      'Directriz Agua Segura aplicada: Mostrar con datos verificables que la competencia sana entre naciones sudamericanas impulsa la cooperación. Si Perú blindó sus cabeceras de cuenca por ley y Brasil instaló más de un millón de cisternas, el resto del continente cuenta con la hoja de ruta lista para ejecutar.',
    estadisticasSemana: {
      noticiasAnalizadas: noticias.length,
      proyectosActivos: proyectos.length,
      politicasVigentes: politicas.length,
      paisesEnAvance: 9
    },
    hojaDeRutaPorPais: construirDiagnosticoPaises(),
    instruccionesDuenoHistorial: []
  };

  return [borradorMiercolesActual, informePublicado];
}

export function obtenerTodosInformesIA(): InformeSemanalIA[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_INFORMES);
    if (!raw) {
      const iniciales = crearInformesIniciales();
      localStorage.setItem(STORAGE_KEY_INFORMES, JSON.stringify(iniciales));
      return iniciales;
    }
    return JSON.parse(raw) as InformeSemanalIA[];
  } catch {
    return crearInformesIniciales();
  }
}

function guardarInformesIA(lista: InformeSemanalIA[]): void {
  localStorage.setItem(STORAGE_KEY_INFORMES, JSON.stringify(lista));
}

export function obtenerInformePublicadoIA(): InformeSemanalIA {
  const todos = obtenerTodosInformesIA();
  return todos.find((i) => i.estado === 'publicado') || todos[0];
}

export function obtenerBorradorPendienteIA(): InformeSemanalIA | undefined {
  const todos = obtenerTodosInformesIA();
  return todos.find((i) => i.estado === 'pendiente_aprobacion');
}

/**
 * Aprueba el borrador pendiente de los miércoles y lo convierte en el informe
 * público visible en /paises.html.
 */
export function aprobarYPublicarBorradorIA(
  borradorId: string,
  cambiosManuales: {
    titularSemana?: string;
    subtituloSemana?: string;
    agendaAguaSeguraEditorial?: string;
  },
  usuario: Usuario
): { ok: boolean; mensaje: string; informe?: InformeSemanalIA } {
  const lista = obtenerTodosInformesIA();
  const idx = lista.findIndex((i) => i.id === borradorId);
  if (idx < 0) {
    return { ok: false, mensaje: 'No se encontró el borrador solicitado.' };
  }

  const ahora = new Date().toISOString();
  const objetivo = lista[idx];

  if (cambiosManuales.titularSemana) objetivo.titularSemana = cambiosManuales.titularSemana;
  if (cambiosManuales.subtituloSemana) objetivo.subtituloSemana = cambiosManuales.subtituloSemana;
  if (cambiosManuales.agendaAguaSeguraEditorial) {
    objetivo.agendaAguaSeguraEditorial = cambiosManuales.agendaAguaSeguraEditorial;
  }

  objetivo.estado = 'publicado';
  objetivo.fechaPublicacion = ahora;
  objetivo.aprobadoPor = `${usuario.nombre} ${usuario.apellido}`;

  // Lo colocamos primero como el informe publicado más reciente
  const reordenado = [objetivo, ...lista.filter((i) => i.id !== borradorId)];
  guardarInformesIA(reordenado);

  registrarAuditoria(
    usuario.uid,
    `${usuario.nombre} ${usuario.apellido}`,
    'APROBAR_INFORME_IA_MIERCOLES',
    'ia_informes',
    objetivo.id,
    `Publicado en Países: ${objetivo.titularSemana}`
  );

  return {
    ok: true,
    mensaje: '¡Informe aprobado y publicado exitosamente en la pestaña Países!',
    informe: objetivo
  };
}

/**
 * Regenera el borrador de los miércoles aplicando las correcciones o enfoque
 * que el dueño le pida ("Cambia esto / Enfócate en X").
 * Si hay una API Key configurada (Gemini u OpenAI), hace la llamada real al LLM;
 * si no hay API Key aún o falla la red, ejecuta el sintetizador analítico local
 * para que siempre funcione de inmediato.
 */
export async function regenerarBorradorConInstruccionIA(
  instruccionDueno: string
): Promise<{ ok: boolean; modo: string; borrador: InformeSemanalIA }> {
  const configIA = obtenerConfigIA();
  const noticias = obtenerNoticias();
  const proyectos = obtenerProyectos();
  const politicas = obtenerPoliticas();
  const ideas = obtenerIdeas();
  const lista = obtenerTodosInformesIA();

  const resumenDatosParaPrompt = {
    agenda: configIA.agendaDirectriz,
    instruccionEspecificaDelDueno: instruccionDueno,
    totalNoticias: noticias.length,
    ultimasNoticias: noticias.slice(0, 8).map((n) => ({
      codigo: n.codigo,
      pais: n.paisIso,
      tipo: n.tipo,
      titulo: n.titulo,
      bajada: n.bajada
    })),
    espectroPorIdea: ideas.map((i) => ({
      idea: i.nombre,
      sinAccion: i.espectro.n0,
      enPrueba: i.espectro.n1 + i.espectro.n2,
      implementado: i.espectro.n3 + i.espectro.n4
    }))
  };

  let titularGenerado = `Corte de Miércoles: Hoja de ruta regional actualizada (${instruccionDueno ? 'Ajustado según dirección' : 'Síntesis semanal automática'})`;
  let subtituloGenerado = `Análisis integral de ${noticias.length} historias, ${proyectos.length} proyectos y ${politicas.length} políticas bajo la agenda de cooperación de Agua Segura.`;
  let parrafosPanorama: string[] = [
    `En el corte semanal de este miércoles, el sistema de inteligencia de Agua Segura procesó las ${noticias.length} historias verificadas junto con los movimientos de la matriz de adopción en los 12 países de Sudamérica. ${instruccionDueno ? `Siguiendo la instrucción directa de Dirección («${instruccionDueno}»), este informe pone especial énfasis en acelerar la transferencia de soluciones prácticas entre países vecinos.` : ''}`,
    `A nivel mundial y sudamericano, los datos demuestran que la seguridad hídrica avanza el doble de rápido cuando los gobiernos locales combinan tres elementos: 1) Captación de agua de lluvia e infiltración en cabeceras de cuenca (como las Qochas en Perú y los Techos Hídricos en Colombia), 2) Eficiencia energética solar aplicada al riego y bombeo rural (como el piloto de Tarija en Bolivia), y 3) Leyes vinculantes de reúso de aguas grises y fondos fideicomisos (como en Chile, Ecuador y Brasil).`,
    `El mensaje para la ciudadanía y las autoridades esta semana es contundente: ningún país sudamericano está condenado a la escasez si adopta las políticas y tecnologías que ya están funcionando a pocos kilómetros de su frontera.`
  ];
  let parrafosComparacion: string[] = [
    `Al analizar la barra comparativa de adopción regional de esta semana, observamos una oportunidad histórica: los países ubicados en el bloque central (Niveles 1 y 2) ya resolvieron la validación técnica con pilotos locales y solo necesitan dar el paso normativo y presupuestario para alcanzar el bloque verde (Niveles 3 y 4).`,
    `${instruccionDueno ? `En respuesta al enfoque solicitado por Dirección («${instruccionDueno}»), hemos actualizado las recomendaciones individuales país por país en la tabla inferior para que cada gobierno y organización sepa exactamente qué ley o proyecto vecino tomar como plantilla.` : 'Cada tarjeta de país en esta página incluye ahora el proyecto o ley específica del país vecino que sirve como molde directo para subir de nivel.'}`
  ];
  let modoUsado = 'Motor Analítico Local de Agua Segura (Instantáneo)';

  // Si el dueño colocó su API Key de Gemini, consultamos la API real de Gemini
  if (configIA.apiKey.trim().length > 12 && configIA.proveedor === 'gemini') {
    try {
      const promptSistema = `Eres el Analista Jefe de Inteligencia Hídrica de aguasegura.org.
Cada miércoles redactas un informe profundo (nunca de un solo párrafo) sobre lo que está pasando con el agua en el mundo y en Sudamérica, explicando la barra de comparación entre países y aconsejando soluciones concretas bajo la filosofía "Si un país lo pudo hacer, tú también".
Datos actuales de la base de datos: ${JSON.stringify(resumenDatosParaPrompt)}.
Responde estrictamente en JSON con las claves:
{
  "titularSemana": "string",
  "subtituloSemana": "string",
  "panoramaMundialYSudamericano": ["parrafo 1 extenso", "parrafo 2 extenso", "parrafo 3 extenso"],
  "analisisComparacionRegional": ["parrafo 1 extenso", "parrafo 2 extenso"]
}`;

      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(configIA.modelo || 'gemini-2.5-flash')}:generateContent?key=${encodeURIComponent(configIA.apiKey.trim())}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptSistema }] }],
            generationConfig: { responseMimeType: 'application/json' }
          })
        }
      );

      if (resp.ok) {
        const data = await resp.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          const parsed = JSON.parse(rawText);
          if (parsed.titularSemana) titularGenerado = parsed.titularSemana;
          if (parsed.subtituloSemana) subtituloGenerado = parsed.subtituloSemana;
          if (Array.isArray(parsed.panoramaMundialYSudamericano) && parsed.panoramaMundialYSudamericano.length > 0) {
            parrafosPanorama = parsed.panoramaMundialYSudamericano;
          }
          if (Array.isArray(parsed.analisisComparacionRegional) && parsed.analisisComparacionRegional.length > 0) {
            parrafosComparacion = parsed.analisisComparacionRegional;
          }
          modoUsado = `Google Gemini API (${configIA.modelo})`;
        }
      }
    } catch (e) {
      console.warn('[IA Semanal] Fallback a motor analítico local:', e);
    }
  } else if (configIA.apiKey.trim().length > 12 && configIA.proveedor === 'openai') {
    try {
      const promptSistema = `Eres el Analista Jefe de Inteligencia Hídrica de aguasegura.org. Responde en JSON con claves: titularSemana, subtituloSemana, panoramaMundialYSudamericano (array de 3 párrafos extensos), analisisComparacionRegional (array de 2 párrafos extensos). Datos: ${JSON.stringify(resumenDatosParaPrompt)}`;
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${configIA.apiKey.trim()}`
        },
        body: JSON.stringify({
          model: configIA.modelo || 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: promptSistema }]
        })
      });
      if (resp.ok) {
        const data = await resp.json();
        const rawText = data?.choices?.[0]?.message?.content;
        if (rawText) {
          const parsed = JSON.parse(rawText);
          if (parsed.titularSemana) titularGenerado = parsed.titularSemana;
          if (parsed.subtituloSemana) subtituloGenerado = parsed.subtituloSemana;
          if (Array.isArray(parsed.panoramaMundialYSudamericano)) {
            parrafosPanorama = parsed.panoramaMundialYSudamericano;
          }
          if (Array.isArray(parsed.analisisComparacionRegional)) {
            parrafosComparacion = parsed.analisisComparacionRegional;
          }
          modoUsado = `OpenAI API (${configIA.modelo || 'gpt-4o-mini'})`;
        }
      }
    } catch (e) {
      console.warn('[IA Semanal] Fallback a motor analítico local:', e);
    }
  }

  let borradorExistente = lista.find((i) => i.estado === 'pendiente_aprobacion');
  const historialPrevio = borradorExistente ? [...borradorExistente.instruccionesDuenoHistorial] : [];
  if (instruccionDueno.trim()) {
    historialPrevio.unshift(`${new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })} — "${instruccionDueno.trim()}"`);
  }

  const nuevoBorrador: InformeSemanalIA = {
    id: borradorExistente ? borradorExistente.id : `ia-sem-${Date.now()}`,
    semanaEtiqueta: `Miércoles (Corte Semanal Actualizado · ${new Date().toLocaleDateString('es-ES')})`,
    fechaCorteMiercoles: new Date().toISOString(),
    estado: 'pendiente_aprobacion',
    titularSemana: titularGenerado,
    subtituloSemana: subtituloGenerado,
    panoramaMundialYSudamericano: parrafosPanorama,
    analisisComparacionRegional: parrafosComparacion,
    agendaAguaSeguraEditorial: instruccionDueno.trim()
      ? `${configIA.agendaDirectriz} · Enfoque prioritario de esta edición: ${instruccionDueno.trim()}`
      : configIA.agendaDirectriz,
    estadisticasSemana: {
      noticiasAnalizadas: noticias.length,
      proyectosActivos: proyectos.length,
      politicasVigentes: politicas.length,
      paisesEnAvance: 9
    },
    hojaDeRutaPorPais: construirDiagnosticoPaises(instruccionDueno.trim()),
    instruccionesDuenoHistorial: historialPrevio
  };

  const sinPendientes = lista.filter((i) => i.estado !== 'pendiente_aprobacion');
  guardarInformesIA([nuevoBorrador, ...sinPendientes]);

  return { ok: true, modo: modoUsado, borrador: nuevoBorrador };
}

