"""Cifra el RUT de los usuarios existentes y les asigna un ID de empleado (EMP-0001, ...)."""
from django.db import migrations


def cifrar_ruts(apps, schema_editor):
    from gestor_biologica_monco.rut_seguro import cifrar_rut, ultimos_digitos
    Usuario = apps.get_model('gestor_biologica_monco', 'Usuario')
    for numero, usuario in enumerate(Usuario.objects.order_by('id_usuario'), start=1):
        usuario.rut_cifrado = cifrar_rut(usuario.rut)
        usuario.rut_final = ultimos_digitos(usuario.rut)
        usuario.id_empleado = f"EMP-{numero:04d}"
        usuario.save(update_fields=['rut_cifrado', 'rut_final', 'id_empleado'])


class Migration(migrations.Migration):

    dependencies = [
        ('gestor_biologica_monco', '0016_usuario_rut_protegido'),
    ]

    # Irreversible a propósito: el RUT en texto claro no se puede (ni se debe) recuperar
    operations = [
        migrations.RunPython(cifrar_ruts),
    ]
