from rest_framework import generics
from rest_framework.permissions import AllowAny
from .models import Pais
from .serializers import PaisSerializer

class PaisListAPIView(generics.ListAPIView):
    """GET /api/paises/ -> Lista de países con banderas y coordenadas de centrado"""
    queryset = Pais.objects.all()
    serializer_class = PaisSerializer
    permission_classes = [AllowAny]
