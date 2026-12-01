import io
import os
import re
import uuid
from PIL import Image
from django.db import models
from django.core.files.base import ContentFile
from django.utils.text import slugify



class Noticia(models.Model):
    ESTADO_CHOICES = [
        ('borrador', 'Borrador'),
        ('publicado', 'Publicado'),
        ('archivado', 'Archivado'),
    ]

    TIPO_NOTICIA_CHOICES = [
        ('normal', 'Noticia / Reportaje'),
        ('alerta', 'Alerta Hídrica Crítica (Solo Mapa Inicio)'),
    ]

    SEVERIDAD_ALERTA_CHOICES = [
        ('alta', 'Alta'),
        ('critica', 'Crítica'),
    ]

    codigo = models.CharField(max_length=30, blank=True, null=True, help_text="Ej: agua-2026-001")
    tipo_noticia = models.CharField(
        max_length=15,
        choices=TIPO_NOTICIA_CHOICES,
        default='normal',
        help_text="Si es 'alerta', se marca con naranja agresivo en el mapa de Inicio aunque no tenga proyecto ni política asociada"
    )
    severidad_alerta = models.CharField(
        max_length=15,
        choices=SEVERIDAD_ALERTA_CHOICES,
        default='critica',
        blank=True,
        help_text="Nivel de urgencia cuando tipo_noticia es 'alerta'"
    )
    nombre_lugar = models.CharField(
        max_length=150,
        blank=True,
        null=True,
        help_text="Lugar exacto de la alerta o noticia (ej: Lago Titicaca, Copacabana / Puno)"
    )
    latitud = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        blank=True,
        null=True,
        help_text="Latitud para ubicar la alerta en el mapa sísmico de Inicio"
    )
    longitud = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        blank=True,
        null=True,
        help_text="Longitud para ubicar la alerta en el mapa sísmico de Inicio"
    )
    titulo = models.CharField(max_length=250)
    slug = models.SlugField(max_length=250, unique=True, help_text="Identificador único para la URL web")
    bajada_resumen = models.CharField(max_length=300, help_text="Resumen periodístico corto para la tarjeta")
    resumen_tarjeta = models.CharField(max_length=90, blank=True, default='', help_text="máximo 90 caracteres para la tarjeta")
    contenido = models.TextField(help_text="Cuerpo completo del reportaje o noticia")
    entidad_responsable = models.CharField(max_length=200, blank=True, default='')
    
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

    def save(self, *args, **kwargs):
        if not self.codigo:
            prefijo = 'CRI' if self.tipo_noticia == 'alerta' else 'NOT'
            pais_iso = self.pais.codigo_iso if self.pais else 'XX'
            self.codigo = generar_codigo(prefijo, pais_iso, Noticia)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.titulo} ({self.get_estado_display()})"


def generar_codigo(prefijo: str, pais_iso: str, modelo_cls) -> str:
    """Genera un código único tipo POL-BO-00001 / PRY-BO-00001 / NOT-BO-00001."""
    pref = (prefijo or 'REG').upper()[:3]
    iso = (pais_iso or 'XX').upper()[:2]
    base = f"{pref}-{iso}-"
    seq = modelo_cls.objects.filter(codigo__startswith=base).count() + 1
    for _ in range(50):
        candidato = f"{base}{seq:05d}"
        if not modelo_cls.objects.filter(codigo=candidato).exists():
            return candidato
        seq += 1
    return f"{base}{uuid.uuid4().hex[:5].upper()}"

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
    ETAPA_CHOICES = [
        (1, 'Inicio / Portada'),
        (2, 'Medio'),
        (3, 'Siguientes'),
        (4, 'Cierre'),
    ]
    noticia = models.ForeignKey(Noticia, on_delete=models.CASCADE, related_name='imagenes')
    archivo = models.FileField(upload_to='noticias/galeria/', help_text="Foto de la galería (JPG, PNG, WebP)")
    pie_foto = models.CharField(max_length=200, blank=True, null=True, help_text="Descripción o pie de foto")
    es_portada = models.BooleanField(default=False, help_text="Marcar si es la foto principal de portada")
    etapa = models.PositiveSmallIntegerField(choices=ETAPA_CHOICES, default=1)
    orden = models.PositiveSmallIntegerField(default=0)
    fecha_subida = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Imagen de Noticia"
        verbose_name_plural = "Imágenes de Noticia (Galería)"
        ordering = ['etapa', 'orden', 'id']

    def __str__(self):
        return f"Foto de {self.noticia.titulo}"


class NoticiaPunto(models.Model):
    TIPO_CHOICES = [
        ('planta', 'Planta'),
        ('pozo', 'Pozo'),
        ('ciudad', 'Ciudad'),
        ('otro', 'Otro'),
    ]
    noticia = models.ForeignKey(Noticia, on_delete=models.CASCADE, related_name='puntos')
    nombre = models.CharField(max_length=150)
    tipo = models.CharField(max_length=20, choices=TIPO_CHOICES, default='otro')
    latitud = models.FloatField()
    longitud = models.FloatField()
    orden = models.PositiveSmallIntegerField(default=0)

    class Meta:
        verbose_name = "Punto GPS de Noticia"
        verbose_name_plural = "Puntos GPS de Noticia"
        ordering = ['orden', 'id']

    def __str__(self):
        return f"{self.nombre} ({self.latitud}, {self.longitud})"


class NoticiaFuente(models.Model):
    noticia = models.ForeignKey(Noticia, on_delete=models.CASCADE, related_name='fuentes_lista')
    nombre = models.CharField(max_length=200)
    url = models.URLField(max_length=400)
    orden = models.PositiveSmallIntegerField(default=0)

    class Meta:
        verbose_name = "Fuente de Noticia"
        verbose_name_plural = "Fuentes de Noticia"
        ordering = ['orden', 'id']

    def __str__(self):
        return f"{self.nombre} ({self.url})"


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


def optimizar_archivo_pdf(file_field):
    """
    Reduce el tamaño del PDF si es grande comprimiendo streams de contenido,
    eliminando objetos duplicados y optimizando imágenes internas con pypdf.
    """
    if not file_field or not getattr(file_field, 'name', None):
        return None, None

    nombre_ext = os.path.splitext(file_field.name)[1].lower()
    if nombre_ext != '.pdf':
        return None, None

    try:
        import pypdf
        file_field.seek(0)
        data = file_field.read()
        orig_len = len(data)

        # Si es menor a 200 KB no requiere reducción obligatoria
        if orig_len < 200 * 1024:
            return None, orig_len

        reader = pypdf.PdfReader(io.BytesIO(data))
        writer = pypdf.PdfWriter()

        for page in reader.pages:
            try:
                page.compress_content_streams()
            except Exception:
                pass
            writer.add_page(page)

        for page in writer.pages:
            try:
                for img in getattr(page, 'images', []):
                    try:
                        img.replace(img.image, quality=70)
                    except Exception:
                        pass
            except Exception:
                pass

        try:
            writer.compress_identical_objects(remove_duplicates=True, remove_unreferenced=True)
        except Exception:
            pass

        out_buf = io.BytesIO()
        writer.write(out_buf)
        new_data = out_buf.getvalue()

        # Si la compresión logró reducir el tamaño, se aplica el nuevo contenido
        if len(new_data) < orig_len:
            nombre = os.path.basename(file_field.name)
            return ContentFile(new_data, name=nombre), len(new_data)
        else:
            return None, orig_len
    except Exception:
        return None, None


class DocumentoBiblioteca(models.Model):
    """
    Biblioteca de Proyectos, Libros, Normativas y Políticas Públicas.
    Permite adjuntar expedientes técnicos completos, libros o documentos oficiales
    a historias/noticias o al mapa, registrando cronología/hitos y optimizando PDFs pesados.
    """
    TIPO_CHOICES = [
        ('proyecto', 'Proyecto Técnico / Expediente de Obra'),
        ('libro', 'Libro / Manual / Investigación'),
        ('politica_publica', 'Política Pública / Plan Estatal'),
        ('ley_decreto', 'Ley / Decreto / Normativa'),
        ('informe_tecnico', 'Informe Técnico / Estudio de Factibilidad'),
        ('guia_practica', 'Guía Práctica / Manual Técnico'),
    ]
    ESTADO_CHOICES = [
        ('borrador', 'Borrador'),
        ('publicado', 'Publicado'),
        ('archivado', 'Archivado'),
    ]

    codigo = models.CharField(
        max_length=60, 
        blank=True, 
        null=True, 
        unique=True, 
        help_text="ID/Código del documento o proyecto. Si viene de una historia o iniciativa, se autoasocia; si es nuevo se autogenera."
    )
    titulo = models.CharField(max_length=250)
    slug = models.SlugField(max_length=250, unique=True, blank=True, help_text="Identificador único para la URL")
    descripcion = models.TextField(help_text="Resumen o descripción del documento o proyecto")
    tipo = models.CharField(max_length=30, choices=TIPO_CHOICES, default='proyecto')
    archivo = models.FileField(
        upload_to='biblioteca/documentos/', 
        help_text="Archivo descargable (PDF, DOCX, etc.). Los PDFs se optimizan automáticamente si son pesados."
    )
    formato = models.CharField(max_length=15, default='PDF', help_text="Ej: PDF, DOCX, EPUB")
    tamano_legible = models.CharField(max_length=30, blank=True, null=True, help_text="Ej: 2.4 MB o 850 KB")

    # Datos del libro o proyecto: cronología general y contexto amplio
    periodo_anos = models.CharField(
        max_length=120, 
        blank=True, 
        null=True, 
        help_text="Periodo o fechas de ejecución en CharField (ej: '2026 - 2030', '2026 - 2032', o '2026')"
    )
    contexto_general = models.TextField(
        blank=True, 
        null=True, 
        help_text="Contexto descriptivo amplio del proyecto o libro (más de 100 caracteres)"
    )

    # Usuarios: quién lo sube
    subido_por = models.ForeignKey(
        'usuarios.Usuario',
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name='documentos_subidos',
        help_text="Usuario registrado que subió el documento o proyecto"
    )
    autor_institucion = models.CharField(max_length=200, blank=True, null=True, help_text="Ministerio, Autor, Entidad emisora o Consultor")
    organizacion = models.ForeignKey(
        'organizaciones.Organizaciones',
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name='documentos_biblioteca',
        help_text="Organización emisora o ejecutora"
    )

    # Territorio
    pais = models.ForeignKey(
        'territorio.Pais',
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name='documentos_biblioteca',
        help_text="País emisor o relevante (dejar en blanco si es regional/global)"
    )

    # Enlaces relacionales con historias/noticias o iniciativas del mapa
    noticia_relacionada = models.ForeignKey(
        Noticia,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name='documentos_biblioteca',
        help_text="Historia / Noticia con la que entró o se vincula este proyecto/libro"
    )
    iniciativa_relacionada = models.ForeignKey(
        'iniciativas.Iniciativa',
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name='documentos_biblioteca',
        help_text="Iniciativa / Proyecto / Política del mapa al que pertenece"
    )

    fecha_publicacion_original = models.DateField(blank=True, null=True, help_text="Fecha oficial del documento original")
    destacado = models.BooleanField(default=False, help_text="Si está marcado, se resalta en la biblioteca pública")
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='publicado')
    creado_en = models.DateTimeField(auto_now_add=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Documento de Biblioteca"
        verbose_name_plural = "Biblioteca de Documentos (Proyectos, Libros, Leyes)"
        ordering = ['-creado_en']

    def __str__(self):
        return f"{self.codigo or 'DOC'} · {self.titulo} ({self.get_tipo_display()})"

    def save(self, *args, **kwargs):
        # Generar slug si está vacío
        if not self.slug and self.titulo:
            base_slug = slugify(self.titulo)[:230]
            self.slug = base_slug or 'doc'

        # Asignar código / ID inteligente si no fue provisto
        if not self.codigo:
            if self.noticia_relacionada:
                hst_id = self.noticia_relacionada.codigo or f"HST-{self.noticia_relacionada.id}"
                self.codigo = f"{hst_id}-DOC"
            elif self.iniciativa_relacionada:
                ini_id = self.iniciativa_relacionada.codigo or f"INI-{self.iniciativa_relacionada.id}"
                self.codigo = f"{ini_id}-DOC"
            else:
                self.codigo = f"BIB-{uuid.uuid4().hex[:8].upper()}"

        # Manejar formato y optimización de PDF
        if self.archivo:
            ext = os.path.splitext(self.archivo.name)[1].lower().replace('.', '').upper()
            if ext:
                self.formato = ext
            
            tamano = None
            if ext == 'PDF':
                archivo_opt, bytes_len = optimizar_archivo_pdf(self.archivo)
                if archivo_opt:
                    self.archivo = archivo_opt
                    tamano = bytes_len
                elif bytes_len:
                    tamano = bytes_len
                elif hasattr(self.archivo, 'size'):
                    tamano = self.archivo.size
            elif hasattr(self.archivo, 'size'):
                tamano = self.archivo.size

            if tamano:
                if tamano > 1024 * 1024:
                    self.tamano_legible = f"{tamano / (1024 * 1024):.2f} MB"
                else:
                    self.tamano_legible = f"{tamano / 1024:.1f} KB"

        super().save(*args, **kwargs)


class HitoProyectoBiblioteca(models.Model):
    """
    Hitos, fases o partes del proyecto o libro.
    Ejemplo:
    - 2026: Inicio de obras - Se hacen los primeros arreglos a la montaña.
    - 2030: Obra finalizada - Se terminan construcciones de la infraestructura.
    - 2032: Entrega al público - Con todos los sistemas terminados la represa funciona al 100%.
    """
    documento = models.ForeignKey(
        DocumentoBiblioteca,
        on_delete=models.CASCADE,
        related_name='hitos',
        help_text="Documento o proyecto al que pertenece este hito"
    )
    periodo = models.CharField(
        max_length=120,
        help_text="Periodo o año en CharField (ej: '2026', '2026 - 2030', '2030', '2032')"
    )
    titulo_etapa = models.CharField(
        max_length=180,
        help_text="Nombre de la etapa (ej: 'Inicio', 'Obra finalizada', 'Entrega al público')"
    )
    contexto = models.TextField(
        help_text="Contexto detallado de este hito o fase (explicación con más de 100 caracteres)"
    )
    orden = models.PositiveIntegerField(default=1, help_text="Orden cronológico (1, 2, 3...)")
    fecha_creacion = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Hito / Etapa del Proyecto"
        verbose_name_plural = "Hitos y Etapas del Proyecto (Cronología)"
        ordering = ['orden', 'id']

    def __str__(self):
        return f"{self.periodo} - {self.titulo_etapa}"

