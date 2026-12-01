"""
=============================================================================
ARCHIVO: base de datos/sembrar_base_produccion.py
PROPOSITO: Sembrar y dejar 100% lista la Base de Datos Django en producción:
           1. Los 12 Países Sudamericanos oficiales con banderas y coordenadas.
           2. Las 7 Ideas y Soluciones Matrices oficiales.
           3. Las Categorías hídricas completas (Proyectos y Políticas).
           4. La Escala de Puntaje oficial de 11 escalones (-5 a +5).
=============================================================================
Uso en VPS:
python manage.py shell < sembrar_base_produccion.py
"""

import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from territorio.models import Pais
from iniciativas.models import Idea
from categoria.models import Categoria
from escalapuntaje.models import Escalapuntaje

print("🌱 Iniciando siembra maestra de base de datos para producción...")

# 1. LOS 12 PAÍSES SUDAMERICANOS
PAISES = [
    {'codigo_iso': 'BO', 'nombre': 'Bolivia', 'latitud': -16.5, 'longitud': -64.5, 'zoom': 6},
    {'codigo_iso': 'PE', 'nombre': 'Perú', 'latitud': -9.19, 'longitud': -75.0152, 'zoom': 6},
    {'codigo_iso': 'BR', 'nombre': 'Brasil', 'latitud': -14.235, 'longitud': -51.9253, 'zoom': 4},
    {'codigo_iso': 'CL', 'nombre': 'Chile', 'latitud': -35.6751, 'longitud': -71.543, 'zoom': 5},
    {'codigo_iso': 'CO', 'nombre': 'Colombia', 'latitud': 4.5709, 'longitud': -74.2973, 'zoom': 6},
    {'codigo_iso': 'AR', 'nombre': 'Argentina', 'latitud': -38.4161, 'longitud': -63.6167, 'zoom': 4},
    {'codigo_iso': 'EC', 'nombre': 'Ecuador', 'latitud': -1.8312, 'longitud': -78.1834, 'zoom': 7},
    {'codigo_iso': 'PY', 'nombre': 'Paraguay', 'latitud': -23.4425, 'longitud': -58.4438, 'zoom': 6},
    {'codigo_iso': 'UY', 'nombre': 'Uruguay', 'latitud': -32.5228, 'longitud': -55.7658, 'zoom': 7},
    {'codigo_iso': 'VE', 'nombre': 'Venezuela', 'latitud': 6.4238, 'longitud': -66.5897, 'zoom': 6},
    {'codigo_iso': 'GY', 'nombre': 'Guyana', 'latitud': 4.8604, 'longitud': -58.9302, 'zoom': 6},
    {'codigo_iso': 'SR', 'nombre': 'Surinam', 'latitud': 3.9193, 'longitud': -56.0278, 'zoom': 7},
]

for p in PAISES:
    obj, created = Pais.objects.update_or_create(
        codigo_iso=p['codigo_iso'],
        defaults=p
    )
print(f"✅ {len(PAISES)} Países sudamericanos listos.")

# 2. LAS 7 IDEAS Y SOLUCIONES MATRICES
IDEAS = [
    {
        'slug': 'cosecha_lluvia',
        'nombre': 'Cosecha de agua de lluvia',
        'descripcion_corta': 'Sistemas de captación y almacenamiento pluvial en techos y cisternas.',
        'icono': '🌧️',
        'activa': True
    },
    {
        'slug': 'riego_goteo',
        'nombre': 'Riego tecnificado y por goteo',
        'descripcion_corta': 'Optimización agrícola mediante conducción presurizada y bombeo solar.',
        'icono': '🌱',
        'activa': True
    },
    {
        'slug': 'filtracion_domestica',
        'nombre': 'Filtración y potabilización doméstica',
        'descripcion_corta': 'Biofiltros, filtros cerámicos y tecnologías de punto de uso familiar.',
        'icono': '💧',
        'activa': True
    },
    {
        'slug': 'saneamiento_comunitario',
        'nombre': 'Saneamiento comunitario descentralizado',
        'descripcion_corta': 'Baños secos, biodigestores y humedales artificiales periurbanos.',
        'icono': '🛡️',
        'activa': True
    },
    {
        'slug': 'reuso_aguas',
        'nombre': 'Reúso y regeneración de aguas',
        'descripcion_corta': 'Tratamiento y recirculación de aguas grises para riego e industria.',
        'icono': '♻️',
        'activa': True
    },
    {
        'slug': 'gestion_cuencas',
        'nombre': 'Gestión integrada de cuencas',
        'descripcion_corta': 'Protección de cabeceras de cuenca, bofedales, páramos y vertientes.',
        'icono': '🏔️',
        'activa': True
    },
    {
        'slug': 'desalinizacion',
        'nombre': 'Desalinización y nuevas fuentes',
        'descripcion_corta': 'Plantas desaladoras de agua de mar y tratamiento de salmuera costera.',
        'icono': '🌊',
        'activa': True
    },
]

for idea in IDEAS:
    found = Idea.objects.filter(nombre__iexact=idea['nombre']).first() or Idea.objects.filter(slug=idea['slug']).first()
    if found:
        found.slug = idea['slug']
        found.nombre = idea['nombre']
        found.descripcion_corta = idea['descripcion_corta']
        found.icono = idea['icono']
        found.activa = idea['activa']
        found.save()
    else:
        Idea.objects.create(**idea)
print(f"✅ {len(IDEAS)} Ideas matrices listas.")

# 3. ESCALA DE PUNTAJE (-5 A +5)
ESCALAS = [
    (-5, 'Rezago crítico absoluto', 'Sin leyes, sin pilotos y sin inversión registrada.'),
    (-4, 'Inacción prolongada', 'Ausencia de políticas públicas y proyectos articulados.'),
    (-3, 'Alerta de vulnerabilidad', 'Crisis estacional recurrente atendida solo con emergencias.'),
    (-2, 'Primeros diagnósticos', 'Estudios de prefactibilidad o borradores legislativos en discusión.'),
    (-1, 'Iniciativas comunitarias aisladas', 'Proyectos pilotos locales sin financiamiento del Estado.'),
    (0,  'Punto de equilibrio', 'Nivel neutro con pilotos técnicos en marcha en algunos municipios.'),
    (1,  'Pilotos verificados en campo', 'Resultados medibles y metodologías listas para escalar.'),
    (2,  'Avance subnacional sostenido', 'Programas activos con apoyo de gobernaciones o alcaldías.'),
    (3,  'Ley nacional implementada', 'Normativa vigente de alcance nacional y presupuesto asignado.'),
    (4,  'Implementación masiva consolidada', 'Solución aplicada a gran escala territorial.'),
    (5,  'Referente sudamericano líder', 'Modelo de exportación, política de Estado y resultados masivos.'),
]

for valor, nombre, desc in ESCALAS:
    Escalapuntaje.objects.update_or_create(
        valor=valor,
        defaults={'nombre': nombre, 'descripcion': desc}
    )
print("✅ Escala de Puntaje (-5 a +5) de 11 escalones lista.")

# 4. CATEGORÍAS HÍDRICAS
CATEGORIAS = [
    # Proyectos
    {'slug': 'cosecha-agua', 'nombre': 'Cosecha de agua', 'capa': 'PROYECTO', 'prefijo_codigo': 'PRY', 'icono': 'cosecha', 'color': '#0d9488', 'orden': 1},
    {'slug': 'riego-tecnificado', 'nombre': 'Riego tecnificado', 'capa': 'PROYECTO', 'prefijo_codigo': 'RIE', 'icono': 'sistema_riego', 'color': '#16a34a', 'orden': 2},
    {'slug': 'filtracion-potabilizacion', 'nombre': 'Filtración y Potabilización', 'capa': 'PROYECTO', 'prefijo_codigo': 'FIL', 'icono': 'planta', 'color': '#0284c7', 'orden': 3},
    {'slug': 'saneamiento-descentralizado', 'nombre': 'Saneamiento descentralizado', 'capa': 'PROYECTO', 'prefijo_codigo': 'SAN', 'icono': 'planta', 'color': '#7c3aed', 'orden': 4},
    {'slug': 'reuso-aguas-grises', 'nombre': 'Reúso y Regeneración', 'capa': 'PROYECTO', 'prefijo_codigo': 'REU', 'icono': 'planta', 'color': '#059669', 'orden': 5},
    {'slug': 'proteccion-cuencas', 'nombre': 'Protección de Cuencas', 'capa': 'PROYECTO', 'prefijo_codigo': 'CUE', 'icono': 'proteccion_cuencas', 'color': '#0891b2', 'orden': 6},
    {'slug': 'desalinizacion-marina', 'nombre': 'Desalinización', 'capa': 'PROYECTO', 'prefijo_codigo': 'DES', 'icono': 'desalinizacion', 'color': '#2563eb', 'orden': 7},
    # Políticas
    {'slug': 'leyes-nacionales', 'nombre': 'Leyes y Decretos', 'capa': 'POLITICA', 'prefijo_codigo': 'POL', 'icono': 'leyes', 'color': '#d97706', 'orden': 8},
    {'slug': 'programas-estatales', 'nombre': 'Programas Estatales', 'capa': 'POLITICA', 'prefijo_codigo': 'PRG', 'icono': 'programas', 'color': '#b45309', 'orden': 9},
    {'slug': 'ordenanzas-municipales', 'nombre': 'Ordenanzas Municipales', 'capa': 'POLITICA', 'prefijo_codigo': 'ORD', 'icono': 'ordenanzas', 'color': '#ea580c', 'orden': 10},
    {'slug': 'gestion-cuencas-norma', 'nombre': 'Acuerdos de Cuenca', 'capa': 'POLITICA', 'prefijo_codigo': 'ACU', 'icono': 'gestion_publica', 'color': '#c2410c', 'orden': 11},
]

for cat in CATEGORIAS:
    found = Categoria.objects.filter(slug=cat['slug']).first() or Categoria.objects.filter(prefijo_codigo=cat['prefijo_codigo']).first()
    if found:
        for k, v in cat.items():
            setattr(found, k, v)
        found.save()
    else:
        Categoria.objects.create(**cat)
print("✅ Categorías hídricas oficiales listas.")
print("\n🎉 BASE DE DATOS COMPLETAMENTE SEMBRADA Y LISTA PARA RECIBIR NOTICIAS E INICIATIVAS.")

# 5. USUARIOS SEMILLA Y API KEY DE SERVICIO (C2)
from usuarios.models import Usuario, ApiKey, hash_api_key

Usuario.objects.get_or_create(
    firebase_uid='seed-admin-aguasegura',
    defaults={'email': 'admin@aguasegura.org', 'nombre_completo': 'Administrador Agua Segura', 'rol': 'admin', 'activo': True}
)
Usuario.objects.get_or_create(
    firebase_uid='seed-editor-aguasegura',
    defaults={'email': 'editor@aguasegura.org', 'nombre_completo': 'Editor Regional Agua Segura', 'rol': 'editor', 'activo': True}
)
ApiKey.objects.get_or_create(
    hash_clave=hash_api_key('aguasegura-hermes-service-key-2026'),
    defaults={'nombre': 'Hermes Bot Editorial', 'rol': 'editor', 'activo': True}
)
print("✅ Usuarios semilla (admin, editor) y API Key de servicio listos.")
