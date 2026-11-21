from django.contrib import admin
from django.utils.html import format_html
from .models import Organizaciones

@admin.register(Organizaciones)
class OrganizacionesAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'tipo', 'vista_bandera', 'vista_logo', 'estado', 'contacto_correo', 'fecha_creacion')
    list_filter = ('tipo', 'estado', 'pais_iso')
    search_fields = ('nombre', 'descripcion', 'contacto_correo')

    def vista_bandera(self, obj):
        if obj.bandera_url:
            return format_html(
                '<img src="{}" style="width: 22px; height: auto; border-radius: 2px; border: 1px solid #ccc; vertical-align: middle;" /> <span style="margin-left: 4px; font-weight: bold;">{}</span>',
                obj.bandera_url, obj.pais_iso
            )
        return "-"
    vista_bandera.short_description = 'País'

    def vista_logo(self, obj):
        if obj.logo:
            return format_html(
                '<img src="{}" style="width: 32px; height: 32px; object-fit: contain; border-radius: 4px; border: 1px solid #ddd;" />',
                obj.logo.url
            )
        return "-"
    vista_logo.short_description = 'Logo'

