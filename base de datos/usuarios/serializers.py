from rest_framework import serializers
from .models import Usuario

class UsuarioPerfilSerializer(serializers.ModelSerializer):
    rol_nombre = serializers.CharField(source='get_rol_display', read_only=True)
    paises_autorizados = serializers.SerializerMethodField()

    class Meta:
        model = Usuario
        fields = (
            'id', 'firebase_uid', 'email', 'nombre_completo',
            'foto_perfil_url', 'rol', 'rol_nombre',
            'paises_autorizados', 'pais_origen_iso', 'fecha_creacion'
        )

    def get_paises_autorizados(self, obj):
        return [p.codigo_iso for p in obj.paises_asignados.all()]

