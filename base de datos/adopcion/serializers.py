from rest_framework import serializers
from .models import AdopcionActual, AdopcionHistorial

class AdopcionActualSerializer(serializers.ModelSerializer):
    pais_nombre = serializers.CharField(source='pais.nombre', read_only=True)
    pais_codigo = serializers.CharField(source='pais.codigo_iso', read_only=True)
    bandera_url = serializers.CharField(source='pais.bandera_url', read_only=True)
    idea_nombre = serializers.CharField(source='idea.nombre', read_only=True)
    idea_slug = serializers.CharField(source='idea.slug', read_only=True)
    segmento = serializers.CharField(source='segmento_espectro', read_only=True)

    class Meta:
        model = AdopcionActual
        fields = (
            'id', 'pais_codigo', 'pais_nombre', 'bandera_url',
            'idea_slug', 'idea_nombre', 'nivel', 'segmento',
            'fecha_actualizacion'
        )

class AdopcionHistorialSerializer(serializers.ModelSerializer):
    pais_codigo = serializers.CharField(source='pais.codigo_iso', read_only=True)
    idea_slug = serializers.CharField(source='idea.slug', read_only=True)
    iniciativa_titulo = serializers.CharField(source='iniciativa_evidencia.titulo', read_only=True)
    iniciativa_slug = serializers.CharField(source='iniciativa_evidencia.slug', read_only=True)

    class Meta:
        model = AdopcionHistorial
        fields = (
            'id', 'pais_codigo', 'idea_slug', 'fecha_exacta',
            'nivel_anterior', 'nivel_nuevo', 'nota_movimiento',
            'iniciativa_titulo', 'iniciativa_slug'
        )

