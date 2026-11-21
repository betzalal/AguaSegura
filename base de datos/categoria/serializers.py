from rest_framework import serializers
from .models import Categoria

class CategoriaSerializer(serializers.ModelSerializer):
    icono_nombre = serializers.CharField(source='get_icono_display', read_only=True)

    class Meta:
        model = Categoria
        fields = (
            'id', 'slug', 'nombre', 'capa', 'descripcion',
            'color', 'icono', 'icono_nombre', 'prefijo_codigo',
            'orden', 'activa'
        )

