from rest_framework import serializers
from .models import Iniciativa, ImagenIniciativa, UbicacionIniciativa, Idea
from territorio.models import Pais


class ImagenIniciativaSerializer(serializers.ModelSerializer):
    class Meta:
        model = ImagenIniciativa
        fields = ('id', 'imagen_url', 'titulo_foto', 'es_portada')


class UbicacionIniciativaSerializer(serializers.ModelSerializer):
    class Meta:
        model = UbicacionIniciativa
        fields = ('id', 'nombre_lugar', 'latitud', 'longitud')


class PuntoMapaSerializer(serializers.ModelSerializer):
    """
    Serializador liviano y directo para Leaflet.
    Entrega cada pin del mapa con su color de capa (Cian/Ámbar), bandera, foto y popup.
    """
    iniciativa_id = serializers.IntegerField(source='iniciativa.id', read_only=True)
    titulo = serializers.CharField(source='iniciativa.titulo', read_only=True)
    slug = serializers.CharField(source='iniciativa.slug', read_only=True)
    capa = serializers.CharField(source='iniciativa.capa', read_only=True)
    color_capa = serializers.SerializerMethodField()
    tipo_especifico = serializers.CharField(source='iniciativa.get_escoger_display', read_only=True)
    resumen = serializers.CharField(source='iniciativa.resumen_tarjeta', read_only=True)
    pais_codigo = serializers.CharField(source='iniciativa.pais.codigo_iso', read_only=True)
    pais_nombre = serializers.CharField(source='iniciativa.pais.nombre', read_only=True)
    bandera_url = serializers.CharField(source='iniciativa.pais.bandera_url', read_only=True)
    foto_portada = serializers.SerializerMethodField()
    estado_ejecucion = serializers.CharField(source='iniciativa.estado_ejecucion', read_only=True)

    class Meta:
        model = UbicacionIniciativa
        fields = (
            'id',
            'nombre_lugar',
            'latitud',
            'longitud',
            'iniciativa_id',
            'titulo',
            'slug',
            'capa',
            'color_capa',
            'tipo_especifico',
            'resumen',
            'pais_codigo',
            'pais_nombre',
            'bandera_url',
            'foto_portada',
            'estado_ejecucion',
        )

    def get_color_capa(self, obj):
        # Cian para Proyectos, Ámbar para Políticas
        return '#3FB8D4' if obj.iniciativa.capa == 'PROYECTO' else '#F2A93B'

    def get_foto_portada(self, obj):
        portada = obj.iniciativa.imagenes.filter(es_portada=True).first()
        if not portada:
            portada = obj.iniciativa.imagenes.first()
        return portada.imagen_url if portada else None


class IniciativaDetalleSerializer(serializers.ModelSerializer):
    """
    Entrega la ficha completa de una iniciativa al hacer clic en 'Leer historia completa'.
    """
    pais_nombre = serializers.CharField(source='pais.nombre', read_only=True)
    pais_bandera = serializers.CharField(source='pais.bandera_url', read_only=True)
    idea_nombre = serializers.CharField(source='idea.nombre', read_only=True)
    tipo_nombre = serializers.CharField(source='get_escoger_display', read_only=True)
    imagenes = ImagenIniciativaSerializer(many=True, read_only=True)
    ubicaciones = UbicacionIniciativaSerializer(many=True, read_only=True)

    class Meta:
        model = Iniciativa
        fields = (
            'id',
            'titulo',
            'slug',
            'codigo',
            'capa',
            'tipo_nombre',
            'resumen_tarjeta',
            'datos_completos',
            'lugar',
            'entidad_responsable',
            'enlaces_fuentes',
            'estado_ejecucion',
            'pais',
            'pais_nombre',
            'pais_bandera',
            'idea',
            'idea_nombre',
            'imagenes',
            'ubicaciones',
            'fecha_creacion',
        )

