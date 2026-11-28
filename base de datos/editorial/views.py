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
    DocumentoBibliotecaCreateSerializer,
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

        tipo_noticia = self.request.query_params.get('tipo_noticia')
        if tipo_noticia:
            queryset = queryset.filter(tipo_noticia=tipo_noticia.lower())

        return queryset

    @action(detail=False, methods=['get'], url_path='alertas')
    def alertas(self, request):
        """Devuelve noticias marcadas como Alerta Hídrica con coordenadas para el Mapa de Inicio."""
        qs = self.get_queryset().filter(tipo_noticia='alerta').order_by('-fecha_publicacion')
        serializer = NoticiaListSerializer(qs, many=True)
        return Response(serializer.data)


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


class DocumentoBibliotecaViewSet(viewsets.ModelViewSet):
    """
    Endpoints de Biblioteca:
    GET  /api/biblioteca/ -> Listado de documentos/libros/proyectos (soporta ?pais=BO, ?tipo=proyecto, ?noticia=slug, ?iniciativa=slug, ?destacado=true, ?q=...)
    POST /api/biblioteca/ -> Registrar nuevo documento/proyecto con archivo PDF (optimización automática)
    GET  /api/biblioteca/{slug}/ -> Detalle completo del proyecto/libro con hitos cronológicos
    """
    queryset = (
        DocumentoBiblioteca.objects.filter(estado='publicado')
        .select_related('pais', 'iniciativa_relacionada', 'noticia_relacionada', 'organizacion', 'subido_por')
        .prefetch_related('hitos')
    )
    permission_classes = [AllowAny]
    lookup_field = 'slug'

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return DocumentoBibliotecaCreateSerializer
        return DocumentoBibliotecaSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        
        pais = self.request.query_params.get('pais')
        if pais:
            queryset = queryset.filter(pais__codigo_iso__iexact=pais)

        tipo = self.request.query_params.get('tipo')
        if tipo:
            queryset = queryset.filter(tipo=tipo)

        noticia = self.request.query_params.get('noticia')
        if noticia:
            if noticia.isdigit():
                queryset = queryset.filter(noticia_relacionada_id=int(noticia))
            else:
                queryset = queryset.filter(noticia_relacionada__slug=noticia)

        iniciativa = self.request.query_params.get('iniciativa')
        if iniciativa:
            if iniciativa.isdigit():
                queryset = queryset.filter(iniciativa_relacionada_id=int(iniciativa))
            else:
                queryset = queryset.filter(iniciativa_relacionada__slug=iniciativa)

        destacado = self.request.query_params.get('destacado')
        if destacado is not None:
            queryset = queryset.filter(destacado=(destacado.lower() in ['true', '1']))

        q = self.request.query_params.get('q')
        if q:
            queryset = (
                queryset.filter(titulo__icontains=q) |
                queryset.filter(descripcion__icontains=q) |
                queryset.filter(codigo__icontains=q) |
                queryset.filter(periodo_anos__icontains=q) |
                queryset.filter(contexto_general__icontains=q)
            )

        return queryset

