from django.urls import path
from .views import OrganizacionListAPIView

urlpatterns = [
    path('organizaciones/', OrganizacionListAPIView.as_view(), name='organizaciones-lista'),
]

