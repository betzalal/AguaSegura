import json
from django.utils.text import slugify
from rest_framework import generics, viewsets, status
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.permissions import AllowAny
from usuarios.permissions import EsAdminOSoloLectura
from rest_framework.response import Response
from territorio.models import Pais
from .models import Iniciativa, UbicacionIniciativa, ImagenIniciativa, Idea
from .serializers import PuntoMapaSerializer, IniciativaDetalleSerializer, IdeaSerializer


def asegurar_pais(codigo_iso, nombre=None, lat=0.0, lng=0.0):
    iso = (codigo_iso or 'BO').strip().upper()[:2]
    pais, _ = Pais.objects.get_or_create(
        codigo_iso=iso,
        defaults={
            'nombre': (nombre or iso).strip(),
            'latitud': float(lat or -16.5),
            'longitud': float(lng or -64.5),
            'zoom': 6,
        }
    )
    return pais


def asegurar_idea(idea_val, idea_nombre=None, idea_icono='💧'):
    if str(idea_val).isdigit():
        found = Idea.objects.filter(id=int(idea_val)).first()
        if found:
            return found
    slug_base = slugify(str(idea_val or idea_nombre or 'cosecha-lluvia')).replace('_', '-')[:140] or 'cosecha-lluvia'
    found = Idea.objects.filter(slug=slug_base).first()
    if found:
        return found
    nombre_final = (idea_nombre or str(idea_val or 'Cosecha de agua de lluvia')).replace('_', ' ').title()
    idea, _ = Idea.objects.get_or_create(
        slug=slug_base,
        defaults={
            'nombre': nombre_final[:150],
            'descripcion_corta': f'Iniciativas de {nombre_final}'[:90],
            'icono': idea_icono or '💧',
            'activa': True,
        }
    )
    return idea


class IdeaViewSet(viewsets.ModelViewSet):
    queryset = Idea.objects.filter(activa=True)
    serializer_class = IdeaSerializer
    permission_classes = [EsAdminOSoloLectura]
    parser_classes = [MultiPartParser, FormParser, JSONParser]


class PuntosMapaAPIView(generics.ListAPIView):
    serializer_class = PuntoMapaSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = UbicacionIniciativa.objects.filter(
            iniciativa__estado_publicacion='publicado'
        ).select_related('iniciativa', 'iniciativa__pais', 'iniciativa__idea')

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


class IniciativaViewSet(viewsets.ModelViewSet):
    queryset = Iniciativa.objects.all().select_related('pais', 'idea').prefetch_related('imagenes', 'ubicaciones')
    serializer_class = IniciativaDetalleSerializer
    permission_classes = [EsAdminOSoloLectura]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    lookup_field = 'slug'

    def create(self, request, *args, **kwargs):
        data = request.data
        lat = float(data.get('latitud', -16.5) or -16.5)
        lng = float(data.get('longitud', -68.1) or -68.1)
        pais = asegurar_pais(data.get('pais') or data.get('pais_codigo'), data.get('pais_nombre'), lat, lng)
        idea = asegurar_idea(data.get('idea') or data.get('idea_slug'), data.get('idea_nombre'), data.get('idea_icono', '💧'))

        titulo = str(data.get('titulo', 'Iniciativa Hídrica')).strip()
        slug = str(data.get('slug') or f"{pais.codigo_iso.lower()}-{slugify(titulo)[:45]}").strip()
        if Iniciativa.objects.filter(slug=slug).exists():
            slug = f"{slug}-{Iniciativa.objects.count() + 1}"

        capa = str(data.get('capa', 'PROYECTO')).upper()
        prefijo = 'POL' if capa == 'POLITICA' else 'PRY'
        codigo = str(data.get('codigo') or f"{prefijo}-{pais.codigo_iso}-{Iniciativa.objects.count() + 1:04d}")

        iniciativa = Iniciativa.objects.create(
            capa=capa,
            escoger=data.get('escoger') or ('leyes_decretos' if capa == 'POLITICA' else 'cosecha_lluvia'),
            titulo=titulo[:250],
            slug=slug[:250],
            codigo=codigo[:30],
            pais=pais,
            idea=idea,
            resumen_tarjeta=str(data.get('resumen_tarjeta') or titulo)[:90],
            datos_completos=str(data.get('datos_completos') or data.get('descripcion') or titulo),
            lugar=str(data.get('lugar') or pais.nombre)[:150],
            entidad_responsable=str(data.get('entidad_responsable') or '')[:200],
            enlaces_fuentes=str(data.get('enlaces_fuentes') or ''),
            estado_ejecucion=str(data.get('estado_ejecucion') or 'en_ejecucion'),
            estado_publicacion=str(data.get('estado_publicacion') or 'publicado'),
        )

        # Ubicación principal y adicionales
        ubicaciones_raw = data.get('ubicaciones')
        if isinstance(ubicaciones_raw, str):
            try:
                ubicaciones_raw = json.loads(ubicaciones_raw)
            except Exception:
                ubicaciones_raw = None

        if isinstance(ubicaciones_raw, list) and len(ubicaciones_raw) > 0:
            for u in ubicaciones_raw:
                UbicacionIniciativa.objects.create(
                    iniciativa=iniciativa,
                    nombre_lugar=str(u.get('nombre_lugar') or iniciativa.lugar)[:150],
                    latitud=float(u.get('latitud', lat)),
                    longitud=float(u.get('longitud', lng)),
                )
        else:
            UbicacionIniciativa.objects.create(
                iniciativa=iniciativa,
                nombre_lugar=iniciativa.lugar,
                latitud=lat,
                longitud=lng,
            )

        # Imágenes opcionales
        imagenes_raw = data.get('imagenes_urls')
        if isinstance(imagenes_raw, str):
            try:
                imagenes_raw = json.loads(imagenes_raw)
            except Exception:
                imagenes_raw = None
        if isinstance(imagenes_raw, list):
            for idx, img in enumerate(imagenes_raw):
                url = img.get('url') if isinstance(img, dict) else str(img)
                pie = img.get('pie_foto', '') if isinstance(img, dict) else ''
                if url:
                    ImagenIniciativa.objects.create(
                        iniciativa=iniciativa,
                        imagen_url=url[:500],
                        titulo_foto=pie[:150],
                        es_portada=(idx == 0),
                    )

        return Response(IniciativaDetalleSerializer(iniciativa).data, status=status.HTTP_201_CREATED)
