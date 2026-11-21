from rest_framework import viewsets
from rest_framework.permissions import AllowAny
from .models import Noticia
from .serializers import NoticiaListSerializer, NoticiaDetalleSerializer


class NoticiaViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Endpoints de Noticias:
    GET /api/noticias/ -> Listado de noticias públicas (soporta ?pais=BO &destacada=true)
    GET /api/noticias/{slug}/ -> Noticia completa por su slug
    """
    queryset = Noticia.objects.filter(estado='publicado').select_related('pais', 'autor', 'iniciativa_relacionada')
    permission_classes = [AllowAny]
    lookup_field = 'slug'

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return NoticiaDetalleSerializer
        return NoticiaListSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        pais = self.request.query_params.get('pais')
        if pais:
            queryset = queryset.filter(pais__codigo_iso__iexact=pais)

        destacada = self.request.query_params.get('destacada')
        if destacada is not None:
            queryset = queryset.filter(destacada=(destacada.lower() in ['true', '1']))

        return queryset

