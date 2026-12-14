"""
Copia todos los datos de la base actual (la del archivo .env) a la base PostgreSQL en la nube.

Uso:
    venv\\Scripts\\python.exe copiar_a_nube.py "postgresql://usuario:clave@host/db?sslmode=require"

ATENCIÓN: borra todo lo que exista en la base de destino antes de copiar.
"""
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlparse

if len(sys.argv) != 2 or not sys.argv[1].startswith(('postgres://', 'postgresql://')):
    sys.exit(__doc__)

destino = sys.argv[1]
BASE = Path(__file__).resolve().parent
PY = sys.executable
os.environ['PYTHONUTF8'] = '1'
volcado = Path(tempfile.gettempdir()) / 'moncopulli_volcado_nube.json'

origen_env = {k: v for k, v in os.environ.items() if k != 'DATABASE_URL'}
destino_env = dict(os.environ, DATABASE_URL=destino)

host = urlparse(destino).hostname
print(f'Destino: {host}')
if input('Se BORRARÁ todo en esa base y se reemplazará por los datos locales. Escriba SI para continuar: ').strip().lstrip('\ufeff').upper() != 'SI':
    sys.exit('Cancelado.')

# 1) Exportar desde la base local
subprocess.run([PY, 'manage.py', 'dumpdata', '--natural-foreign', '--natural-primary',
                '-e', 'contenttypes', '-e', 'auth.permission', '-e', 'admin.logentry',
                '-e', 'sessions', '-o', str(volcado)], cwd=BASE, env=origen_env, check=True)
print(f'Exportado ({volcado.stat().st_size // 1024} KB)')

# 2) Crear tablas en la nube, vaciarla y cargar los datos
subprocess.run([PY, 'manage.py', 'migrate', '--noinput'], cwd=BASE, env=destino_env, check=True)
subprocess.run([PY, 'manage.py', 'flush', '--noinput'], cwd=BASE, env=destino_env, check=True)
subprocess.run([PY, 'manage.py', 'loaddata', str(volcado)], cwd=BASE, env=destino_env, check=True)
volcado.unlink(missing_ok=True)
print('Datos copiados a la nube correctamente.')
