/**
 * ============================================================================
 * ARCHIVO: src/public/js/bridge.js
 * PROPOSITO: Puente bidireccional de mensajes entre el visor (iframe en Vue o
 *            WebView en Flutter) y la aplicacion contenedora.
 *            - Mensajes salientes: punto_tocado, abrir_historia, pais_elegido,
 *              coordenadas_elegidas, error.
 *            - Mensajes entrantes: set_capa, set_pais, set_idea, set_modo.
 * GUIA DE CAMBIOS:
 *   - Si agregas un nuevo evento hacia Vue/Flutter, usa AguaSeguraBridge.emit(tipo, payload).
 * ============================================================================
 */

(function initAguaSeguraBridge(global) {
  const listeners = {
    set_capa: [],
    set_pais: [],
    set_idea: [],
    set_modo: []
  };

  let flutterChannelName = 'AguaSeguraChannel';

  /**
   * Lee y normaliza los parametros de URL:
   * ?capa=&idea=&pais=&modo=lectura|ubicar|hero&embed=1&lang=es
   */
  function getUrlParams() {
    const params = new URLSearchParams(global.location.search);
    const embedRaw = params.get('embed');
    const isEmbed = embedRaw === '1' || embedRaw === 'true';
    const filtrosRaw = params.get('filtros');
    const showFiltersInEmbed = filtrosRaw === '1' || filtrosRaw === 'true';

    return {
      capa: params.get('capa') || '',
      idea: params.get('idea') || '',
      pais: (params.get('pais') || '').toUpperCase(),
      modo: params.get('modo') || 'lectura',
      embed: isEmbed,
      filtros: showFiltersInEmbed,
      lang: params.get('lang') || 'es'
    };
  }

  /**
   * Aplica la clase CSS de modo incrustado (sin encabezados ni menus propios y fondo transparente).
   */
  function applyEmbedMode() {
    const { embed, filtros } = getUrlParams();
    if (embed && global.document && global.document.body) {
      global.document.body.classList.add('is-embed');
      if (filtros) {
        global.document.body.classList.add('show-embed-filters');
      }
    }
    return embed;
  }

  /**
   * Configura el nombre del canal JavaScript de Flutter WebView.
   */
  function setFlutterChannelName(name) {
    if (name && typeof name === 'string') {
      flutterChannelName = name;
    }
  }

  /**
   * Envia un evento hacia el padre (iframe postMessage en Vue y JavaScriptChannel en Flutter).
   * @param {'punto_tocado'|'abrir_historia'|'pais_elegido'|'coordenadas_elegidas'|'error'} eventName
   * @param {object} payload
   */
  function emit(eventName, payload = {}) {
    const message = {
      source: 'agua-segura-visor',
      type: eventName,
      evento: eventName,
      payload,
      timestamp: new Date().toISOString()
    };

    // 1. Enviar a Web (Vue iframe) via window.parent.postMessage
    try {
      if (global.parent && global.parent !== global) {
        global.parent.postMessage(message, '*');
      }
    } catch (err) {
      console.warn('[Bridge] Error enviando postMessage al iframe padre:', err);
    }

    // 2. Enviar a Flutter WebView (webview_flutter JavaScriptChannel)
    try {
      const channel =
        global[flutterChannelName] ||
        global.AguaSeguraChannel ||
        global.FlutterChannel;
      if (channel && typeof channel.postMessage === 'function') {
        channel.postMessage(JSON.stringify(message));
      }
    } catch (err) {
      console.warn('[Bridge] Error enviando mensaje al canal Flutter:', err);
    }

    // 3. Disparar CustomEvent local (util para depuracion o consola)
    try {
      global.dispatchEvent(new CustomEvent(`aguasegura:${eventName}`, { detail: message }));
    } catch (_) {
      // Ignorar en entornos sin CustomEvent
    }

    return message;
  }

  /**
   * Registra un callback para escuchar ordenes entrantes desde Vue o Flutter:
   * set_capa, set_pais, set_idea, set_modo.
   */
  function onCommand(commandName, callback) {
    if (!listeners[commandName]) {
      listeners[commandName] = [];
    }
    listeners[commandName].push(callback);
  }

  /**
   * Procesa un mensaje entrante desde postMessage o desde Flutter.
   */
  function handleIncomingMessage(rawMessage) {
    let data = rawMessage;
    if (typeof rawMessage === 'string') {
      try {
        data = JSON.parse(rawMessage);
      } catch (_) {
        return;
      }
    }

    if (!data || typeof data !== 'object') return;
    const cmd = data.type || data.comando || data.evento;
    const payload = data.payload || data;

    if (cmd && Array.isArray(listeners[cmd])) {
      listeners[cmd].forEach((cb) => {
        try {
          cb(payload);
        } catch (err) {
          console.error(`[Bridge] Error ejecutando comando ${cmd}:`, err);
        }
      });
    }
  }

  // Escuchar mensajes postMessage desde la Web (Vue)
  global.addEventListener('message', (event) => {
    handleIncomingMessage(event.data);
  });

  // Exponer funcion global para que Flutter pueda inyectar comandos directamente
  global.receiveAguaSeguraCommand = handleIncomingMessage;

  global.AguaSeguraBridge = {
    getUrlParams,
    applyEmbedMode,
    setFlutterChannelName,
    emit,
    onCommand,
    receiveCommand: handleIncomingMessage,
    // Helpers semanticos directos
    puntoTocado: ( id, extra = {} ) => emit('punto_tocado', { id, ...extra }),
    abrirHistoria: ( id, noticia_slug, extra = {} ) =>
      emit('abrir_historia', { id, noticia_slug, ...extra }),
    paisElegido: ( iso, extra = {} ) => emit('pais_elegido', { iso, ...extra }),
    coordenadasElegidas: ( lat, lng, pais_iso, extra = {} ) =>
      emit('coordenadas_elegidas', { lat, lng, pais_iso, ...extra }),
    notificarError: ( codigo, mensaje ) => emit('error', { codigo, mensaje })
  };
})(window);
