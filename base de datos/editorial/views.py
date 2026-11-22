from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from .models import (
    Noticia,
    DocumentoBiblioteca,
    AudioNoticia,
    VideoNoticia,
    ComentarioNoticia,
)
from .serializers import (
    NoticiaListSerializer,
    NoticiaDetalleSerializer,
    DocumentoBibliotecaSerializer,
    AudioNoticiaSerializer,
    VideoNoticiaSerializer,
    ComentarioListSerializer,
    ComentarioCreateSerializer,
)


class NoticiaViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Endpoints de Noticias:
    GET /api/noticias/ -> Listado de noticias públicas (soporta ?pais=BO &destacada=true)
    GET /api/noticias/{slug}/ -> Noticia completa con audios, videos, galería y conteo de comentarios
    """
    queryset = (
        Noticia.objects.filter(estado='publicado')
        .select_related('pais', 'autor', 'iniciativa_relacionada')
        .prefetch_related('imagenes', 'audios', 'videos', 'comentarios')
    )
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


class VideoNoticiaViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Endpoints de Videos de Noticias:
    GET /api/videos/ -> Lista de videos disponibles (soporta ?noticia=slug)
    """
    queryset = VideoNoticia.objects.filter(activo=True).select_related('noticia')
    serializer_class = VideoNoticiaSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = super().get_queryset()
        noticia_slug = self.request.query_params.get('noticia')
        if noticia_slug:
            queryset = queryset.filter(noticia__slug=noticia_slug)
        return queryset


class AudioNoticiaViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Endpoints de Audios de Noticias:
    GET /api/audios/ -> Lista de narraciones de audio disponibles (soporta ?noticia=slug)
    """
    queryset = AudioNoticia.objects.filter(activo=True).select_related('noticia')
    serializer_class = AudioNoticiaSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = super().get_queryset()
        noticia_slug = self.request.query_params.get('noticia')
        if noticia_slug:
            queryset = queryset.filter(noticia__slug=noticia_slug)
        return queryset


class ComentarioViewSet(viewsets.ModelViewSet):
    """
    Endpoints de Comentarios de Noticias:
    GET  /api/comentarios/?noticia=slug -> Lista comentarios principales con respuestas anidadas
    POST /api/comentarios/               -> Publicar nuevo comentario o respuesta (soporta imagen + emojis)
    POST /api/comentarios/{id}/like/     -> Dar 'Me gusta' a un comentario (+1)
    """
    queryset = (
        ComentarioNoticia.objects.filter(estado='visible')
        .select_related('usuario', 'noticia')
        .prefetch_related('respuestas')
    )
    permission_classes = [AllowAny]

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return ComentarioCreateSerializer
        return ComentarioListSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        
        # En listados públicos solo mostramos comentarios raíz (sin padre)
        if self.action == 'list':
            queryset = queryset.filter(padre__isnull=True)

        noticia_slug = self.request.query_params.get('noticia')
        if noticia_slug:
            queryset = queryset.filter(noticia__slug=noticia_slug)

        noticia_id = self.request.query_params.get('noticia_id')
        if noticia_id:
            queryset = queryset.filter(noticia_id=noticia_id)

        return queryset

    @action(detail=True, methods=['post'], permission_classes=[AllowAny])
    def like(self, request, pk=None):
        """Incrementa el contador de likes de un comentario"""
        try:
            comentario = self.get_object()
            comentario.likes += 1
            comentario.save(update_fields=['likes'])
            return Response({'id': comentario.id, 'likes': comentario.likes}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class DocumentoBibliotecaViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Endpoints de Biblioteca:
    GET /api/biblioteca/ -> Listado de documentos públicos (soporta ?pais=BO, ?tipo=ley_decreto, ?destacado=true, ?q=...)
    GET /api/biblioteca/{slug}/ -> Detalle del documento por su slug
    """
    queryset = DocumentoBiblioteca.objects.filter(estado='publicado').select_related(
        'pais', 'iniciativa_relacionada', 'organizacion'
    )
    serializer_class = DocumentoBibliotecaSerializer
    permission_classes = [AllowAny]
    lookup_field = 'slug'

    def get_queryset(self):
        queryset = super().get_queryset()
        pais = self.request.query_params.get('pais')
        if pais:
            queryset = queryset.filter(pais__codigo_iso__iexact=pais)

        tipo = self.request.query_params.get('tipo')
        if tipo:
            queryset = queryset.filter(tipo=tipo)

        destacado = self.request.query_params.get('destacado')
        if destacado is not None:
            queryset = queryset.filter(destacado=(destacado.lower() in ['true', '1']))

        q = self.request.query_params.get('q')
        if q:
            queryset = queryset.filter(titulo__icontains=q) | queryset.filter(descripcion__icontains=q)

        return queryset
