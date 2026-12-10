// Autoevaluación al final de cada lección: opción múltiple, corrección al responder cada pregunta
// con su explicación, y al responder todas el puntaje, que se guarda si mejora el anterior.
// Pregunta: { q, o: [opciones], a: índice correcto, e: explicación }. Las opciones se barajan.
import { $, mezclar } from '../nucleo.js';
import { APROBAR, puntaje, mejorDe, guardarPuntaje } from './progreso.js';

const LETRAS = 'ABCDEF';

export function montarCuestionario(el, leccion) {
  const qs = leccion.quiz;
  const orden = qs.map((q) => mezclar(q.o.map((_, i) => i)));
  const previo = mejorDe(leccion.id);
  el.innerHTML = `
    ${previo != null ? `<p class="sec-lede">Tu mejor resultado hasta ahora: <strong>${previo} %</strong>${previo >= APROBAR ? ' (lección completada)' : ''}.</p>` : ''}
    <ol class="quiz inline">${qs.map((q, n) => `
    <li class="q" data-n="${n}">
      <fieldset>
        <legend><span class="q-n">${n + 1}.</span> ${q.q}</legend>
        <div class="q-opts">${orden[n].map((i, k) => `
          <label class="opt"><input type="radio" name="q-${leccion.id}-${n}" value="${i}"><span class="opt-l" aria-hidden="true">${LETRAS[k]}</span><span class="opt-t">${q.o[i]}</span></label>`).join('')}
        </div>
        <div class="q-feedback" aria-live="polite"></div>
      </fieldset>
    </li>`).join('')}</ol>
    <div class="quiz-result" aria-live="polite"></div>`;

  let respondidas = 0, bien = 0;
  el.querySelectorAll('.q').forEach((li) => {
    li.addEventListener('change', (e) => {
      const q = qs[+li.dataset.n], elegida = +e.target.value, ok = elegida === q.a;
      respondidas++; bien += ok;
      li.classList.add(ok ? 'is-ok' : 'is-bad');
      li.querySelectorAll('.opt').forEach((lab) => {
        const input = $('input', lab), i = +input.value;
        if (i === q.a) lab.classList.add('right'); else if (i === elegida) lab.classList.add('wrong');
        input.disabled = true;
      });
      $('.q-feedback', li).innerHTML = `<p><strong>${ok ? 'Correcto.' : `Incorrecto: la respuesta es la ${LETRAS[orden[li.dataset.n].indexOf(q.a)]}.`}</strong> ${q.e}</p>`;
      if (respondidas === qs.length) terminar();
    });
  });

  function terminar() {
    const pct = puntaje(bien, qs.length);
    guardarPuntaje(leccion.id, pct);
    const C = 2 * Math.PI * 52, pasa = pct >= APROBAR;
    const res = $('.quiz-result', el);
    res.innerHTML = `
      <div class="score ${pasa ? 'pass' : 'fail'}">
        <svg class="ring" viewBox="0 0 120 120" role="img" aria-label="${pct} % de respuestas correctas"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52" style="--c:${C};stroke-dasharray:${C};stroke-dashoffset:${C * (1 - pct / 100)}"/><text x="60" y="69">${pct}%</text></svg>
        <p>${bien} de ${qs.length} correctas. ${pasa ? 'Lección completada.' : `Para completar la lección hace falta ${APROBAR} %: releé lo que fallaste y volvé a intentar.`}</p>
        <p><button class="btn" type="button">Hacer otro intento</button></p>
      </div>`;
    $('button', res).addEventListener('click', () => { montarCuestionario(el, leccion); el.scrollIntoView({ block: 'start' }); });
  }
}
