try:
    import firebase_admin
    from firebase_admin import auth
    HAS_FIREBASE = True
except ImportError:
    HAS_FIREBASE = False

from django.utils import timezone
from rest_framework import authentication, exceptions
from .models import Usuario, ApiKey, hash_api_key


class FirebaseAuthentication(authentication.BaseAuthentication):
    """
    Autenticador de tokens de Firebase para Django REST Framework.
    Verifica criptográficamente el token JWT enviado en 'Authorization: Bearer <token>'
    y sincroniza el Usuario sin otorgar permisos por email.
    """

    def authenticate(self, request):
        auth_header = request.headers.get('Authorization')
        if not auth_header:
            return None

        partes = auth_header.split(' ')
        if len(partes) != 2 or partes[0].lower() != 'bearer':
            return None

        if not HAS_FIREBASE:
            raise exceptions.AuthenticationFailed('Autenticación Firebase no disponible.')

        token = partes[1]

        try:
            decoded_token = auth.verify_id_token(token)
        except Exception:
            raise exceptions.AuthenticationFailed('Token inválido')

        firebase_uid = decoded_token.get('uid') or decoded_token.get('user_id') or decoded_token.get('sub')
        if not firebase_uid:
            raise exceptions.AuthenticationFailed('Token inválido')

        email = decoded_token.get('email', '')
        nombre = decoded_token.get('name') or email or 'Usuario'
        foto = decoded_token.get('picture', '')

        usuario, creado = Usuario.objects.get_or_create(
            firebase_uid=firebase_uid,
            defaults={
                'email': email,
                'nombre_completo': nombre,
                'foto_perfil_url': foto,
                'rol': 'visitante',
                'activo': True,
            }
        )

        if not creado:
            cambios = False
            if email and usuario.email != email:
                usuario.email = email
                cambios = True
            if foto and usuario.foto_perfil_url != foto:
                usuario.foto_perfil_url = foto
                cambios = True
            if nombre and usuario.nombre_completo != nombre:
                usuario.nombre_completo = nombre
                cambios = True
            if cambios:
                usuario.save()

        if not usuario.activo:
            raise exceptions.AuthenticationFailed('Esta cuenta ha sido desactivada.')

        return (usuario, decoded_token)

    def authenticate_header(self, request):
        return 'Bearer realm="api"'


class ApiKeyAuthentication(authentication.BaseAuthentication):
    """
    Autenticador por X-API-Key para cuentas de servicio (ej. Hermes).
    """

    def authenticate(self, request):
        raw_key = request.headers.get('X-API-Key')
        if not raw_key:
            return None

        hashed = hash_api_key(raw_key.strip())
        api_key = ApiKey.objects.filter(hash_clave=hashed, activo=True).first()
        if not api_key:
            raise exceptions.AuthenticationFailed('API Key inválida o inactiva.')

        api_key.ultimo_uso = timezone.now()
        api_key.save(update_fields=['ultimo_uso'])
        return (api_key, None)

    def authenticate_header(self, request):
        return 'ApiKey realm="api"'
