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

    def __str__(self):
        return f"{self.nombre_completo} ({self.email}) - Rol: {self.get_rol_display()}"

