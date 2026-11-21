import os
import sys

# Compatibilidad de caracteres para terminales Windows y Mac
if sys.platform == 'win32':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

APPS = [
    'territorio',
    'iniciativas',
    'categoria',
    'escalapuntaje',
    'organizaciones',
    'adopcion',
    'usuarios',
    'editorial',
]

ARCHIVOS = ['models.py', 'admin.py', 'serializers.py', 'views.py', 'urls.py']

print("\n" + "=" * 65)
print(" RADAR DE CONTROL DE ARCHIVOS - AGUA SEGURA API")
print("=" * 65)

total_esperado = len(APPS) * len(ARCHIVOS)
total_listo = 0

for app in APPS:
    if not os.path.exists(app):
        print(f"[X] [{app:<14}] -> ¡La carpeta NO existe todavia!")
        continue
    
    listos = []
    faltan = []
    for arch in ARCHIVOS:
        ruta = os.path.join(app, arch)
        if os.path.exists(ruta):
            listos.append(arch.replace('.py', ''))
            total_listo += 1
        else:
            faltan.append(arch)
    
    if not faltan:
        print(f"[OK] [{app:<14}] -> 100% COMPLETO (models, admin, serializers, views, urls)")
    else:
        print(f"[!]  [{app:<14}] -> Listos: {listos} | FALTAN: {faltan}")

print("=" * 65)
porcentaje = int((total_listo / total_esperado) * 100)
print(f" Progreso general del proyecto: {total_listo}/{total_esperado} archivos ({porcentaje}%)")
print("=" * 65 + "\n")
