"""Elimina la columna con el RUT en texto claro (ya está cifrado en rut_cifrado)."""
from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('gestor_biologica_monco', '0017_cifrar_rut_existentes'),
    ]

    operations = [
        migrations.RemoveField(
            model_name='usuario',
            name='rut',
        ),
    ]
