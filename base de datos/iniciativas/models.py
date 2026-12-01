from django.db import models
from django.core.exceptions import ValidationError

class Idea(models.Model):
    """
    Las ideas matrices del agua:
    Ej: Cosecha de agua de lluvia, Riego por goteo, Filtración doméstica, etc.
    """
    nombre = models.CharField(max_length=150, unique=True, help_text="Nombre de la idea/solución")
    slug = models.SlugField(max_length=150, unique=True, help_text="Para la URL, ej: cosecha-de-lluvia")
    descripcion_corta = models.CharField(max_length=90, help_text="Resumen para tarjetas (máx 90 caracteres)")
    icono = models.CharField(max_length=50, default='water_drop', help_text="Nombre de ícono o emoji")
    activa = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Idea Matriz"
        verbose_name_plural = "Ideas Matrices"
        ordering = ['nombre']

    def __str__(self):
        return self.nombre


# Opciones específicas agrupadas para la columna 'escoger'
OPCIONES_PROYECTO = [
    ('pozos', 'Pozos'),
    ('pozos_subterraneos', 'Pozos de agua subterránea'),
    ('represas', 'Represas'),
    ('embalses', 'Embalses'),
    ('cosecha_lluvia', 'Cosecha de agua de lluvia'),
    ('planta_tratamiento', 'Planta de tratamiento'),
    ('planta_potabilizadora', 'Planta potabilizadora PTAR'),
    ('microrriego', 'Microrriego'),
    ('sistemas_riego', 'Sistemas de riego'),
    ('proteccion_cuencas', 'Protección de cuencas y vertientes'),
    ('desalinizador', 'Desalinizador'),
    ('plantas_desalinizadoras', 'Plantas desalinizadoras'),
]

OPCIONES_POLITICA = [
    ('leyes_decretos', 'Leyes y decretos'),
    ('programas', 'Programas'),
    ('planes_estatales', 'Planes estatales'),
    ('participacion_ciudadana', 'Procesos de participación ciudadana'),
    ('juicios_litigios', 'Juicios y litigios ambientales'),
    ('ordenanzas_municipales', 'Ordenanzas municipales'),
    ('convenios_nacionales', 'Convenios nacionales'),
    ('convenios_internacionales', 'Convenios internacionales'),
]

# Agrupación nativa con optgroup
ESCOGER_CHOICES = [
    ('Proyectos', OPCIONES_PROYECTO),
    ('Políticas', OPCIONES_POLITICA),
]


class Iniciativa(models.Model):
    """
    El contenedor de Proyectos (Capa Cian) y Políticas (Capa Ámbar).
    Cumple con todas las especificaciones de tu documento maestro.
    """
    CAPA_CHOICES = [
        ('PROYECTO', 'Proyecto (Capa Cian - Gota)'),
        ('POLITICA', 'Política (Capa Ámbar - Documento)'),
    ]

    ESTADO_PUBLICACION_CHOICES = [
        ('borrador', 'Borrador'),
        ('en_revision', 'En Revisión (Moderación)'),
        ('publicado', 'Publicado'),
        ('archivado', 'Archivado'),
    ]

    ESTADO_EJECUCION_CHOICES = [
        ('planificado', 'Planificado / En Discusión'),
        ('en_ejecucion', 'En Ejecución / Vigente'),
        ('finalizado', 'Finalizado / Derogada'),
    ]

    # Identificación y Capa
    capa = models.CharField(max_length=10, choices=CAPA_CHOICES, default='PROYECTO')
    escoger = models.CharField(
        max_length=50, 
        choices=ESCOGER_CHOICES, 
        default='cosecha_lluvia',
        help_text="Tipo específico de iniciativa según la capa"
    )
    titulo = models.CharField(max_length=250)
    slug = models.SlugField(max_length=250, unique=True, help_text="Identificador único para la URL web")
    codigo = models.CharField(max_length=30, blank=True, null=True, help_text="Ej: PRY-BO-0001 o POL-PE-0004")

    # Relaciones relacionales (ForeignKeys)
    pais = models.ForeignKey('territorio.Pais', on_delete=models.CASCADE, related_name='iniciativas')
    idea = models.ForeignKey(Idea, on_delete=models.PROTECT, related_name='iniciativas')

    # Contenido (Tus requerimientos exactos de caracteres)
    resumen_tarjeta = models.CharField(max_length=90, help_text="Resumen estricto de máximo 90 caracteres")
    datos_completos = models.TextField(help_text="Cuerpo detallado de la iniciativa (soporta más de 2000 caracteres)")

    # Ubicación general / Zona
    lugar = models.CharField(max_length=150, help_text="Región, cuenca o zona geográfica general")

    # Metadata de la iniciativa
    entidad_responsable = models.CharField(max_length=200, blank=True, null=True, help_text="ONG, Ministerio, Alcaldía, Empresa")
    enlaces_fuentes = models.TextField(blank=True, null=True, help_text="Links de respaldo o noticias externas (uno por línea)")
    
    # Estados
    estado_ejecucion = models.CharField(max_length=20, choices=ESTADO_EJECUCION_CHOICES, default='en_ejecucion')
    estado_publicacion = models.CharField(max_length=20, choices=ESTADO_PUBLICACION_CHOICES, default='en_revision')

    fecha_creacion = models.DateTimeField(auto_now_add=True)
    fecha_actualizacion = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Iniciativa"
        verbose_name_plural = "Iniciativas"
        ordering = ['-fecha_creacion']

    def clean(self):
        """
        Regla de oro de validación:
        Evita que alguien guarde un Proyecto con una Política o viceversa.
        """
        super().clean()
        claves_proyecto = [k for k, v in OPCIONES_PROYECTO]
        claves_politica = [k for k, v in OPCIONES_POLITICA]

        if self.capa == 'PROYECTO' and self.escoger not in claves_proyecto:
            raise ValidationError({
                'escoger': 'Si la capa es Proyecto, debes seleccionar un tipo de proyecto válido.'
            })

        if self.capa == 'POLITICA' and self.escoger not in claves_politica:
            raise ValidationError({
                'escoger': 'Si la capa es Política, debes seleccionar un tipo de política válido.'
            })

    def save(self, *args, **kwargs):
        if not self.codigo:
            from editorial.models import generar_codigo
            prefijo = 'POL' if self.capa == 'POLITICA' else 'PRY'
            pais_iso = self.pais.codigo_iso if self.pais else 'XX'
            self.codigo = generar_codigo(prefijo, pais_iso, Iniciativa)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"[{self.capa} - {self.get_escoger_display()}] {self.titulo} - {self.pais.nombre}"


class ImagenIniciativa(models.Model):
    """
    Permite subir de 3 a 5 imágenes asociadas a cada Iniciativa
    """
    iniciativa = models.ForeignKey(Iniciativa, on_delete=models.CASCADE, related_name='imagenes')
    imagen_url = models.URLField(max_length=500, help_text="URL de la imagen (o ruta en servidor/Firebase)")
    titulo_foto = models.CharField(max_length=150, blank=True, null=True, help_text="Pie de foto descriptivo")
    es_portada = models.BooleanField(default=False, help_text="Marcar si es la foto principal de portada")
    fecha_subida = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Imagen de Iniciativa"
        verbose_name_plural = "Imágenes de Iniciativa"

    def __str__(self):
        return f"Foto de {self.iniciativa.titulo}"


class UbicacionIniciativa(models.Model):
    """
    Permite que un solo Proyecto o Política tenga múltiples puntos en el mapa
    (Ej: múltiples pozos, tomas de agua o comunidades beneficiarias)
    """
    iniciativa = models.ForeignKey(Iniciativa, on_delete=models.CASCADE, related_name='ubicaciones')
    nombre_lugar = models.CharField(max_length=150, help_text="Ej: Pozo Norte, Tanque Central, Comunidad...")
    latitud = models.FloatField(help_text="Latitud GPS")
    longitud = models.FloatField(help_text="Longitud GPS")

    class Meta:
        verbose_name = "Ubicación en Mapa"
        verbose_name_plural = "Ubicaciones en Mapa"

    def __str__(self):
        return f"{self.nombre_lugar} ({self.latitud}, {self.longitud})"
