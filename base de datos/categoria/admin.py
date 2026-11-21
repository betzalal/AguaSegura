from django.contrib import admin
from django.utils.html import format_html
from .models import Categoria

@admin.register(Categoria)
class CategoriaAdmin(admin.ModelAdmin):
    list_display = ('orden', 'nombre', 'capa', 'insignia_color', 'vista_icono', 'prefijo_codigo', 'activa')
    list_filter = ('capa', 'activa')
    search_fields = ('nombre', 'slug', 'prefijo_codigo')
    prepopulated_fields = {'slug': ('nombre',)}

    def insignia_color(self, obj):
        return format_html(
            '<span style="background-color: {}; color: white; padding: 2px 8px; border-radius: 4px; font-weight: bold;">{}</span>',
            obj.color, obj.color
        )
    insignia_color.short_description = 'Color'

    def vista_icono(self, obj):
        return format_html(
            '<img src="{}" title="{}" style="width: 28px; height: 28px; object-fit: contain; vertical-align: middle;" />',
            obj.icono_url, obj.get_icono_display()
        )
    vista_icono.short_description = 'Ícono'

