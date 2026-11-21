from django.contrib import admin
from django.utils.html import format_html
from .models import Noticia, ImagenNoticia


class ImagenNoticiaInline(admin.TabularInline):
    """Incrusta la carga de múltiples fotos en la misma pantalla de la Noticia"""
    model = ImagenNoticia
    extra = 3
    fields = ('archivo', 'pie_foto', 'es_portada')


@admin.register(Noticia)
class NoticiaAdmin(admin.ModelAdmin):
    list_display = ('titulo', 'codigo', 'pais', 'vista_portada', 'autor', 'destacada', 'estado', 'fecha_publicacion')
    list_filter = ('estado', 'destacada', 'pais', 'fecha_publicacion')
    search_fields = ('titulo', 'codigo', 'bajada_resumen', 'contenido')
    prepopulated_fields = {'slug': ('titulo',)}
    raw_id_fields = ('iniciativa_relacionada', 'autor')
    inlines = [ImagenNoticiaInline]

    def vista_portada(self, obj):
        # 1. Si tiene foto_portada directa:
        if obj.foto_portada:
            return format_html(
                '<img src="{}" style="width: 48px; height: 32px; object-fit: cover; border-radius: 4px; border: 1px solid #ddd;" />',
                obj.foto_portada.url
            )
        # 2. Si tiene una foto en la galería marcada como portada:
        portada_galeria = obj.imagenes.filter(es_portada=True).first() or obj.imagenes.first()
        if portada_galeria and portada_galeria.archivo:
            return format_html(
                '<img src="{}" style="width: 48px; height: 32px; object-fit: cover; border-radius: 4px; border: 1px solid #ddd;" />',
                portada_galeria.archivo.url
            )
        return "-"
    vista_portada.short_description = 'Portada'
