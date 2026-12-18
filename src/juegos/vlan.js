// Juego U2: ¿Con qué etiqueta cruza el trunk? Etiqueta 802.1Q (CNP3, Virtual LANs). VLAN nativa y lista de VLAN
// permitidas: comportamiento de Cisco, a verificar en Packet Tracer (la lección VLAN lo avisa).
import { azar, elegir, mezclar } from '../nucleo.js';

// Puro. Qué pone en el trunk el switch que manda una trama de la VLAN v: null = no sale, 0 = sin etiqueta, n = VID n.
export const porTrunk = (v, { nativa, permitidas }) => (!permitidas.includes(v) ? null : v === nativa ? 0 : v);
// Puro. En qué VLAN la pone el switch que la recibe (null = la descarta).
export const alRecibir = (tag, { nativa, permitidas }) => { const v = tag === 0 ? nativa : tag; return permitidas.includes(v) ? v : null; };
export function cruzar(v, a, b) {
  const tag = porTrunk(v, a);
  return { tag, llega: tag == null ? null : alRecibir(tag, b) };
}

const VLANS = [1, 10, 20, 30, 40, 99];
const lista = (p) => p.join(', ');
const NO_SALE = 'No sale por el trunk: la VLAN no está permitida';
const etiqueta = (t) => (t === 0 ? 'Sin etiqueta' : `Con etiqueta, VID ${t}`);

export function armar(nivel) {
  const nativaA = elegir([1, 99]);
  const nativaB = nivel === 'dificil' ? elegir(VLANS.filter((x) => x !== nativaA)) : nativaA;
  const todas = [...VLANS];
  const recorte = () => VLANS.filter(() => azar(3) > 0);
  const permA = nivel === 'facil' ? todas : [...new Set([nativaA, ...recorte()])].sort((x, y) => x - y);
  const permB = nivel === 'dificil' ? [...new Set([nativaB, nativaA, ...recorte()])].sort((x, y) => x - y) : permA;
  // En difícil la VLAN preguntada suele ser la nativa de SW1: es donde se ve el desacuerdo
  const v = nivel === 'dificil' && azar(3) > 0 ? nativaA : elegir(nivel === 'facil' ? VLANS : [...permA, ...VLANS]);
  return { v, a: { nativa: nativaA, permitidas: permA }, b: { nativa: nativaB, permitidas: permB } };
}

function generar(nivel) {
  const { v, a, b } = armar(nivel), r = cruzar(v, a, b);
  const fila = (n, c) => `<tr><td>${n}</td><td>${c.nativa}</td><td>${lista(c.permitidas)}</td></tr>`;
  let html = `<p>Una PC en un puerto de acceso de la <strong>VLAN ${v}</strong> de SW1 manda una trama hacia SW2 por el trunk 802.1Q.</p>
<div class="table-wrap"><table><tr><th>Trunk en</th><th>VLAN nativa</th><th>VLAN permitidas</th></tr>${fila('SW1', a)}${fila('SW2', b)}</table></div>`;
  let opciones, ok;
  if (nivel !== 'dificil') {
    html += '<p>¿Cómo viaja la trama por el trunk?</p>';
    ok = r.tag == null ? NO_SALE : etiqueta(r.tag);
    const otra = elegir(VLANS.filter((x) => x !== v));
    // Siempre están las cuatro clases: con su VID, sin etiqueta, con otro VID y no sale
    opciones = mezclar([etiqueta(v === a.nativa ? otra : v), 'Sin etiqueta', etiqueta(v === a.nativa ? v : a.nativa), NO_SALE]);
  } else {
    html += '<p>¿En qué VLAN la recibe SW2?</p>';
    const nombre = (x) => (x == null ? 'En ninguna: no sale o SW2 la descarta' : `En la VLAN ${x}`);
    ok = nombre(r.llega);
    const cand = new Set([ok, nombre(v), nombre(b.nativa), nombre(a.nativa), nombre(null)]);
    for (const x of mezclar(VLANS)) if (cand.size < 4) cand.add(nombre(x));
    opciones = mezclar([...cand].slice(0, 5));
  }
  const correcta = opciones.indexOf(ok);
  const paso1 = r.tag == null ? `SW1 no deja salir la VLAN ${v} por el trunk: no está en su lista de permitidas.`
    : r.tag === 0 ? `La VLAN ${v} es la nativa de SW1: la trama sale <strong>sin etiqueta</strong>.` : `SW1 le pone la etiqueta 802.1Q con VID ${v}.`;
  const paso2 = r.tag == null ? '' : r.tag === 0
    ? ` SW2 recibe una trama sin etiqueta y la pone en <em>su</em> nativa, la ${b.nativa}${r.llega == null ? ', pero no la tiene permitida: la descarta' : ''}.${a.nativa !== b.nativa ? ' Las nativas no coinciden: el tráfico sin etiqueta salta de VLAN sin que ningún router lo decida.' : ''}`
    : ` SW2 lee el VID ${r.tag}${r.llega == null ? ', pero esa VLAN no está en su lista: la descarta' : ' y la pone en esa VLAN'}.`;
  return { html, opciones, correcta, explicacion: `<p>${paso1}${paso2}</p>` };
}

export const vlanJuego = {
  id: 'vlan-tag',
  titulo: '¿Con qué etiqueta cruza el trunk?',
  intro: 'Seguí una trama de una VLAN por un trunk 802.1Q: la nativa viaja sin etiqueta, las demás con su VID, y una VLAN que no está permitida no pasa. En fácil los dos switches coinciden en todo; en medio aparecen listas de VLAN permitidas; en difícil las nativas no coinciden.',
  niveles: [{ id: 'facil', nombre: 'Fácil' }, { id: 'medio', nombre: 'Medio' }, { id: 'dificil', nombre: 'Difícil' }],
  generar,
};
