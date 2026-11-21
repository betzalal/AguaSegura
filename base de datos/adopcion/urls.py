from django.urls import path
from .views import AdopcionActualListAPIView, AdopcionHistorialListAPIView

urlpatterns = [
    path('adopcion/actual/', AdopcionActualListAPIView.as_view(), name='adopcion-actual'),
    path('adopcion/historial/', AdopcionHistorialListAPIView.as_view(), name='adopcion-historial'),
]

