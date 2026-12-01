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


from rest_framework import status


class UsuarioAdminListView(APIView):
    """
    GET /api/usuarios/ -> Lista todos los usuarios registrados en Django (solo admin).
    PATCH /api/usuarios/<id>/ -> Cambia rol o estado activo (solo admin).
    """
    permission_classes = [IsAuthenticated]

    def _es_admin(self, user):
        if getattr(user, 'is_superuser', False):
            return True
        return str(getattr(user, 'rol', '') or '').lower() == 'admin'

    def get(self, request):
        if not self._es_admin(request.user):
            return Response({'detail': 'Solo administradores.'}, status=status.HTTP_403_FORBIDDEN)
        usuarios = Usuario.objects.all().order_by('-fecha_creacion')
        return Response(UsuarioPerfilSerializer(usuarios, many=True).data)

    def patch(self, request, pk=None):
        if not self._es_admin(request.user):
            return Response({'detail': 'Solo administradores.'}, status=status.HTTP_403_FORBIDDEN)
        usuario = Usuario.objects.filter(pk=pk).first()
        if not usuario:
            return Response({'detail': 'Usuario no encontrado.'}, status=status.HTTP_404_NOT_FOUND)
        if 'rol' in request.data:
            usuario.rol = request.data['rol']
        if 'activo' in request.data:
            usuario.activo = bool(request.data['activo'])
        usuario.save()
        return Response(UsuarioPerfilSerializer(usuario).data)
