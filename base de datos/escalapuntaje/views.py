from rest_framework import generics
from rest_framework.permissions import AllowAny
from .models import Escalapuntaje
from .serializers import EscalapuntajeSerializer

class EscalapuntajeListAPIView(generics.ListAPIView):
    """GET /api/escalapuntaje/ -> Lista de niveles de la escala (-5 a 5)"""
    queryset = Escalapuntaje.objects.all().order_by('valor')
    serializer_class = EscalapuntajeSerializer
    permission_classes = [AllowAny]

