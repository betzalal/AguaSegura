from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import NoticiaViewSet, DocumentoBibliotecaViewSet

router = DefaultRouter()
router.register(r'noticias', NoticiaViewSet, basename='noticia')
router.register(r'biblioteca', DocumentoBibliotecaViewSet, basename='biblioteca')

urlpatterns = [
    path('', include(router.urls)),
]
