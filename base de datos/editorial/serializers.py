from rest_framework import serializers
from .models import (
    Noticia,
    ImagenNoticia,
    DocumentoBiblioteca,
    HitoProyectoBiblioteca,
    AudioNoticia,
    VideoNoticia,
    ComentarioNoticia,
)


class ImagenNoticiaSerializer(serializers.ModelSerializer):
    archivo_url = serializers.SerializerMethodField()

    class Meta:
        model = ImagenNoticia
        fields = ('id', 'archivo_url', 'pie_foto', 'es_portada')

    def get_archivo_url(self, obj):
        return obj.archivo.url if obj.archivo else None


class AudioNoticiaSerializer(serializers.ModelSerializer):
    archivo_url = serializers.SerializerMethodField()

    class Meta:
        model = AudioNoticia
        fields = (
            'id',
            'titulo',
            'archivo_url',
            'idioma',
            'duracion_segundos',
            'duracion_legible',
            'tamano_legible',
            'generado_ia',
            'voz_utilizada',
            'es_principal',
        )

    def get_archivo_url(self, obj):
        return obj.archivo.url if obj.archivo else None


class VideoNoticiaSerializer(serializers.ModelSerializer):
    """
    Serializador para videos de la noticia (YouTube, Vimeo o archivo MP4/WebM).
    Entrega embed_url para <iframe> web y video_url_final/youtube_id para Flutter.
    """
    archivo_url = serializers.SerializerMethodField()
    video_url_final = serializers.CharField(read_only=True)
    embed_url = serializers.CharField(read_only=True)
    tipo_display = serializers.CharField(source='get_tipo_display', read_only=True)

    class Meta:
        model = VideoNoticia
        fields = (
            'id',
            'titulo',
            'tipo',
            'tipo_display',
            'url_video',
            'archivo_url',
            'video_url_final',
            'embed_url',
            'youtube_id',
            'thumbnail_url',
            'duracion_segundos',
            'duracion_legible',
            'es_principal',
            'fecha_creacion',
        )

    def get_archivo_url(self, obj):
        return obj.archivo.url if obj.archivo else None


class ComentarioRespuestaSerializer(serializers.ModelSerializer):
    """Serializador para respuestas dentro de un hilo de comentarios"""
    autor_nombre = serializers.SerializerMethodField()
    autor_avatar = serializers.SerializerMethodField()
    imagen_url = serializers.SerializerMethodField()

    class Meta:
        model = ComentarioNoticia
        fields = (
            'id',
            'padre',
            'autor_nombre',
            'autor_avatar',
            'contenido',
            'imagen_url',
            'likes',
            'creado_en',
        )

    def get_autor_nombre(self, obj):
        if obj.nombre_autor:
            return obj.nombre_autor
        if obj.usuario:
            return obj.usuario.nombre_completo or obj.usuario.email
        return 'Colaborador Anónimo'

    def get_autor_avatar(self, obj):
        if obj.avatar_url:
            return obj.avatar_url
        if obj.usuario and obj.usuario.foto_perfil_url:
            return obj.usuario.foto_perfil_url
        return 'https://ui-avatars.com/api/?name=Agua+Segura&background=0284c7&color=fff'

    def get_imagen_url(self, obj):
        return obj.imagen.url if obj.imagen else None


class ComentarioListSerializer(serializers.ModelSerializer):
    """Serializador para comentarios principales con sus respuestas anidadas"""
    autor_nombre = serializers.SerializerMethodField()
    autor_avatar = serializers.SerializerMethodField()
    imagen_url = serializers.SerializerMethodField()
    respuestas = serializers.SerializerMethodField()

    class Meta:
        model = ComentarioNoticia
        fields = (
            'id',
            'noticia',
            'autor_nombre',
            'autor_avatar',
            'contenido',
            'imagen_url',
            'likes',
            'respuestas',
            'creado_en',
        )

    def get_autor_nombre(self, obj):
        if obj.nombre_autor:
            return obj.nombre_autor
        if obj.usuario:
            return obj.usuario.nombre_completo or obj.usuario.email
        return 'Colaborador Anónimo'

    def get_autor_avatar(self, obj):
        if obj.avatar_url:
            return obj.avatar_url
        if obj.usuario and obj.usuario.foto_perfil_url:
            return obj.usuario.foto_perfil_url
        return 'https://ui-avatars.com/api/?name=Agua+Segura&background=0284c7&color=fff'

    def get_imagen_url(self, obj):
        return obj.imagen.url if obj.imagen else None

    def get_respuestas(self, obj):
        respuestas = obj.respuestas.filter(estado='visible').order_by('creado_en')
        return ComentarioRespuestaSerializer(respuestas, many=True).data


class ComentarioCreateSerializer(serializers.ModelSerializer):
    """Permite publicar un comentario o respuesta (con imagen y emojis)"""
    class Meta:
        model = ComentarioNoticia
        fields = (
            'id',
            'noticia',
            'usuario',
            'nombre_autor',
            'avatar_url',
            'contenido',
            'imagen',
            'padre',
        )


class NoticiaListSerializer(serializers.ModelSerializer):
    """Serializador liviano para tarjetas del blog o feed de noticias"""
    pais_nombre = serializers.CharField(source='pais.nombre', read_only=True)
    pais_codigo = serializers.CharField(source='pais.codigo_iso', read_only=True)
    bandera_url = serializers.CharField(source='pais.bandera_url', read_only=True)
    autor_nombre = serializers.CharField(source='autor.nombre_completo', read_only=True)
    foto_portada_url = serializers.SerializerMethodField()
    audio_principal_url = serializers.SerializerMethodField()
    tiene_audio = serializers.SerializerMethodField()
    tiene_video = serializers.SerializerMethodField()
    video_principal = VideoNoticiaSerializer(read_only=True)
    total_comentarios = serializers.SerializerMethodField()

    class Meta:
        model = Noticia
        fields = (
            'id',
            'codigo',
            'tipo_noticia',
            'severidad_alerta',
            'nombre_lugar',
            'latitud',
            'longitud',
            'titulo',
            'slug',
            'bajada_resumen',
            'contenido',
            'foto_portada_url',
            'pais_codigo',
            'pais_nombre',
            'bandera_url',
            'autor_nombre',
            'destacada',
            'tiene_audio',
            'audio_principal_url',
            'tiene_video',
            'video_principal',
            'total_comentarios',
            'fecha_publicacion',
        )

    def get_foto_portada_url(self, obj):
        if obj.foto_portada:
            return obj.foto_portada.url
        portada = obj.imagenes.filter(es_portada=True).first() or obj.imagenes.first()
        return portada.archivo.url if portada and portada.archivo else None

    def get_audio_principal_url(self, obj):
        audio = getattr(obj, 'audio_principal', None)
        if not audio and hasattr(obj, 'audios'):
            audio = obj.audios.filter(es_principal=True).first() or obj.audios.first()
        return audio.archivo.url if audio and audio.archivo else None

    def get_tiene_audio(self, obj):
        return obj.audios.filter(activo=True).exists()

    def get_tiene_video(self, obj):
        return obj.videos.filter(activo=True).exists()

    def get_total_comentarios(self, obj):
        return obj.comentarios.filter(estado='visible').count()


class NoticiaDetalleSerializer(serializers.ModelSerializer):
    """Serializador para leer el artículo completo con galería, reproductores de audio/video y conteos"""
    pais_nombre = serializers.CharField(source='pais.nombre', read_only=True)
    pais_codigo = serializers.CharField(source='pais.codigo_iso', read_only=True)
    bandera_url = serializers.CharField(source='pais.bandera_url', read_only=True)
    autor_nombre = serializers.CharField(source='autor.nombre_completo', read_only=True)
    autor_foto = serializers.CharField(source='autor.foto_perfil_url', read_only=True)
    foto_portada_url = serializers.SerializerMethodField()
    audio_principal_url = serializers.SerializerMethodField()
    audios = AudioNoticiaSerializer(many=True, read_only=True)
    tiene_video = serializers.SerializerMethodField()
    video_principal = VideoNoticiaSerializer(read_only=True)
    videos = VideoNoticiaSerializer(many=True, read_only=True)
    iniciativa_slug = serializers.CharField(source='iniciativa_relacionada.slug', read_only=True)
    iniciativa_titulo = serializers.CharField(source='iniciativa_relacionada.titulo', read_only=True)
    imagenes = ImagenNoticiaSerializer(many=True, read_only=True)
    total_comentarios = serializers.SerializerMethodField()

    class Meta:
        model = Noticia
        fields = (
            'id',
            'codigo',
            'tipo_noticia',
            'severidad_alerta',
            'nombre_lugar',
            'latitud',
            'longitud',
            'titulo',
            'slug',
            'bajada_resumen',
            'contenido',
            'foto_portada_url',
            'pie_foto',
            'pais_codigo',
            'pais_nombre',
            'bandera_url',
            'autor_nombre',
            'autor_foto',
            'nombre_fuente',
            'url_fuente',
            'audio_principal_url',
            'audios',
            'tiene_video',
            'video_principal',
            'videos',
            'iniciativa_slug',
            'iniciativa_titulo',
            'destacada',
            'imagenes',
            'total_comentarios',
            'fecha_publicacion',
            'fecha_actualizacion',
        )

    def get_foto_portada_url(self, obj):
        if obj.foto_portada:
            return obj.foto_portada.url
        portada = obj.imagenes.filter(es_portada=True).first() or obj.imagenes.first()
        return portada.archivo.url if portada and portada.archivo else None

    def get_audio_principal_url(self, obj):
        audio = getattr(obj, 'audio_principal', None)
        if not audio and hasattr(obj, 'audios'):
            audio = obj.audios.filter(es_principal=True).first() or obj.audios.first()
        return audio.archivo.url if audio and audio.archivo else None

    def get_tiene_video(self, obj):
        return obj.videos.filter(activo=True).exists()

    def get_total_comentarios(self, obj):
        return obj.comentarios.filter(estado='visible').count()


class HitoProyectoBibliotecaSerializer(serializers.ModelSerializer):
    class Meta:
        model = HitoProyectoBiblioteca
        fields = ('id', 'periodo', 'titulo_etapa', 'contexto', 'orden')


class DocumentoBibliotecaSerializer(serializers.ModelSerializer):
    """
    Serializador para la biblioteca pública de documentos, proyectos, libros y políticas.
    Expone hitos/etapas cronológicas, conexiones con historias y mapa, y datos del autor.
    """
    pais_nombre = serializers.CharField(source='pais.nombre', read_only=True, default=None)
    pais_codigo = serializers.CharField(source='pais.codigo_iso', read_only=True, default=None)
    bandera_url = serializers.CharField(source='pais.bandera_url', read_only=True, default=None)
    organizacion_nombre = serializers.CharField(source='organizacion.nombre', read_only=True, default=None)
    organizacion_logo = serializers.SerializerMethodField()
    iniciativa_id = serializers.IntegerField(source='iniciativa_relacionada.id', read_only=True, default=None)
    iniciativa_slug = serializers.CharField(source='iniciativa_relacionada.slug', read_only=True, default=None)
    iniciativa_titulo = serializers.CharField(source='iniciativa_relacionada.titulo', read_only=True, default=None)
    noticia_id = serializers.IntegerField(source='noticia_relacionada.id', read_only=True, default=None)
    noticia_slug = serializers.CharField(source='noticia_relacionada.slug', read_only=True, default=None)
    noticia_titulo = serializers.CharField(source='noticia_relacionada.titulo', read_only=True, default=None)
    subido_por_nombre = serializers.CharField(source='subido_por.nombre_completo', read_only=True, default=None)
    subido_por_email = serializers.CharField(source='subido_por.email', read_only=True, default=None)
    archivo_url = serializers.SerializerMethodField()
    tipo_display = serializers.CharField(source='get_tipo_display', read_only=True)
    hitos = HitoProyectoBibliotecaSerializer(many=True, read_only=True)

    class Meta:
        model = DocumentoBiblioteca
        fields = (
            'id',
            'codigo',
            'titulo',
            'slug',
            'descripcion',
            'tipo',
            'tipo_display',
            'archivo_url',
            'formato',
            'tamano_legible',
            'periodo_anos',
            'contexto_general',
            'hitos',
            'subido_por_nombre',
            'subido_por_email',
            'pais_codigo',
            'pais_nombre',
            'bandera_url',
            'noticia_id',
            'noticia_slug',
            'noticia_titulo',
            'iniciativa_id',
            'iniciativa_slug',
            'iniciativa_titulo',
            'organizacion_nombre',
            'organizacion_logo',
            'autor_institucion',
            'fecha_publicacion_original',
            'destacado',
            'creado_en',
        )

    def get_archivo_url(self, obj):
        return obj.archivo.url if obj.archivo else None

    def get_organizacion_logo(self, obj):
        if obj.organizacion and obj.organizacion.logo:
            return obj.organizacion.logo.url
        return None


class DocumentoBibliotecaCreateSerializer(serializers.ModelSerializer):
    """Permite registrar un proyecto, libro o política con subida de archivo"""
    class Meta:
        model = DocumentoBiblioteca
        fields = (
            'id',
            'codigo',
            'titulo',
            'slug',
            'descripcion',
            'tipo',
            'archivo',
            'periodo_anos',
            'contexto_general',
            'subido_por',
            'pais',
            'noticia_relacionada',
            'iniciativa_relacionada',
            'organizacion',
            'autor_institucion',
            'fecha_publicacion_original',
            'destacado',
            'estado',
        )



class NoticiaWriteSerializer(serializers.ModelSerializer):
    """Serializer de escritura atómica para crear/editar Noticia con anidados."""
    class Meta:
        model = Noticia
        fields = (
            'id', 'codigo', 'tipo_noticia', 'severidad_alerta',
            'nombre_lugar', 'latitud', 'longitud', 'titulo', 'slug',
            'bajada_resumen', 'resumen_tarjeta', 'contenido',
            'entidad_responsable', 'foto_portada', 'pie_foto',
            'iniciativa_relacionada', 'pais', 'nombre_fuente',
            'url_fuente', 'destacada', 'estado',
        )
        read_only_fields = ('id',)

    def create(self, validated_data):
        from django.db import transaction
        from .models import ImagenNoticia, AudioNoticia, VideoNoticia, NoticiaPunto, NoticiaFuente
        request = self.context.get('request')
        with transaction.atomic():
            noticia = Noticia.objects.create(**validated_data)
            if request:
                for idx, img in enumerate(request.data.get('imagenes', []) or []):
                    if isinstance(img, dict) and img.get('archivo'):
                        ImagenNoticia.objects.create(
                            noticia=noticia,
                            archivo=img['archivo'],
                            pie_foto=img.get('pie', ''),
                            etapa=int(img.get('etapa', 1)),
                            orden=int(img.get('orden', idx)),
                        )
                for idx, p in enumerate(request.data.get('puntos', []) or []):
                    if isinstance(p, dict) and p.get('latitud') is not None:
                        NoticiaPunto.objects.create(
                            noticia=noticia,
                            nombre=str(p.get('nombre', ''))[:150],
                            tipo=p.get('tipo', 'otro'),
                            latitud=float(p['latitud']),
                            longitud=float(p['longitud']),
                            orden=int(p.get('orden', idx)),
                        )
                for idx, f in enumerate(request.data.get('fuentes', []) or []):
                    if isinstance(f, dict) and f.get('url'):
                        NoticiaFuente.objects.create(
                            noticia=noticia,
                            nombre=str(f.get('nombre', 'Fuente'))[:200],
                            url=f['url'],
                            orden=int(f.get('orden', idx)),
                        )
                for v in (request.data.get('videos', []) or []):
                    if isinstance(v, dict) and (v.get('url') or v.get('archivo')):
                        VideoNoticia.objects.create(
                            noticia=noticia,
                            tipo='youtube' if v.get('url') else 'archivo',
                            url_video=v.get('url', ''),
                            archivo=v.get('archivo'),
                            titulo=v.get('titulo', ''),
                        )
                for a in (request.data.get('audios', []) or []):
                    if isinstance(a, dict) and a.get('archivo'):
                        AudioNoticia.objects.create(
                            noticia=noticia,
                            archivo=a['archivo'],
                            titulo=a.get('titulo', ''),
                        )
            return noticia
