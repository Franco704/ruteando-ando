// Juego U1: subnetting a mano. Dirección y prefijo al azar; se pide red, broadcast, rango, hosts o máscara.
// El método del salto (256 − octeto de la máscara) es la cuenta del AND de Systems Approach §3.3.5 hecha de a un octeto.
import { azar, elegir } from '../nucleo.js';
import { subred } from './ipv4.js';

const PREGUNTAS = {
  red: 'la dirección de red', broadcast: 'la dirección de broadcast', primero: 'el primer host usable',
  ultimo: 'el último host usable', hosts: 'la cantidad de hosts usables', mascara: 'la máscara en decimal con puntos',
};
const RANGO = { facil: [25, 30], medio: [17, 24], dificil: [9, 16] };

function ipAzar() {
  let a; do a = 1 + azar(223); while (a === 127);
  return [a, azar(256), azar(256), azar(256)].join('.');
}

export function generar(nivel) {
  const [min, max] = RANGO[nivel];
  const p = min + azar(max - min + 1), ip = ipAzar(), s = subred(ip, p);
  const que = elegir(Object.keys(PREGUNTAS).filter((k) => nivel !== 'facil' || k !== 'mascara'));
  const respuesta = String(s[que]);
  // El octeto donde corta la máscara: ahí está toda la cuenta
  const k = Math.floor((p - 1) / 8), bits = p - 8 * k, salto = 2 ** (8 - bits);
  const o = +ip.split('.')[k], base = Math.floor(o / salto) * salto;
  return {
    html: `<p>Un host tiene la dirección <code>${ip}/${p}</code>. <strong>¿Cuál es ${PREGUNTAS[que]}?</strong></p>`,
    placeholder: que === 'hosts' ? 'un número' : 'por ejemplo 10.1.2.0',
    respuesta,
    validar: (t) => (que === 'hosts' ? t.replace(/[.\s]/g, '') : t.replace(/\s/g, '')) === respuesta,
    explicacion: `<p>/${p} = <code>${s.mascara}</code>. Corta en el octeto ${k + 1}: ahí la máscara deja ${bits} bit${bits > 1 ? 's' : ''} de red, así que el salto es 2<sup>${8 - bits}</sup> = ${salto}.</p>
      <p>Las subredes arrancan en múltiplos de ${salto} en ese octeto. ${o} cae en la que empieza en ${base}: red <code>${s.red}</code>, broadcast <code>${s.broadcast}</code> (la siguiente red menos uno).</p>
      <p>Hosts usables: <code>${s.primero}</code> a <code>${s.ultimo}</code>, 2<sup>${32 - p}</sup> − 2 = ${s.hosts.toLocaleString('es-AR')}.</p>`,
  };
}

export const subnettingJuego = {
  id: 'subnetting',
  titulo: 'Subnetting a mano',
  intro: 'Dirección y prefijo al azar. Escribí lo que se pide, sin calculadora. En fácil la máscara corta en el cuarto octeto (/25 a /30), en medio en el tercero (/17 a /24) y en difícil en el segundo (/9 a /16).',
  niveles: [{ id: 'facil', nombre: 'Fácil: /25–/30' }, { id: 'medio', nombre: 'Medio: /17–/24' }, { id: 'dificil', nombre: 'Difícil: /9–/16' }],
  generar,
};
