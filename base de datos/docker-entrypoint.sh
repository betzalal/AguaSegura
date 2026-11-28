#!/bin/sh
set -e

echo "[Docker Entrypoint] Ejecutando migraciones de base de datos..."
python manage.py migrate --noinput

echo "[Docker Entrypoint] Recolectando archivos estaticos..."
python manage.py collectstatic --noinput || true

echo "[Docker Entrypoint] Verificando datos iniciales de alertas..."
python -c "
import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()
from editorial.models import Noticia
count = Noticia.objects.filter(tipo_noticia='alerta').count()
print(f'Alertas activas en base de datos: {count}')
" || true

echo "[Docker Entrypoint] Iniciando servidor Gunicorn..."
exec "$@"
