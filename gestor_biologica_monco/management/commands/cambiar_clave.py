"""
Cambia la clave de un usuario del sistema (se escribe oculta, no queda en pantalla).

Uso:
    venv\\Scripts\\python.exe manage.py cambiar_clave 1.111.111-1
"""
import getpass

from django.core.management.base import BaseCommand, CommandError

from gestor_biologica_monco.models import Usuario
from gestor_biologica_monco.rbac import cifrar_password, normalizar_rut


class Command(BaseCommand):
    help = 'Cambia la clave de un usuario por su RUT.'

    def add_arguments(self, parser):
        parser.add_argument('rut', help='RUT del usuario, con o sin puntos')

    def handle(self, *args, **opciones):
        objetivo = normalizar_rut(opciones['rut'])
        usuario = next((u for u in Usuario.objects.all() if normalizar_rut(u.rut) == objetivo), None)
        if not usuario:
            raise CommandError(f'No existe un usuario con RUT {opciones["rut"]}')
        clave = getpass.getpass(f'Nueva clave para {usuario.rut} ({usuario.nombre_completo}): ')
        if len(clave) < 8:
            raise CommandError('La clave debe tener al menos 8 caracteres.')
        if clave != getpass.getpass('Repita la clave: '):
            raise CommandError('Las claves no coinciden.')
        usuario.password = cifrar_password(clave)
        usuario.save(update_fields=['password'])
        self.stdout.write(self.style.SUCCESS(f'Clave actualizada para {usuario.rut}.'))
