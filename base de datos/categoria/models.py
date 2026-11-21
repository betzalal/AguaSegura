from django.db import models

CAPA_CHOICES = [
    ('PROYECTO', 'Proyecto (Capa Cian - Gota)'),
    ('POLITICA', 'Política (Capa Ámbar - Documento)'),
]

OPCIONES_ICONO_PROYECTOS = [
    ('cosecha', 'Cosecha de agua'),
    ('planta', 'Planta de tratamiento'),
    ('sistema_riego', 'Sistema de riego'),
    ('sistema_microriego', 'Microrriego'),
    ('proteccion_cuencas', 'Protección de cuencas'),
    ('proteccion_vertientes', 'Protección de vertientes'),
    ('proteccion_lagos', 'Protección de lagos'),
    ('desalinizacion', 'Desalinización'),
]

OPCIONES_ICONO_POLITICAS = [
    ('leyes', 'Leyes'),
    ('decretos', 'Decretos'),
    ('programas', 'Programas estatales'),
    ('planes_estatales', 'Planes estatales'),
    ('procesos_participacion', 'Procesos de participación'),
    ('litigios', 'Litigios ambientales'),
    ('ordenanzas', 'Ordenanzas municipales'),
    ('convenios_nacionales', 'Convenios nacionales'),
    ('convenios_inter', 'Convenios internacionales'),
    ('gestion_publica', 'Gestión pública integral'),
]

ICONO_CHOICES = [
    ('Proyectos', OPCIONES_ICONO_PROYECTOS),
    ('Políticas', OPCIONES_ICONO_POLITICAS),
]


class Categoria(models.Model):
    slug = models.SlugField(max_length=40, unique=True, help_text="Identificador único en URL, ej: cosecha-agua")
    nombre = models.CharField(max_length=60, help_text="Nombre visible de la categoría")
    capa = models.CharField(max_length=10, choices=CAPA_CHOICES, default='PROYECTO')
    descripcion = models.CharField(max_length=200, blank=True, null=True, help_text="Acciones concretas en un lugar")
    color = models.CharField(max_length=7, default='#3FB8D4', help_text="Formato hexadecimal #RRGGBB")
    icono = models.CharField(max_length=40, choices=ICONO_CHOICES, default='cosecha')
    prefijo_codigo = models.CharField(max_length=4, unique=True, help_text="3-4 letras mayúsculas, ej: PRY, POL")
    orden = models.PositiveSmallIntegerField(default=0, help_text="Orden de aparición (0, 1, 2...)")
    activa = models.BooleanField(default=True)
    
    creado_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Categoría"
        verbose_name_plural = "Categorías"
        ordering = ['orden', 'nombre']

    def __str__(self):
        return f"[{self.capa}] {self.nombre}"
