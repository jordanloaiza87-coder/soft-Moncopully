"""
Servidor permanente de producción para Agrícola Moncopulli.

- Carga .env, aplica migraciones, asegura usuarios iniciales y recopila estáticos.
- Sirve la aplicación con waitress en 0.0.0.0:<SERVIDOR_PUERTO> (por defecto 8000).
- Si el servidor se cae, se reinicia solo (lo vigila iniciar_servidor.ps1).

Uso:  venv\\Scripts\\python.exe servidor.py
"""
import logging
import os
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR))
os.chdir(BASE_DIR)
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

(BASE_DIR / 'logs').mkdir(exist_ok=True)
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s %(levelname)s %(name)s: %(message)s',
    handlers=[logging.FileHandler(BASE_DIR / 'logs' / 'servidor.log', encoding='utf-8'),
              logging.StreamHandler()],
)
log = logging.getLogger('servidor')


def preparar():
    import django
    from django.core.management import call_command
    django.setup()
    from django.db import connection
    log.info('Base de datos: %s (%s)', connection.settings_dict['NAME'], connection.vendor)
    call_command('migrate', interactive=False, verbosity=0)
    call_command('collectstatic', interactive=False, verbosity=0)
    from gestor_biologica_monco.rbac import asegurar_usuarios_iniciales
    asegurar_usuarios_iniciales()


def main():
    preparar()
    from waitress import serve
    from config.wsgi import application
    puerto = int(os.environ.get('SERVIDOR_PUERTO', '8000'))
    log.info('Servidor iniciado en http://0.0.0.0:%s', puerto)
    serve(application, host='0.0.0.0', port=puerto, threads=8)


if __name__ == '__main__':
    main()
