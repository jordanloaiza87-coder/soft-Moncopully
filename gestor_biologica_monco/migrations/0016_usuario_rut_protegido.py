from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('gestor_biologica_monco', '0015_bovino_activo_inseminacion_activo_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='usuario',
            name='id_empleado',
            field=models.CharField(blank=True, max_length=12, null=True, unique=True),
        ),
        migrations.AddField(
            model_name='usuario',
            name='rut_cifrado',
            field=models.CharField(blank=True, max_length=64, null=True, unique=True),
        ),
        migrations.AddField(
            model_name='usuario',
            name='rut_final',
            field=models.CharField(blank=True, default='', max_length=3),
        ),
    ]
