"""
Cambia la clave de un usuario del sistema (se escribe oculta, no queda en pantalla).

Uso (por correo o por ID de empleado):
    venv\\Scripts\\python.exe manage.py cambiar_clave jordanloaiza@gmail.com
    venv\\Scripts\\python.exe manage.py cambiar_clave EMP-0001
"""
import getpass

from django.core.management.base import BaseCommand, CommandError

from gestor_biologica_monco.models import Usuario
from gestor_biologica_monco.rbac import cifrar_password


class Command(BaseCommand):
    help = 'Cambia la clave de un usuario por su correo o su ID de empleado.'

    def add_arguments(self, parser):
        parser.add_argument('usuario', help='Correo o ID de empleado (ej. EMP-0001)')

    def handle(self, *args, **opciones):
        valor = opciones['usuario'].strip()
        usuario = (Usuario.objects.filter(email__iexact=valor).first()
                   or Usuario.objects.filter(id_empleado__iexact=valor).first())
        if not usuario:
            raise CommandError(f'No existe un usuario con correo o ID de empleado "{valor}"')
        etiqueta = f'{usuario.id_empleado} ({usuario.nombre_completo})'
        clave = getpass.getpass(f'Nueva clave para {etiqueta}: ')
        if len(clave) < 8:
            raise CommandError('La clave debe tener al menos 8 caracteres.')
        if clave != getpass.getpass('Repita la clave: '):
            raise CommandError('Las claves no coinciden.')
        usuario.password = cifrar_password(clave)
        usuario.save(update_fields=['password'])
        self.stdout.write(self.style.SUCCESS(f'Clave actualizada para {etiqueta}.'))
