from django.urls import path
from .views import EscalapuntajeListAPIView

urlpatterns = [
    path('escalapuntaje/', EscalapuntajeListAPIView.as_view(), name='escalapuntaje-lista'),
]

