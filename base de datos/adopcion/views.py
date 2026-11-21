from rest_framework import generics
from rest_framework.permissions import AllowAny
from .models import AdopcionActual, AdopcionHistorial
from .serializers import AdopcionActualSerializer, AdopcionHistorialSerializer

class AdopcionActualListAPIView(generics.ListAPIView):
    """GET /api/adopcion/actual/ -> Niveles de adopción de cada país (?pais=BO &idea=slug)"""
    queryset = AdopcionActual.objects.select_related('pais', 'idea')
    serializer_class = AdopcionActualSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = super().get_queryset()
        pais = self.request.query_params.get('pais')
        if pais:
            queryset = queryset.filter(pais__codigo_iso__iexact=pais)
        idea = self.request.query_params.get('idea')
        if idea:
            queryset = queryset.filter(idea__slug=idea)
        return queryset

class AdopcionHistorialListAPIView(generics.ListAPIView):
    """GET /api/adopcion/historial/ -> Serie temporal bursátil para gráficos"""
    queryset = AdopcionHistorial.objects.select_related('pais', 'idea', 'iniciativa_evidencia')
    serializer_class = AdopcionHistorialSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = super().get_queryset()
        pais = self.request.query_params.get('pais')
        if pais:
            queryset = queryset.filter(pais__codigo_iso__iexact=pais)
        idea = self.request.query_params.get('idea')
        if idea:
            queryset = queryset.filter(idea__slug=idea)
        return queryset
