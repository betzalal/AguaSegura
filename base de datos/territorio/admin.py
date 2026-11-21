from django.contrib import admin
from django.utils.html import format_html
from .models import Pais

@admin.register(Pais)
class PaisAdmin(admin.ModelAdmin):
    list_display = ('codigo_iso', 'nombre', 'vista_bandera', 'latitud', 'longitud', 'zoom')
    search_fields = ('codigo_iso', 'nombre')

    def vista_bandera(self, obj):
        return format_html(
            '<img src="{}" style="width: 28px; height: auto; border-radius: 2px; border: 1px solid #ccc;" />',
            obj.bandera_url
        )
    vista_bandera.short_description = 'Bandera'

