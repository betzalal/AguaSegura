from rest_framework import serializers
from .models import Escalapuntaje

class EscalapuntajeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Escalapuntaje
        fields = ('id', 'valor', 'nombre', 'descripcion')

