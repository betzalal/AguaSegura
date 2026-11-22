import io
import os
import re
from PIL import Image
from django.db import models
from django.core.files.base import ContentFile


class Noticia(models.Model):
    ESTADO_CHOICES = [
        ('borrador', 'Borrador'),
        ('publicado', 'Publicado'),
        ('archivado', 'Archivado'),
    ]

    codigo = models.CharField(max_length=30, blank=True, null=True, help_text="Ej: agua-2026-001")
    titulo = models.CharField(max_length=250)
    slug = models.SlugField(max_length=250, unique=True, help_text="Identificador único para la URL web")
    bajada_resumen = models.CharField(max_length=300, help_text="Resumen periodístico corto para la tarjeta")
    contenido = models.TextField(help_text="Cuerpo completo del reportaje o noticia")
    
    # Portada principal directa
    foto_portada = models.FileField(
        upload_to='noticias/portadas/', 
        blank=True, 
        null=True, 
        help_text="Imagen principal de portada (JPG, PNG, WebP)"
    )
    pie_foto = models.CharField(max_length=200, blank=True, null=True, help_text="Crédito o pie de la fotografía")

    # Enlaces relacionales
    iniciativa_relacionada = models.ForeignKey(
        'iniciativas.Iniciativa',
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name='noticias',
        help_text="Proyecto o política del mapa asociado a esta noticia"
    )
    pais = models.ForeignKey(
        'territorio.Pais',
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name='noticias',
        help_text="País relevante (o déjalo en blanco si es regional/global)"
    )
    autor = models.ForeignKey(
        'usuarios.Usuario',
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name='noticias',
        help_text="Usuario o periodista que escribió la nota"
    )

    # Fuente original
    nombre_fuente = models.CharField(max_length=150, blank=True, null=True, help_text="Ej: Redacción Propia, El Deber, BID")
    url_fuente = models.URLField(max_length=400, blank=True, null=True, help_text="Enlace original si es una nota externa")

    # Destacados y Estados
    destacada = models.BooleanField(default=False, help_text="Si está marcada, saldrá en el carrusel principal de la web")
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='publicado')
    fecha_publicacion = models.DateTimeField(auto_now_add=True)
    fecha_actualizacion = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Noticia / Reportaje"
        verbose_name_plural = "Noticias y Reportajes"
        ordering = ['-fecha_publicacion']

    def __str__(self):
        return f"{self.titulo} ({self.get_estado_display()})"

    @property
    def audio_principal(self):
        """Devuelve el audio activo principal para el reproductor de la cabecera"""
        audio = self.audios.filter(activo=True, es_principal=True).first()
        if not audio:
            audio = self.audios.filter(activo=True).first()
        return audio

    @property
    def video_principal(self):
        """Devuelve el video principal (YouTube o archivo) para el reproductor"""
        video = self.videos.filter(activo=True, es_principal=True).first()
        if not video:
            video = self.videos.filter(activo=True).first()
        return video


class ImagenNoticia(models.Model):
    """Permite subir múltiples fotos (galería) para la misma noticia"""
    noticia = models.ForeignKey(Noticia, on_delete=models.CASCADE, related_name='imagenes')
    archivo = models.FileField(upload_to='noticias/galeria/', help_text="Foto de la galería (JPG, PNG, WebP)")
    pie_foto = models.CharField(max_length=200, blank=True, null=True, help_text="Descripción o pie de foto")
    es_portada = models.BooleanField(default=False, help_text="Marcar si es la foto principal de portada")
    fecha_subida = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Imagen de Noticia"
        verbose_name_plural = "Imágenes de Noticia (Galería)"

    def __str__(self):
        return f"Foto de {self.noticia.titulo}"


class AudioNoticia(models.Model):
    """
    Servicio de audio para escuchar noticias narradas (voz IA o grabada).
    Aparece como icono reproductor en la cabecera de la noticia.
    """
    noticia = models.ForeignKey(Noticia, on_delete=models.CASCADE, related_name='audios')
    archivo = models.FileField(upload_to='noticias/audios/', help_text="Archivo de audio (MP3, M4A, OGG, WAV)")
    titulo = models.CharField(max_length=150, default='Narración de la Noticia', help_text="Ej: Escuchar artículo, Resumen de 2 min")
    idioma = models.CharField(max_length=10, default='es', help_text="es, pt, en, qu, etc.")
    duracion_segundos = models.PositiveIntegerField(default=0, help_text="Duración en segundos")
    duracion_legible = models.CharField(max_length=20, blank=True, null=True, help_text="Ej: 03:45 min")
    tamano_legible = models.CharField(max_length=20, blank=True, null=True, help_text="Ej: 4.2 MB")
    generado_ia = models.BooleanField(default=True, help_text="Indica si fue sintetizado con IA de voz")
    voz_utilizada = models.CharField(max_length=60, blank=True, null=True, help_text="Ej: ElevenLabs, Gemini Live, Azure Neural")
    es_principal = models.BooleanField(default=True, help_text="Si está marcado, es el audio que reproduce el botón principal de la cabecera")
    activo = models.BooleanField(default=True)
    fecha_creacion = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Audio de Noticia"
        verbose_name_plural = "Audios de Noticias (Escuchar Noticia)"
        ordering = ['-es_principal', '-fecha_creacion']

    def __str__(self):
        return f"Audio de {self.noticia.titulo} ({self.idioma}) - {self.duracion_legible or 'Audio'}"


class VideoNoticia(models.Model):
    """
    Servicio de video para noticias (YouTube, Vimeo o archivo MP4/WebM subido directo).
    Provee IDs y URLs de embebido listas para Web y App en Flutter.
    """
    TIPO_VIDEO_CHOICES = [
        ('youtube', 'YouTube'),
        ('vimeo', 'Vimeo'),
        ('archivo_directo', 'Archivo de Video Subido (MP4 / WebM)'),
        ('enlace_externo', 'Enlace Directo (HLS / MP4)'),
    ]

    noticia = models.ForeignKey(Noticia, on_delete=models.CASCADE, related_name='videos')
    titulo = models.CharField(max_length=150, default='Video del Reportaje', help_text="Título descriptivo del video")
    tipo = models.CharField(max_length=25, choices=TIPO_VIDEO_CHOICES, default='youtube')
    url_video = models.URLField(max_length=500, blank=True, null=True, help_text="Enlace de YouTube, Vimeo o video externo")
    archivo = models.FileField(upload_to='noticias/videos/', blank=True, null=True, help_text="Archivo de video MP4/WebM si se sube directamente")
    youtube_id = models.CharField(max_length=30, blank=True, null=True, help_text="ID de YouTube extraído automáticamente (ej. dQw4w9WgXcQ)")
    thumbnail_url = models.CharField(max_length=500, blank=True, null=True, help_text="Miniatura del video (se auto-genera para YouTube)")
    duracion_segundos = models.PositiveIntegerField(default=0, blank=True, null=True, help_text="Duración en segundos")
    duracion_legible = models.CharField(max_length=20, blank=True, null=True, help_text="Ej: 04:15 min")
    es_principal = models.BooleanField(default=True, help_text="Si está marcado, es el video principal que se muestra en la noticia")
    activo = models.BooleanField(default=True)
    fecha_creacion = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Video de Noticia"
        verbose_name_plural = "Videos de Noticias (YouTube / MP4)"
        ordering = ['-es_principal', '-fecha_creacion']

    def __str__(self):
        return f"Video de {self.noticia.titulo} ({self.get_tipo_display()})"

    @property
    def embed_url(self):
        """URL lista para <iframe> en la Web"""
        if self.tipo == 'youtube' and self.youtube_id:
            return f"https://www.youtube.com/embed/{self.youtube_id}"
        if self.tipo == 'vimeo' and self.url_video:
            match = re.search(r'vimeo\.com\/([0-9]+)', self.url_video)
            if match:
                return f"https://player.vimeo.com/video/{match.group(1)}"
        return self.video_url_final

    @property
    def video_url_final(self):
        """URL directa del video (sea YouTube, archivo subido o link externo)"""
        if self.archivo:
            return self.archivo.url
        return self.url_video or ""

    def save(self, *args, **kwargs):
        # Auto-detección de YouTube y extracción de ID
        if self.url_video:
            yt_match = re.search(r'(?:v=|\/|youtu\.be\/|embed\/|shorts\/)([0-9A-Za-z_-]{11})', self.url_video)
            if yt_match:
                self.tipo = 'youtube'
                self.youtube_id = yt_match.group(1)
                if not self.thumbnail_url:
                    self.thumbnail_url = f"https://img.youtube.com/vi/{self.youtube_id}/hqdefault.jpg"
            elif 'vimeo.com' in self.url_video:
                self.tipo = 'vimeo'
            elif not self.archivo:
                self.tipo = 'enlace_externo'
        elif self.archivo:
            self.tipo = 'archivo_directo'

        super().save(*args, **kwargs)


class ComentarioNoticia(models.Model):
    """
    Sistema de comentarios comunitarios en noticias.
    Soporta emojis (UTF-8), respuestas en hilo, likes y optimización automática de imágenes.
    """
    ESTADO_COMENTARIO_CHOICES = [
        ('visible', 'Visible'),
        ('en_moderacion', 'En Moderación'),
        ('oculto', 'Oculto / Bloqueado'),
    ]

    noticia = models.ForeignKey(Noticia, on_delete=models.CASCADE, related_name='comentarios')
    usuario = models.ForeignKey(
        'usuarios.Usuario',
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name='comentarios',
        help_text="Usuario registrado que comenta (opcional si es visitante)"
    )
    nombre_autor = models.CharField(max_length=120, blank=True, null=True, help_text="Nombre visible del autor")
    avatar_url = models.CharField(max_length=500, blank=True, null=True, help_text="URL del avatar del comentarista")
    
    contenido = models.TextField(help_text="Texto del comentario (soporta emojis UTF-8)")
    imagen = models.ImageField(
        upload_to='comentarios/imagenes/',
        blank=True,
        null=True,
        help_text="Imagen opcional (se redimensiona y optimiza automáticamente a máx 800px)"
    )

    # Respuestas (hilos de comentarios)
    padre = models.ForeignKey(
        'self',
        on_delete=models.CASCADE,
        blank=True,
        null=True,
        related_name='respuestas',
        help_text="Comentario padre al que responde (permite hilos anidados)"
    )

    likes = models.PositiveIntegerField(default=0, help_text="Contador de 'Me gusta'")
    estado = models.CharField(max_length=20, choices=ESTADO_COMENTARIO_CHOICES, default='visible')
    creado_en = models.DateTimeField(auto_now_add=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Comentario de Noticia"
        verbose_name_plural = "Comentarios de Noticias"
        ordering = ['-creado_en']

    def __str__(self):
        autor = self.nombre_autor or (self.usuario.nombre_completo if self.usuario else 'Anónimo')
        return f"Comentario de {autor} en {self.noticia.titulo[:30]}"

    def save(self, *args, **kwargs):
        # Optimización automática de imágenes para comentarios: máx 800x800 y calidad comprimida
        if self.imagen:
            try:
                img = Image.open(self.imagen)
                if img.mode in ('RGBA', 'P'):
                    img = img.convert('RGB')
                
                max_size = (800, 800)
                if img.width > max_size[0] or img.height > max_size[1]:
                    img.thumbnail(max_size, Image.Resampling.LANCZOS)
                
                output = io.BytesIO()
                img.save(output, format='JPEG', quality=82, optimize=True)
                output.seek(0)
                
                nombre_base, _ = os.path.splitext(self.imagen.name)
                nuevo_nombre = f"{nombre_base}.jpg"
                self.imagen = ContentFile(output.read(), name=nuevo_nombre)
            except Exception:
                pass  # Si no es un formato procesable por Pillow, se conserva el archivo original
        super().save(*args, **kwargs)


class DocumentoBiblioteca(models.Model):
    TIPO_CHOICES = [
        ('politica_publica', 'Política Pública'),
        ('ley_decreto', 'Ley / Decreto / Normativa'),
        ('informe_tecnico', 'Informe Técnico / Estudio'),
        ('guia_practica', 'Guía Práctica / Manual'),
        ('investigacion', 'Libro / Investigación'),
    ]
    ESTADO_CHOICES = [
        ('borrador', 'Borrador'),
        ('publicado', 'Publicado'),
        ('archivado', 'Archivado'),
    ]

    codigo = models.CharField(max_length=40, blank=True, null=True, help_text="Ej: DOC-BO-2026-001")
    titulo = models.CharField(max_length=250)
    slug = models.SlugField(max_length=250, unique=True, help_text="Identificador único para la URL")
    descripcion = models.TextField(help_text="Resumen o descripción del contenido del documento")
    tipo = models.CharField(max_length=30, choices=TIPO_CHOICES, default='informe_tecnico')
    archivo = models.FileField(upload_to='biblioteca/documentos/', help_text="Archivo descargable (PDF, DOCX, etc.)")
    formato = models.CharField(max_length=15, default='PDF', help_text="Ej: PDF, DOCX, EPUB")
    tamano_legible = models.CharField(max_length=30, blank=True, null=True, help_text="Ej: 2.4 MB")
    
    # Enlaces relacionales opcionales
    pais = models.ForeignKey(
        'territorio.Pais',
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name='documentos_biblioteca',
        help_text="País emisor o relevante (dejar en blanco si es regional)"
    )
    iniciativa_relacionada = models.ForeignKey(
        'iniciativas.Iniciativa',
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name='documentos_biblioteca',
        help_text="Proyecto o política del mapa asociado a este documento (opcional)"
    )
    organizacion = models.ForeignKey(
        'organizaciones.Organizaciones',
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name='documentos_biblioteca',
        help_text="Organización emisora o autora del documento"
    )
    autor_institucion = models.CharField(max_length=200, blank=True, null=True, help_text="Ministerio, Autor o Entidad emisora")
    fecha_publicacion_original = models.DateField(blank=True, null=True, help_text="Fecha oficial del documento")

    destacado = models.BooleanField(default=False, help_text="Si está marcado, se resalta en la biblioteca")
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='publicado')
    creado_en = models.DateTimeField(auto_now_add=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Documento de Biblioteca"
        verbose_name_plural = "Biblioteca de Documentos (Leyes, Guías, Informes)"
        ordering = ['-creado_en']

    def __str__(self):
        return f"{self.codigo or 'DOC'} · {self.titulo} ({self.get_tipo_display()})"
