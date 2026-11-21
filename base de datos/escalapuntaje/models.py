from django.db import models

class Escalapuntaje(models.Model):
    valor = models.SmallIntegerField(default=0, help_text="de -5 a 5")
    nombre = models.CharField(max_length=40, help_text="Lidera")
    descripcion = models.CharField(max_length=300, help_text="Política nacional vigente, implementación masiva y ress...")

    class Meta:
        verbose_name = "Escala Puntaje"
        verbose_name_plural = "Escala Puntajes"
        ordering = ['valor']

    def __str__(self):
        return f"{self.nombre} ({self.valor})"

