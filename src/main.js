// Ruteando Ando: armazón de Modulando Ando (barra, cajón, riel, dock) con rutas por hash: #/ y #/<lección>.
// Cada lección: cuerpo (con <!--lab--> y <!--juegos--> donde van esas partes), autoevaluación, tarea y fuentes.
import { UNIDADES, LECCIONES, unidad, leccionesDe } from './temario.js';
import { icono } from './iconos.js';
import { $, esc, norm, irA } from './nucleo.js';
import { APROBAR, completada, resumen, alCambiarProgreso } from './estudio/progreso.js';
import { montarCuestionario } from './estudio/cuestionario.js';
import { htmlLab, htmlTarea, montarTareas } from './estudio/plantillas.js';
import { montarJuego } from './juegos/marco.js';
import { JUEGOS } from './juegos/indice.js';
const rutaActual = () => decodeURIComponent(location.hash.replace(/^#\/?/, ''));

const main = $('#principal');
const cajon = $('#cajon');
const velo = $('#velo');
const botonMenu = $('#botonMenu');
const buscar = $('#buscar');
const escritorio = matchMedia('(min-width: 1024px)');
const REPO = 'https://github.com/Franco704/ruteando-ando';
const etiqueta = (u) => `Unidad ${u.n} · ${u.nivel}`;
const ids = (ls) => ls.map((l) => l.id);
const medidor = (r) => `<span class="mod-medidor" aria-hidden="true"><span style="width:${r.pct}%"></span></span>`;
const PIE = `<p class="licencia">Contenido bajo <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener">CC BY-SA 4.0</a>; código bajo <a href="${REPO}/blob/main/LICENSE" target="_blank" rel="noopener">MIT</a>. Escrito con palabras propias; cada lección cita sus fuentes.</p>`;

// ---------- Cajón ----------
function abrirMenu() {
  if (escritorio.matches) return;
  cajon.classList.add('abierto');
  cajon.inert = false;
  velo.hidden = false;
  document.body.classList.add('sin-scroll');
  document.querySelectorAll('[aria-controls="cajon"]').forEach((b) => b.setAttribute('aria-expanded', 'true'));
  $('#cerrarCajon').focus();
}
function cerrarMenu() {
  const estaba = cajon.classList.contains('abierto');
  cajon.classList.remove('abierto');
  cajon.inert = !escritorio.matches;
  velo.hidden = true;
  document.body.classList.remove('sin-scroll');
  document.querySelectorAll('[aria-controls="cajon"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  if (estaba && cajon.contains(document.activeElement)) botonMenu.focus();
}

// ---------- Índice de unidades, con buscador ----------
function pintarIndice() {
  const q = norm(buscar.value.trim());
  const actual = rutaActual();
  let html = '';
  for (const u of UNIDADES) {
    const ls = leccionesDe(u.n);
    const visibles = ls.filter((l) => !q || norm(`${l.title} ${l.keywords} ${u.title}`).includes(q));
    if (visibles.length) {
      html += `<details class="ind-mod" data-u="${u.u}" ${q || visibles.some((l) => l.id === actual) ? 'open' : ''}>
        <summary><span class="ind-tag">${etiqueta(u)}</span><span class="ind-tit">${u.title}</span><span class="ind-cuenta">${resumen(ids(ls)).hechas}/${ls.length}</span></summary>
        <ol>${visibles.map((l) => `<li><a class="ind-link${completada(l.id) ? ' hecha' : ''}" href="#/${l.id}" data-id="${l.id}"${l.id === actual ? ' aria-current="true"' : ''}>
          <span class="ind-n">${LECCIONES.indexOf(l) + 1}</span><span>${l.title}</span>${completada(l.id) ? '<span class="sr-only"> (completada)</span>' : ''}</a></li>`).join('')}</ol></details>`;
    } else if (!q || norm(u.title).includes(q)) {
      html += `<p class="ind-pendiente" data-u="${u.u}"><span class="ind-tag">${etiqueta(u)}</span>${u.title}: pendiente</p>`;
    }
  }
  const total = resumen(ids(LECCIONES));
  $('#indice').innerHTML = html ? `<section class="ind-parcial"><h2>Unidades<span>${total.hechas} de ${total.total} lecciones completadas</span></h2>
    <p class="ind-avance">${medidor(total)}<span class="sr-only">${total.pct} % completado</span></p>${html}</section>`
    : `<p class="ind-vacio">No hay temas con “${esc(buscar.value)}”. Probá con otra palabra.</p>`;
  document.querySelectorAll('.herramientas a, .dock a').forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#/' && actual === ''));
}

// ---------- Riel: secciones de la lección (pantallas anchas) ----------
let observador = null;
function pintarRiel() {
  const riel = $('#riel');
  observador?.disconnect();
  const hs = [...main.querySelectorAll('.lesson > .body > h2, .lesson > section > h2')];
  if (hs.length < 3) { riel.innerHTML = ''; return; }
  riel.innerHTML = `<p>En esta lección</p><ol>${hs.map((h) => `<li><a href="#${h.id}" data-target="${h.id}">${h.textContent}</a></li>`).join('')}</ol>`;
  const enlaces = new Map([...riel.querySelectorAll('a')].map((a) => [a.dataset.target, a]));
  observador = new IntersectionObserver((es) => es.forEach((en) => {
    if (!en.isIntersecting) return;
    enlaces.forEach((a) => a.removeAttribute('aria-current'));
    enlaces.get(en.target.id)?.setAttribute('aria-current', 'true');
  }), { rootMargin: '0px 0px -70% 0px' });
  hs.forEach((h) => observador.observe(h));
}

// ---------- Vistas ----------
function vistaInicio() {
  document.title = 'Ruteando Ando, guía de estudio de redes';
  const filas = UNIDADES.map((u) => {
    const ls = leccionesDe(u.n);
    if (!ls.length) return `<li data-u="${u.u}"><div class="mod pendiente"><span class="mod-tag">${etiqueta(u)}</span><span class="mod-tit">${u.title}</span><span class="mod-blurb">Pendiente: ${u.blurb}.</span></div></li>`;
    return `<li data-u="${u.u}"><a class="mod" href="#/${ls[0].id}"><span class="mod-tag">${etiqueta(u)}</span><span class="mod-tit">${u.title}</span>
      <span class="mod-blurb">${u.blurb[0].toUpperCase()}${u.blurb.slice(1)}.</span><span class="mod-estado">${medidor(resumen(ids(ls)))}<small>${resumen(ids(ls)).hechas} de ${ls.length} ${ls.length === 1 ? 'lección completada' : 'lecciones completadas'}</small></span></a></li>`;
  }).join('');
  main.innerHTML = `
    <article class="inicio">
      <section class="hero">
        <div class="hero-texto">
          <p class="hero-materia">Redes, del cable al SOC</p>
          <h1>Ruteando Ando</h1>
          <p class="lede">Trece unidades en tres niveles, de direccionamiento y switching a BGP, MPLS y monitoreo, y al final tres integradores y desafíos de captura. Cada lección sigue el mismo camino: el problema, cómo funciona, una captura real, los comandos, un lab guiado, la mirada del SOC y la RFC. Después, juegos para practicar, una autoevaluación que se corrige sola y una tarea abierta.</p>
          <div class="hero-acciones"><a class="btn primary" href="#/${LECCIONES[0].id}">Empezar con “${LECCIONES[0].title}”</a></div>
        </div>
      </section>
      <section class="parcial" aria-labelledby="t-unidades">
        <header class="parcial-cabeza">
          <h2 id="t-unidades">Unidades<span>N1 base, N2 intermedio, N3 avanzado</span></h2>
          <p>Las unidades sin lecciones todavía figuran como pendientes.</p>
        </header>
        <ul class="mods">${filas}</ul>
      </section>
      <section class="como" aria-labelledby="t-como">
        <h2 id="t-como">Cómo estudiar con esta guía</h2>
        <ol>
          <li>Leé el problema antes que la solución: cada protocolo existe porque algo no andaba.</li>
          <li>Abrí la captura en Wireshark y buscá vos lo que la lección describe.</li>
          <li>Hacé el lab con tus manos. Antes de cada comando, anticipá qué va a mostrar.</li>
          <li>Jugá hasta que la racha te salga sola en el nivel difícil.</li>
          <li>Hacé la autoevaluación: con ${APROBAR} % o más, la lección queda completada en este navegador.</li>
          <li>Resolvé la tarea por escrito, autocorregite con los criterios y recién después abrí la solución.</li>
        </ol>
        <p class="atajos">Atajos de teclado: <kbd>←</kbd> y <kbd>→</kbd> para moverte entre lecciones, <kbd>/</kbd> para buscar.</p>
      </section>
      <section class="otras"><div class="repo">
        <div><h2>El código está abierto</h2><p>Si encontrás un error, abrí un issue en el repositorio.</p></div>
        <a class="btn" href="${REPO}" target="_blank" rel="noopener">Ver el repositorio en GitHub</a>
      </div></section>
      ${PIE}
    </article>`;
}

function vistaLeccion(idx) {
  const l = LECCIONES[idx];
  const u = unidad(l.unidad);
  const prev = LECCIONES[idx - 1], next = LECCIONES[idx + 1];
  const deU = leccionesDe(u.n);
  document.body.dataset.unit = u.u;
  document.title = `${l.title}, Ruteando Ando`;
  main.innerHTML = `
    <article class="lesson">
      <header class="lesson-head">
        <p class="crumb"><span class="chip-parcial">${u.nivel}</span><a href="#/${deU[0].id}">Unidad ${u.n}: ${u.title}</a></p>
        <h1>${l.title}</h1>
        <p class="lesson-pos">Lección ${deU.indexOf(l) + 1} de ${deU.length} de la unidad</p>
      </header>
      <p class="tldr">${l.tldr}</p>
      <div class="goals"><p>Al terminar vas a poder:</p><ul>${l.goals.map((g) => `<li>${g}</li>`).join('')}</ul></div>
      <div class="body">${l.body
        .replace('<!--lab-->', l.lab ? htmlLab(l.lab) : '')
        .replace('<!--juegos-->', l.juegos?.length ? `<h2>Jugá</h2>${l.juegos.map((j) => `<div class="juego-mount" data-juego="${j}"></div>`).join('')}` : '')}</div>
      ${l.quiz?.length ? '<section class="check-sec" id="autoevaluacion"><h2>Autoevaluación</h2><p class="sec-lede">Elegí una respuesta: la corrección es inmediata y explica cada caso.</p><div class="quiz-mount"></div></section>' : ''}
      ${l.tarea ? `<section id="tarea">${htmlTarea(l.tarea)}</section>` : ''}
      <section class="sources" id="fuentes"><h2>Fuentes</h2><p class="sec-lede">De dónde sale cada parte de esta lección.</p>
        ${l.sources.map((s) => `<details class="source"><summary><span>${s.title}</span><span class="host">${s.ref}</span></summary>
          <div class="source-body"><ul>${s.points.map((p) => `<li>${p}</li>`).join('')}</ul>${s.url ? `<p><a href="${s.url}" target="_blank" rel="noopener">Abrir la fuente</a></p>` : ''}</div></details>`).join('')}
      </section>
      <nav class="pager" aria-label="Lecciones">
        ${prev ? `<a class="prev" href="#/${prev.id}"><small>Anterior</small><strong>${prev.title}</strong></a>` : '<a class="prev" href="#/"><small>Volver</small><strong>Inicio</strong></a>'}
        ${next ? `<a class="next" href="#/${next.id}"><small>Siguiente</small><strong>${next.title}</strong></a>` : '<span></span>'}
      </nav>
      ${PIE}
    </article>`;
  main.querySelectorAll('.lesson > .body > h2, .lesson > section > h2').forEach((h, i) => { if (!h.id) h.id = `s-${i}-${norm(h.textContent).replace(/[^a-z0-9]+/g, '-').slice(0, 40)}`; });
  main.querySelectorAll('.juego-mount').forEach((el) => montarJuego(el, JUEGOS[el.dataset.juego]));
  if (l.quiz?.length) montarCuestionario($('.quiz-mount', main), l);
  montarTareas(main);
}

function resolver() {
  const id = rutaActual();
  const idx = LECCIONES.findIndex((l) => l.id === id);
  delete document.body.dataset.unit;
  if (idx !== -1) vistaLeccion(idx); else vistaInicio();
  document.body.dataset.view = idx !== -1 ? 'leccion' : 'inicio';
  pintarRiel();
  pintarIndice();
  cerrarMenu();
  scrollTo(0, 0);
  main.focus({ preventScroll: true });
}

// ---------- Montaje ----------
botonMenu.innerHTML = icono('menu', 22);
$('#cerrarCajon').innerHTML = icono('cerrar', 22);
$('#botonTema').innerHTML = icono('luna', 20);
$('#herramientas').innerHTML = `<li><a href="#/">${icono('inicio', 18)}<span>Inicio</span></a></li>`;
$('#dock').innerHTML = `<a href="#/">${icono('inicio', 22)}<span>Inicio</span></a>
  <button type="button" aria-controls="cajon" aria-expanded="false" data-act="indice">${icono('indice', 22)}<span>Índice</span></button>`;

botonMenu.addEventListener('click', () => (cajon.classList.contains('abierto') ? cerrarMenu() : abrirMenu()));
$('#dock [data-act="indice"]').addEventListener('click', abrirMenu);
$('#cerrarCajon').addEventListener('click', cerrarMenu);
velo.addEventListener('click', cerrarMenu);
cajon.addEventListener('click', (e) => { if (e.target.closest('a')) cerrarMenu(); });
buscar.addEventListener('input', pintarIndice);
alCambiarProgreso(pintarIndice);
escritorio.addEventListener('change', cerrarMenu);
$('#botonTema').addEventListener('click', () => {
  const raiz = document.documentElement;
  const oscuro = raiz.dataset.theme ? raiz.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  raiz.dataset.theme = oscuro ? 'light' : 'dark';
  try { localStorage.setItem('ra-theme', raiz.dataset.theme); } catch {}
});

addEventListener('hashchange', resolver);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { cerrarMenu(); return; }
  if (e.target.closest('input, textarea, select, [contenteditable]') || e.altKey || e.ctrlKey || e.metaKey) return;
  const idx = LECCIONES.findIndex((l) => l.id === rutaActual());
  if (e.key === 'ArrowRight' && idx > -1 && idx < LECCIONES.length - 1) location.hash = `#/${LECCIONES[idx + 1].id}`;
  if (e.key === 'ArrowLeft' && idx > 0) location.hash = `#/${LECCIONES[idx - 1].id}`;
  if (e.key === '/') { e.preventDefault(); abrirMenu(); buscar.focus(); }
});
// Enlaces internos (#seccion, también los del riel): se desplazan sin tocar la ruta
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]:not([href^="#/"])');
  const destino = a && a.getAttribute('href').length > 1 && document.getElementById(a.getAttribute('href').slice(1));
  if (!destino) return;
  e.preventDefault();
  irA(destino);
});
resolver();
