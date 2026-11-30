"""
Script para vaciar la base de datos a cero (inicio limpio de producción).
Elimina iniciativas, noticias, audios, fotos y comentarios de prueba.
Conserva intactos los Países, Ideas matrices, Categorías y Usuarios.

Uso en VPS o local:
python manage.py shell < limpiar_db_cero.py
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from iniciativas.models import Iniciativa, UbicacionIniciativa, ImagenIniciativa
from editorial.models import Noticia, ImagenNoticia, AudioNoticia, VideoNoticia, ComentarioNoticia, DocumentoBiblioteca
from adopcion.models import AdopcionActual, HistorialBursatilAdopcion

print("Iniciando limpieza de datos de prueba...")

# 1. Editorial y Noticias
n_comentarios = ComentarioNoticia.objects.all().delete()[0]
n_audios = AudioNoticia.objects.all().delete()[0]
n_videos = VideoNoticia.objects.all().delete()[0]
n_img_noticias = ImagenNoticia.objects.all().delete()[0]
n_docs = DocumentoBiblioteca.objects.all().delete()[0]
n_noticias = Noticia.objects.all().delete()[0]

# 2. Iniciativas y Ubicaciones de Mapa
n_ubicaciones = UbicacionIniciativa.objects.all().delete()[0]
n_img_ini = ImagenIniciativa.objects.all().delete()[0]
n_iniciativas = Iniciativa.objects.all().delete()[0]

# 3. Adopción bursátil de prueba
n_historial = HistorialBursatilAdopcion.objects.all().delete()[0]

print(f"✅ Se eliminaron:")
print(f"   - {n_noticias} Noticias y {n_img_noticias} imágenes")
print(f"   - {n_audios} Audios IA y {n_videos} Videos")
print(f"   - {n_iniciativas} Iniciativas y {n_ubicaciones} Ubicaciones de mapa")
print(f"   - {n_docs} Documentos de Biblioteca")
print(f"   - {n_comentarios} Comentarios")
print(f"   - {n_historial} Registros de Adopción histórica")
print("🎉 Base de datos limpia y lista para proyectos reales.")
