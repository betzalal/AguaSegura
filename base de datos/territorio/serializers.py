from rest_framework import serializers
from .models import Pais

class PaisSerializer(serializers.ModelSerializer):
    bandera_url = serializers.CharField(read_only=True)

    class Meta:
        model = Pais
        fields = ('codigo_iso', 'nombre', 'latitud', 'longitud', 'zoom', 'bandera_url')

