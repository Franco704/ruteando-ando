// Juego U1: leer una cabecera IPv4 en hex. Campos y checksum según RFC 791 §3.1 (sin opciones: 20 bytes).
import { azar, elegir, mezclar } from '../nucleo.js';
import { aEntero, aTexto } from './ipv4.js';

export const PROTOS = { 1: 'ICMP', 6: 'TCP', 17: 'UDP' };
// Bytes que ocupa cada campo, para resaltarlo en el hex
const CAMPOS = { version: [0, 1], largo: [2, 4], id: [4, 6], frag: [6, 8], ttl: [8, 9], proto: [9, 10], checksum: [10, 12], origen: [12, 16], destino: [16, 20] };

// Complemento a uno de la suma en complemento a uno de palabras de 16 bits
export function checksum(b) {
  let s = 0;
  for (let i = 0; i < b.length; i += 2) s += (b[i] << 8) | (b[i + 1] ?? 0);
  while (s > 0xffff) s = (s & 0xffff) + (s >>> 16);
  return ~s & 0xffff;
}

// offset en unidades de 8 bytes, como va en el campo
export function armar({ tos = 0, largo, id, df = 0, mf = 0, offset = 0, ttl, proto, origen, destino }) {
  const ip = (t) => { const n = aEntero(t); return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]; };
  const frag = (df << 14) | (mf << 13) | offset;
  const b = [0x45, tos, largo >> 8, largo & 255, id >> 8, id & 255, frag >> 8, frag & 255, ttl, proto, 0, 0, ...ip(origen), ...ip(destino)];
  const c = checksum(b);
  b[10] = c >> 8; b[11] = c & 255;
  return b;
}

export function leer(b) {
  const w = (i) => (b[i] << 8) | b[i + 1], frag = w(6);
  const ip = (i) => aTexto(((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0);
  return { version: b[0] >> 4, ihl: b[0] & 15, largo: w(2), id: w(4), df: (frag >> 14) & 1, mf: (frag >> 13) & 1, offset: frag & 0x1fff, ttl: b[8], proto: b[9], checksum: w(10), origen: ip(12), destino: ip(16) };
}

const hex = (n, d = 2) => n.toString(16).padStart(d, '0');
const ipAzar = () => [10, 172, 192, 2, 45, 200][azar(6)] + '.' + [azar(256), azar(256), 1 + azar(254)].join('.');

// Cuatro palabras de 32 bits por fila, como en la RFC; el campo preguntado en negrita
function verHex(b, campo) {
  const [d, h] = CAMPOS[campo] || [0, 0];
  const fila = (i) => b.slice(i, i + 4).map((x, j) => (i + j >= d && i + j < h ? `<b>${hex(x)}</b>` : hex(x))).join(' ');
  return `<pre>${[0, 4, 8, 12, 16].map(fila).join('\n')}</pre>`;
}

function opciones(correcta, malos) {
  const resto = mezclar([...new Set(malos.map(String))].filter((m) => m !== String(correcta))).slice(0, 3);
  const ops = mezclar([String(correcta), ...resto]);
  return { opciones: ops, correcta: ops.indexOf(String(correcta)) };
}

export function generar(nivel) {
  const proto = +elegir(Object.keys(PROTOS));
  const datos = 8 * (5 + azar(180));
  let c = { largo: 20 + datos, id: azar(65536), ttl: elegir([1, 32, 64, 128, 255, 63, 127]), proto, origen: ipAzar(), destino: ipAzar() };
  if (nivel === 'dificil') {
    const rol = elegir(['solo', 'primero', 'medio', 'ultimo']);
    Object.assign(c, rol === 'solo' ? { df: azar(2) } : { mf: rol === 'ultimo' ? 0 : 1, offset: rol === 'primero' ? 0 : 1 + azar(400) });
  }
  const b = armar(c), h = leer(b);
  let campo, pregunta, ronda, explica;
  if (nivel === 'facil') {
    campo = elegir(['ttl', 'proto', 'version']);
    if (campo === 'ttl') {
      pregunta = '¿Cuál es el TTL?';
      ronda = opciones(h.ttl, [h.ttl - 1, (h.ttl + 1) % 256, h.proto, hex(h.ttl), 64, 128]);
      explica = `El TTL es el byte 8 (primer byte de la tercera fila): <code>0x${hex(h.ttl)}</code> = ${h.ttl}.`;
    } else if (campo === 'proto') {
      pregunta = '¿Qué lleva adentro este paquete?';
      ronda = opciones(PROTOS[h.proto], ['ICMP', 'TCP', 'UDP', 'ARP']);
      explica = `El campo Protocolo es el byte 9: <code>0x${hex(h.proto)}</code> = ${h.proto}, que es ${PROTOS[h.proto]} (1 ICMP, 6 TCP, 17 UDP).`;
    } else {
      pregunta = '¿Cuánto mide esta cabecera?';
      ronda = opciones('20 bytes', ['5 bytes', '40 bytes', '4 bytes', '45 bytes']);
      explica = 'El primer byte es <code>0x45</code>: versión 4 y HLen 5. HLen cuenta palabras de 32 bits: 5 × 4 = 20 bytes, la cabecera sin opciones.';
    }
  } else if (nivel === 'medio') {
    campo = elegir(['largo', 'datos', 'origen', 'destino']);
    if (campo === 'origen' || campo === 'destino') {
      pregunta = `¿Cuál es la dirección de ${campo}?`;
      const ip = h[campo], otra = h[campo === 'origen' ? 'destino' : 'origen'];
      ronda = opciones(ip, [otra, ip.split('.').reverse().join('.'), ip.split('.').map((o) => hex(+o)).join('.'), ip.replace(/\.\d+$/, '.0')]);
      explica = `${campo === 'origen' ? 'Origen: bytes 12 a 15 (cuarta fila)' : 'Destino: bytes 16 a 19 (quinta fila)'}. Cada byte en hex es un octeto en decimal: <code>${ip}</code>.`;
    } else {
      pregunta = campo === 'largo' ? '¿Cuánto mide el datagrama completo?' : '¿Cuántos bytes de datos lleva (sin la cabecera IP)?';
      const v = campo === 'largo' ? h.largo : h.largo - 20;
      ronda = opciones(`${v} bytes`, [`${h.largo} bytes`, `${h.largo - 20} bytes`, `${h.largo + 20} bytes`, `${h.largo * 4} bytes`, `${b[3]} bytes`]);
      explica = `Largo total: bytes 2 y 3, <code>0x${hex(h.largo, 4)}</code> = ${h.largo}. Cuenta bytes e incluye la cabecera, así que los datos son ${h.largo} − 20 = ${h.largo - 20}.`;
      campo = 'largo';
    }
  } else {
    campo = 'frag';
    const f = `<code>0x${hex((b[6] << 8) | b[7], 4)}</code>: DF = ${h.df}, MF = ${h.mf}, offset = ${h.offset}`;
    if (h.offset && azar(2)) {
      pregunta = '¿En qué byte de los datos originales empieza este fragmento?';
      ronda = opciones(`${h.offset * 8}`, [h.offset, h.offset * 4, h.offset * 16, h.offset * 8 + 20]);
      explica = `Bytes 6 y 7: ${f}. El offset cuenta bloques de 8 bytes: ${h.offset} × 8 = ${h.offset * 8}.`;
    } else {
      pregunta = '¿Qué es este paquete?';
      const rol = h.mf ? (h.offset ? 'Un fragmento del medio' : 'El primer fragmento') : h.offset ? 'El último fragmento' : 'Un datagrama sin fragmentar';
      ronda = opciones(rol, ['Un datagrama sin fragmentar', 'El primer fragmento', 'Un fragmento del medio', 'El último fragmento']);
      explica = `Bytes 6 y 7: ${f}. MF = 1 dice que vienen más; offset 0 dice que es el comienzo. Sin MF y con offset 0 no es un fragmento${h.df ? ' (y DF = 1 prohíbe fragmentarlo)' : ''}.`;
    }
  }
  return { html: `<p>Cabecera IPv4 capturada, en hex:</p>${verHex(b, campo)}<p><strong>${pregunta}</strong></p>`, ...ronda, explicacion: `<p>${explica}</p>` };
}

export const cabeceraJuego = {
  id: 'cabecera-ipv4',
  titulo: 'Leé la cabecera IPv4',
  intro: 'Una cabecera de 20 bytes generada al azar, en filas de 32 bits como en la RFC. En fácil, TTL, protocolo y largo de cabecera; en medio, largos y direcciones; en difícil, fragmentación.',
  niveles: [{ id: 'facil', nombre: 'Fácil' }, { id: 'medio', nombre: 'Medio' }, { id: 'dificil', nombre: 'Difícil' }],
  generar,
};
