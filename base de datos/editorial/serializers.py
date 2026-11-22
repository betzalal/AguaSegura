from rest_framework import serializers
from .models import Noticia, ImagenNoticia, DocumentoBiblioteca


class ImagenNoticiaSerializer(serializers.ModelSerializer):
    archivo_url = serializers.SerializerMethodField()

    class Meta:
        model = ImagenNoticia
        fields = ('id', 'archivo_url', 'pie_foto', 'es_portada')

    def get_archivo_url(self, obj):
        return obj.archivo.url if obj.archivo else None


class NoticiaListSerializer(serializers.ModelSerializer):
    """Serializador liviano para tarjetas del blog o feed de noticias"""
    pais_nombre = serializers.CharField(source='pais.nombre', read_only=True)
    pais_codigo = serializers.CharField(source='pais.codigo_iso', read_only=True)
    bandera_url = serializers.CharField(source='pais.bandera_url', read_only=True)
    autor_nombre = serializers.CharField(source='autor.nombre_completo', read_only=True)
    foto_portada_url = serializers.SerializerMethodField()

    class Meta:
        model = Noticia
        fields = (
            'id',
            'codigo',
            'titulo',
            'slug',
            'bajada_resumen',
            'contenido',
            'foto_portada_url',
            'pais_codigo',
            'pais_nombre',
            'bandera_url',
            'autor_nombre',
            'destacada',
            'fecha_publicacion',
        )

    def get_foto_portada_url(self, obj):
        if obj.foto_portada:
            return obj.foto_portada.url
        portada = obj.imagenes.filter(es_portada=True).first() or obj.imagenes.first()
        return portada.archivo.url if portada and portada.archivo else None


class NoticiaDetalleSerializer(serializers.ModelSerializer):
    """Serializador para leer el artículo completo con galería de múltiples fotos"""
    pais_nombre = serializers.CharField(source='pais.nombre', read_only=True)
    pais_codigo = serializers.CharField(source='pais.codigo_iso', read_only=True)
    bandera_url = serializers.CharField(source='pais.bandera_url', read_only=True)
    autor_nombre = serializers.CharField(source='autor.nombre_completo', read_only=True)
    autor_foto = serializers.CharField(source='autor.foto_perfil_url', read_only=True)
    foto_portada_url = serializers.SerializerMethodField()
    iniciativa_slug = serializers.CharField(source='iniciativa_relacionada.slug', read_only=True)
    iniciativa_titulo = serializers.CharField(source='iniciativa_relacionada.titulo', read_only=True)
    imagenes = ImagenNoticiaSerializer(many=True, read_only=True)

    class Meta:
        model = Noticia
        fields = (
            'id',
            'codigo',
            'titulo',
            'slug',
            'bajada_resumen',
            'contenido',
            'foto_portada_url',
            'pie_foto',
            'pais_codigo',
            'pais_nombre',
            'bandera_url',
            'autor_nombre',
            'autor_foto',
            'nombre_fuente',
            'url_fuente',
            'iniciativa_slug',
            'iniciativa_titulo',
            'destacada',
            'imagenes',
            'fecha_publicacion',
            'fecha_actualizacion',
        )

    def get_foto_portada_url(self, obj):
        if obj.foto_portada:
            return obj.foto_portada.url
        portada = obj.imagenes.filter(es_portada=True).first() or obj.imagenes.first()
        return portada.archivo.url if portada and portada.archivo else None


class DocumentoBibliotecaSerializer(serializers.ModelSerializer):
    """Serializador para la biblioteca pública de documentos (PDFs, leyes, informes)"""
    pais_nombre = serializers.CharField(source='pais.nombre', read_only=True)
    pais_codigo = serializers.CharField(source='pais.codigo_iso', read_only=True)
    bandera_url = serializers.CharField(source='pais.bandera_url', read_only=True)
    organizacion_nombre = serializers.CharField(source='organizacion.nombre', read_only=True)
    organizacion_logo = serializers.SerializerMethodField()
    iniciativa_slug = serializers.CharField(source='iniciativa_relacionada.slug', read_only=True)
    iniciativa_titulo = serializers.CharField(source='iniciativa_relacionada.titulo', read_only=True)
    archivo_url = serializers.SerializerMethodField()
    tipo_display = serializers.CharField(source='get_tipo_display', read_only=True)

    class Meta:
        model = DocumentoBiblioteca
        fields = (
            'id',
            'codigo',
            'titulo',
            'slug',
            'descripcion',
            'tipo',
            'tipo_display',
            'archivo_url',
            'formato',
            'tamano_legible',
            'pais_codigo',
            'pais_nombre',
            'bandera_url',
            'organizacion_nombre',
            'organizacion_logo',
            'iniciativa_slug',
            'iniciativa_titulo',
            'autor_institucion',
            'fecha_publicacion_original',
            'destacado',
            'creado_en',
        )

    def get_archivo_url(self, obj):
        return obj.archivo.url if obj.archivo else None

    def get_organizacion_logo(self, obj):
        if obj.organizacion and obj.organizacion.logo:
            return obj.organizacion.logo.url
        return None
