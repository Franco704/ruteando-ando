// Plantillas de lab guiado y de tarea. Devuelven HTML; montarTareas() activa el conteo de criterios.
//
// Lab: { titulo, herramienta, sudo, verificar, enunciado, topologia, pasos: [{ titulo, html }], verificacion, solucion,
//        jeremy: [{ curso: 'CCNA' | 'ENCOR', dia, tema }] }
//   verificar: aviso para comandos sin fuente en la carpeta (ver AVISO).
// Tarea: { titulo, escenario, entregables: [], criterios: [], solucion }
import { $ } from '../nucleo.js';

const JEREMY = 'https://www.youtube.com/@JeremysITLab';
// verificar: true o 'pt' → comandos de IOS ("a verificar en Packet Tracer"); 'sin-fuente' → comandos de Linux u otros sin fuente
const AVISO = (que, tipo) => (tipo === 'sin-fuente'
  ? `<div class="note verificar sin-fuente"><p>${que} no tienen fuente en la carpeta de material: comprobalos con la ayuda del sistema (<code>man</code>) antes de darlos por buenos.</p></div>`
  : `<div class="note verificar"><p>${que} no tienen fuente en la carpeta de material: probalos en Packet Tracer antes de darlos por buenos.</p></div>`);

export const htmlLab = (l) => `
<h2>Lab guiado: ${l.titulo}</h2>
<p class="lab-meta"><span class="chip">${l.herramienta}</span>${l.sudo ? '<span class="chip">Necesita sudo</span>' : ''}</p>
${l.verificar ? AVISO('Los comandos de este lab', l.verificar) : ''}
<h3>Enunciado</h3>
${l.enunciado}
${l.topologia ? `<h3>Topología</h3><pre class="topologia" role="img" aria-label="Topología del lab">${l.topologia}</pre>` : ''}
<h3>Pasos</h3>
${l.pasos.map((p, i) => `<h4>${i + 1}. ${p.titulo}</h4>${p.html}`).join('')}
<h3>Verificación</h3>
${l.verificacion}
<details class="solution"><summary>Ver la solución</summary><div class="sol-body"><div class="sol-explain">${l.solucion}</div></div></details>
${l.jeremy?.length ? `<div class="note"><p><strong>Para practicar más:</strong> si seguís el curso gratuito de <a href="${JEREMY}" target="_blank" rel="noopener">Jeremy's IT Lab</a>, este tema aparece en ${l.jeremy.map((j) => `${j.curso} ${j.dia} (${j.tema})`).join(', ').replace(/, ([^,]*)$/, ' y $1')}.</p></div>` : ''}`;

// Cuerpo de la lección con el lab y los juegos en sus marcadores. Reemplazo con función: un $' o $& del contenido
// (comandos de shell) no se interpreta como patrón de reemplazo.
export const htmlCuerpo = (l) => l.body
  .replace('<!--lab-->', () => (l.lab ? htmlLab(l.lab) : ''))
  .replace('<!--juegos-->', () => (l.juegos?.length ? `<h2>Jugá</h2>${l.juegos.map((j) => `<div class="juego-mount" data-juego="${j}"></div>`).join('')}` : ''));

export const htmlTarea = (t) => `
<h2>Tarea: ${t.titulo}</h2>
<div class="tarea">
  <h3>Escenario</h3>
  ${t.escenario}
  <h3>Qué tenés que entregar</h3>
  <ol>${t.entregables.map((e) => `<li>${e}</li>`).join('')}</ol>
  <h3>Autocorrección</h3>
  <p class="sec-lede">Cuando termines, marcá lo que tu respuesta cumple. Recién después abrí la solución.</p>
  <ul class="criterios">${t.criterios.map((c) => `<li><label><input type="checkbox"> <span>${c}</span></label></li>`).join('')}</ul>
  <p class="criterios-cuenta" aria-live="polite"></p>
  <details class="solution"><summary>Ver una solución posible</summary><div class="sol-body"><div class="sol-explain">${t.solucion}</div></div></details>
</div>`;

export function montarTareas(raiz) {
  raiz.querySelectorAll('.tarea').forEach((t) => {
    const cajas = [...t.querySelectorAll('.criterios input')];
    const contar = () => {
      const n = cajas.filter((c) => c.checked).length;
      $('.criterios-cuenta', t).textContent = `${n} de ${cajas.length} criterios cumplidos${n === cajas.length ? ': muy bien.' : '.'}`;
    };
    t.addEventListener('change', contar);
    contar();
  });
}
