// Juego U9: Mejor ruta BGP. El proceso de decisión sigue RFC 4271: §9.1.2 (rutas con NEXT_HOP no resoluble fuera;
// grado de preferencia = LOCAL_PREF) y §9.1.2.2 a–g (AS_PATH más corto con AS_SET = 1, ORIGIN más bajo, MED solo entre
// rutas del mismo AS vecino, EBGP sobre IBGP, menor costo interior, menor BGP Identifier, menor dirección del par).
// No incluye "weight" ni otros pasos propios de fabricantes. ASN y direcciones de documentación (RFC 5398 y 5737).
import { azar, elegir } from '../nucleo.js';

const ORIGEN = { IGP: 0, EGP: 1, INCOMPLETE: 2 };
// Largo del AS_PATH: cada AS_SET (un array dentro del camino) cuenta 1.
export const largo = (camino) => camino.length;
const vecino = (r) => (r.ibgp && !r.camino.length ? 'local' : Array.isArray(r.camino[0]) ? r.camino[0][0] : r.camino[0]);
const ip = (s) => s.split('.').reduce((a, b) => a * 256 + Number(b), 0);

// Puro: devuelve { gana (índice), pasos: [{ paso, quedan: [índices] }] }.
// Ruta: { lp, camino, origen, med?, ibgp, costo, rid, par, resoluble? }
export function mejorRuta(rutas) {
  let c = rutas.map((r, i) => i);
  const pasos = [];
  const filtrar = (paso, f) => { const n = f(c); if (n.length !== c.length) pasos.push({ paso, quedan: n }); c = n; };
  const minimo = (paso, v) => filtrar(paso, (cs) => { const m = Math.min(...cs.map(v)); return cs.filter((i) => v(i) === m); });
  filtrar('nexthop', (cs) => cs.filter((i) => rutas[i].resoluble !== false));
  if (c.length > 1) minimo('lp', (i) => -rutas[i].lp);
  if (c.length > 1) minimo('aspath', (i) => largo(rutas[i].camino));
  if (c.length > 1) minimo('origen', (i) => ORIGEN[rutas[i].origen]);
  if (c.length > 1) filtrar('med', (cs) => cs.filter((m) => !cs.some((n) => vecino(rutas[n]) === vecino(rutas[m]) && (rutas[n].med ?? 0) < (rutas[m].med ?? 0))));
  if (c.length > 1 && c.some((i) => !rutas[i].ibgp)) filtrar('ebgp', (cs) => cs.filter((i) => !rutas[i].ibgp));
  if (c.length > 1) minimo('costo', (i) => rutas[i].costo);
  if (c.length > 1) minimo('rid', (i) => ip(rutas[i].rid));
  if (c.length > 1) minimo('par', (i) => ip(rutas[i].par));
  return { gana: c[0], pasos };
}

const RAZON = {
  nexthop: 'se descartan las rutas cuyo NEXT_HOP no se puede alcanzar (RFC 4271 §9.1.2.1)',
  lp: 'gana la LOCAL_PREF más alta',
  aspath: 'gana el AS_PATH más corto (un AS_SET cuenta como 1)',
  origen: 'gana el ORIGIN más bajo: IGP, después EGP, después INCOMPLETE',
  med: 'entre rutas del mismo AS vecino, gana el MED más bajo (sin MED cuenta como 0); entre AS distintos no se compara',
  ebgp: 'las rutas aprendidas por eBGP le ganan a las de iBGP',
  costo: 'gana el menor costo interior hasta el NEXT_HOP',
  rid: 'gana el menor BGP Identifier (router ID) del que la mandó',
  par: 'gana la menor dirección del vecino',
};
const LETRAS = 'ABCDE';
const caminoTxt = (c) => (c.length ? c.map((x) => (Array.isArray(x) ? `{${x.join(',')}}` : x)).join(' ') : '(vacío: originada en el propio AS)');

// Genera rutas que empatan hasta un paso elegido y se separan ahí, más ruido en pasos posteriores.
const VECINOS = [64501, 64502, 64503, 64510];
function base(n) {
  const lp = elegir([100, 100, 150, 200]);
  return Array.from({ length: n }, (_, i) => {
    const v = VECINOS[i % VECINOS.length];
    return { lp, camino: [v, elegir([64496, 64497, 64499])], origen: 'IGP', med: undefined, ibgp: false, costo: 10, rid: `192.0.2.${10 + i}`, par: `198.51.100.${1 + 2 * i}`, resoluble: true };
  });
}

const PASOS_NIVEL = {
  facil: ['lp', 'aspath'],
  medio: ['lp', 'aspath', 'origen', 'med', 'ebgp'],
  dificil: ['nexthop', 'aspath', 'med', 'ebgp', 'costo', 'rid', 'medtrampa', 'asset'],
};

export function armar(nivel) {
  const paso = elegir(PASOS_NIVEL[nivel]);
  const n = nivel === 'facil' ? 2 + azar(2) : 3;
  const r = base(n);
  const k = azar(n); // la que debería ganar
  const otro = (i) => i !== k;
  switch (paso) {
    case 'lp': r.forEach((x, i) => { x.lp = i === k ? 200 : elegir([50, 100, 150]); x.camino = i === k ? [...x.camino, 64511, 64498] : x.camino; }); break;
    case 'aspath': r.forEach((x, i) => { if (otro(i)) x.camino = [...x.camino, 64498, ...(azar(2) ? [64505] : [])]; else if (nivel !== 'facil') x.origen = 'INCOMPLETE'; }); break;
    case 'origen': r.forEach((x, i) => { x.origen = i === k ? 'IGP' : elegir(['EGP', 'INCOMPLETE']); if (i === k) x.costo = 50; }); break;
    case 'med': r.forEach((x, i) => { x.camino = [64501, x.camino[1]]; x.med = i === k ? 10 : 20 + 10 * i; if (i === k) x.costo = 40; }); break;
    case 'ebgp': r.forEach((x, i) => { x.ibgp = i !== k; if (x.ibgp) x.costo = 5; else x.costo = 30; }); break;
    case 'costo': r.forEach((x, i) => { x.ibgp = true; x.costo = i === k ? 10 : 20 + 5 * i; }); break;
    case 'rid': r.forEach((x, i) => { x.rid = i === k ? '192.0.2.1' : `192.0.2.${50 + i}`; }); break;
    case 'nexthop': r.forEach((x, i) => { if (i !== k) { x.resoluble = i % 2 === 0 ? false : x.resoluble; if (x.resoluble) x.camino = [...x.camino, 64498]; else x.lp = 300; } }); break;
    case 'medtrampa': // la ganadora tiene el MED más alto, pero cada ruta viene de otro AS vecino: el MED no se compara
      r.forEach((x, i) => { x.camino = [VECINOS[i], 64497]; x.med = i === k ? 100 : 5 * (i + 1); x.costo = i === k ? 5 : 20; }); break;
    case 'asset': r.forEach((x, i) => { x.camino = i === k ? [x.camino[0], [64496, 64497, 64499]] : [x.camino[0], 64498, 64499]; }); break;
  }
  return { rutas: r, paso, k };
}

function generar(nivel) {
  const { rutas } = armar(nivel);
  const { gana, pasos } = mejorRuta(rutas);
  const ver = { med: rutas.some((x) => x.med != null), costo: nivel !== 'facil', nh: rutas.some((x) => x.resoluble === false) };
  const filas = rutas.map((x, i) => `<tr><td>${LETRAS[i]}</td><td>${x.ibgp ? 'iBGP' : 'eBGP'}</td><td>${x.lp}</td><td><code>${caminoTxt(x.camino)}</code></td><td>${x.origen}</td>${ver.med ? `<td>${x.med ?? '—'}</td>` : ''}${ver.costo ? `<td>${x.costo}</td><td>${x.rid}</td>` : ''}${ver.nh ? `<td>${x.resoluble === false ? 'no' : 'sí'}</td>` : ''}</tr>`).join('');
  const cab = `<tr><th>Ruta</th><th>Sesión</th><th>LOCAL_PREF</th><th>AS_PATH</th><th>ORIGIN</th>${ver.med ? '<th>MED</th>' : ''}${ver.costo ? '<th>Costo IGP</th><th>Router ID</th>' : ''}${ver.nh ? '<th>NEXT_HOP alcanzable</th>' : ''}</tr>`;
  const decide = pasos.at(-1);
  return {
    html: `<p>Tu router (AS 64500) aprendió estas rutas hacia <code>203.0.113.0/24</code>. ¿Cuál elige el proceso de decisión de BGP?</p><div class="table-wrap"><table>${cab}${filas}</table></div>`,
    opciones: rutas.map((_, i) => `Ruta ${LETRAS[i]}`), correcta: gana,
    explicacion: `<ol>${pasos.map((p) => `<li>${RAZON[p.paso]}: quedan ${p.quedan.map((i) => LETRAS[i]).join(', ')}.</li>`).join('')}</ol><p>Decide el paso “${RAZON[decide.paso]}”. Los pasos se aplican en orden y el proceso termina cuando queda una sola ruta: lo que viene después no importa.</p>`,
  };
}

export const bgpJuego = {
  id: 'bgp-mejor-ruta',
  titulo: 'Mejor ruta BGP',
  intro: 'Llegan varias rutas al mismo prefijo con atributos distintos. Aplicá el proceso de decisión de RFC 4271 en orden: NEXT_HOP alcanzable, LOCAL_PREF, largo del AS_PATH, ORIGIN, MED (solo del mismo AS vecino), eBGP sobre iBGP, costo interior, router ID. En fácil decide LOCAL_PREF o AS_PATH; en medio entran ORIGIN, MED y eBGP; en difícil, NEXT_HOP inalcanzable, AS_SET, MED de AS distintos y desempates finales.',
  niveles: [{ id: 'facil', nombre: 'Fácil' }, { id: 'medio', nombre: 'Medio' }, { id: 'dificil', nombre: 'Difícil' }],
  generar,
};
