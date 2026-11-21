/**
 * ============================================================================
 * ARCHIVO: src/components/acordeon.ts
 * PROPOSITO: Acordeón reutilizable con las 15 preguntas frecuentes oficiales
 *            del Documento Maestro (Parte 1.5 Bloque 8) y enlaces reales.
 * ============================================================================
 */

import './acordeon.css';

export interface FaqItem {
  pregunta: string;
  respuestaHtml: string;
}

export const PREGUNTAS_FRECUENTES_OFICIALES: FaqItem[] = [
  {
    pregunta: '1. ¿Qué es Agua Segura?',
    respuestaHtml:
      'Es un portal que reúne proyectos, políticas e historias sobre el agua, con un <a href="/mapa.html">mapa interactivo</a> para explorarlos país por país.'
  },
  {
    pregunta: '2. ¿Cómo uso el mapa?',
    respuestaHtml:
      'Elige una capa (<strong>Proyectos</strong> o <strong>Políticas</strong>) en la página <a href="/mapa.html">Mapa</a>, acércate a un país o haz clic en un círculo con número. Cuando llegues a un punto, verás su imagen y un título que te lleva a la historia completa.'
  },
  {
    pregunta: '3. ¿Qué diferencia hay entre un proyecto y una política?',
    respuestaHtml:
      'Un <strong>proyecto</strong> es una acción concreta en un lugar, como una planta de tratamiento o un sistema de cosecha de lluvia. Una <strong>política</strong> es una norma, un plan o un programa que respalda o regula esas acciones.'
  },
  {
    pregunta: '4. ¿Qué significa la barra de adopción?',
    respuestaHtml:
      'Muestra en qué punto está cada país frente a una idea. <strong>Izquierda:</strong> no la aplica ni la analiza (Nivel 0). <strong>Centro:</strong> la analiza o la prueba (Niveles 1 y 2). <strong>Derecha:</strong> la aplica o ya la mejoró (Niveles 3 y 4).'
  },
  {
    pregunta: '5. ¿Quién puede publicar en el mapa?',
    respuestaHtml:
      'Cualquier persona puede <a href="/ingresar.html">crear una cuenta</a>. Para publicar se necesita el rol de <strong>colaborador de país</strong>, que nuestro equipo revisa y aprueba.'
  },
  {
    pregunta: '6. ¿Cómo me vuelvo colaborador de mi país?',
    respuestaHtml:
      'Crea tu cuenta en <a href="/ingresar.html">Ingresar</a>, entra a <a href="/cuenta.html">Mi cuenta</a> y pulsa <strong>"Solicitar rol de colaborador"</strong>. Cuéntanos quién eres, qué institución representas (si aplica) y de qué país. Te respondemos por correo.'
  },
  {
    pregunta: '7. ¿Cómo verifican la información?',
    respuestaHtml:
      'Cada proyecto o política pasa por revisión editorial antes de publicarse y debe incluir fuentes verificables. Si encuentras un error, usa el botón <strong>"Reportar un error"</strong> en la ficha de la historia o en <a href="/contacto.html?motivo=error_ficha">Contacto</a>.'
  },
  {
    pregunta: '8. ¿Tiene costo usar Agua Segura?',
    respuestaHtml:
      'La mayoría de los recursos, como artículos, <a href="/mapa.html">mapa</a> y <a href="/biblioteca.html">biblioteca</a>, son gratuitos. Algunos servicios personalizados, como consultoría técnica, pueden tener costo.'
  },
  {
    pregunta: '9. ¿Mi institución puede ser parte?',
    respuestaHtml:
      'Sí. Damos la bienvenida a toda institución que quiera contribuir a conservar el agua y garantizar su acceso. Regístrate en la página <a href="/quienes-son-parte.html#registrar-organizacion">Quiénes son parte</a>.'
  },
  {
    pregunta: '10. ¿Cómo puedo involucrar a mi empresa?',
    respuestaHtml:
      'Las empresas son clave en la gestión sostenible del agua. Podemos orientarte para aplicar prácticas de uso eficiente, reducir tu huella hídrica y participar en proyectos comunitarios. Escríbenos desde <a href="/contacto.html?motivo=empresa">Contacto</a>.'
  },
  {
    pregunta: '11. ¿Cómo reporto un problema de agua en mi comunidad?',
    respuestaHtml:
      'Escríbenos desde el <a href="/contacto.html?motivo=reporte">formulario de contacto</a> con los detalles del problema. Nuestro equipo te responderá para explorar soluciones. <strong>Importante:</strong> Agua Segura no es un servicio de emergencias; si hay riesgo inmediato, llama a las autoridades locales.'
  },
  {
    pregunta: '12. ¿Ofrecen consultorías?',
    respuestaHtml:
      'Sí. Nuestro equipo puede ayudarte a encontrar soluciones para tu situación particular. <a href="/contacto.html?motivo=consultoria">Contáctanos</a> para programar una consulta.'
  },
  {
    pregunta: '13. ¿Qué impacto tiene el cambio climático en las fuentes de agua?',
    respuestaHtml:
      'Altera los patrones de lluvia, reduce los glaciares andinos y aumenta la frecuencia de sequías e inundaciones, lo que pone en riesgo la cantidad y la calidad del agua en muchas regiones de Sudamérica.'
  },
  {
    pregunta: '14. ¿Puedo usar los datos y textos de Agua Segura?',
    respuestaHtml:
      'Sí, bajo licencia abierta <strong>Creative Commons BY 4.0</strong> con atribución a <em>aguasegura.org</em> y citando la fuente original de cada registro. Consulta nuestros <a href="/terminos.html">Términos de uso</a>.'
  },
  {
    pregunta: '15. ¿Cómo puedo apoyar?',
    respuestaHtml:
      'Puedes apoyar difundiendo las soluciones que funcionan, sumando a tu organización en <a href="/quienes-son-parte.html">Quiénes son parte</a> o escribiéndonos en <a href="/contacto.html">Contacto</a> para alianzas y donaciones institucionales.'
  }
];

export function renderAcordeonFaq(items: FaqItem[] = PREGUNTAS_FRECUENTES_OFICIALES): string {
  return `
    <div class="as-accordion" data-faq-accordion>
      ${items
        .map(
          (item, idx) => `
        <div class="as-accordion__item ${idx === 0 ? 'is-open' : ''}">
          <button type="button" class="as-accordion__trigger" aria-expanded="${idx === 0 ? 'true' : 'false'}">
            <span>${item.pregunta}</span>
            <span class="as-accordion__icon">+</span>
          </button>
          <div class="as-accordion__content">
            <p>${item.respuestaHtml}</p>
          </div>
        </div>
      `
        )
        .join('')}
    </div>
  `;
}

export function bindAcordeonEvents(contenedor: ParentNode = document): void {
  contenedor.querySelectorAll('[data-faq-accordion]').forEach((accordion) => {
    accordion.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      const trigger = target.closest('.as-accordion__trigger');
      if (!trigger) return;
      const item = trigger.closest('.as-accordion__item');
      if (!item) return;

      const isOpen = item.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  });
}

