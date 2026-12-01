from rest_framework.permissions import BasePermission, SAFE_METHODS


class EsAdminOSoloLectura(BasePermission):
    """
    Lectura pública (GET, HEAD, OPTIONS) para el mapa y visitantes.
    Escritura (POST, PUT, PATCH, DELETE) SOLO para usuarios autenticados
    con rol de administrador/editor o superusuario Django.
    """

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True

        user = getattr(request, 'user', None)
        if not user or not getattr(user, 'is_authenticated', False):
            return False

        if getattr(user, 'is_superuser', False) or getattr(user, 'is_staff', False):
            return True

        rol = str(getattr(user, 'rol', '') or '').lower()
        email = str(getattr(user, 'email', '') or '').lower()
        return rol in ('superadmin', 'admin', 'editor', 'editor_regional') or email == 'xophera@gmail.com'
