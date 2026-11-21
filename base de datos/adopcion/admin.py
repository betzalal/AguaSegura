from django.contrib import admin
from django.utils.html import format_html
from .models import AdopcionActual, AdopcionHistorial

@admin.register(AdopcionActual)
class AdopcionActualAdmin(admin.ModelAdmin):
    list_display = ('pais', 'idea', 'insignia_nivel', 'bloque_espectro', 'fecha_actualizacion')
    list_filter = ('nivel', 'pais', 'idea')
    search_fields = ('pais__nombre', 'idea__nombre')

    def insignia_nivel(self, obj):
        colores = {
            0: '#C8553D',  # Terracota
            1: '#8FA3AD',  # Gris azulado
            2: '#5D7A88',  # Gris medio
            3: '#0A8F7A',  # Verde agua
            4: '#066B5B'   # Verde oscuro líder
        }
        color = colores.get(obj.nivel, '#666')
        return format_html(
            '<span style="background-color: {}; color: white; padding: 4px 10px; border-radius: 12px; font-weight: bold; font-size: 11px;">Nivel {}</span>',
            color, obj.nivel
        )
    insignia_nivel.short_description = 'Nivel'

    def bloque_espectro(self, obj):
        nombres = {'terracota': 'Izquierda (Sin acción)', 'gris': 'Centro (Análisis / Piloto)', 'verde': 'Derecha (Implementado / Referente)'}
        return nombres.get(obj.segmento_espectro, obj.segmento_espectro)
    bloque_espectro.short_description = 'Posición en Barra'


@admin.register(AdopcionHistorial)
class AdopcionHistorialAdmin(admin.ModelAdmin):
    list_display = ('fecha_exacta', 'pais', 'idea', 'salto_nivel', 'iniciativa_evidencia')
    list_filter = ('pais', 'idea', 'fecha_exacta')
    search_fields = ('pais__nombre', 'idea__nombre', 'motivo')
    date_hierarchy = 'fecha_exacta'  # ¡Navegador temporal con barra de fechas estilo timeline!

    def salto_nivel(self, obj):
        return f"De Nivel {obj.nivel_anterior} ➔ Nivel {obj.nivel_nuevo}"
    salto_nivel.short_description = 'Salto de Adopción'
