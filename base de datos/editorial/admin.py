from django.contrib import admin
from django.utils.html import format_html
from .models import Noticia, ImagenNoticia, DocumentoBiblioteca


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
        if obj.foto_portada:
            return format_html(
                '<img src="{}" style="width: 48px; height: 32px; object-fit: cover; border-radius: 4px; border: 1px solid #ddd;" />',
                obj.foto_portada.url
            )
        portada_galeria = obj.imagenes.filter(es_portada=True).first() or obj.imagenes.first()
        if portada_galeria and portada_galeria.archivo:
            return format_html(
                '<img src="{}" style="width: 48px; height: 32px; object-fit: cover; border-radius: 4px; border: 1px solid #ddd;" />',
                portada_galeria.archivo.url
            )
        return "-"
    vista_portada.short_description = 'Portada'


@admin.register(DocumentoBiblioteca)
class DocumentoBibliotecaAdmin(admin.ModelAdmin):
    list_display = ('titulo', 'codigo', 'tipo', 'formato', 'pais', 'organizacion', 'destacado', 'estado', 'descarga_link')
    list_filter = ('tipo', 'formato', 'estado', 'destacado', 'pais')
    search_fields = ('titulo', 'codigo', 'descripcion', 'autor_institucion')
    prepopulated_fields = {'slug': ('titulo',)}
    raw_id_fields = ('iniciativa_relacionada', 'organizacion')

    def descarga_link(self, obj):
        if obj.archivo:
            return format_html(
                '<a href="{}" target="_blank" style="color: #0284c7; font-weight: bold;">Descargar ({})</a>',
                obj.archivo.url,
                obj.formato or 'PDF'
            )
        return "-"
    descarga_link.short_description = 'Archivo'
