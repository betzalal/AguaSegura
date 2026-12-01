import hashlib
from django.conf import settings
from django.db import models

ROL_CHOICES = [
    ('visitante', 'Visitante (Solo lectura)'),
    ('colaborador_pais', 'Colaborador de País (Carga iniciativas de su país)'),
    ('editor', 'Editor (Revisa y publica contenido)'),
    ('admin', 'Administrador General'),
]

class Usuario(models.Model):
    # Identificador único universal de Firebase
    firebase_uid = models.CharField(max_length=128, unique=True, help_text="UID generado por Firebase Authentication")
    
    email = models.EmailField(max_length=254, unique=True)
    nombre_completo = models.CharField(max_length=150)
    foto_perfil_url = models.URLField(max_length=500, blank=True, null=True, help_text="Foto que entrega Google / Firebase")
    
    rol = models.CharField(max_length=20, choices=ROL_CHOICES, default='visitante')
    
    # Países donde tiene permiso de moderar o publicar (si es colaborador)
    paises_asignados = models.ManyToManyField(
        'territorio.Pais', 
        blank=True, 
        related_name='colaboradores_autorizados',
        help_text="Países en los que este usuario tiene permiso para crear iniciativas"
    )

    # Auditoría geográfica de registro (IP y coordenadas)
    pais_origen_iso = models.CharField(max_length=2, blank=True, null=True, help_text="Código ISO detectado en el registro, ej: BO")
    ip_registro = models.GenericIPAddressField(blank=True, null=True, help_text="IP desde donde se registró")
    latitud_registro = models.FloatField(blank=True, null=True, help_text="Latitud aproximada al registrarse")
    longitud_registro = models.FloatField(blank=True, null=True, help_text="Longitud aproximada al registrarse")

    activo = models.BooleanField(default=True)
    fecha_creacion = models.DateTimeField(auto_now_add=True)
    fecha_ultimo_acceso = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Usuario"
        verbose_name_plural = "Usuarios"
        ordering = ['-fecha_creacion']

    @property
    def is_authenticated(self):
        return True

    @property
    def is_anonymous(self):
        return False

    def __str__(self):
        return f"{self.nombre_completo} ({self.email}) - Rol: {self.get_rol_display()}"


def hash_api_key(clave_plana: str) -> str:
    """Hashea una API key con SHA-256 usando la sal del proyecto."""
    sal = getattr(settings, 'SECRET_KEY', 'aguasegura-salt')
    return hashlib.sha256(f"{sal}:{clave_plana}".encode('utf-8')).hexdigest()


class ApiKey(models.Model):
    nombre = models.CharField(max_length=100, help_text="Ej: Hermes Bot, Servicio Editorial")
    hash_clave = models.CharField(max_length=64, unique=True, db_index=True)
    rol = models.CharField(max_length=20, choices=ROL_CHOICES, default='editor')
    activo = models.BooleanField(default=True)
    creado_en = models.DateTimeField(auto_now_add=True)
    ultimo_uso = models.DateTimeField(blank=True, null=True)

    class Meta:
        verbose_name = "API Key de Servicio"
        verbose_name_plural = "API Keys de Servicio"
        ordering = ['-creado_en']

    @property
    def is_authenticated(self):
        return True

    @property
    def is_anonymous(self):
        return False

    def __str__(self):
        return f"{self.nombre} ({self.rol}) - {'Activa' if self.activo else 'Inactiva'}"

