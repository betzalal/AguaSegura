from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PuntosMapaAPIView, IniciativaViewSet

router = DefaultRouter()
router.register(r'iniciativas', IniciativaViewSet, basename='iniciativa')

urlpatterns = [
    path('mapa/puntos/', PuntosMapaAPIView.as_view(), name='mapa-puntos'),
    path('', include(router.urls)),
]

