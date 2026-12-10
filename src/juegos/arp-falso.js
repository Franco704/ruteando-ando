// Juego U2: llegan mensajes ARP a tu equipo; aplicá el algoritmo de recepción de la RFC 826 y decí cómo queda la tabla.
// Regla (RFC 826, "Packet Reception"): si el emisor ya está en la tabla, se actualiza su MAC; si la IP buscada es la mía,
// se agrega al emisor si no estaba. Recién después se mira el opcode. Todo lo demás se descarta sin anotar nada.
import { azar, elegir, mezclar } from '../nucleo.js';

export const MI_IP = '10.0.0.10';
const GW = { ip: '10.0.0.1', mac: '00:1a:2b:00:00:01' };
const ATACANTE = 'de:ad:be:ef:00:66';
const host = () => { const n = 20 + azar(30); return { ip: `10.0.0.${n}`, mac: `00:50:56:00:00:${n.toString(16).padStart(2, '0')}` }; };
const placaNueva = () => `00:1a:2b:00:00:${(0x10 + azar(0xe0)).toString(16)}`;

// Puro: devuelve la tabla nueva y por qué
export function procesar(tabla, m, miIp = MI_IP) {
  const t = { ...tabla };
  const estaba = m.spa in t;
  if (estaba) t[m.spa] = m.sha;
  if (m.tpa === miIp) {
    if (!estaba) t[m.spa] = m.sha;
    return { tabla: t, motivo: estaba ? 'el emisor ya estaba en tu tabla: se actualiza su MAC (y además el mensaje era para vos)' : 'el mensaje es para vos: agregás al emisor' };
  }
  return { tabla: t, motivo: estaba ? (tabla[m.spa] === m.sha ? 'el emisor ya estaba, con la misma MAC: solo se refresca' : 'el emisor ya estaba en tu tabla: su MAC nueva pisa a la vieja, aunque el mensaje no era para vos') : 'el emisor no estaba en tu tabla y el mensaje no es para vos: no se anota nada' };
}

const pet = (de, busca, sha = de.mac) => ({ op: 1, sha, spa: de.ip, tpa: busca });
const resp = (de, para, sha = de.mac) => ({ op: 2, sha, spa: de.ip, tpa: para });
const gratuito = (de, sha = de.mac) => ({ op: 1, sha, spa: de.ip, tpa: de.ip });

function mensajes(nivel) {
  const h = host(), otro = host();
  const faciles = [
    () => pet(h, MI_IP),                         // me preguntan: agrego
    () => pet(h, otro.ip),                       // no es para mí y no lo conozco: nada
    () => pet(GW, otro.ip),                      // conocido, misma MAC: refresca
    () => pet(GW, otro.ip, placaNueva()),        // conocido con placa nueva: actualiza
  ];
  if (nivel === 'facil') return [elegir(faciles)()];
  const medios = [...faciles, () => gratuito(GW, placaNueva()), () => resp(h, MI_IP), () => gratuito(h)];
  if (nivel === 'medio') return Array.from({ length: 2 + azar(2) }, () => elegir(medios)());
  // Difícil: el atacante se hace pasar por el gateway; a veces el gateway real vuelve a hablar
  const ataques = [() => resp(GW, MI_IP, ATACANTE), () => gratuito(GW, ATACANTE), () => resp(GW, otro.ip, ATACANTE)];
  return mezclar([elegir(ataques)(), ...Array.from({ length: 1 + azar(3) }, () => elegir([...ataques, ...medios])())]);
}

const fila = (m, i) => `<tr><td>${i + 1}</td><td>${m.spa === m.tpa ? 'Gratuito' : m.op === 1 ? 'Petición' : 'Respuesta'}</td><td><code>${m.sha}</code></td><td>${m.spa}</td><td>${m.tpa === MI_IP ? `<strong>${m.tpa} (vos)</strong>` : m.tpa}</td></tr>`;

export function generar(nivel) {
  const inicial = { [GW.ip]: GW.mac };
  if (nivel !== 'facil' && azar(2)) { const v = host(); inicial[v.ip] = v.mac; }
  const ms = mensajes(nivel);
  let t = inicial;
  const pasos = ms.map((m, i) => { const r = procesar(t, m); t = r.tabla; return `<li>Mensaje ${i + 1}: ${r.motivo}.</li>`; });
  // Se pregunta por el gateway en difícil; si no, por la IP de algún emisor
  const ip = nivel === 'dificil' ? GW.ip : elegir(ms).spa;
  const SIN = 'Sin entrada';
  const correcta = t[ip] ?? SIN;
  const opciones = mezclar([...new Set([correcta, SIN, inicial[ip], ...ms.filter((m) => m.spa === ip).map((m) => m.sha), ATACANTE, GW.mac].filter(Boolean))].slice(0, 4));
  if (!opciones.includes(correcta)) opciones[0] = correcta;
  return {
    html: `<p>Sos <strong>${MI_IP}</strong>. Tu tabla ARP empieza así:</p>
      <div class="table-wrap"><table><thead><tr><th>IP</th><th>MAC</th></tr></thead><tbody>${Object.entries(inicial).map(([i, m]) => `<tr><td>${i}</td><td><code>${m}</code></td></tr>`).join('')}</tbody></table></div>
      <p>Llegan estos mensajes ARP, en orden:</p>
      <div class="table-wrap"><table><thead><tr><th>#</th><th>Tipo</th><th>MAC emisor</th><th>IP emisor</th><th>IP buscada</th></tr></thead><tbody>${ms.map(fila).join('')}</tbody></table></div>
      <p><strong>Según la RFC 826, ¿qué MAC queda en tu tabla para ${ip}?</strong></p>`,
    opciones, correcta: opciones.indexOf(correcta),
    explicacion: `<ol>${pasos.join('')}</ol>${correcta === ATACANTE ? '<p>Tu tráfico hacia el gateway ahora va al atacante: eso es un envenenamiento ARP.</p>' : ''}`,
  };
}

export const arpFalso = {
  id: 'arp-falso',
  titulo: 'Tabla ARP bajo ataque',
  intro: 'Llegan mensajes ARP a tu equipo. Aplicá la regla de recepción de la RFC 826 a cada uno, en orden, y decí cómo queda la tabla. En difícil aparece alguien que se hace pasar por el gateway.',
  niveles: [{ id: 'facil', nombre: 'Fácil' }, { id: 'medio', nombre: 'Medio' }, { id: 'dificil', nombre: 'Difícil' }],
  generar,
};
