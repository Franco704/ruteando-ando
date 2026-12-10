// Juegos U4. Notación de RFC 4291 §2.2 (ceros a la izquierda opcionales, "::" una sola vez) e identificador
// EUI-64 modificado de RFC 4291 Apéndice A (invertir el bit U/L e insertar fffe en el medio).
import { azar, elegir } from '../nucleo.js';

// shortcut: no acepta la forma con IPv4 al final (x:x:x:x:x:x:d.d.d.d); si un juego la necesita, agregarla acá.
export function expandir(txt) {
  const t = String(txt).trim().toLowerCase();
  if (!/^[0-9a-f:]+$/.test(t) || t.split('::').length > 2) return null;
  const parte = (s) => (s === '' ? [] : s.split(':'));
  const [a, b] = t.split('::');
  const izq = parte(a), der = b === undefined ? null : parte(b);
  const grupos = der === null ? izq : [...izq, ...Array(8 - izq.length - der.length).fill('0'), ...der];
  if (grupos.length !== 8 || (der !== null && izq.length + der.length > 7)) return null;
  if (!grupos.every((g) => /^[0-9a-f]{1,4}$/.test(g))) return null;
  return grupos.map((g) => parseInt(g, 16));
}

export const completa = (gs) => gs.map((g) => g.toString(16).padStart(4, '0')).join(':');

// La forma más corta: sin ceros a la izquierda y "::" en la racha de ceros más larga (la primera si empatan).
// Una racha de un solo grupo no se comprime: "::" ocupa lo mismo que ":0:".
export function abreviar(gs) {
  let mejor = { i: -1, n: 1 };
  for (let i = 0; i < 8;) {
    if (gs[i] !== 0) { i++; continue; }
    let j = i; while (j < 8 && gs[j] === 0) j++;
    if (j - i > mejor.n) mejor = { i, n: j - i };
    i = j;
  }
  const hex = gs.map((g) => g.toString(16));
  if (mejor.i < 0) return hex.join(':');
  return `${hex.slice(0, mejor.i).join(':')}::${hex.slice(mejor.i + mejor.n).join(':')}`;
}

const iguales = (a, b) => !!a && !!b && a.every((g, i) => g === b[i]);

// MAC 'aa:bb:cc:dd:ee:ff' → los 4 grupos del identificador de interfaz.
export function eui64(mac) {
  const b = mac.split(/[:-]/).map((x) => parseInt(x, 16));
  const o = [b[0] ^ 0x02, b[1], b[2], 0xff, 0xfe, b[3], b[4], b[5]];
  return [0, 2, 4, 6].map((i) => (o[i] << 8) | o[i + 1]);
}

const h16 = () => azar(0x10000);
const PREFIJOS = [[0x2001, 0xdb8], [0x2001, 0xdb8, 0xacad], [0x2001, 0xdb8, 0x1234, 0x5678], [0xfd00, 0x1a2b, 0x3c4d]];

// Rachas de ceros [inicio, largo]. En difícil hay dos, separadas por al menos un grupo distinto de cero.
const RACHAS = {
  facil: [[[2, 4]], [[3, 3]], [[4, 4]], [[1, 5]], [[5, 2]]],
  dificil: [[[1, 2], [4, 3]], [[2, 3], [6, 2]], [[1, 3], [5, 3]], [[1, 2], [4, 2]], [[2, 2], [5, 3]], [[1, 4], [6, 2]]],
};

function direccion(nivel) {
  const pre = nivel === 'dificil' ? [0x2001] : elegir(PREFIJOS);
  // Grupos distintos de cero; algunos chicos, para que haya ceros a la izquierda que sacar.
  const gs = Array.from({ length: 8 }, (_, i) => pre[i] ?? (azar(3) === 0 ? 1 + azar(0xff) : 1 + azar(0xfffe)));
  const opciones = RACHAS[nivel === 'dificil' ? 'dificil' : 'facil'].filter((rs) => rs[0][0] >= pre.length); // no pisar el prefijo
  for (const [ini, n] of elegir(opciones)) for (let k = 0; k < n; k++) gs[ini + k] = 0;
  return gs;
}

function generarNotacion(nivel) {
  const gs = direccion(nivel);
  const corta = abreviar(gs), larga = completa(gs);
  if (nivel === 'medio') {
    return {
      html: `<p>Escribí <strong>completa</strong> (los 8 grupos, cada uno con 4 dígitos):</p><p><code>${corta}</code></p>`,
      placeholder: 'xxxx:xxxx:xxxx:xxxx:xxxx:xxxx:xxxx:xxxx', respuesta: larga,
      validar: (t) => t.trim().toLowerCase() === larga,
      explicacion: `<p>El <code>::</code> reemplaza ${8 - corta.replace('::', ':').split(':').filter(Boolean).length} grupos de ceros; a cada grupo se le devuelven los ceros a la izquierda hasta tener 4 dígitos: <code>${larga}</code>.</p>`,
    };
  }
  return {
    html: `<p>Escribí la forma <strong>más corta</strong> de:</p><p><code>${larga}</code></p>`,
    placeholder: 'por ejemplo 2001:db8::1', respuesta: corta,
    validar: (t) => iguales(expandir(t), gs) && t.trim().length === corta.length,
    explicacion: `<p>Sacá los ceros a la izquierda de cada grupo y reemplazá por <code>::</code> la racha de grupos en cero más larga (una sola vez; si hay dos iguales, la primera): <code>${corta}</code>. Se acepta cualquier escritura del mismo largo que sea la misma dirección.</p>`,
  };
}

function mac(nivel) {
  const b = Array.from({ length: 6 }, () => azar(256));
  b[0] &= 0xfc; // unicast y universal
  if (nivel === 'dificil' && azar(2)) b[0] |= 0x02; // administrada localmente: el bit se apaga
  return b.map((x) => x.toString(16).padStart(2, '0')).join(':');
}

function generarEui(nivel) {
  const m = mac(nivel), id = eui64(m);
  const pre = nivel === 'facil' ? null : nivel === 'medio' ? [0xfe80, 0, 0, 0] : elegir([[0x2001, 0xdb8, 0xacad, 1 + azar(0xff)], [0x2001, 0xdb8, 0, 0x10 * (1 + azar(9))]]);
  const gs = pre ? [...pre, ...id] : null;
  const pedido = !pre ? 'el <strong>identificador de interfaz</strong> (los 64 bits de abajo, en 4 grupos)'
    : nivel === 'medio' ? 'la dirección <strong>link-local</strong> que arma con EUI-64' : `la dirección global que arma con SLAAC en el prefijo <code>${abreviar([...pre, 0, 0, 0, 0])}/64</code>`;
  const respuesta = pre ? abreviar(gs) : id.map((g) => g.toString(16)).join(':');
  const primero = parseInt(m.slice(0, 2), 16);
  return {
    html: `<p>Una interfaz con MAC <code>${m}</code>. Escribí ${pedido}.</p>`,
    placeholder: pre ? 'cualquier notación válida' : 'xxxx:xxxx:xxxx:xxxx', respuesta,
    validar: (t) => {
      if (!pre) { const g = t.trim().toLowerCase().split(':'); return g.length === 4 && g.every((x, i) => /^[0-9a-f]{1,4}$/.test(x) && parseInt(x, 16) === id[i]); }
      return iguales(expandir(t), gs);
    },
    explicacion: `<p>1. Partí la MAC al medio y meté <code>ff:fe</code>: <code>${m.slice(0, 8)}:ff:fe:${m.slice(9)}</code>.</p>
      <p>2. Invertí el séptimo bit del primer byte (el bit U/L): <code>${m.slice(0, 2)}</code> = ${primero.toString(2).padStart(8, '0')} → ${(primero ^ 2).toString(2).padStart(8, '0')} = <code>${(primero ^ 2).toString(16).padStart(2, '0')}</code>.</p>
      <p>3. Agrupá de a 16 bits: <code>${id.map((g) => g.toString(16).padStart(4, '0')).join(':')}</code>${pre ? `, y pegale el prefijo: <code>${respuesta}</code>` : ''}.</p>`,
  };
}

export const notacionJuego = {
  id: 'ipv6-notacion',
  titulo: 'Abreviar y expandir IPv6',
  intro: 'Sacá ceros a la izquierda y usá :: una sola vez, en la racha de ceros más larga. En medio, al revés: devolvé la dirección completa. En difícil hay dos rachas de ceros.',
  niveles: [{ id: 'facil', nombre: 'Fácil: abreviar' }, { id: 'medio', nombre: 'Medio: expandir' }, { id: 'dificil', nombre: 'Difícil: dos rachas' }],
  generar: generarNotacion,
};

export const euiJuego = {
  id: 'eui64',
  titulo: 'Generá la dirección EUI-64',
  intro: 'MAC partida al medio, ff:fe en el centro y el bit U/L invertido. En fácil, solo el identificador; en medio, la link-local; en difícil, la global y MAC que pueden ser locales.',
  niveles: [{ id: 'facil', nombre: 'Fácil: identificador' }, { id: 'medio', nombre: 'Medio: link-local' }, { id: 'dificil', nombre: 'Difícil: global' }],
  generar: generarEui,
};
