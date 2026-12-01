from django.contrib import admin
from django.utils.html import format_html
from .models import Usuario, ApiKey

@admin.register(Usuario)
class UsuarioAdmin(admin.ModelAdmin):
    list_display = ('nombre_completo', 'email', 'insignia_rol', 'vista_avatar', 'pais_origen_iso', 'activo', 'fecha_creacion')
    list_filter = ('rol', 'activo', 'paises_asignados')
    search_fields = ('nombre_completo', 'email', 'firebase_uid', 'ip_registro')
    filter_horizontal = ('paises_asignados',)

    def insignia_rol(self, obj):
        colores = {
            'visitante': '#8FA3AD',        # Gris
            'colaborador_pais': '#3FB8D4', # Cian
            'editor': '#F2A93B',           # Ámbar
            'admin': '#0A8F7A',            # Verde
        }
        color = colores.get(obj.rol, '#666')
        return format_html(
            '<span style="background-color: {}; color: white; padding: 3px 8px; border-radius: 4px; font-weight: bold; font-size: 11px;">{}</span>',
            color, obj.get_rol_display()
        )
    insignia_rol.short_description = 'Rol'

    def vista_avatar(self, obj):
        if obj.foto_perfil_url:
            return format_html(
                '<img src="{}" style="width: 28px; height: 28px; border-radius: 50%;" />',
                obj.foto_perfil_url
            )
        return "-"
    vista_avatar.short_description = 'Foto'


@admin.register(ApiKey)
class ApiKeyAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'rol', 'activo', 'creado_en', 'ultimo_uso')
    list_filter = ('rol', 'activo')
    search_fields = ('nombre',)
    readonly_fields = ('creado_en', 'ultimo_uso')

