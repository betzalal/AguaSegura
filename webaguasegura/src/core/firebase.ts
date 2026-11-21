/**
 * ============================================================================
 * ARCHIVO: src/core/firebase.ts
 * PROPOSITO: Configuración base de Firebase y conmutador entre modo Local
 *            (datos generados con persistencia en navegador mientras se termina
 *            la BD real) y modo Firestore Producción.
 *            Pasa a Vue.js sin cambios.
 * ============================================================================
 */

export interface FirebaseEnvConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  useMockDatabase: boolean;
}

export const firebaseConfig: FirebaseEnvConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDemoKey-AguaSegura2026',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'aguasegura-org.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'aguasegura-org',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'aguasegura-org.appspot.com',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '100000000000',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:100000000000:web:aguasegura2026',
  // Mientras la base de datos se está creando, funciona con el motor reactivo local
  useMockDatabase: import.meta.env.VITE_USE_MOCK_DB !== 'false'
};

/**
 * Sanitizador de HTML básico contra XSS (equivalente ligero a DOMPurify)
 * para limpiar el cuerpo de las noticias e historias antes de inyectarlas.
 */
export function sanitizarHtml(dirtyHtml: string): string {
  if (!dirtyHtml) return '';
  const template = document.createElement('template');
  template.innerHTML = dirtyHtml;

  const forbiddenTags = ['script', 'iframe', 'object', 'embed', 'form', 'style'];
  forbiddenTags.forEach((tag) => {
    template.content.querySelectorAll(tag).forEach((el) => el.remove());
  });

  template.content.querySelectorAll('*').forEach((el) => {
    Array.from(el.attributes).forEach((attr) => {
      if (attr.name.toLowerCase().startsWith('on') || attr.value.toLowerCase().includes('javascript:')) {
        el.removeAttribute(attr.name);
      }
    });
  });

  return template.innerHTML;
}

/**
 * Escapa texto plano para evitar inyección en atributos o interpolaciones HTML.
 */
export function escaparTexto(str: string | undefined | null): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

