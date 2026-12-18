// Juego U6: ¿Dónde se corta el túnel? Intercambios y avisos de IKEv2 de RFC 7296: §1.2 (IKE_SA_INIT e IKE_AUTH; si
// falla la Child SA, la IKE SA queda igual), §2.9 (selectores de tráfico), §3.3 (propuestas) y §3.10.1 (NO_PROPOSAL_CHOSEN 14,
// AUTHENTICATION_FAILED 24, TS_UNACCEPTABLE 38). El puerto UDP 500 sale de §2.
import { elegir } from '../nucleo.js';

// Puro. Cada punta: { ike, psk, esp, local, remota }. bloqueado: un filtro tira UDP 500 hacia el que responde.
// Las comprobaciones van en el orden en que ocurren los intercambios: el primer desacuerdo decide.
export function diagnosticar(a, b, { bloqueado = false } = {}) {
  if (bloqueado) return 'sin-respuesta';
  if (a.ike !== b.ike) return 'init';
  if (a.psk !== b.psk) return 'auth';
  if (a.esp !== b.esp) return 'child-esp';
  if (a.local !== b.remota || a.remota !== b.local) return 'child-ts';
  return 'ok';
}

const TEXTO = {
  'sin-respuesta': 'Nada: el IKE_SA_INIT del que inicia nunca recibe respuesta',
  init: 'En IKE_SA_INIT: no hay propuesta en común (NO_PROPOSAL_CHOSEN)',
  auth: 'En IKE_AUTH: falla la autenticación (AUTHENTICATION_FAILED) y no queda ninguna SA',
  'child-esp': 'La IKE SA se arma, pero la Child SA no: no coincide la propuesta de ESP (NO_PROPOSAL_CHOSEN)',
  'child-ts': 'La IKE SA se arma, pero la Child SA no: no coinciden las redes protegidas (TS_UNACCEPTABLE)',
  ok: 'En ningún lado: se arman la IKE SA y la Child SA',
};
const CHILD = 'La IKE SA se arma, pero la Child SA no se crea';

const EXPLICA = {
  'sin-respuesta': 'IKEv2 arranca por UDP 500. Si un filtro lo tira, el que inicia reintenta su IKE_SA_INIT y nunca ve una respuesta: no llega a haber ni un aviso de error. En una captura del lado del que inicia se ven los pedidos repetidos y nada más.',
  init: 'En IKE_SA_INIT las puntas comparan propuestas: cifrado, integridad, PRF y grupo Diffie-Hellman. Si ninguna coincide entera, el que responde contesta NO_PROPOSAL_CHOSEN y todo termina ahí, antes de que exista una clave compartida.',
  auth: 'IKE_SA_INIT anduvo (ya hay una clave para cifrar), pero en IKE_AUTH cada punta prueba quién es con la clave precompartida. Si no coinciden, la respuesta es AUTHENTICATION_FAILED y la IKE SA no se crea.',
  'child-esp': 'La primera Child SA se negocia dentro de IKE_AUTH. Si no coincide la propuesta de ESP, el aviso es NO_PROPOSAL_CHOSEN, pero RFC 7296 §1.2 dice que la IKE SA se crea igual: el túnel de control “está arriba” y no pasa tráfico.',
  'child-ts': 'Los selectores de tráfico dicen qué redes protege la SA, y tienen que ser el espejo uno del otro: la red local de un lado es la remota del otro. Si no, el aviso es TS_UNACCEPTABLE: la IKE SA queda, la Child SA no.',
  ok: 'Coinciden la propuesta de IKE, la clave, la propuesta de ESP y las redes (en espejo): se arman la IKE SA y la Child SA.',
};

const IKE = ['AES-256 / SHA-256 / DH 14', 'AES-128 / SHA-256 / DH 19', 'AES-256 / SHA-384 / DH 20'];
const ESP = ['AES-256-GCM', 'AES-128-GCM', 'AES-256 / SHA-256'];
const PSK = ['Sur-2026!', 'Sur-2025!', 'sur-2026!'];

export function armar(nivel) {
  const norte = { ike: elegir(IKE), psk: PSK[0], esp: elegir(ESP), local: '10.1.0.0/24', remota: '10.2.0.0/24' };
  const sur = { ...norte, local: norte.remota, remota: norte.local };
  const fallas = nivel === 'facil' ? ['ike', 'psk', 'ok'] : nivel === 'medio' ? ['ike', 'psk', 'esp', 'bloqueado', 'ok'] : ['ike', 'psk', 'esp', 'ts', 'bloqueado', 'ok'];
  const falla = elegir(fallas);
  const otro = (xs, x) => elegir(xs.filter((y) => y !== x));
  if (falla === 'ike') sur.ike = otro(IKE, sur.ike);
  if (falla === 'psk') sur.psk = otro(PSK, sur.psk);
  if (falla === 'esp') sur.esp = otro(ESP, sur.esp);
  if (falla === 'ts') sur.local = elegir(['10.2.0.0/16', '10.20.0.0/24']);
  return { norte, sur, bloqueado: falla === 'bloqueado' };
}

function generar(nivel) {
  const { norte, sur, bloqueado } = armar(nivel), d = diagnosticar(norte, sur, { bloqueado });
  const fila = (t, k) => `<tr><td>${t}</td><td><code>${norte[k]}</code></td><td><code>${sur[k]}</code></td></tr>`;
  const html = `<p>Norte inicia un túnel IKEv2 sitio a sitio hacia Sur. Configuración de cada punta:</p>
<div class="table-wrap"><table><tr><th></th><th>Norte</th><th>Sur</th></tr>
${fila('Propuesta IKE', 'ike')}${fila('Clave precompartida', 'psk')}${fila('Propuesta ESP', 'esp')}${fila('Red local', 'local')}${fila('Red remota', 'remota')}</table></div>
${bloqueado ? '<p>Un firewall del camino solo deja pasar ESP y UDP 4500 hacia Sur.</p>' : ''}<p>¿Dónde se corta el arranque?</p>`;
  // Las opciones van en el orden de los intercambios. En fácil las dos fallas de la Child SA se juntan en una sola opción
  const claves = nivel === 'facil' ? ['init', 'auth', 'child', 'ok'] : nivel === 'medio' ? ['sin-respuesta', 'init', 'auth', 'child', 'ok'] : ['sin-respuesta', 'init', 'auth', 'child-esp', 'child-ts', 'ok'];
  const clave = claves.includes(d) ? d : 'child';
  const opciones = claves.map((k) => (k === 'child' ? CHILD : TEXTO[k]));
  return { html, opciones, correcta: claves.indexOf(clave), explicacion: `<p>${EXPLICA[d]}</p>` };
}

export const ikeJuego = {
  id: 'ike-fase',
  titulo: '¿Dónde se corta el túnel?',
  intro: 'Compará la configuración de las dos puntas de un túnel IKEv2 y decidí en qué intercambio se corta: IKE_SA_INIT, IKE_AUTH o la Child SA. En fácil falla la propuesta de IKE o la clave; en medio se suman ESP y un firewall; en difícil, las redes protegidas.',
  niveles: [{ id: 'facil', nombre: 'Fácil' }, { id: 'medio', nombre: 'Medio' }, { id: 'dificil', nombre: 'Difícil' }],
  generar,
};

