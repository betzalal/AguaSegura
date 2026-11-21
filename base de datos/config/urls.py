from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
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
