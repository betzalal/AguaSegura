from rest_framework import generics
from rest_framework.permissions import AllowAny
from .models import Organizaciones
from .serializers import OrganizacionSerializer

class OrganizacionListAPIView(generics.ListAPIView):
    """GET /api/organizaciones/ -> Lista de organizaciones oficiales (soporta ?pais=BO &tipo=universidad)"""
    queryset = Organizaciones.objects.filter(estado='aprobada')
    serializer_class = OrganizacionSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = super().get_queryset()
        pais = self.request.query_params.get('pais')
        if pais:
            queryset = queryset.filter(pais_iso__iexact=pais)
        tipo = self.request.query_params.get('tipo')
        if tipo:
            queryset = queryset.filter(tipo=tipo)
        return queryset

