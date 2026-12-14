"""
Copia todos los datos de db.sqlite3 a la base PostgreSQL configurada en .env.

Uso (una sola vez, con PostgreSQL ya creado y .env completo):
    venv\\Scripts\\python.exe migrar_sqlite_a_postgres.py
"""
import os
import subprocess
import sys
import tempfile
from pathlib import Path

BASE = Path(__file__).resolve().parent
PY = sys.executable
volcado = Path(tempfile.gettempdir()) / 'moncopulli_volcado.json'
# Forzar UTF-8 (en Windows el volcado sale en cp1252 y rompe los acentos)
os.environ['PYTHONUTF8'] = '1'

# 1) Exportar desde SQLite (forzando SQLite aunque .env diga PostgreSQL)
env_sqlite = dict(os.environ, POSTGRES_DB='')
subprocess.run([PY, 'manage.py', 'dumpdata', '--natural-foreign', '--natural-primary',
                '-e', 'contenttypes', '-e', 'auth.permission', '-e', 'admin.logentry',
                '-e', 'sessions', '--indent', '0', '-o', str(volcado)],
               cwd=BASE, env=env_sqlite, check=True)
print(f'Exportado: {volcado} ({volcado.stat().st_size // 1024} KB)')

# 2) Crear tablas en PostgreSQL y cargar los datos
subprocess.run([PY, 'manage.py', 'migrate', '--noinput'], cwd=BASE, check=True)
subprocess.run([PY, 'manage.py', 'loaddata', str(volcado)], cwd=BASE, check=True)
print('Datos copiados a PostgreSQL correctamente.')
