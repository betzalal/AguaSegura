from django.db import models

class Pais(models.Model):
    codigo_iso = models.CharField(max_length=2, primary_key=True, help_text="Código ISO2, ej: BO, PE, AR")
    nombre = models.CharField(max_length=100, unique=True)
    latitud = models.FloatField(default=0.0, help_text="Coordenada central para el mapa")
    longitud = models.FloatField(default=0.0, help_text="Coordenada central para el mapa")
    zoom = models.IntegerField(default=5, help_text="Nivel de zoom inicial al hacer clic")
    
    fecha_creacion = models.DateTimeField(auto_now_add=True)

    @property
    def bandera_url(self):
        """Genera automáticamente la URL del SVG de la bandera según el código ISO"""
        return f"https://flagcdn.com/{self.codigo_iso.lower()}.svg"

    class Meta:
        verbose_name = "País"
        verbose_name_plural = "Países"
        ordering = ['nombre']

    def __str__(self):
        return f"{self.nombre} ({self.codigo_iso})"
