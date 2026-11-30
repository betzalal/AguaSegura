import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('../views/HomeView.vue'),
    meta: {
      title: 'Agua Segura · Centro de Monitoreo Hídrico de Sudamérica',
      activeNav: 'inicio',
      headerRevealOnScroll: true,
      showSubscribeBand: true
    }
  },
  {
    path: '/bienvenida',
    name: 'bienvenida',
    component: () => import('../views/BienvenidaView.vue'),
    meta: {
      title: 'Bienvenido a Agua Segura — El Observatorio y Alianza Hídrica de Sudamérica',
      activeNav: '',
      showSubscribeBand: true
    }
  },
  {
    path: '/mapa',
    name: 'mapa',
    component: () => import('../views/MapaView.vue'),
    meta: {
      title: 'Mapa del agua en Sudamérica y el mundo | Agua Segura',
      activeNav: 'mapa',
      showSubscribeBand: true
    }
  },
  {
    path: '/ubicar-proyecto',
    name: 'ubicar-proyecto',
    component: () => import('../views/UbicarProyectoView.vue'),
    meta: {
      title: 'Ubicar proyecto en el mapa | Agua Segura',
      activeNav: 'mapa',
      showSubscribeBand: false
    }
  },
  {
    path: '/paises',
    name: 'paises',
    component: () => import('../views/PaisesView.vue'),
    meta: {
      title: 'Países, Comparación Regional e Informe Semanal IA — Agua Segura',
      activeNav: 'paises',
      showSubscribeBand: true
    }
  },
  {
    path: '/noticias',
    name: 'noticias',
    component: () => import('../views/NoticiasView.vue'),
    meta: {
      title: 'Noticias del agua | Agua Segura',
      activeNav: 'noticias',
      showSubscribeBand: true
    }
  },
  {
    path: '/noticias+',
    name: 'noticias-plus-alias',
    component: () => import('../views/NoticiasPlusView.vue'),
    meta: {
      title: 'Noticias+ · Explorador de Historias Verificadas | Agua Segura',
      activeNav: 'noticias',
      showSubscribeBand: true
    }
  },
  {
    path: '/noticias-plus',
    name: 'noticias-plus',
    component: () => import('../views/NoticiasPlusView.vue'),
    meta: {
      title: 'Noticias+ · Explorador de Historias Verificadas | Agua Segura',
      activeNav: 'noticias',
      showSubscribeBand: true
    }
  },
  {
    path: '/noticia',
    name: 'noticia-query',
    component: () => import('../views/NoticiaView.vue'),
    meta: {
      title: 'Historia del Agua | Agua Segura',
      activeNav: 'noticias',
      showSubscribeBand: true
    }
  },
  {
    path: '/noticia/:slug',
    name: 'noticia-slug',
    component: () => import('../views/NoticiaView.vue'),
    meta: {
      title: 'Historia del Agua | Agua Segura',
      activeNav: 'noticias',
      showSubscribeBand: true
    }
  },
  {
    path: '/biblioteca',
    name: 'biblioteca',
    component: () => import('../views/BibliotecaView.vue'),
    meta: {
      title: 'Biblioteca del agua | Agua Segura',
      activeNav: 'biblioteca',
      showSubscribeBand: false
    }
  },
  {
    path: '/quienes-son-parte',
    name: 'quienes-son-parte',
    component: () => import('../views/QuienesSonParteView.vue'),
    meta: {
      title: 'Quiénes son parte | Agua Segura',
      activeNav: 'quienes',
      showSubscribeBand: true
    }
  },
  {
    path: '/nosotros',
    name: 'nosotros',
    component: () => import('../views/NosotrosView.vue'),
    meta: {
      title: 'Quiénes somos | Agua Segura',
      activeNav: 'nosotros',
      showSubscribeBand: true
    }
  },
  {
    path: '/buscar',
    name: 'buscar',
    component: () => import('../views/BuscarView.vue'),
    meta: {
      title: 'Buscador de Soluciones y Políticas Hídricas · Agua Segura',
      activeNav: 'buscar',
      showSubscribeBand: true
    }
  },
  {
    path: '/ingresar',
    name: 'ingresar',
    component: () => import('../views/IngresarView.vue'),
    meta: {
      title: 'Ingresar o Crear cuenta | Agua Segura',
      activeNav: '',
      showSubscribeBand: false
    }
  },
  {
    path: '/cuenta',
    name: 'cuenta',
    component: () => import('../views/CuentaView.vue'),
    meta: {
      title: 'Mi cuenta y Gestión de Privacidad | Agua Segura',
      activeNav: '',
      showSubscribeBand: false
    }
  },
  {
    path: '/admin',
    name: 'admin',
    component: () => import('../views/AdminMasterView.vue'),
    meta: {
      title: 'Consola de Administración Maestra | Agua Segura',
      activeNav: '',
      showSubscribeBand: false
    }
  },
  {
    path: '/panel',
    name: 'panel',
    component: () => import('../views/PanelView.vue'),
    meta: {
      title: 'Panel de Colaboradores y Editores | Agua Segura',
      activeNav: '',
      showSubscribeBand: false
    }
  },
  {
    path: '/post-editor',
    name: 'post-editor',
    component: () => import('../views/PostEditorView.vue'),
    meta: {
      title: 'Post Editor Universal · Crear Noticia, Proyecto, Política o Alerta | Agua Segura',
      activeNav: '',
      showSubscribeBand: false
    }
  },
  {
    path: '/contacto',
    name: 'contacto',
    component: () => import('../views/ContactoView.vue'),
    meta: {
      title: 'Contacto | Agua Segura',
      activeNav: '',
      showSubscribeBand: true
    }
  },
  {
    path: '/faq',
    name: 'faq',
    component: () => import('../views/FaqView.vue'),
    meta: {
      title: 'Preguntas Frecuentes (FAQ) | Agua Segura',
      activeNav: '',
      showSubscribeBand: true
    }
  },
  {
    path: '/ia-aprobacion',
    name: 'ia-aprobacion',
    component: () => import('../views/IaAprobacionView.vue'),
    meta: {
      title: 'Sala Oculta de Aprobación IA (Miércoles) — Dirección Agua Segura',
      activeNav: 'paises',
      showSubscribeBand: false
    }
  },
  {
    path: '/qqxassaxqq',
    name: 'qqxassaxqq',
    component: () => import('../views/IaAprobacionView.vue'),
    meta: {
      title: 'Control IA Miércoles (/qqxassaxqq) — Agua Segura',
      activeNav: 'paises',
      showSubscribeBand: false
    }
  },
  {
    path: '/privacidad',
    name: 'privacidad',
    component: () => import('../views/LegalView.vue'),
    props: { tipo: 'privacidad' },
    meta: {
      title: 'Política de Privacidad y Protección de Datos | Agua Segura',
      activeNav: '',
      showSubscribeBand: false
    }
  },
  {
    path: '/terminos',
    name: 'terminos',
    component: () => import('../views/LegalView.vue'),
    props: { tipo: 'terminos' },
    meta: {
      title: 'Términos de Uso | Agua Segura',
      activeNav: '',
      showSubscribeBand: false
    }
  },
  {
    path: '/terminos-y-condiciones',
    name: 'terminos-y-condiciones',
    component: () => import('../views/LegalView.vue'),
    props: { tipo: 'terminos-y-condiciones' },
    meta: {
      title: 'Términos y Condiciones | Agua Segura',
      activeNav: '',
      showSubscribeBand: false
    }
  },
  {
    path: '/cookies',
    name: 'cookies',
    component: () => import('../views/LegalView.vue'),
    props: { tipo: 'cookies' },
    meta: {
      title: 'Política de Cookies | Agua Segura',
      activeNav: '',
      showSubscribeBand: false
    }
  },
  {
    path: '/moderacion',
    name: 'moderacion',
    component: () => import('../views/LegalView.vue'),
    props: { tipo: 'moderacion' },
    meta: {
      title: 'Política de Moderación y Fuentes | Agua Segura',
      activeNav: '',
      showSubscribeBand: false
    }
  },

  // Redirects de compatibilidad para rutas antiguas .html
  { path: '/index.html', redirect: (to) => ({ path: '/', query: to.query, hash: to.hash }) },
  { path: '/bienvenida.html', redirect: (to) => ({ path: '/bienvenida', query: to.query, hash: to.hash }) },
  { path: '/mapa.html', redirect: (to) => ({ path: '/mapa', query: to.query, hash: to.hash }) },
  { path: '/paises.html', redirect: (to) => ({ path: '/paises', query: to.query, hash: to.hash }) },
  { path: '/noticias.html', redirect: (to) => ({ path: '/noticias', query: to.query, hash: to.hash }) },
  { path: '/noticias-plus.html', redirect: (to) => ({ path: '/noticias-plus', query: to.query, hash: to.hash }) },
  { path: '/noticia.html', redirect: (to) => ({ path: '/noticia', query: to.query, hash: to.hash }) },
  { path: '/biblioteca.html', redirect: (to) => ({ path: '/biblioteca', query: to.query, hash: to.hash }) },
  { path: '/quienes-son-parte.html', redirect: (to) => ({ path: '/quienes-son-parte', query: to.query, hash: to.hash }) },
  { path: '/nosotros.html', redirect: (to) => ({ path: '/nosotros', query: to.query, hash: to.hash }) },
  { path: '/buscar.html', redirect: (to) => ({ path: '/buscar', query: to.query, hash: to.hash }) },
  { path: '/ingresar.html', redirect: (to) => ({ path: '/ingresar', query: to.query, hash: to.hash }) },
  { path: '/cuenta.html', redirect: (to) => ({ path: '/cuenta', query: to.query, hash: to.hash }) },
  { path: '/admin.html', redirect: (to) => ({ path: '/admin', query: to.query, hash: to.hash }) },
  { path: '/panel.html', redirect: (to) => ({ path: '/panel', query: to.query, hash: to.hash }) },
  { path: '/post-editor.html', redirect: (to) => ({ path: '/post-editor', query: to.query, hash: to.hash }) },
  { path: '/contacto.html', redirect: (to) => ({ path: '/contacto', query: to.query, hash: to.hash }) },
  { path: '/faq.html', redirect: (to) => ({ path: '/faq', query: to.query, hash: to.hash }) },
  { path: '/ia-aprobacion.html', redirect: (to) => ({ path: '/ia-aprobacion', query: to.query, hash: to.hash }) },
  { path: '/qqxassaxqq.html', redirect: (to) => ({ path: '/qqxassaxqq', query: to.query, hash: to.hash }) },
  { path: '/privacidad.html', redirect: (to) => ({ path: '/privacidad', query: to.query, hash: to.hash }) },
  { path: '/terminos.html', redirect: (to) => ({ path: '/terminos', query: to.query, hash: to.hash }) },
  { path: '/terminos-y-condiciones.html', redirect: (to) => ({ path: '/terminos-y-condiciones', query: to.query, hash: to.hash }) },
  { path: '/cookies.html', redirect: (to) => ({ path: '/cookies', query: to.query, hash: to.hash }) },
  { path: '/moderacion.html', redirect: (to) => ({ path: '/moderacion', query: to.query, hash: to.hash }) },

  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (to.hash) return { el: to.hash, behavior: 'smooth' };
    return { top: 0 };
  }
});

router.afterEach((to) => {
  const title = to.meta?.title as string | undefined;
  if (title) {
    document.title = title;
  }
});

export default router;
