// Juego U2: elegí el root bridge. Elección de raíz, puerto raíz y puertos designados con el orden de BPDU
// <raíz, costo, puente, puerto> de CNP3 (The Spanning Tree Protocol) y los costos recomendados por 802.1D que da esa sección.
import { azar, elegir, mezclar } from '../nucleo.js';

export const COSTOS = { '10 Mbps': 2000000, '100 Mbps': 200000, '1 Gbps': 20000, '10 Gbps': 2000 };

const macNum = (m) => parseInt(m.replace(/:/g, ''), 16);
// Negativo si el puente a tiene mejor (menor) identificador que b
export const compararId = (a, b) => a.prio - b.prio || macNum(a.mac) - macNum(b.mac);

// Puro. sws: { S1: { prio, mac } }, enlaces: [[a, b, costo]]. Los puertos de cada switch se numeran en el orden de los enlaces.
// Devuelve { raiz, costo: { sw: costo a la raíz }, rol: { 'S2>S3': 'raiz' | 'designado' | 'bloqueado' } }
export function calcular(sws, enlaces) {
  const ids = Object.keys(sws);
  const raiz = ids.reduce((a, b) => (compararId(sws[a], sws[b]) <= 0 ? a : b));
  const puerto = {}, cuenta = {};
  for (const [a, b] of enlaces) for (const [x, y] of [[a, b], [b, a]]) puerto[`${x}>${y}`] = cuenta[x] = (cuenta[x] || 0) + 1;
  // Costo a la raíz: Bellman-Ford sobre unos pocos nodos
  const costo = Object.fromEntries(ids.map((s) => [s, s === raiz ? 0 : Infinity]));
  for (let i = 0; i < ids.length; i++) for (const [a, b, c] of enlaces) { costo[b] = Math.min(costo[b], costo[a] + c); costo[a] = Math.min(costo[a], costo[b] + c); }
  // Vector de prioridad recibido en el puerto x>y: [costo por ahí, id del vecino, puerto del vecino, puerto propio]
  const vector = (x, y, c) => [costo[y] + c, sws[y], puerto[`${y}>${x}`], puerto[`${x}>${y}`]];
  const menor = (v, w) => v[0] - w[0] || compararId(v[1], w[1]) || v[2] - w[2] || v[3] - w[3];
  const rol = {};
  for (const x of ids) {
    if (x === raiz) continue;
    const vs = enlaces.flatMap(([a, b, c]) => (a === x ? [[b, vector(x, b, c)]] : b === x ? [[a, vector(x, a, c)]] : []));
    if (vs.length) rol[`${x}>${vs.reduce((m, v) => (menor(v[1], m[1]) < 0 ? v : m))[0]}`] = 'raiz';
  }
  // En cada enlace, el extremo con mejor BPDU <costo, puente, puerto> es designado; el otro, si no es raíz, se bloquea
  const bpdu = (x, y) => [costo[x], sws[x], puerto[`${x}>${y}`]];
  const mejor = (v, w) => v[0] - w[0] || compararId(v[1], w[1]) || v[2] - w[2];
  for (const [a, b] of enlaces) {
    const [d, o] = mejor(bpdu(a, b), bpdu(b, a)) < 0 ? [a, b] : [b, a];
    rol[`${d}>${o}`] = 'designado';
    rol[`${o}>${d}`] ||= 'bloqueado';
  }
  return { raiz, costo, rol };
}

const PRIOS = [32768, 32768, 32768, 28672, 24576, 36864];
const hex = () => azar(256).toString(16).padStart(2, '0');
function switches(n) {
  const macs = new Set();
  while (macs.size < n) macs.add(`00:1c:0e:${hex()}:${hex()}:00`);
  return Object.fromEntries([...macs].map((mac, i) => [`S${i + 1}`, { prio: elegir(PRIOS), mac }]));
}
const nombrePuerto = (k) => k.replace('>', ' hacia ');
const tablaSw = (sws) => `<div class="table-wrap"><table><thead><tr><th>Switch</th><th>Prioridad</th><th>MAC</th></tr></thead><tbody>${Object.entries(sws).map(([s, b]) => `<tr><td>${s}</td><td>${b.prio}</td><td><code>${b.mac}</code></td></tr>`).join('')}</tbody></table></div>`;

export function generar(nivel) {
  if (nivel === 'facil') {
    const sws = switches(3 + azar(3)), { raiz } = calcular(sws, []);
    const opciones = Object.keys(sws);
    const empate = Object.values(sws).filter((b) => b.prio === sws[raiz].prio).length > 1;
    return {
      html: `<p>Estos switches arrancan juntos con STP.</p>${tablaSw(sws)}<p><strong>¿Cuál queda como root bridge?</strong></p>`,
      opciones, correcta: opciones.indexOf(raiz),
      explicacion: `<p>Gana el identificador más chico: primero la prioridad y, si empatan, la MAC. ${raiz} tiene prioridad ${sws[raiz].prio}${empate ? ` y, entre los que empatan en prioridad, la MAC más baja (${sws[raiz].mac})` : ', la más baja'}.</p>`,
    };
  }
  // Triángulo con velocidades al azar; en difícil a veces un cuadrado
  const cuadrado = nivel === 'dificil' && azar(2);
  const sws = switches(cuadrado ? 4 : 3);
  const pares = cuadrado ? [['S1', 'S2'], ['S2', 'S3'], ['S3', 'S4'], ['S4', 'S1']] : [['S1', 'S2'], ['S2', 'S3'], ['S1', 'S3']];
  const vel = pares.map(() => elegir(['100 Mbps', '1 Gbps', '1 Gbps', '10 Gbps']));
  const enlaces = pares.map(([a, b], i) => [a, b, COSTOS[vel[i]]]);
  const { raiz, costo, rol } = calcular(sws, enlaces);
  const topo = `${tablaSw(sws)}<p>Enlaces: ${pares.map(([a, b], i) => `${a}–${b} a ${vel[i]} (costo ${COSTOS[vel[i]].toLocaleString('es-AR')})`).join(' · ')}.</p>`;
  const resumen = `<p>Root bridge: ${raiz}. Costo a la raíz: ${Object.entries(costo).map(([s, c]) => `${s} ${c.toLocaleString('es-AR')}`).join(', ')}.</p>
    <p>Puertos raíz: ${Object.keys(rol).filter((k) => rol[k] === 'raiz').map(nombrePuerto).join(', ')}. Bloqueado: ${Object.keys(rol).filter((k) => rol[k] === 'bloqueado').map(nombrePuerto).join(', ')}.</p>`;
  if (nivel === 'medio') {
    const x = elegir(Object.keys(sws).filter((s) => s !== raiz));
    const propios = Object.keys(rol).filter((k) => k.startsWith(`${x}>`));
    const correcto = nombrePuerto(propios.find((k) => rol[k] === 'raiz'));
    const opciones = mezclar([...propios.map(nombrePuerto), `Ninguno: ${x} es el root bridge`]);
    return {
      html: `<p>Tres switches en triángulo.</p>${topo}<p><strong>¿Cuál es el puerto raíz de ${x}?</strong></p>`,
      opciones, correcta: opciones.indexOf(correcto),
      explicacion: `<p>El puerto raíz es el de menor costo total hasta la raíz; si empatan, el que recibe el BPDU del vecino con menor identificador, y después el de menor número de puerto.</p>${resumen}`,
    };
  }
  const bloqueado = nombrePuerto(Object.keys(rol).find((k) => rol[k] === 'bloqueado'));
  const otros = Object.keys(rol).map(nombrePuerto).filter((p) => p !== bloqueado);
  const opciones = mezclar([bloqueado, ...mezclar(otros).slice(0, 3)]);
  return {
    html: `<p>${cuadrado ? 'Cuatro switches en anillo' : 'Tres switches en triángulo'}: hay un bucle y STP tiene que cortarlo.</p>${topo}<p><strong>¿Qué puerto queda bloqueado?</strong></p>`,
    opciones, correcta: opciones.indexOf(bloqueado),
    explicacion: `<p>En cada enlace, el extremo con mejor BPDU (menor costo a la raíz, después menor identificador de puente) es designado. El extremo que pierde y no es puerto raíz se bloquea.</p>${resumen}`,
  };
}

export const stpJuego = {
  id: 'stp',
  titulo: 'Elegí el root bridge',
  intro: 'Prioridad, MAC y costo de cada enlace. En fácil, quién es la raíz; en medio, el puerto raíz de un switch; en difícil, qué puerto se bloquea. Costos de 802.1D según CNP3.',
  niveles: [{ id: 'facil', nombre: 'Fácil' }, { id: 'medio', nombre: 'Medio' }, { id: 'dificil', nombre: 'Difícil' }],
  generar,
};
