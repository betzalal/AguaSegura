import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    {
      name: 'aguasegura-clean-urls',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url === '/qqxassaxqq' || req.url?.startsWith('/qqxassaxqq?')) {
            req.url = req.url.replace('/qqxassaxqq', '/qqxassaxqq.html');
          } else if (req.url === '/bienvenida' || req.url?.startsWith('/bienvenida?')) {
            req.url = req.url.replace('/bienvenida', '/bienvenida.html');
          } else if (req.url === '/buscar' || req.url?.startsWith('/buscar?')) {
            req.url = req.url.replace('/buscar', '/buscar.html');
          } else if (req.url === '/noticias+' || req.url?.startsWith('/noticias+?')) {
            req.url = req.url.replace('/noticias+', '/noticias-plus.html');
          } else if (req.url === '/noticias-plus' || req.url?.startsWith('/noticias-plus?')) {
            req.url = req.url.replace('/noticias-plus', '/noticias-plus.html');
          }
          next();
        });
      }
    }
  ],
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        bienvenida: 'bienvenida.html',
        mapa: 'mapa.html',
        paises: 'paises.html',
        qqxassaxqq: 'qqxassaxqq.html',
        iaAprobacion: 'ia-aprobacion.html',
        nosotros: 'nosotros.html',
        noticias: 'noticias.html',
        noticiasPlus: 'noticias-plus.html',
        buscar: 'buscar.html',
        noticia: 'noticia.html',
        biblioteca: 'biblioteca.html',
        quienes: 'quienes-son-parte.html',
        ingresar: 'ingresar.html',
        cuenta: 'cuenta.html',
        contacto: 'contacto.html',
        faq: 'faq.html',
        panel: 'panel.html',
        terminos: 'terminos.html',
        terminosCondiciones: 'terminos-y-condiciones.html',
        privacidad: 'privacidad.html',
        cookies: 'cookies.html',
        moderacion: 'moderacion.html'
      }
    }
  },
  server: {
    port: 5173
  }
});
