from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .models import Pais
from .serializers import PaisSerializer

class PaisListAPIView(generics.ListCreateAPIView):
    """
    GET  /api/paises/ -> Lista de países con banderas y coordenadas de centrado
    POST /api/paises/ -> Registra o actualiza automáticamente un país detectado por IP o Lat/Lng
    """
    queryset = Pais.objects.all()
    serializer_class = PaisSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        iso = str(request.data.get('codigo_iso', '')).strip().upper()[:2]
        nombre = str(request.data.get('nombre', iso)).strip()
        if not iso:
            return Response({'error': 'codigo_iso es requerido'}, status=status.HTTP_400_BAD_REQUEST)
        pais, _ = Pais.objects.update_or_create(
            codigo_iso=iso,
            defaults={
                'nombre': nombre,
                'latitud': float(request.data.get('latitud', 0.0) or 0.0),
                'longitud': float(request.data.get('longitud', 0.0) or 0.0),
                'zoom': int(request.data.get('zoom', 5) or 5),
            }
        )
        return Response(PaisSerializer(pais).data, status=status.HTTP_200_OK)
