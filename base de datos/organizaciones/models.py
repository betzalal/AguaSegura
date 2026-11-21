from django.db import models

OPCIONES_TIPO = [
    ('universidad', 'Universidad / Instituto'),
    ('gobierno', 'Gobierno / Ministerio / Alcaldía'),
    ('ong', 'Organización No Gubernamental (ONG)'),
    ('empresa', 'Empresa Privada'),
    ('fundacion', 'Fundación'),
    ('comunidad', 'Organización Comunitaria'),
]

ESTADO_ORGANIZACION_CHOICES = [
    ('pendiente', 'Pendiente de Revisión'),
    ('aprobada', 'Aprobada / Oficial'),
    ('rechazada', 'Rechazada'),
]


class Organizaciones(models.Model):
    nombre = models.CharField(max_length=150, unique=True, help_text="Ej: Universidad Mayor de San Andrés")
    tipo = models.CharField(max_length=40, choices=OPCIONES_TIPO, default='universidad')
    
    # Código país directo con su property de bandera
    pais_iso = models.CharField(max_length=2, default='BO', help_text="Código país ej: BO, PE, AR")
    
    # Subida real de archivo con FileField
    logo = models.FileField(
        upload_to='organizaciones/logos/', 
        blank=True, 
        null=True, 
        help_text="Selecciona el archivo del logo (PNG, JPG o WebP)"
    )

    descripcion = models.CharField(max_length=280, blank=True, null=True, help_text="Facultad de ingeniería, investigación...")
    web = models.URLField(max_length=300, blank=True, null=True, help_text="https://www.miorganizacion.org")
    contacto_correo = models.EmailField(max_length=254, blank=True, null=True, help_text="contacto@miorganizacion.org")
    
    estado = models.CharField(max_length=20, choices=ESTADO_ORGANIZACION_CHOICES, default='pendiente')
    fecha_creacion = models.DateTimeField(auto_now_add=True)

    @property
    def bandera_url(self):
        if self.pais_iso:
            return f"https://flagcdn.com/{self.pais_iso.lower()}.svg"
        return ""

    class Meta:
        verbose_name = "Organización"
        verbose_name_plural = "Organizaciones"
        ordering = ['nombre']

    def __str__(self):
        return f"{self.nombre} ({self.pais_iso or 'Global'})"

