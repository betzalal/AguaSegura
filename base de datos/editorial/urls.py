from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    NoticiaViewSet,
    DocumentoBibliotecaViewSet,
    AudioNoticiaViewSet,
    VideoNoticiaViewSet,
    ComentarioViewSet,
)

router = DefaultRouter()
router.register(r'noticias', NoticiaViewSet, basename='noticia')
router.register(r'biblioteca', DocumentoBibliotecaViewSet, basename='biblioteca')
router.register(r'audios', AudioNoticiaViewSet, basename='audio')
router.register(r'videos', VideoNoticiaViewSet, basename='video')
router.register(r'comentarios', ComentarioViewSet, basename='comentario')

urlpatterns = [
    path('', include(router.urls)),
]
