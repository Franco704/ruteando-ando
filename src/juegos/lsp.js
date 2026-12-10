// Juego U10: Seguí el paquete por el LSP. Operaciones de RFC 3031 §3.10 (reemplazar = swap, pop, push),
// PHP de §3.16 (el penúltimo saca la etiqueta cuando el último anuncia implicit null, etiqueta 3: Day One MPLS Up and
// Running, tabla 1.1) y la pila de dos etiquetas de una VPN de capa 3 (RFC 4364 §5: etiqueta VPN abajo, de transporte arriba).
import { azar, elegir, mezclar } from '../nucleo.js';

// Puro. Routers 0..n-1 (0 = PE de entrada, n-1 = PE de salida). anuncia[i] = etiqueta que el router i anunció para el
// FEC (la que espera recibir); anuncia[n-1] es 3 si hay PHP. vpn = etiqueta VPN o null.
// Devuelve la pila (de arriba hacia abajo) en cada enlace i → i+1.
export function pilas({ anuncia, vpn }) {
  const n = anuncia.length;
  return Array.from({ length: n - 1 }, (_, i) => {
    const p = anuncia[i + 1] === 3 ? [] : [anuncia[i + 1]]; // implicit null: el penúltimo no pone etiqueta de transporte
    return vpn == null ? p : [...p, vpn];
  });
}

// Qué hace cada router con la pila de arriba.
export function operacion({ anuncia, vpn }, i) {
  const n = anuncia.length, php = anuncia[n - 1] === 3;
  if (i === 0) return vpn == null ? 'push' : 'push2';
  if (i < n - 1) return i === n - 2 && php ? 'pop' : 'swap';
  if (vpn != null) return 'popvpn';
  return php ? 'ip' : 'pop';
}

const OPS = {
  push: 'Push: le pone una etiqueta', push2: 'Push de dos: la etiqueta VPN abajo y la de transporte arriba',
  swap: 'Swap: cambia la etiqueta de arriba por otra', pop: 'Pop: saca la etiqueta de arriba',
  popvpn: 'Saca las etiquetas que le llegan y busca el destino en la VRF que indica la etiqueta VPN', ip: 'Nada con etiquetas: le llega IP y busca la dirección',
};
const OPS_SIMPLES = ['push', 'swap', 'pop', 'ip'];
const NOMBRES = (n) => Array.from({ length: n }, (_, i) => (i === 0 ? 'PE1' : i === n - 1 ? 'PE2' : `P${i}`));
const txt = (p) => (p.length ? `[ ${p.join(' | ')} ]` : 'sin etiquetas (IP)');

export function armar(nivel) {
  const n = nivel === 'facil' ? 3 + azar(2) : 3 + azar(3);
  const php = nivel === 'facil' ? false : nivel === 'medio' ? azar(3) > 0 : azar(5) > 0;
  const usadas = new Set([3]);
  const etiqueta = () => { let e; do e = 16 + azar(984); while (usadas.has(e)); usadas.add(e); return e; };
  const anuncia = [null, ...Array.from({ length: n - 1 }, (_, i) => (i === n - 2 && php ? 3 : etiqueta()))];
  const vpn = nivel === 'dificil' ? etiqueta() : null;
  const tipo = elegir(['pila', 'pila', 'op']);
  const donde = tipo === 'pila' ? (nivel === 'facil' ? azar(n - 1) : elegir([azar(n - 1), n - 2])) : azar(n);
  return { anuncia, vpn, tipo, donde };
}

function generar(nivel) {
  const caso = armar(nivel), { anuncia, vpn, tipo, donde } = caso;
  const n = anuncia.length, R = NOMBRES(n), ps = pilas(caso);
  const filas = anuncia.slice(1).map((e, k) => `<tr><td>${R[k + 1]}</td><td>${e === 3 ? '3 (implicit null)' : e}</td></tr>`).join('');
  let html = `<p>LSP <strong>${R.join(' → ')}</strong> hacia el loopback de PE2. Etiqueta que anunció cada router por LDP para ese destino:</p>
<div class="table-wrap"><table><tr><th>Router</th><th>Anunció</th></tr>${filas}</table></div>`;
  if (vpn != null) html += `<p>Además, PE2 anunció por BGP la etiqueta VPN <strong>${vpn}</strong> para la red del cliente A.</p>`;
  let opciones, correcta, explicacion;
  const recorrido = `<ol>${ps.map((p, i) => `<li>${R[i]} → ${R[i + 1]}: <code>${txt(p)}</code></li>`).join('')}</ol>`;
  if (tipo === 'pila') {
    html += `<p>Un paquete${vpn != null ? ' del cliente A' : ''} entra por PE1. ¿Con qué pila sale de <strong>${R[donde]}</strong> hacia <strong>${R[donde + 1]}</strong>? (de arriba hacia abajo)</p>`;
    const ok = txt(ps[donde]);
    const cand = new Set([ok]);
    const extra = mezclar([
      ...ps.map(txt), // la pila de otro enlace
      donde > 0 && anuncia[donde] !== 3 ? txt([anuncia[donde], ...(vpn != null ? [vpn] : [])]) : null, // la que recibió, sin swap
      vpn != null ? txt([...ps[donde]].reverse()) : null, txt([]), vpn != null ? txt([vpn]) : null,
    ]);
    for (const e of extra) if (e && cand.size < 4) cand.add(e);
    while (cand.size < 4) cand.add(txt([16 + azar(984)]));
    opciones = mezclar([...cand]); correcta = opciones.indexOf(ok);
    explicacion = `<p>Cada router pone (o deja) arriba la etiqueta que anunció el <em>siguiente</em> router: así le dice “mandame esto con esta etiqueta”.${anuncia[n - 1] === 3 ? ' PE2 anunció 3 (implicit null): el penúltimo hace pop y no pone etiqueta de transporte (PHP).' : ''}${vpn != null ? ' La etiqueta VPN viaja abajo sin tocarse hasta PE2, que la usa para saber en qué VRF buscar.' : ''}</p>${recorrido}`;
  } else {
    const op = operacion(caso, donde);
    html += `<p>Un paquete${vpn != null ? ' del cliente A' : ''} recorre el LSP. ¿Qué hace <strong>${R[donde]}</strong>?</p>`;
    const claves = vpn != null ? ['push2', 'swap', 'pop', 'popvpn'] : OPS_SIMPLES;
    opciones = claves.map((k) => OPS[k]); correcta = claves.indexOf(op);
    explicacion = `<p>${R[donde]}: ${OPS[op]}. El de entrada hace push, los del medio swap; con PHP el penúltimo hace pop y al último le llega ${vpn != null ? 'solo la etiqueta VPN' : 'IP sin etiquetas'}; sin PHP, el último hace pop.</p>${recorrido}`;
  }
  return { html, opciones, correcta, explicacion };
}

export const lspJuego = {
  id: 'lsp',
  titulo: 'Seguí el paquete por el LSP',
  intro: 'Con las etiquetas que anunció cada router, seguí la pila salto a salto: push en la entrada, swap en el medio, pop al final (o en el penúltimo, con PHP). En fácil no hay PHP; en medio puede haberlo; en difícil se suma la etiqueta VPN de una VPN de capa 3.',
  niveles: [{ id: 'facil', nombre: 'Fácil' }, { id: 'medio', nombre: 'Medio' }, { id: 'dificil', nombre: 'Difícil' }],
  generar,
};
