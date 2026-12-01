from rest_framework.permissions import BasePermission, SAFE_METHODS


class EsAdminOSoloLectura(BasePermission):
    """
    Lectura pública (GET, HEAD, OPTIONS) para el mapa y visitantes.
    Escritura (POST, PUT, PATCH, DELETE) según rol:
    - admin / editor / is_superuser: acceso total.
    - colaborador_pais: solo para su país asignado o pais_origen_iso.
    - visitante / anónimo: denegado.
    """

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True

        user = getattr(request, 'user', None)
        if not user or not getattr(user, 'is_authenticated', False):
            return False

        if getattr(user, 'is_superuser', False):
            return True

        rol = str(getattr(user, 'rol', '') or '').lower()
        if rol in ('admin', 'editor'):
            return True

        if rol == 'colaborador_pais':
            pais_req = str(
                request.data.get('pais')
                or request.data.get('pais_codigo')
                or ''
            ).strip().upper()[:2]
            if not pais_req:
                return True  # Se valida en has_object_permission si es edición

            pais_origen = str(getattr(user, 'pais_origen_iso', '') or '').strip().upper()
            paises_asignados = []
            if hasattr(user, 'paises_asignados'):
                paises_asignados = [
                    p.codigo_iso.upper() for p in user.paises_asignados.all()
                ]
            return pais_req == pais_origen or pais_req in paises_asignados

        return False

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True

        user = getattr(request, 'user', None)
        if not user or not getattr(user, 'is_authenticated', False):
            return False

        if getattr(user, 'is_superuser', False):
            return True

        rol = str(getattr(user, 'rol', '') or '').lower()
        if rol in ('admin', 'editor'):
            return True

        if rol == 'colaborador_pais':
            obj_pais = getattr(obj, 'pais', None)
            pais_iso = str(getattr(obj_pais, 'codigo_iso', '') or '').strip().upper()
            pais_origen = str(getattr(user, 'pais_origen_iso', '') or '').strip().upper()
            paises_asignados = []
            if hasattr(user, 'paises_asignados'):
                paises_asignados = [
                    p.codigo_iso.upper() for p in user.paises_asignados.all()
                ]
            return bool(pais_iso) and (pais_iso == pais_origen or pais_iso in paises_asignados)

        return False
