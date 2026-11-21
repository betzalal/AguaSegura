from rest_framework import serializers
from .models import Organizaciones

class OrganizacionSerializer(serializers.ModelSerializer):
    tipo_nombre = serializers.CharField(source='get_tipo_display', read_only=True)
    logo_url = serializers.SerializerMethodField()
    bandera_url = serializers.CharField(read_only=True)

    class Meta:
        model = Organizaciones
        fields = (
            'id', 'nombre', 'tipo', 'tipo_nombre',
            'pais_iso', 'bandera_url', 'logo_url',
            'descripcion', 'web', 'contacto_correo'
        )

    def get_logo_url(self, obj):
        return obj.logo.url if obj.logo else None

