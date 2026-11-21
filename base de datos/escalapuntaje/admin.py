from django.contrib import admin
from .models import Escalapuntaje

@admin.register(Escalapuntaje)
class EscalapuntajeAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'valor', 'descripcion')
    list_filter = ['valor']

