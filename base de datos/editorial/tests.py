from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APITestCase
from territorio.models import Pais
from usuarios.models import Usuario, ApiKey, hash_api_key
from editorial.models import Noticia


class EditorialPermisosYSubidaTests(APITestCase):
    def setUp(self):
        self.pais_bo = Pais.objects.create(codigo_iso='BO', nombre='Bolivia', latitud=-16.5, longitud=-64.5)
        self.pais_pe = Pais.objects.create(codigo_iso='PE', nombre='Perú', latitud=-9.19, longitud=-75.0)

        self.visitante = Usuario.objects.create(
            firebase_uid='uid-visitante', email='vis@test.org', nombre_completo='Visitante', rol='visitante'
        )
        self.colab_bo = Usuario.objects.create(
            firebase_uid='uid-colab-bo', email='colab@test.org', nombre_completo='Colab BO',
            rol='colaborador_pais', pais_origen_iso='BO'
        )
        self.colab_bo.paises_asignados.add(self.pais_bo)

        self.editor = Usuario.objects.create(
            firebase_uid='uid-editor', email='editor@test.org', nombre_completo='Editor', rol='editor'
        )

        self.raw_key = 'clave-secreta-hermes-test'
        self.api_key = ApiKey.objects.create(
            nombre='Hermes Test', hash_clave=hash_api_key(self.raw_key), rol='editor', activo=True
        )

        self.payload_base = {
            'titulo': 'Proyecto de Cosecha en Cochabamba',
            'bajada_resumen': 'Resumen corto de prueba',
            'contenido': '<p>Contenido completo</p>',
            'pais_codigo': 'BO',
            'estado': 'publicado',
        }

    def test_get_anonimo_200(self):
        res = self.client.get('/api/noticias/')
        self.assertEqual(res.status_code, 200)

    def test_post_anonimo_401_o_403(self):
        res = self.client.post('/api/noticias/', self.payload_base, format='json')
        self.assertIn(res.status_code, (401, 403))

    def test_post_token_invalido_401(self):
        fake_jwt = 'eyJhbGciOiJub25lIn0.eyJlbWFpbCI6InhvcGhlcmFAZ21haWwuY29tIn0.'
        res = self.client.post(
            '/api/noticias/', self.payload_base, format='json',
            HTTP_AUTHORIZATION=f'Bearer {fake_jwt}'
        )
        self.assertEqual(res.status_code, 401)

    def test_post_visitante_403(self):
        self.client.force_authenticate(user=self.visitante)
        res = self.client.post('/api/noticias/', self.payload_base, format='json')
        self.assertEqual(res.status_code, 403)

    def test_post_colaborador_su_pais_201_borrador(self):
        self.client.force_authenticate(user=self.colab_bo)
        res = self.client.post('/api/noticias/', self.payload_base, format='json')
        self.assertEqual(res.status_code, 201)
        self.assertEqual(Noticia.objects.get(id=res.data['id']).estado, 'borrador')

    def test_post_colaborador_otro_pais_403(self):
        self.client.force_authenticate(user=self.colab_bo)
        payload_pe = {**self.payload_base, 'pais_codigo': 'PE'}
        res = self.client.post('/api/noticias/', payload_pe, format='json')
        self.assertEqual(res.status_code, 403)

    def test_post_editor_201_publicado(self):
        self.client.force_authenticate(user=self.editor)
        res = self.client.post('/api/noticias/', self.payload_base, format='json')
        self.assertEqual(res.status_code, 201)
        self.assertEqual(Noticia.objects.get(id=res.data['id']).estado, 'publicado')

    def test_post_api_key_valida_201(self):
        res = self.client.post(
            '/api/noticias/', self.payload_base, format='json',
            HTTP_X_API_KEY=self.raw_key
        )
        self.assertEqual(res.status_code, 201)

    def test_post_api_key_invalida_401(self):
        res = self.client.post(
            '/api/noticias/', self.payload_base, format='json',
            HTTP_X_API_KEY='clave-falsa'
        )
        self.assertEqual(res.status_code, 401)

    def test_codigo_unico_sin_duplicados(self):
        self.client.force_authenticate(user=self.editor)
        r1 = self.client.post('/api/noticias/', self.payload_base, format='json')
        r2 = self.client.post('/api/noticias/', self.payload_base, format='json')
        self.assertEqual(r1.status_code, 201)
        self.assertEqual(r2.status_code, 201)
        self.assertNotEqual(r1.data['codigo'], r2.data['codigo'])
        self.assertNotEqual(r1.data['slug'], r2.data['slug'])
