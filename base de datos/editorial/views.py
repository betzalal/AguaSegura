import base64
import json
import uuid
from django.core.files.base import ContentFile
from django.utils.text import slugify
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from usuarios.permissions import EsAdminOSoloLectura
from iniciativas.models import Iniciativa
from iniciativas.views import asegurar_pais, asegurar_idea
from usuarios.models import Usuario
from .models import (
    Noticia,
    ImagenNoticia,
    DocumentoBiblioteca,
    HitoProyectoBiblioteca,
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
from .tts_service import generar_audio_noticia


def _decodificar_data_url(data_url: str, prefijo: str = 'img'):
    """Convierte un DataURL base64 (data:image/jpeg;base64,...) en ContentFile de Django."""
    if not data_url or not isinstance(data_url, str) or not data_url.startswith('data:'):
        return None
    try:
        header, b64data = data_url.split(';base64,', 1)
        ext = header.split('/')[-1].split('+')[0] or 'jpg'
        raw = base64.b64decode(b64data)
        return ContentFile(raw, name=f"{prefijo}-{uuid.uuid4().hex[:8]}.{ext}")
    except Exception:
        return None


class NoticiaViewSet(viewsets.ModelViewSet):
    """
    Endpoints de Noticias:
    GET  /api/noticias/ -> Listado de noticias públicas
    POST /api/noticias/ -> Crea noticia/alerta + galería + PDF + convierte a Audio IA automáticamente
    GET  /api/noticias/{slug}/ -> Noticia completa con audios, videos, galería y comentarios
    """
    queryset = (
        Noticia.objects.all()
        .select_related('pais', 'autor', 'iniciativa_relacionada')
        .prefetch_related('imagenes', 'audios', 'videos', 'comentarios')
    )
    permission_classes = [EsAdminOSoloLectura]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    lookup_field = 'slug'

    def get_serializer_class(self):
        if self.action in ['retrieve', 'create', 'update', 'partial_update']:
            return NoticiaDetalleSerializer
        return NoticiaListSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.action == 'list':
            queryset = queryset.filter(estado='publicado')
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

    def create(self, request, *args, **kwargs):
        data = request.data
        lat = float(data.get('latitud', -16.5) or -16.5)
        lng = float(data.get('longitud', -68.1) or -68.1)
        pais = asegurar_pais(
            data.get('pais_codigo') or data.get('pais'),
            data.get('pais_nombre'),
            lat,
            lng,
        )

        titulo = str(data.get('titulo') or 'Reporte Hídrico').strip()
        slug_raw = str(data.get('slug') or f"{pais.codigo_iso.lower()}-{slugify(titulo)[:45]}").strip()
        slug = slugify(slug_raw)[:240] or f"{pais.codigo_iso.lower()}-noticia"
        if Noticia.objects.filter(slug=slug).exists():
            slug = f"{slug}-{Noticia.objects.count() + 1}"

        tipo_noticia = str(data.get('tipo_noticia') or 'normal').lower()
        prefijo = 'CRI' if tipo_noticia == 'alerta' else 'NOT'
        codigo = str(data.get('codigo') or f"{prefijo}-{pais.codigo_iso}-2026-{Noticia.objects.count() + 1:02d}")[:30]

        # Autor opcional
        autor = None
        autor_email = data.get('autor_email')
        if autor_email:
            autor, _ = Usuario.objects.get_or_create(
                email=str(autor_email).strip(),
                defaults={
                    'firebase_uid': str(data.get('autor_uid') or f"uid-{uuid.uuid4().hex[:10]}"),
                    'nombre_completo': str(data.get('autor_nombre') or 'Colaborador Agua Segura'),
                    'rol': str(data.get('autor_rol') or 'editor'),
                    'pais_origen_iso': pais.codigo_iso,
                },
            )

        # Iniciativa vinculada (existente por id/slug o referencia)
        iniciativa = None
        ini_ref = data.get('iniciativa_id') or data.get('iniciativa_slug') or data.get('iniciativa_relacionada')
        if ini_ref:
            if str(ini_ref).isdigit():
                iniciativa = Iniciativa.objects.filter(id=int(ini_ref)).first()
            else:
                iniciativa = Iniciativa.objects.filter(slug=str(ini_ref)).first() or Iniciativa.objects.filter(codigo=str(ini_ref)).first()

        rol_usuario = str(getattr(request.user, 'rol', '') or '').lower()
        puede_publicar = getattr(request.user, 'is_superuser', False) or rol_usuario in ('admin', 'editor')
        estado_final = str(data.get('estado') or 'publicado') if puede_publicar else 'borrador'

        noticia = Noticia.objects.create(
            codigo=data.get('codigo') or None,
            tipo_noticia='alerta' if tipo_noticia == 'alerta' else 'normal',
            severidad_alerta=str(data.get('severidad_alerta') or 'critica'),
            nombre_lugar=str(data.get('nombre_lugar') or pais.nombre)[:150],
            latitud=lat,
            longitud=lng,
            titulo=titulo[:250],
            slug=slug,
            bajada_resumen=str(data.get('bajada_resumen') or titulo)[:300],
            resumen_tarjeta=str(data.get('resumen_tarjeta') or data.get('bajada_resumen') or titulo)[:90],
            contenido=str(data.get('contenido') or data.get('bajada_resumen') or titulo),
            entidad_responsable=str(data.get('entidad_responsable') or '')[:200],
            pie_foto=str(data.get('pie_foto') or '')[:200],
            iniciativa_relacionada=iniciativa,
            pais=pais,
            autor=autor,
            nombre_fuente=str(data.get('nombre_fuente') or 'Redacción Agua Segura')[:150],
            url_fuente=str(data.get('url_fuente') or 'https://aguasegura.org')[:400],
            destacada=str(data.get('destacada', 'false')).lower() in ['true', '1'],
            estado=estado_final,
        )

        # Portada (File directo o DataURL base64)
        if request.FILES.get('foto_portada'):
            noticia.foto_portada = request.FILES['foto_portada']
            noticia.save(update_fields=['foto_portada'])
        elif data.get('foto_portada_base64'):
            cf = _decodificar_data_url(data.get('foto_portada_base64'), f"portada-{slug[:25]}")
            if cf:
                noticia.foto_portada.save(cf.name, cf, save=True)

        # Galería de imágenes por secciones (inicio, medio, siguientes, final)
        bloques_img = data.get('imagenes_bloques')
        if isinstance(bloques_img, str):
            try:
                bloques_img = json.loads(bloques_img)
            except Exception:
                bloques_img = None
        if isinstance(bloques_img, list):
            for idx, b in enumerate(bloques_img):
                if not isinstance(b, dict):
                    continue
                cf = _decodificar_data_url(b.get('dataUrl', ''), f"sec-{idx + 1}-{slug[:20]}")
                if cf:
                    img_obj = ImagenNoticia(
                        noticia=noticia,
                        pie_foto=str(b.get('pie') or b.get('seccion') or '')[:200],
                        es_portada=(idx == 0 and not noticia.foto_portada),
                    )
                    img_obj.archivo.save(cf.name, cf, save=True)

        # Video opcional
        video_url = str(data.get('video_url') or '').strip()
        if video_url:
            VideoNoticia.objects.create(
                noticia=noticia,
                titulo=str(data.get('video_titulo') or f"Video: {titulo[:80]}")[:150],
                url_video=video_url,
                es_principal=True,
                activo=True,
            )

        # Conversión inmediata de la Noticia a Audio IA y guardado en BD
        try:
            generar_audio_noticia(noticia)
        except Exception:
            pass

        noticia.refresh_from_db()
        return Response(NoticiaDetalleSerializer(noticia).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'], url_path='alertas')
    def alertas(self, request):
        qs = self.get_queryset().filter(estado='publicado', tipo_noticia='alerta').order_by('-fecha_publicacion')
        serializer = NoticiaListSerializer(qs, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], url_path='generar-audio')
    def crear_audio_ia(self, request, slug=None):
        noticia = self.get_object()
        audio = generar_audio_noticia(noticia)
        return Response(AudioNoticiaSerializer(audio).data, status=status.HTTP_201_CREATED)


class VideoNoticiaViewSet(viewsets.ModelViewSet):
    queryset = VideoNoticia.objects.filter(activo=True).select_related('noticia')
    serializer_class = VideoNoticiaSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = super().get_queryset()
        noticia_slug = self.request.query_params.get('noticia')
        if noticia_slug:
            queryset = queryset.filter(noticia__slug=noticia_slug)
        return queryset


class AudioNoticiaViewSet(viewsets.ModelViewSet):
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
        try:
            comentario = self.get_object()
            comentario.likes += 1
            comentario.save(update_fields=['likes'])
            return Response({'id': comentario.id, 'likes': comentario.likes}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class DocumentoBibliotecaViewSet(viewsets.ModelViewSet):
    queryset = (
        DocumentoBiblioteca.objects.filter(estado='publicado')
        .select_related('pais', 'iniciativa_relacionada', 'noticia_relacionada', 'organizacion', 'subido_por')
        .prefetch_related('hitos')
    )
    permission_classes = [EsAdminOSoloLectura]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    lookup_field = 'slug'

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return DocumentoBibliotecaCreateSerializer
        return DocumentoBibliotecaSerializer

    def create(self, request, *args, **kwargs):
        data = request.data
        pais = asegurar_pais(data.get('pais_codigo') or data.get('pais'), data.get('pais_nombre'))
        titulo = str(data.get('titulo') or 'Documento Técnico').strip()
        slug = slugify(str(data.get('slug') or f"{pais.codigo_iso.lower()}-doc-{titulo[:40]}"))[:240]
        if DocumentoBiblioteca.objects.filter(slug=slug).exists():
            slug = f"{slug}-{DocumentoBiblioteca.objects.count() + 1}"

        archivo = request.FILES.get('archivo')
        if not archivo and data.get('archivo_base64'):
            archivo = _decodificar_data_url(data.get('archivo_base64'), f"doc-{slug[:25]}")
        if not archivo:
            archivo = ContentFile(b"%PDF-1.4\n% Expediente Agua Segura\n", name=f"{slug}.pdf")

        noticia_rel = None
        if data.get('noticia_slug'):
            noticia_rel = Noticia.objects.filter(slug=data.get('noticia_slug')).first()
        elif data.get('noticia_relacionada') and str(data.get('noticia_relacionada')).isdigit():
            noticia_rel = Noticia.objects.filter(id=int(data.get('noticia_relacionada'))).first()

        iniciativa_rel = None
        if data.get('iniciativa_slug'):
            iniciativa_rel = Iniciativa.objects.filter(slug=data.get('iniciativa_slug')).first()
        elif data.get('iniciativa_relacionada') and str(data.get('iniciativa_relacionada')).isdigit():
            iniciativa_rel = Iniciativa.objects.filter(id=int(data.get('iniciativa_relacionada'))).first()

        doc = DocumentoBiblioteca.objects.create(
            codigo=data.get('codigo') or None,
            titulo=titulo[:250],
            slug=slug,
            descripcion=str(data.get('descripcion') or titulo),
            tipo=str(data.get('tipo') or 'proyecto'),
            archivo=archivo,
            periodo_anos=str(data.get('periodo_anos') or '2026'),
            contexto_general=str(data.get('contexto_general') or data.get('descripcion') or ''),
            autor_institucion=str(data.get('autor_institucion') or 'Agua Segura'),
            pais=pais,
            noticia_relacionada=noticia_rel,
            iniciativa_relacionada=iniciativa_rel,
            estado='publicado',
        )

        hitos_raw = data.get('hitos')
        if isinstance(hitos_raw, str):
            try:
                hitos_raw = json.loads(hitos_raw)
            except Exception:
                hitos_raw = None
        if isinstance(hitos_raw, list):
            for idx, h in enumerate(hitos_raw):
                if isinstance(h, dict) and h.get('titulo_etapa'):
                    HitoProyectoBiblioteca.objects.create(
                        documento=doc,
                        periodo=str(h.get('periodo') or '2026')[:120],
                        titulo_etapa=str(h.get('titulo_etapa'))[:180],
                        contexto=str(h.get('contexto') or h.get('titulo_etapa')),
                        orden=idx + 1,
                    )

        return Response(DocumentoBibliotecaSerializer(doc).data, status=status.HTTP_201_CREATED)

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
