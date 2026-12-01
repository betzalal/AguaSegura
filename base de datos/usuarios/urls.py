from django.urls import path
from .views import PerfilUsuarioAPIView, UsuarioAdminListView

urlpatterns = [
    path('usuarios/perfil/', PerfilUsuarioAPIView.as_view(), name='usuario-perfil'),
    path('usuarios/', UsuarioAdminListView.as_view(), name='usuarios-lista'),
    path('usuarios/<int:pk>/', UsuarioAdminListView.as_view(), name='usuarios-detalle'),
]

