from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('editorial', '0006_auto_20261122_1519'),
    ]

    operations = [
        migrations.AddField(
            model_name='noticia',
            name='latitud',
            field=models.DecimalField(blank=True, decimal_places=6, help_text='Latitud para ubicar la alerta en el mapa sísmico de Inicio', max_digits=9, null=True),
        ),
        migrations.AddField(
            model_name='noticia',
            name='longitud',
            field=models.DecimalField(blank=True, decimal_places=6, help_text='Longitud para ubicar la alerta en el mapa sísmico de Inicio', max_digits=9, null=True),
        ),
        migrations.AddField(
            model_name='noticia',
            name='nombre_lugar',
            field=models.CharField(blank=True, help_text='Lugar exacto de la alerta o noticia (ej: Lago Titicaca, Copacabana / Puno)', max_length=150, null=True),
        ),
        migrations.AddField(
            model_name='noticia',
            name='severidad_alerta',
            field=models.CharField(blank=True, choices=[('alta', 'Alta'), ('critica', 'Crítica')], default='critica', help_text="Nivel de urgencia cuando tipo_noticia es 'alerta'", max_length=15),
        ),
        migrations.AddField(
            model_name='noticia',
            name='tipo_noticia',
            field=models.CharField(choices=[('normal', 'Noticia / Reportaje'), ('alerta', 'Alerta Hídrica Crítica (Solo Mapa Inicio)')], default='normal', help_text="Si es 'alerta', se marca con naranja agresivo en el mapa de Inicio aunque no tenga proyecto ni política asociada", max_length=15),
        ),
    ]
