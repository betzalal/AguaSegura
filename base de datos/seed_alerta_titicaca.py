import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from editorial.models import Noticia
from territorio.models import Pais

pais_pe = Pais.objects.filter(codigo_iso__iexact='PE').first()

contenido_html = """<p>La disminución de las reservas de agua en el altiplano peruano vuelve a poner en atención las condiciones climáticas de la región Puno. El lago Titicaca registra una reducción sostenida de su nivel durante 2026, en un contexto marcado por la escasez de precipitaciones y las temperaturas elevadas.</p>
<p>El comportamiento del principal lago del altiplano refleja las dificultades para mantener sus niveles de agua durante la temporada seca. La falta de lluvias limita el aporte de agua que recibe este ecosistema, mientras que el calor favorece una mayor pérdida por evaporación.</p>
<p>El Servicio Nacional de Meteorología e Hidrología (Senamhi) de Puno mantiene el seguimiento de esta situación y advierte que la disminución continuará durante noviembre y diciembre. Sixto Flores Sancho, jefe zonal del Senamhi en Puno, informó que el lago Titicaca perdió aproximadamente 63 centímetros de nivel durante 2026 y podría descender entre 15 y 20 centímetros adicionales hasta alcanzar cerca de 80 centímetros al cierre del año.</p>
<p>Las mediciones del Senamhi identifican un déficit de precipitaciones de entre 30 % y 60 % en la zona altiplánica y temperaturas de hasta 24 grados centígrados que aceleran la evaporación.</p>"""

noticia, created = Noticia.objects.update_or_create(
    slug='lago-titicaca-podria-perder-80-centimetros-nivel-2026',
    defaults={
        'codigo': 'CRI-PE-2026-01',
        'tipo_noticia': 'alerta',
        'severidad_alerta': 'critica',
        'nombre_lugar': 'Lago Titicaca, Puno (Perú / Bolivia)',
        'latitud': -15.840200,
        'longitud': -70.021900,
        'titulo': 'Lago Titicaca podría perder 80 centímetros de nivel hasta diciembre por déficit de lluvias y altas temperaturas en Puno',
        'bajada_resumen': 'El Senamhi advierte que el principal lago del altiplano peruano ya perdió 63 centímetros durante 2026 y prevé una reducción adicional de hasta 20 centímetros antes de finalizar el año.',
        'contenido': contenido_html,
        'foto_portada': 'noticias/portadas/alerta-lago-titicaca-2026.jpg',
        'pie_foto': 'Vista aérea del lago Titicaca desde la ciudad de Puno (Perú). EFE/Uriel Montúfar',
        'pais': pais_pe,
        'nombre_fuente': 'Infobae Perú / Senamhi Puno',
        'url_fuente': 'https://www.infobae.com/peru/2026/11/18/lago-titicaca-podria-perder-80-centimetros-de-nivel-hasta-diciembre-por-deficit-de-lluvias-y-altas-temperaturas-en-puno/',
        'destacada': True,
        'estado': 'publicado',
    }
)

print(f"Alerta Lago Titicaca {'creada' if created else 'actualizada'}: {noticia.slug}")
