from django.urls import path
from .views import PaisListAPIView

urlpatterns = [
    path('paises/', PaisListAPIView.as_view(), name='pais-lista'),
]

