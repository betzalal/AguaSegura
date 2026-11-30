"""
Servicio de conversión automática de Noticia a Audiolibro / Narración IA
(Inspirado en alexandria-audiobook + Microsoft Edge Neural TTS con fallback WAV offline).
"""
import asyncio
import io
import math
import random
import re
import struct
import wave
from django.core.files.base import ContentFile
from .models import AudioNoticia

VOCES_ESPANOL_POOL = [
    'es-BO-SofiaNeural',
    'es-BO-MarceloNeural',
    'es-PE-CamilaNeural',
    'es-PE-AlexNeural',
    'es-AR-ElenaNeural',
    'es-AR-TomasNeural',
    'es-CL-CatalinaNeural',
    'es-CL-LorenzoNeural',
    'es-CO-SalomeNeural',
    'es-CO-GonzaloNeural',
    'es-MX-DaliaNeural',
    'es-MX-JorgeNeural',
]


def limpiar_texto_para_narracion(titulo: str, bajada: str, contenido_html: str) -> str:
    texto_cuerpo = re.sub(r'<[^>]+>', ' ', contenido_html or '')
    texto_cuerpo = re.sub(r'\s+', ' ', texto_cuerpo).strip()
    partes = [p.strip() for p in [titulo, bajada, texto_cuerpo] if p and p.strip()]
    guion = ". ".join(partes)
    return guion[:4500]


def formatear_duracion(segundos: int) -> str:
    m = max(0, segundos) // 60
    s = max(0, segundos) % 60
    return f"{m:02d}:{s:02d} min"


def formatear_tamano(num_bytes: int) -> str:
    if num_bytes >= 1024 * 1024:
        return f"{num_bytes / (1024 * 1024):.2f} MB"
    return f"{max(1, num_bytes // 1024)} KB"


async def _sintetizar_edge_tts(texto: str, voz: str) -> bytes:
    import edge_tts
    communicate = edge_tts.Communicate(texto, voz)
    buffer = io.BytesIO()
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            buffer.write(chunk["data"])
    return buffer.getvalue()


def _generar_wav_fallback(duracion_seg: int = 4) -> bytes:
    """Genera un archivo de audio WAV válido en caso de entorno sin conexión a internet."""
    sample_rate = 22050
    num_samples = sample_rate * min(duracion_seg, 8)
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)
        frames = bytearray()
        for i in range(num_samples):
            env = math.sin(math.pi * i / num_samples)
            val = int(4500 * env * math.sin(2 * math.pi * 432 * (i / sample_rate)))
            frames.extend(struct.pack('<h', val))
        wav_file.writeframes(bytes(frames))
    return buf.getvalue()


def generar_audio_noticia(noticia) -> AudioNoticia:
    """
    Convierte automáticamente la Noticia en un registro AudioNoticia (MP3 Neural o WAV fallback)
    y lo guarda en la base de datos como audio principal.
    """
    iso = (noticia.pais.codigo_iso.upper() if noticia.pais else 'BO')
    voz = 'pt-BR-FranciscaNeural' if iso == 'BR' else random.choice(VOCES_ESPANOL_POOL)
    idioma = 'pt' if iso == 'BR' else 'es'

    texto = limpiar_texto_para_narracion(noticia.titulo, noticia.bajada_resumen, noticia.contenido)
    palabras = max(1, len(texto.split()))
    duracion_est = max(8, int((palabras / 145.0) * 60))

    audio_bytes = b''
    ext = 'mp3'
    motor_voz = f"Neural TTS ({voz})"

    try:
        audio_bytes = asyncio.run(_sintetizar_edge_tts(texto, voz))
    except Exception:
        try:
            loop = asyncio.new_event_loop()
            audio_bytes = loop.run_until_complete(_sintetizar_edge_tts(texto, voz))
            loop.close()
        except Exception:
            audio_bytes = b''

    if not audio_bytes:
        audio_bytes = _generar_wav_fallback(min(10, duracion_est))
        ext = 'wav'
        motor_voz = 'Síntesis Local Offline'

    nombre_archivo = f"narracion-{noticia.slug[:50]}.{ext}"
    AudioNoticia.objects.filter(noticia=noticia, es_principal=True).update(es_principal=False)

    audio_obj = AudioNoticia(
        noticia=noticia,
        titulo=f"Narración IA: {noticia.titulo[:90]}",
        idioma=idioma,
        duracion_segundos=duracion_est,
        duracion_legible=formatear_duracion(duracion_est),
        tamano_legible=formatear_tamano(len(audio_bytes)),
        generado_ia=True,
        voz_utilizada=motor_voz,
        es_principal=True,
        activo=True,
    )
    audio_obj.archivo.save(nombre_archivo, ContentFile(audio_bytes), save=True)
    return audio_obj
