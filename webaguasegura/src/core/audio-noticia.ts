/**
 * ============================================================================
 * ARCHIVO: src/core/audio-noticia.ts
 * PROPOSITO: Motor de conversión y reproducción de Noticia a Audio (TTS IA).
 *            - Calcula guion limpio, duración en segundos y formato MM:SS
 *            - Selecciona una voz al azar entre las voces disponibles
 *            - No expone nombres de locutores; solo muestra duración del audio
 * ============================================================================
 */

export interface MetadatosAudioNoticia {
  guionLimpio: string;
  palabras: number;
  duracionSegundos: number;
  duracionLegible: string;
  idioma: string;
}

export function prepararMetadatosAudio(
  titulo: string,
  bajada: string,
  cuerpoTexto: string,
  paisIso = 'BO'
): MetadatosAudioNoticia {
  const iso = (paisIso || 'BO').toUpperCase();
  const limpioCuerpo = (cuerpoTexto || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const guionLimpio = [titulo, bajada, limpioCuerpo]
    .map((s) => (s || '').trim())
    .filter(Boolean)
    .join('. ');

  const palabras = guionLimpio ? guionLimpio.split(/\s+/).length : 0;
  const duracionSegundos = Math.max(8, Math.round((palabras / 145) * 60));
  const min = Math.floor(duracionSegundos / 60);
  const seg = duracionSegundos % 60;
  const duracionLegible = `${String(min).padStart(2, '0')}:${String(seg).padStart(2, '0')} min`;

  return {
    guionLimpio,
    palabras,
    duracionSegundos,
    duracionLegible,
    idioma: iso === 'BR' ? 'pt-BR' : `es-${iso}`
  };
}

let reproduciendoActualmente = false;

export function alternarNarracionEnVivo(
  meta: MetadatosAudioNoticia,
  onChange?: (activo: boolean) => void
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onChange?.(false);
    return false;
  }

  if (reproduciendoActualmente || window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
    reproduciendoActualmente = false;
    onChange?.(false);
    return false;
  }

  const utter = new SpeechSynthesisUtterance(
    meta.guionLimpio || 'Escribe un título y contenido para escuchar el audio de la noticia.'
  );
  utter.lang = meta.idioma.startsWith('pt') ? 'pt-BR' : 'es-ES';
  utter.rate = 1.01;

  // Selección aleatoria entre todas las voces en español disponibles
  const voces = window.speechSynthesis.getVoices();
  const vocesEsp = voces.filter((v) => v.lang.toLowerCase().startsWith('es'));
  if (vocesEsp.length > 0) {
    const indiceAzar = Math.floor(Math.random() * vocesEsp.length);
    utter.voice = vocesEsp[indiceAzar];
  }

  utter.onend = () => {
    reproduciendoActualmente = false;
    onChange?.(false);
  };
  utter.onerror = () => {
    reproduciendoActualmente = false;
    onChange?.(false);
  };

  reproduciendoActualmente = true;
  window.speechSynthesis.speak(utter);
  onChange?.(true);
  return true;
}
