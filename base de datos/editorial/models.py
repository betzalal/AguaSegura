from django.db import models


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

