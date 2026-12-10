// Juego U0: capas y encapsulamiento (Systems Approach §1.3; CNP3, The reference models).
// Fácil: en qué capa trabaja cada protocolo. Medio: orden de las cabeceras en el cable. Difícil: túneles y claves de demultiplexación.
import { azar, elegir, mezclar } from '../nucleo.js';

export const CAPA = { Ethernet: 'Enlace', IPv4: 'Red', IPv6: 'Red', TCP: 'Transporte', UDP: 'Transporte', HTTP: 'Aplicación', DNS: 'Aplicación' };
const CAPAS = ['Física', 'Enlace', 'Red', 'Transporte', 'Aplicación'];

export const PILAS = [
  { n: 'una página web', capas: ['Ethernet', 'IPv4', 'TCP', 'HTTP'] },
  { n: 'una consulta DNS', capas: ['Ethernet', 'IPv4', 'UDP', 'DNS'] },
  { n: 'una página web cifrada, por IPv6', capas: ['Ethernet', 'IPv6', 'TCP', 'TLS', 'HTTP'] },
  { n: 'un ping', capas: ['Ethernet', 'IPv4', 'ICMP'] },
];
// Trama 34506 de The Ultimate PCAP: un ping dentro de un túnel VXLAN
export const VXLAN = { n: 'un ping dentro de un túnel VXLAN (como la trama 34506 de The Ultimate PCAP)', capas: ['Ethernet', 'IPv4', 'UDP', 'VXLAN', 'Ethernet', 'IPv4', 'ICMP'] };

const DEMUX = [
  { q: 'En una trama que lleva una consulta DNS, ¿qué campo le dice al receptor que después de la cabecera Ethernet viene IPv4?', a: 'El EtherType de Ethernet', e: 'Ethernet usa el EtherType como clave de demultiplexación: 0x0800 es IPv4 y 0x0806 es ARP.' },
  { q: 'En una consulta DNS sobre IPv4, ¿qué campo le dice al receptor que después de IPv4 viene UDP?', a: 'El campo Protocolo de IPv4', e: 'Cada capa tiene su clave de demultiplexación. En IPv4 es el campo Protocolo (RFC 791), que distingue TCP, UDP, ICMP y otros.' },
  { q: 'Llegan dos consultas por UDP al mismo servidor: una de DNS y otra de NTP. ¿Qué decide a qué programa se entrega cada una?', a: 'El puerto de destino de UDP', e: 'En transporte, la clave de demultiplexación es el puerto: así un mismo host atiende muchas aplicaciones sobre una sola IP.' },
  { q: 'En la trama 34506 de The Ultimate PCAP, ¿qué le indica al receptor que dentro del UDP viene una trama VXLAN?', a: 'El puerto de destino UDP 4789', e: 'La RFC 7348 usa el puerto UDP 4789 para VXLAN. Wireshark lo usa para decodificar lo que va adentro.' },
];
const DEMUX_OPC = ['El EtherType de Ethernet', 'El campo Protocolo de IPv4', 'El puerto de destino de UDP', 'El puerto de destino UDP 4789', 'El TTL de IPv4', 'La MAC de destino'];

const orden = (c) => c.join(' → ');
// Variantes plausibles del orden correcto: intercambiar dos vecinas o invertir todo
function distractores(capas) {
  const vistas = new Set([orden(capas)]), out = [];
  const agregar = (c) => { const s = orden(c); if (!vistas.has(s)) { vistas.add(s); out.push(s); } };
  agregar([...capas].reverse());
  for (let i = 0; i < 40 && out.length < 3; i++) {
    const c = [...capas], k = azar(c.length - 1);
    [c[k], c[k + 1]] = [c[k + 1], c[k]];
    agregar(c);
  }
  return out;
}

function rondaOrden(pila) {
  const opciones = mezclar([orden(pila.capas), ...distractores(pila.capas)]);
  return {
    html: `<p>Capturás ${pila.n}. <strong>¿En qué orden aparecen las cabeceras, desde la primera que sale al cable?</strong></p>`,
    opciones, correcta: opciones.indexOf(orden(pila.capas)),
    explicacion: `<p>Cada capa encapsula a la de arriba agregando su cabecera adelante, así que en el cable la primera es la de más abajo: ${orden(pila.capas)}. El receptor las lee en ese mismo orden y le pasa a cada capa solo lo que va después de su cabecera.</p>`,
  };
}

export function generar(nivel) {
  if (nivel === 'facil') {
    const p = elegir(Object.keys(CAPA));
    const opciones = mezclar([CAPA[p], ...mezclar(CAPAS.filter((c) => c !== CAPA[p])).slice(0, 3)]);
    return {
      html: `<p><strong>¿En qué capa del modelo de cinco capas trabaja ${p}?</strong></p>`,
      opciones, correcta: opciones.indexOf(CAPA[p]),
      explicacion: `<p>${p} es de la capa de ${CAPA[p].toLowerCase()}. Enlace: tramas entre vecinos del mismo medio. Red: paquetes de punta a punta. Transporte: el canal entre procesos. Aplicación: lo que usa el programa.</p>`,
    };
  }
  if (nivel === 'medio') return rondaOrden(elegir(PILAS));
  if (azar(2)) return rondaOrden(elegir([VXLAN, PILAS[2]]));
  const d = elegir(DEMUX);
  const opciones = mezclar([d.a, ...mezclar(DEMUX_OPC.filter((o) => o !== d.a)).slice(0, 3)]);
  return { html: `<p><strong>${d.q}</strong></p>`, opciones, correcta: opciones.indexOf(d.a), explicacion: `<p>${d.e}</p>` };
}

export const encapsula = {
  id: 'encapsula',
  titulo: 'Encapsulá',
  intro: 'Capas, cabeceras y claves de demultiplexación. En fácil, a qué capa pertenece cada protocolo; en medio, el orden de las cabeceras en el cable; en difícil, túneles y cómo sabe el receptor qué viene después.',
  niveles: [{ id: 'facil', nombre: 'Fácil' }, { id: 'medio', nombre: 'Medio' }, { id: 'dificil', nombre: 'Difícil' }],
  generar,
};
