/**
 * ============================================================================
 * ARCHIVO: src/modules/ranking/ranking.service.js
 * PROPOSITO: Motor de calculo del puntaje (-5 a +5) alimentado en tiempo real
 *            por los Proyectos y Politicas registrados en la base de datos.
 *            - Calcula el puntaje por pais, por idea y por capa (Proyectos +
 *              Politicas combinados, o filtrados por capa).
 *            - Aplica la escala de 11 escalones (-5 a +5), modificadores
 *              (+1 resultados verificados, -1 antiguedad > 3 anios) y regla
 *              de cobertura ("sin_datos" va en gris y nunca recibe -5).
 *            - Devuelve todos los datos listos para ser leidos por la Web (Vue),
 *              la App movil (Flutter) y el visor Ground News (ranking.html).
 * GUIA DE CAMBIOS:
 *   - Si deseas ajustar las reglas de un escalon de la escala (-5 a +5),
 *     modifica evaluarPuntoIndividual() y calcularPuntajePaisIdea() aqui.
 * ============================================================================
 */

const countriesRepo = require('../countries/countries.repository');
const ideasRepo = require('../ideas/ideas.repository');
const categoriesRepo = require('../categories/categories.repository');
const pointsRepo = require('../points/points.repository');
const { fetchDjangoList } = require('../../utils/djangoClient');
const AppError = require('../../utils/appError');

const ETIQUETAS_ESCALON = {
  5: 'Lidera: política nacional vigente con implementación masiva o modelo exportado',
  4: 'Política nacional vigente con implementación en varias regiones',
  3: 'Política vigente (nacional o regional) con implementación real de proyectos',
  2: 'Programa de Estado sostenido o implementación regional amplia de proyectos',
  1: 'Piloto con apoyo del Estado',
  0: 'En análisis oficial o estudio',
  '-1': 'Iniciativas aisladas con respaldo municipal o local',
  '-2': 'Solo ONGs o proyectos comunitarios en algunas comunidades',
  '-3': 'Solo noticias, alertas o debates, sin proyecto ni política en ejecución',
  '-4': 'Proyecto cancelado o política derogada sin reemplazo',
  '-5': 'Sin proyectos ni políticas registradas en la base de datos'
};

/**
 * Clasifica el puntaje en uno de los tres tramos de la barra estilo Ground News:
 * izquierda (-5 a -3), centro (-2 a +2), derecha (+3 a +5), o sin_datos.
 * @param {number|null} puntaje
 */
function clasificarTramo(puntaje) {
  if (puntaje === null || puntaje === undefined) return 'sin_datos';
  if (puntaje <= -3) return 'izquierda';
  if (puntaje <= 2) return 'centro';
  return 'derecha';
}

/**
 * Evalua un registro individual (Proyecto o Politica) y devuelve su escalon base (-4 a +5).
 * @param {object} pt
 */
function evaluarPuntoIndividual(pt) {
  const esPolitica = pt.capa === 'politicas';
  const esProyecto = pt.capa === 'proyectos';
  const esCrisis = pt.capa === 'crisis';

  // Escalon -4: politica derogada o proyecto cancelado
  if (pt.estado === 'derogada' || pt.estado === 'cancelado') {
    return -4;
  }

  // Escalon +5: modelo exportado o politica nacional masiva con resultados medidos
  if (
    pt.modelo_exportado === true ||
    (esPolitica &&
      pt.alcance === 'nacional' &&
      pt.estado === 'vigente' &&
      pt.implementacion_masiva === true &&
      pt.resultados_verificados === true)
  ) {
    return 5;
  }

  // Politicas publicas vigentes
  if (esPolitica && pt.estado === 'vigente') {
    if (pt.alcance === 'nacional') return 4;
    if (pt.alcance === 'regional') return 3;
    return 2;
  }

  // Politica o proyecto en analisis oficial / discusion
  if (pt.estado === 'en_discusion' || pt.estado === 'planificado') {
    if (pt.promotor === 'gobierno' || pt.promotor === 'academia') {
      return esCrisis ? -3 : 0;
    }
    return -3;
  }

  // Proyectos en ejecucion o finalizados
  if (esProyecto && (pt.estado === 'en_ejecucion' || pt.estado === 'finalizado')) {
    if (
      (pt.promotor === 'gobierno' || pt.promotor === 'mixto') &&
      pt.alcance === 'nacional' &&
      pt.implementacion_masiva === true
    ) {
      return 4;
    }

    if (
      (pt.promotor === 'gobierno' || pt.promotor === 'mixto') &&
      (pt.alcance === 'nacional' || pt.alcance === 'regional')
    ) {
      return 2;
    }

    if (pt.promotor === 'gobierno' && pt.alcance === 'local') {
      return 1;
    }

    if (
      (pt.promotor === 'academia' || pt.promotor === 'privado' || pt.promotor === 'mixto') &&
      pt.alcance === 'local'
    ) {
      return -1;
    }

    if (pt.promotor === 'ong' || pt.alcance === 'comunitario') {
      return -2;
    }
  }

  if (esCrisis) {
    return -3;
  }

  return -2;
}

/**
 * Formatea un punto para incluirlo en la explicacion del ranking.
 */
function resumirPuntoSustento(pt) {
  return {
    id: pt.id,
    codigo: pt.codigo,
    capa: pt.capa,
    idea_id: pt.idea_id,
    titulo: pt.titulo,
    resumen: pt.resumen,
    ciudad: pt.ciudad,
    pais_iso: pt.pais_iso,
    promotor: pt.promotor,
    alcance: pt.alcance,
    estado: pt.estado,
    resultados_verificados: pt.resultados_verificados,
    fecha_inicio: pt.fecha_inicio,
    noticia_slug: pt.noticia_slug,
    thumb_url: pt.thumb_url
  };
}

/**
 * Calcula el puntaje (-5 a +5) de un pais a partir de sus Proyectos y Politicas.
 * @param {Array<object>} puntos - Puntos publicados del pais
 * @param {string} cobertura - 'cubierto' | 'en_carga' | 'sin_datos'
 * @param {Date} [fechaReferencia]
 */
function calcularPuntajePaisIdea(puntos, cobertura, fechaReferencia = new Date()) {
  if (cobertura === 'sin_datos') {
    return {
      puntaje: null,
      escalon_base: null,
      modificador_verificados: 0,
      modificador_antiguedad: 0,
      tramo: 'sin_datos',
      etiqueta: 'País sin cobertura de datos aún',
      resumen_explicacion:
        'Este país se encuentra en estado "sin_datos". No se asigna calificación hasta completar el relevamiento en base de datos.',
      puntos_sustento: [],
      proyectos_sustento: [],
      politicas_sustento: []
    };
  }

  if (!puntos || puntos.length === 0) {
    return {
      puntaje: -5,
      escalon_base: -5,
      modificador_verificados: 0,
      modificador_antiguedad: 0,
      tramo: 'izquierda',
      etiqueta: ETIQUETAS_ESCALON['-5'],
      resumen_explicacion:
        'No se registran proyectos ni políticas publicadas en la base de datos para este filtro.',
      puntos_sustento: [],
      proyectos_sustento: [],
      politicas_sustento: []
    };
  }

  let maxEscalon = -5;
  for (const pt of puntos) {
    const esc = evaluarPuntoIndividual(pt);
    if (esc > maxEscalon) {
      maxEscalon = esc;
    }
  }

  // Sinergia entre Politicas y Proyectos del mismo pais
  const tienePoliticaNacionalVigente = puntos.some(
    (p) => p.capa === 'politicas' && p.estado === 'vigente' && p.alcance === 'nacional'
  );
  const tienePoliticaRegionalVigente = puntos.some(
    (p) => p.capa === 'politicas' && p.estado === 'vigente' && p.alcance === 'regional'
  );
  const tieneImplementacionMasiva = puntos.some(
    (p) =>
      p.implementacion_masiva === true ||
      p.modelo_exportado === true ||
      (p.capa === 'proyectos' &&
        p.alcance === 'nacional' &&
        (p.estado === 'en_ejecucion' || p.estado === 'finalizado'))
  );
  const tieneImplementacionReal = puntos.some(
    (p) =>
      p.capa === 'proyectos' &&
      (p.estado === 'en_ejecucion' || p.estado === 'finalizado') &&
      (p.alcance === 'regional' || p.alcance === 'nacional' || p.alcance === 'local')
  );
  const tieneResultadosVerificados = puntos.some((p) => p.resultados_verificados === true);

  if (
    tienePoliticaNacionalVigente &&
    tieneImplementacionMasiva &&
    tieneResultadosVerificados
  ) {
    maxEscalon = Math.max(maxEscalon, 5);
  } else if (tienePoliticaNacionalVigente && tieneImplementacionReal) {
    maxEscalon = Math.max(maxEscalon, 4);
  } else if (
    (tienePoliticaNacionalVigente || tienePoliticaRegionalVigente) &&
    tieneImplementacionReal
  ) {
    maxEscalon = Math.max(maxEscalon, 3);
  }

  const modVerificados = tieneResultadosVerificados ? 1 : 0;

  let fechaMasReciente = 0;
  for (const pt of puntos) {
    const ts = pt.fecha_inicio ? Date.parse(pt.fecha_inicio) : 0;
    if (!Number.isNaN(ts) && ts > fechaMasReciente) {
      fechaMasReciente = ts;
    }
  }

  let modAntiguedad = 0;
  if (fechaMasReciente > 0) {
    const tresAniosMs = 3 * 365.25 * 24 * 60 * 60 * 1000;
    if (fechaReferencia.getTime() - fechaMasReciente > tresAniosMs) {
      modAntiguedad = -1;
    }
  }

  const puntajeFinal = Math.max(
    -5,
    Math.min(5, maxEscalon + modVerificados + modAntiguedad)
  );

  const puntosSustento = puntos.map(resumirPuntoSustento);
  const proyectosSustento = puntosSustento.filter((p) => p.capa === 'proyectos');
  const politicasSustento = puntosSustento.filter((p) => p.capa === 'politicas');

  const etiqueta = ETIQUETAS_ESCALON[String(maxEscalon)] || ETIQUETAS_ESCALON['0'];

  return {
    puntaje: puntajeFinal,
    escalon_base: maxEscalon,
    modificador_verificados: modVerificados,
    modificador_antiguedad: modAntiguedad,
    tramo: clasificarTramo(puntajeFinal),
    etiqueta,
    resumen_explicacion: `${etiqueta}. Calculado desde ${proyectosSustento.length} proyecto(s) y ${politicasSustento.length} política(s) en la base de datos.`,
    puntos_sustento: puntosSustento,
    proyectos_sustento: proyectosSustento,
    politicas_sustento: politicasSustento
  };
}

/**
 * Obtiene el ranking completo calculado desde la base de datos.
 * Soporta filtrar por idea (?idea=cosecha_lluvia o general) y por capa (?capa=proyectos|politicas).
 */
async function obtenerRanking({ ideaSlug = null, capaSlug = null } = {}) {
  const [paises, ideas, categorias, todosLosPuntos, djangoEscala, djangoAdopcion] =
    await Promise.all([
      countriesRepo.listar(),
      ideasRepo.listar({ soloActivas: true }),
      categoriesRepo.listar({ soloActivas: true }),
      pointsRepo.listar({ incluirNoPublicados: false }),
      fetchDjangoList('/escalapuntaje/'),
      fetchDjangoList('/adopcion/actual/')
    ]);

  const etiquetasEscala = { ...ETIQUETAS_ESCALON };
  if (Array.isArray(djangoEscala)) {
    for (const esc of djangoEscala) {
      if (esc.valor !== undefined && esc.valor !== null && esc.nombre) {
        etiquetasEscala[String(esc.valor)] = esc.descripcion
          ? `${esc.nombre}: ${esc.descripcion}`
          : esc.nombre;
      }
    }
  }

  const adopcionMap = new Map();
  if (Array.isArray(djangoAdopcion)) {
    for (const adj of djangoAdopcion) {
      if (adj.pais_codigo && adj.idea_slug) {
        const key = `${String(adj.pais_codigo).toUpperCase()}::${String(adj.idea_slug)
          .toLowerCase()
          .replace(/-/g, '_')}`;
        adopcionMap.set(key, adj);
      }
    }
  }

  let ideaSeleccionada = null;
  if (ideaSlug && ideaSlug !== 'general' && ideaSlug !== 'todas') {
    ideaSeleccionada = await ideasRepo.obtenerPorId(ideaSlug);
    if (!ideaSeleccionada) {
      throw new AppError(
        'IDEA_NO_ENCONTRADA',
        `No existe la idea o eje tematico "${ideaSlug}".`,
        404
      );
    }
  }

  let capaSeleccionada = null;
  if (capaSlug && capaSlug !== 'todas' && capaSlug !== 'ambas') {
    capaSeleccionada = categorias.find((c) => c.slug === capaSlug) || null;
  }

  const puntosBase = capaSeleccionada
    ? todosLosPuntos.filter((pt) => pt.capa === capaSeleccionada.slug)
    : todosLosPuntos;

  const resultadosPaises = paises.map((pais) => {
    const puntosPais = puntosBase.filter(
      (pt) => pt.pais_iso.toUpperCase() === pais.iso.toUpperCase()
    );

    if (ideaSeleccionada) {
      const puntosIdea = puntosPais.filter((pt) => pt.idea_id === ideaSeleccionada.id);
      const evaluacion = calcularPuntajePaisIdea(puntosIdea, pais.cobertura);
      const adjKey = `${pais.iso.toUpperCase()}::${String(
        ideaSeleccionada.slug || ideaSeleccionada.id
      )
        .toLowerCase()
        .replace(/-/g, '_')}`;
      const adjDjango = !capaSeleccionada ? adopcionMap.get(adjKey) : null;

      if (adjDjango && adjDjango.nivel !== undefined && adjDjango.nivel !== null && pais.cobertura !== 'sin_datos') {
        const puntajeDjango = Math.max(-5, Math.min(5, Number(adjDjango.nivel)));
        evaluacion.puntaje = puntajeDjango;
        evaluacion.escalon_base = puntajeDjango;
        evaluacion.tramo = clasificarTramo(puntajeDjango);
        evaluacion.etiqueta =
          etiquetasEscala[String(puntajeDjango)] || evaluacion.etiqueta;
        evaluacion.fuente_puntaje = 'django_adopcion';
      }

      return {
        iso: pais.iso,
        nombre: pais.nombre,
        bandera_url: pais.bandera_url,
        cobertura: pais.cobertura,
        idea_id: ideaSeleccionada.id,
        idea_nombre: ideaSeleccionada.nombre,
        capa_filtro: capaSeleccionada ? capaSeleccionada.slug : 'todas',
        ...evaluacion,
        conteo_puntos: puntosIdea.length,
        conteo_proyectos: puntosIdea.filter((p) => p.capa === 'proyectos').length,
        conteo_politicas: puntosIdea.filter((p) => p.capa === 'politicas').length
      };
    }

    // Ranking General Ponderado (combinando todas las ideas a partir de Proyectos + Politicas)
    if (pais.cobertura === 'sin_datos') {
      return {
        iso: pais.iso,
        nombre: pais.nombre,
        bandera_url: pais.bandera_url,
        cobertura: pais.cobertura,
        idea_id: 'general',
        idea_nombre: 'Índice General (Proyectos + Políticas)',
        capa_filtro: capaSeleccionada ? capaSeleccionada.slug : 'todas',
        puntaje: null,
        puntaje_decimal: null,
        tramo: 'sin_datos',
        etiqueta: 'País sin cobertura de datos aún',
        resumen_explicacion:
          'Este país se encuentra en estado "sin_datos". Se muestra en la fila gris sin calificación.',
        conteo_puntos: 0,
        conteo_proyectos: 0,
        conteo_politicas: 0,
        puntos_sustento: [],
        proyectos_sustento: [],
        politicas_sustento: []
      };
    }

    if (puntosPais.length === 0) {
      return {
        iso: pais.iso,
        nombre: pais.nombre,
        bandera_url: pais.bandera_url,
        cobertura: pais.cobertura,
        idea_id: 'general',
        idea_nombre: 'Índice General (Proyectos + Políticas)',
        capa_filtro: capaSeleccionada ? capaSeleccionada.slug : 'todas',
        puntaje: -5,
        puntaje_decimal: -5,
        tramo: 'izquierda',
        etiqueta: ETIQUETAS_ESCALON['-5'],
        resumen_explicacion:
          'Sin proyectos ni políticas registradas en la base de datos para este país.',
        conteo_puntos: 0,
        conteo_proyectos: 0,
        conteo_politicas: 0,
        puntos_sustento: [],
        proyectos_sustento: [],
        politicas_sustento: []
      };
    }

    let sumaPonderada = 0;
    let sumaPesos = 0;

    for (const idea of ideas) {
      const ptsIdea = puntosPais.filter((pt) => pt.idea_id === idea.id);
      if (ptsIdea.length > 0) {
        const evalIdea = calcularPuntajePaisIdea(ptsIdea, pais.cobertura);
        const peso = Number(idea.peso) || 1;
        sumaPonderada += evalIdea.puntaje * peso;
        sumaPesos += peso;
      }
    }

    const promedioDecimal = sumaPesos > 0 ? Number((sumaPonderada / sumaPesos).toFixed(1)) : -5;
    const puntajeRedondeado = Math.max(-5, Math.min(5, Math.round(promedioDecimal)));

    const puntosSustento = puntosPais.map(resumirPuntoSustento);
    const proyectosSustento = puntosSustento.filter((p) => p.capa === 'proyectos');
    const politicasSustento = puntosSustento.filter((p) => p.capa === 'politicas');

    return {
      iso: pais.iso,
      nombre: pais.nombre,
      bandera_url: pais.bandera_url,
      cobertura: pais.cobertura,
      idea_id: 'general',
      idea_nombre: 'Índice General (Proyectos + Políticas)',
      capa_filtro: capaSeleccionada ? capaSeleccionada.slug : 'todas',
      puntaje: puntajeRedondeado,
      puntaje_decimal: promedioDecimal,
      tramo: clasificarTramo(puntajeRedondeado),
      etiqueta: ETIQUETAS_ESCALON[String(puntajeRedondeado)] || '',
      resumen_explicacion: `Calculado automáticamente de ${proyectosSustento.length} proyecto(s) y ${politicasSustento.length} política(s) en la base de datos.`,
      conteo_puntos: puntosPais.length,
      conteo_proyectos: proyectosSustento.length,
      conteo_politicas: politicasSustento.length,
      puntos_sustento: puntosSustento,
      proyectos_sustento: proyectosSustento,
      politicas_sustento: politicasSustento
    };
  });

  const conDatos = resultadosPaises
    .filter((r) => r.cobertura !== 'sin_datos')
    .sort((a, b) => (b.puntaje ?? -99) - (a.puntaje ?? -99));

  const sinDatos = resultadosPaises.filter((r) => r.cobertura === 'sin_datos');

  const totalProyectosEvaluados = conDatos.reduce((acc, c) => acc + c.conteo_proyectos, 0);
  const totalPoliticasEvaluadas = conDatos.reduce((acc, c) => acc + c.conteo_politicas, 0);

  return {
    idea: ideaSeleccionada
      ? {
          id: ideaSeleccionada.id,
          slug: ideaSeleccionada.slug,
          nombre: ideaSeleccionada.nombre,
          descripcion: ideaSeleccionada.descripcion,
          peso: ideaSeleccionada.peso
        }
      : {
          id: 'general',
          slug: 'general',
          nombre: 'Índice General (Proyectos + Políticas)',
          descripcion:
            'Balance integral calculado en tiempo real a partir de todos los Proyectos y Políticas públicas registradas por país.',
          peso: 1
        },
    filtro_capa: capaSeleccionada
      ? { slug: capaSeleccionada.slug, nombre: capaSeleccionada.nombre }
      : { slug: 'todas', nombre: 'Proyectos + Políticas' },
    totales_base_datos: {
      proyectos: totalProyectosEvaluados,
      politicas: totalPoliticasEvaluadas,
      total_registros: puntosBase.length
    },
    escala: {
      min: -5,
      max: 5,
      tramos: {
        izquierda: { rango: [-5, -3], nombre: 'Rezago / Inacción' },
        centro: { rango: [-2, 2], nombre: 'En Transición / Iniciativas' },
        derecha: { rango: [3, 5], nombre: 'Liderazgo / Política y Proyectos Activos' }
      }
    },
    resumen_tramos: {
      izquierda: conDatos.filter((r) => r.tramo === 'izquierda').length,
      centro: conDatos.filter((r) => r.tramo === 'centro').length,
      derecha: conDatos.filter((r) => r.tramo === 'derecha').length,
      sin_datos: sinDatos.length
    },
    paises_evaluados: conDatos,
    paises_sin_datos: sinDatos
  };
}

/**
 * Obtiene el desglose de puntajes por cada idea para un pais especifico (GET /countries/:iso).
 * @param {string} iso
 */
async function obtenerDesglosePorPais(iso) {
  const pais = await countriesRepo.obtenerPorId(iso);
  if (!pais) {
    throw new AppError('PAIS_NO_ENCONTRADO', `No se encontro el pais con codigo ISO "${iso}".`, 404);
  }

  const [ideas, puntosPais] = await Promise.all([
    ideasRepo.listar({ soloActivas: true }),
    pointsRepo.listar({ pais: pais.iso, incluirNoPublicados: false })
  ]);

  const puntajesPorIdea = ideas.map((idea) => {
    const pts = puntosPais.filter((p) => p.idea_id === idea.id);
    const ev = calcularPuntajePaisIdea(pts, pais.cobertura);
    return {
      idea_id: idea.id,
      idea_slug: idea.slug,
      idea_nombre: idea.nombre,
      peso: idea.peso,
      ...ev
    };
  });

  return {
    pais,
    total_puntos_publicados: puntosPais.length,
    puntajes_por_idea: puntajesPorIdea
  };
}

module.exports = {
  clasificarTramo,
  evaluarPuntoIndividual,
  calcularPuntajePaisIdea,
  obtenerRanking,
  obtenerDesglosePorPais
};
