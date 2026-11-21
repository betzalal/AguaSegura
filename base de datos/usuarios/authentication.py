try:
    import firebase_admin
    from firebase_admin import auth
    HAS_FIREBASE = True
except ImportError:
    HAS_FIREBASE = False

from rest_framework import authentication, exceptions
from .models import Usuario


class FirebaseAuthentication(authentication.BaseAuthentication):
    """
    Autenticador de tokens de Firebase para Django REST Framework.
    Verifica el token JWT enviado en el header: 'Authorization: Bearer <token>'
    y sincroniza/obtiene el Usuario en Python puro (sin stored procedures de SQL).
    """

    def authenticate(self, request):
        if not HAS_FIREBASE:
            return None

        auth_header = request.headers.get('Authorization')
        if not auth_header:
            return None  # No hay header, se trata como petición anónima

        partes = auth_header.split(' ')
        if len(partes) != 2 or partes[0].lower() != 'bearer':
            return None

        token = partes[1]

        try:
            # 1. Firebase Admin SDK valida criptográficamente el token
            decoded_token = auth.verify_id_token(token)
            firebase_uid = decoded_token.get('uid')
            email = decoded_token.get('email', '')
            nombre = decoded_token.get('name') or decoded_token.get('email', 'Usuario')
            foto = decoded_token.get('picture', '')

            # 2. Obtenemos o creamos el Usuario en nuestro modelo limpio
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

        except auth.InvalidIdTokenError:
            raise exceptions.AuthenticationFailed('Token de Firebase inválido.')
        except auth.ExpiredIdTokenError:
            raise exceptions.AuthenticationFailed('El token de sesión ha expirado.')
        except Exception as e:
            raise exceptions.AuthenticationFailed(f'Error de autenticación Firebase: {str(e)}')

    def authenticate_header(self, request):
        return 'Bearer'
