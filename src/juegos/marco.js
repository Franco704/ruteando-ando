// Marco común de los juegos: elegir nivel, jugar rondas generadas al azar, racha y mejor racha por nivel.
// Un juego es { id, titulo, intro, niveles: [{ id, nombre }], generar(nivelId) → ronda }.
// Ronda: { html, explicacion, y una de dos formas de responder:
//   opciones: [texto], correcta: índice            → botones
//   validar: (texto) => bool, respuesta: texto,     → campo de texto (pista opcional: placeholder)
// }
import { $, esc } from '../nucleo.js';
import { mejorRacha, guardarRacha } from '../estudio/progreso.js';

export function montarJuego(el, juego) {
  let nivel = juego.niveles[0].id, racha = 0, jugadas = 0, aciertos = 0, ronda = null;
  el.classList.add('lab', 'juego');
  el.innerHTML = `
    <div class="lab-head"><span class="lab-kind">Juego</span><h3 class="lab-title">${juego.titulo}</h3></div>
    <p class="lab-intro">${juego.intro}</p>
    <div class="lab-body">
      <div class="lab-row"><div class="toggle" role="group" aria-label="Dificultad">${juego.niveles.map((n) => `<button type="button" data-nivel="${n.id}" aria-pressed="${n.id === nivel}">${n.nombre}</button>`).join('')}</div></div>
      <p class="j-marcador" aria-live="polite"></p>
      <div class="j-ronda"></div>
      <div class="j-respuesta"></div>
      <div class="j-fb" aria-live="polite"></div>
    </div>`;

  const marcador = () => {
    $('.j-marcador', el).innerHTML = `Racha <strong>${racha}</strong> · mejor racha en este nivel <strong>${mejorRacha(juego.id, nivel)}</strong> · ${aciertos} de ${jugadas} bien`;
  };

  function nueva() {
    ronda = juego.generar(nivel);
    $('.j-ronda', el).innerHTML = ronda.html;
    $('.j-fb', el).innerHTML = '';
    $('.j-respuesta', el).innerHTML = ronda.opciones
      ? `<div class="j-opciones">${ronda.opciones.map((o, i) => `<button class="btn" type="button" data-i="${i}">${o}</button>`).join('')}</div>`
      : `<form class="j-form"><label><span class="sr-only">Tu respuesta</span><input type="text" autocomplete="off" spellcheck="false" placeholder="${esc(ronda.placeholder || 'Tu respuesta')}"></label><button class="btn primary" type="submit">Comprobar</button></form>`;
    marcador();
  }

  function responder(ok, dada) {
    jugadas++; aciertos += ok;
    racha = ok ? racha + 1 : 0;
    const record = ok && guardarRacha(juego.id, nivel, racha);
    el.querySelectorAll('.j-respuesta button, .j-respuesta input').forEach((b) => { b.disabled = true; });
    if (ronda.opciones) {
      el.querySelectorAll('.j-opciones .btn').forEach((b) => {
        if (+b.dataset.i === ronda.correcta) b.classList.add('j-bien');
        else if (+b.dataset.i === dada) b.classList.add('j-mal');
      });
    }
    $('.j-fb', el).innerHTML = `<div class="note ${ok ? 'tip' : 'warn'}"><p><strong>${ok ? (record ? '¡Bien! Nueva mejor racha.' : '¡Bien!') : `No. La respuesta es: ${ronda.opciones ? ronda.opciones[ronda.correcta] : esc(ronda.respuesta)}.`}</strong></p>${ronda.explicacion}</div>
      <button class="btn primary j-otra" type="button">Otra ronda</button>`;
    marcador();
    $('.j-otra', el).focus();
  }

  el.addEventListener('click', (e) => {
    const n = e.target.closest('[data-nivel]');
    if (n) {
      nivel = n.dataset.nivel; racha = 0; jugadas = 0; aciertos = 0;
      el.querySelectorAll('[data-nivel]').forEach((b) => b.setAttribute('aria-pressed', b === n));
      nueva(); return;
    }
    const op = e.target.closest('.j-opciones .btn');
    if (op && !op.disabled) { responder(+op.dataset.i === ronda.correcta, +op.dataset.i); return; }
    if (e.target.closest('.j-otra')) nueva();
  });
  el.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('.j-form input', el).value.trim();
    if (v) responder(ronda.validar(v));
  });
  nueva();
}
