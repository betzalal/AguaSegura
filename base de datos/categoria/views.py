from rest_framework import generics
from rest_framework.permissions import AllowAny
from .models import Categoria
from .serializers import CategoriaSerializer

class CategoriaListAPIView(generics.ListAPIView):
    """GET /api/categorias/ -> Lista de categorías ordenadas (soporta ?capa=PROYECTO)"""
    queryset = Categoria.objects.filter(activa=True).order_by('orden')
    serializer_class = CategoriaSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = super().get_queryset()
        capa = self.request.query_params.get('capa')
        if capa:
            queryset = queryset.filter(capa__iexact=capa)
        return queryset

