from django.urls import path
from .views import PerfilUsuarioAPIView

urlpatterns = [
    path('usuarios/perfil/', PerfilUsuarioAPIView.as_view(), name='usuario-perfil'),
]

