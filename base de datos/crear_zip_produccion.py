import os
import zipfile

# Carpetas y archivos a incluir
INCLUIR_CARPETAS = [
    'config',
    'territorio',
    'iniciativas',
    'categoria',
    'escalapuntaje',
    'organizaciones',
    'adopcion',
    'usuarios',
    'editorial',
    'static',
]

INCLUIR_ARCHIVOS = [
    'manage.py',
    'requirements.txt',
    'check_proyecto.py',
]

EXCLUIR_EXTS = ['.pyc', '.sqlite3', '.log']
EXCLUIR_DIRS = ['__pycache__', 'media', 'staticfiles', '.git', 'venv']

NOMBRE_ZIP = 'codigo_completo.zip'

print(" Empacando proyecto limpio en", NOMBRE_ZIP, "...")

with zipfile.ZipFile(NOMBRE_ZIP, 'w', zipfile.ZIP_DEFLATED) as zipf:
    # 1. Empacar archivos sueltos
    for arch in INCLUIR_ARCHIVOS:
        if os.path.exists(arch):
            zipf.write(arch, arcname=arch)
            print(f"  + {arch}")

    # 2. Empacar carpetas de código
    for carp in INCLUIR_CARPETAS:
        if os.path.exists(carp):
            for root, dirs, files in os.walk(carp):
                # Filtrar directorios excluidos
                dirs[:] = [d for d in dirs if d not in EXCLUIR_DIRS]
                for file in files:
                    if any(file.endswith(ext) for ext in EXCLUIR_EXTS):
                        continue
                    ruta_completa = os.path.join(root, file)
                    ruta_relativa = os.path.relpath(ruta_completa, '.')
                    zipf.write(ruta_completa, arcname=ruta_relativa)
                    print(f"  + {ruta_relativa}")

print(f"\n ¡ZIP CREADO CON ÉXITO: '{NOMBRE_ZIP}'!")
print(" Nota de seguridad: 'db.sqlite3' y 'media/' quedaron protegidas y excluidas.")

