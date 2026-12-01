from django.contrib import admin
from django.utils.html import format_html
from .models import (
    Noticia,
    ImagenNoticia,
    NoticiaPunto,
    NoticiaFuente,
    DocumentoBiblioteca,
    HitoProyectoBiblioteca,
    AudioNoticia,
    VideoNoticia,
    ComentarioNoticia,
)


class ImagenNoticiaInline(admin.TabularInline):
    """Incrusta la carga de múltiples fotos en la misma pantalla de la Noticia"""
    model = ImagenNoticia
    extra = 3
    fields = ('archivo', 'pie_foto', 'etapa', 'orden', 'es_portada')


class NoticiaPuntoInline(admin.TabularInline):
    model = NoticiaPunto
    extra = 1
    fields = ('nombre', 'tipo', 'latitud', 'longitud', 'orden')


class NoticiaFuenteInline(admin.TabularInline):
    model = NoticiaFuente
    extra = 1
    fields = ('nombre', 'url', 'orden')


class AudioNoticiaInline(admin.TabularInline):
    """Incrusta la carga de archivos de audio narrado dentro de la Noticia"""
    model = AudioNoticia
    extra = 1
    fields = ('archivo', 'titulo', 'idioma', 'duracion_legible', 'es_principal', 'activo')


class VideoNoticiaInline(admin.TabularInline):
    """Incrusta videos de YouTube o archivos subidos dentro de la Noticia"""
    model = VideoNoticia
    extra = 1
    fields = ('tipo', 'url_video', 'archivo', 'titulo', 'es_principal', 'activo')


class DocumentoBibliotecaNoticiaInline(admin.TabularInline):
    """Permite adjuntar expedientes técnicos, libros o normativas a la historia/noticia"""
    model = DocumentoBiblioteca
    fk_name = 'noticia_relacionada'
    extra = 0
    fields = ('titulo', 'codigo', 'tipo', 'periodo_anos', 'archivo', 'tamano_legible', 'estado')
    readonly_fields = ('tamano_legible',)


class ComentarioNoticiaInline(admin.TabularInline):
    """Permite revisar y moderar comentarios directamente desde la Noticia"""
    model = ComentarioNoticia
    extra = 0
    fields = ('nombre_autor', 'contenido', 'imagen_preview', 'likes', 'estado', 'creado_en')
    readonly_fields = ('imagen_preview', 'creado_en')

    def imagen_preview(self, obj):
        if obj.imagen:
            return format_html(
                '<img src="{}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px;" />',
                obj.imagen.url
            )
        return "-"
    imagen_preview.short_description = 'Foto adjunta'


@admin.register(Noticia)
class NoticiaAdmin(admin.ModelAdmin):
    list_display = (
        'titulo',
        'tipo_noticia',
        'severidad_alerta',
        'codigo',
        'pais',
        'vista_portada',
        'tiene_audio_indicador',
        'tiene_video_indicador',
        'autor',
        'destacada',
        'estado',
        'fecha_publicacion'
    )
    list_filter = ('tipo_noticia', 'severidad_alerta', 'estado', 'destacada', 'pais', 'fecha_publicacion')
    search_fields = ('titulo', 'codigo', 'bajada_resumen', 'contenido')
    prepopulated_fields = {'slug': ('titulo',)}
    raw_id_fields = ('iniciativa_relacionada', 'autor')
    inlines = [
        ImagenNoticiaInline,
        NoticiaPuntoInline,
        NoticiaFuenteInline,
        VideoNoticiaInline,
        AudioNoticiaInline,
        DocumentoBibliotecaNoticiaInline,
        ComentarioNoticiaInline
    ]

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

    def tiene_audio_indicador(self, obj):
        audio = obj.audio_principal
        if audio and audio.archivo:
            return format_html(
                '<span style="color: #059669; font-weight: bold;">🔊 Sí ({})</span>',
                audio.duracion_legible or 'Audio'
            )
        return format_html('<span style="color: #9ca3af;">—</span>')
    tiene_audio_indicador.short_description = 'Audio'

    def tiene_video_indicador(self, obj):
        video = obj.video_principal
        if video:
            return format_html(
                '<span style="color: #dc2626; font-weight: bold;">🎬 {}</span>',
                video.get_tipo_display()
            )
        return format_html('<span style="color: #9ca3af;">—</span>')
    tiene_video_indicador.short_description = 'Video'


@admin.register(VideoNoticia)
class VideoNoticiaAdmin(admin.ModelAdmin):
    list_display = ('titulo', 'noticia', 'tipo', 'vista_previa_reproductor', 'es_principal', 'activo', 'fecha_creacion')
    list_filter = ('tipo', 'es_principal', 'activo')
    search_fields = ('titulo', 'noticia__titulo', 'url_video')
    raw_id_fields = ('noticia',)

    def vista_previa_reproductor(self, obj):
        if obj.tipo == 'youtube' and obj.youtube_id:
            return format_html(
                '<iframe width="180" height="100" src="https://www.youtube.com/embed/{}" frameborder="0" allowfullscreen style="border-radius: 6px;"></iframe>',
                obj.youtube_id
            )
        if obj.archivo:
            return format_html(
                '<video width="180" height="100" controls style="border-radius: 6px;"><source src="{}" type="video/mp4"></video>',
                obj.archivo.url
            )
        if obj.url_video:
            return format_html(
                '<a href="{}" target="_blank" style="color: #0284c7; font-weight: bold;">Ver Enlace Externo ↗</a>',
                obj.url_video
            )
        return "-"
    vista_previa_reproductor.short_description = 'Reproductor'


@admin.register(AudioNoticia)
class AudioNoticiaAdmin(admin.ModelAdmin):
    list_display = ('titulo', 'noticia', 'idioma', 'duracion_legible', 'tamano_legible', 'es_principal', 'reproductor_preview', 'activo')
    list_filter = ('idioma', 'generado_ia', 'es_principal', 'activo')
    search_fields = ('titulo', 'noticia__titulo', 'voz_utilizada')
    raw_id_fields = ('noticia',)

    def reproductor_preview(self, obj):
        if obj.archivo:
            return format_html(
                '<audio controls style="height: 30px; width: 220px;"><source src="{}" type="audio/mpeg">Tu navegador no soporta audio.</audio>',
                obj.archivo.url
            )
        return "-"
    reproductor_preview.short_description = 'Reproducir'


@admin.register(ComentarioNoticia)
class ComentarioNoticiaAdmin(admin.ModelAdmin):
    list_display = ('id', 'noticia', 'autor_display', 'contenido_corto', 'imagen_preview', 'es_respuesta', 'likes', 'estado', 'creado_en')
    list_filter = ('estado', 'creado_en')
    search_fields = ('contenido', 'nombre_autor', 'noticia__titulo')
    raw_id_fields = ('noticia', 'usuario', 'padre')

    def autor_display(self, obj):
        return obj.nombre_autor or (obj.usuario.nombre_completo if obj.usuario else 'Anónimo')
    autor_display.short_description = 'Autor'

    def contenido_corto(self, obj):
        return (obj.contenido[:60] + '...') if len(obj.contenido) > 60 else obj.contenido
    contenido_corto.short_description = 'Comentario'

    def es_respuesta(self, obj):
        if obj.padre:
            return format_html('<span style="color: #6366f1;">↳ Respuesta a #{}</span>', obj.padre_id)
        return format_html('<span style="color: #059669;">Principal</span>')
    es_respuesta.short_description = 'Tipo'

    def imagen_preview(self, obj):
        if obj.imagen:
            return format_html(
                '<a href="{}" target="_blank"><img src="{}" style="width: 40px; height: 40px; object-fit: cover; border-radius: 4px;" /></a>',
                obj.imagen.url,
                obj.imagen.url
            )
        return "-"
    imagen_preview.short_description = 'Imagen'


class HitoProyectoBibliotecaInline(admin.StackedInline):
    """Permite añadir fases, cronología y contexto (+100 caracteres) al proyecto o libro"""
    model = HitoProyectoBiblioteca
    extra = 1
    fields = ('periodo', 'titulo_etapa', 'contexto', 'orden')


@admin.register(DocumentoBiblioteca)
class DocumentoBibliotecaAdmin(admin.ModelAdmin):
    list_display = (
        'titulo',
        'codigo',
        'tipo',
        'periodo_anos',
        'pais',
        'subido_por',
        'noticia_relacionada',
        'iniciativa_relacionada',
        'destacado',
        'estado',
        'descarga_link'
    )
    list_filter = ('tipo', 'formato', 'estado', 'destacado', 'pais')
    search_fields = ('titulo', 'codigo', 'descripcion', 'periodo_anos', 'contexto_general', 'autor_institucion')
    prepopulated_fields = {'slug': ('titulo',)}
    raw_id_fields = ('noticia_relacionada', 'iniciativa_relacionada', 'subido_por', 'organizacion')
    readonly_fields = ('tamano_legible', 'formato', 'creado_en', 'actualizado_en')
    inlines = [HitoProyectoBibliotecaInline]

    def descarga_link(self, obj):
        if obj.archivo:
            return format_html(
                '<a href="{}" target="_blank" style="color: #0284c7; font-weight: bold;">Descargar ({})</a>',
                obj.archivo.url,
                obj.tamano_legible or obj.formato or 'PDF'
            )
        return "-"
    descarga_link.short_description = 'Archivo'

