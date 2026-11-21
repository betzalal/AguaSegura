from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Usuario
from .serializers import UsuarioPerfilSerializer

class PerfilUsuarioAPIView(APIView):
    """
    GET /api/usuarios/perfil/
    Devuelve los datos y permisos del usuario autenticado vía token de Firebase.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if isinstance(request.user, Usuario):
            serializer = UsuarioPerfilSerializer(request.user)
            return Response(serializer.data)
        # Si está navegando logueado como superusuario en Django Admin:
        return Response({
            'id': request.user.id,
            'nombre_completo': request.user.get_full_name() or request.user.username,
            'email': request.user.email,
            'rol': 'admin',
            'rol_nombre': 'Administrador General (Django Admin)',
            'paises_autorizados': ['TODOS'],
        })
