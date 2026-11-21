from django.db import models

NIVEL_ADOPCION_CHOICES = [
    (0, 'Nivel 0: Sin acción (Izquierda total)'),
    (1, 'Nivel 1: En análisis (Centro)'),
    (2, 'Nivel 2: En piloto (Centro)'),
    (3, 'Nivel 3: Implementado (Derecha)'),
    (4, 'Nivel 4: Referente / Líder (Derecha total)'),
]

class AdopcionActual(models.Model):
    """
    Fotografía en tiempo real: ¿En qué nivel está hoy un país frente a una idea?
    Permite pintar la barra tipo Ground News al instante.
    """
    pais = models.ForeignKey('territorio.Pais', on_delete=models.CASCADE, related_name='adopciones_actuales')
    idea = models.ForeignKey('iniciativas.Idea', on_delete=models.CASCADE, related_name='adopciones_paises')
    nivel = models.IntegerField(choices=NIVEL_ADOPCION_CHOICES, default=0)
    
    fecha_actualizacion = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Adopción Actual"
        verbose_name_plural = "Adopciones Actuales (Estado Hoy)"
        unique_together = ('pais', 'idea')  # Un país solo tiene 1 estado actual por cada idea
        ordering = ['pais', 'idea']

    @property
    def segmento_espectro(self):
        """Calcula el bloque visual de Ground News"""
        if self.nivel == 0:
            return 'terracota'  # Izquierda
        elif self.nivel in (1, 2):
            return 'gris'       # Centro
        else:
            return 'verde'      # Derecha

    def __str__(self):
        return f"{self.pais.nombre} - {self.idea.nombre}: Nivel {self.nivel}"


class AdopcionHistorial(models.Model):
    """
    El 'Libro Bursátil': Registra cada movimiento en el tiempo.
    Permite consultar por rangos de fechas (días, meses, años o trimestres)
    y enlaza la iniciativa (proyecto/política) que justificó el cambio.
    """
    pais = models.ForeignKey('territorio.Pais', on_delete=models.CASCADE, related_name='historial_adopciones')
    idea = models.ForeignKey('iniciativas.Idea', on_delete=models.CASCADE, related_name='historial_movimientos')
    
    fecha_exacta = models.DateTimeField(help_text="Fecha y hora exacta del salto de nivel (útil para series temporales)")
    nivel_anterior = models.IntegerField(choices=NIVEL_ADOPCION_CHOICES)
    nivel_nuevo = models.IntegerField(choices=NIVEL_ADOPCION_CHOICES)
    
    # La evidencia que respalda el movimiento (tu Regla de Oro)
    iniciativa_evidencia = models.ForeignKey(
        'iniciativas.Iniciativa', 
        on_delete=models.SET_NULL, 
        blank=True, 
        null=True,
        related_name='movimientos_generados',
        help_text="Proyecto o política que demostró el avance"
    )
    
    motivo = models.TextField(help_text="Explicación técnica o resumen del salto de nivel")
    creado_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Movimiento Histórico de Adopción"
        verbose_name_plural = "Historial Bursátil de Adopciones"
        ordering = ['-fecha_exacta']

    def __str__(self):
        return f"[{self.fecha_exacta.strftime('%Y-%m-%d')}] {self.pais.codigo_iso} {self.idea.nombre}: Nivel {self.nivel_anterior} -> {self.nivel_nuevo}"
