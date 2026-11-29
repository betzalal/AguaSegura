from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

@api_view(['GET'])
@permission_classes([AllowAny])
def api_root(request, format=None):
    base = request.build_absolute_uri('/api/').rstrip('/') + '/'
    return Response({
        'servicio': 'Agua Segura - API REST Oficial',
        'version': '1.0.0',
        'estado': 'en_linea',
        'endpoints': {
            'panel_admin': request.build_absolute_uri('/admin/'),
            'iniciativas': f"{base}iniciativas/",
            'puntos_mapa': f"{base}mapa/puntos/",
            'noticias': f"{base}noticias/",
            'alertas_hidricas': f"{base}noticias/alertas/",
            'biblioteca': f"{base}biblioteca/",
            'paises': f"{base}paises/",
            'organizaciones': f"{base}organizaciones/",
            'adopcion': f"{base}adopcion/",
            'categorias': f"{base}categorias/",
            'audios': f"{base}audios/",
            'videos': f"{base}videos/",
            'comentarios': f"{base}comentarios/",
        }
    })

urlpatterns = [
    path('', api_root, name='api-root-landing'),
    path('api/', api_root, name='api-root'),
    path('admin/', admin.site.urls),
    path('api/', include('iniciativas.urls')),
    path('api/', include('editorial.urls')),
    path('api/', include('territorio.urls')),
    path('api/', include('organizaciones.urls')),
    path('api/', include('usuarios.urls')),
    path('api/', include('adopcion.urls')),
    path('api/', include('categoria.urls')),
    path('api/', include('escalapuntaje.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
