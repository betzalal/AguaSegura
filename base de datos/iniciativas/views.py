from rest_framework import generics, viewsets
from rest_framework.permissions import AllowAny
from .models import Iniciativa, UbicacionIniciativa
from .serializers import PuntoMapaSerializer, IniciativaDetalleSerializer


class PuntosMapaAPIView(generics.ListAPIView):
    """
    Endpoint principal para el mapa interactivo (Leaflet).
    GET /api/mapa/puntos/
    Parámetros opcionales de filtro:
      ?pais=BO
      ?capa=PROYECTO o ?capa=POLITICA
      ?escoger=cosecha_lluvia
    """
    serializer_class = PuntoMapaSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        # Filtramos por las iniciativas que están en estado 'publicado'
        queryset = UbicacionIniciativa.objects.filter(
            iniciativa__estado_publicacion='publicado'
        ).select_related('iniciativa', 'iniciativa__pais', 'iniciativa__idea')

        # Filtros opcionales desde los botones de la web
        pais = self.request.query_params.get('pais')
        if pais:
            queryset = queryset.filter(iniciativa__pais__codigo_iso__iexact=pais)

        capa = self.request.query_params.get('capa')
        if capa:
            queryset = queryset.filter(iniciativa__capa__iexact=capa)

        escoger = self.request.query_params.get('escoger')
        if escoger:
            queryset = queryset.filter(iniciativa__escoger=escoger)

        return queryset


class IniciativaViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Endpoint para ver la ficha completa de una iniciativa:
    GET /api/iniciativas/ (lista de tarjetas)
    GET /api/iniciativas/{slug}/ (historia completa con fotos y fuentes)
    """
    queryset = Iniciativa.objects.filter(estado_publicacion='publicado').select_related('pais', 'idea').prefetch_related('imagenes', 'ubicaciones')
    serializer_class = IniciativaDetalleSerializer
    permission_classes = [AllowAny]
    lookup_field = 'slug'
