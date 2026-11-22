from django.contrib import admin
from django.utils.html import format_html
from .models import Idea, Iniciativa, ImagenIniciativa, UbicacionIniciativa
from editorial.models import DocumentoBiblioteca

@admin.register(Idea)
class IdeaAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'slug', 'descripcion_corta', 'icono', 'activa')
    prepopulated_fields = {'slug': ('nombre',)}
    search_fields = ('nombre',)


class ImagenIniciativaInline(admin.TabularInline):
    """Incrusta la carga de 3 a 5 fotos dentro de la Iniciativa"""
    model = ImagenIniciativa
    extra = 3
    fields = ('imagen_url', 'titulo_foto', 'es_portada')


class UbicacionIniciativaInline(admin.TabularInline):
    """
    ¡Incrusta múltiples puntos de mapa!
    Permite registrar 1, 3 o 20 coordenadas con su nombre de lugar en el mismo proyecto.
    """
    model = UbicacionIniciativa
    extra = 1
    fields = ('nombre_lugar', 'latitud', 'longitud')


class DocumentoBibliotecaIniciativaInline(admin.TabularInline):
    """Permite adjuntar expedientes de obra, libros o políticas al proyecto del mapa"""
    model = DocumentoBiblioteca
    fk_name = 'iniciativa_relacionada'
    extra = 0
    fields = ('titulo', 'codigo', 'tipo', 'periodo_anos', 'archivo', 'tamano_legible', 'estado')
    readonly_fields = ('tamano_legible',)


@admin.register(Iniciativa)
class IniciativaAdmin(admin.ModelAdmin):
    list_display = ('titulo', 'insignia_capa', 'tipo_especifico', 'pais', 'idea', 'estado_ejecucion', 'estado_publicacion')
    list_filter = ('capa', 'escoger', 'estado_publicacion', 'estado_ejecucion', 'pais', 'idea')
    search_fields = ('titulo', 'lugar', 'datos_completos')
    prepopulated_fields = {'slug': ('titulo',)}
    inlines = [ImagenIniciativaInline, UbicacionIniciativaInline, DocumentoBibliotecaIniciativaInline]

    def insignia_capa(self, obj):
        color = '#3FB8D4' if obj.capa == 'PROYECTO' else '#F2A93B'
        texto = 'PROYECTO' if obj.capa == 'PROYECTO' else 'POLÍTICA'
        return format_html(
            '<span style="background-color: {}; color: white; padding: 3px 8px; border-radius: 4px; font-weight: bold; font-size: 11px;">{}</span>',
            color, texto
        )
    insignia_capa.short_description = 'Capa'

    def tipo_especifico(self, obj):
        return obj.get_escoger_display()
    tipo_especifico.short_description = 'Tipo Específico'

    class Media:
        js = ('admin/js/filtro_escoger.js',)
