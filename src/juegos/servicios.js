// Juegos U5. Ordená el DORA: mensajes y reglas de entrega de RFC 2131 (§3.1, §4.1, §4.4.5), resumidas.
// Seguí la resolución DNS: resolución iterativa sobre una jerarquía de zonas, como el ejemplo de Systems Approach §9.3.1.
import { azar, elegir, mezclar } from '../nucleo.js';

const NADIE = '0.0.0.0', TODOS = '255.255.255.255';

// Puro. Los paquetes de un intercambio DHCP, en orden, como se ven en el cable.
// servidor e ip: direcciones; b: bandera de broadcast del cliente; relay: giaddr (la IP del relay en la LAN del cliente);
// renovar: la renovación en T1 (unicast, con ciaddr), que va directo al servidor aunque haya relay.
export function intercambio({ servidor, ip, b = false, relay = null, renovar = false }) {
  if (renovar) return [
    { msg: 'DHCPREQUEST', de: 'cliente', src: ip, dst: servidor, sport: 68, dport: 67, ciaddr: ip, giaddr: NADIE },
    { msg: 'DHCPACK', de: 'servidor', src: servidor, dst: ip, sport: 67, dport: 68, ciaddr: ip, giaddr: NADIE, yiaddr: ip },
  ];
  const out = [];
  for (const [pide, da] of [['DHCPDISCOVER', 'DHCPOFFER'], ['DHCPREQUEST', 'DHCPACK']]) {
    out.push({ msg: pide, de: 'cliente', src: NADIE, dst: TODOS, sport: 68, dport: 67, ciaddr: NADIE, giaddr: NADIE });
    if (relay) {
      out.push({ msg: pide, de: 'relay', src: relay, dst: servidor, sport: 67, dport: 67, ciaddr: NADIE, giaddr: relay });
      out.push({ msg: da, de: 'servidor', src: servidor, dst: relay, sport: 67, dport: 67, ciaddr: NADIE, giaddr: relay, yiaddr: ip });
    }
    // giaddr = 0 y ciaddr = 0: broadcast si el cliente lo pidió con la bandera B; si no, unicast a yiaddr (RFC 2131 §4.1)
    out.push({ msg: da, de: relay ? 'relay' : 'servidor', src: relay || servidor, dst: b ? TODOS : ip, sport: 67, dport: 68, ciaddr: NADIE, giaddr: relay || NADIE, yiaddr: ip });
  }
  return out;
}

const TIPOS = ['DHCPDISCOVER', 'DHCPOFFER', 'DHCPREQUEST', 'DHCPACK', 'DHCPNAK'];
const SECUENCIAS = [
  { contexto: 'Una PC recién conectada, sin dirección, pide una por DHCP.', msgs: ['DHCPDISCOVER', 'DHCPOFFER', 'DHCPREQUEST', 'DHCPACK'],
    por: ['Sin dirección y sin saber quién es el servidor, la PC manda un DISCOVER a 255.255.255.255.',
      'Cada servidor que puede atenderla contesta con un OFFER: una dirección en <code>yiaddr</code>, la máscara y el lease.',
      'La PC elige una oferta y la pide con un REQUEST, todavía en broadcast y con el <em>server identifier</em> del elegido: así los demás servidores se enteran de que no ganaron.',
      'El servidor confirma con un ACK. Recién ahí la PC usa la dirección.'] },
  { contexto: 'Una PC con dirección llega a T1: pasó la mitad de su lease.', msgs: ['DHCPREQUEST', 'DHCPACK'],
    por: ['En T1 la PC le pide al mismo servidor, en unicast, que le extienda el lease: un REQUEST con su dirección en <code>ciaddr</code>. No hay DISCOVER: ya sabe a quién preguntarle.',
      'El servidor responde con un ACK y un lease nuevo.'] },
  { contexto: 'Una notebook se prende en otra red y pide de nuevo la dirección que tenía en la red anterior.', msgs: ['DHCPREQUEST', 'DHCPNAK', 'DHCPDISCOVER'],
    por: ['Como ya tenía una dirección, no empieza por DISCOVER: manda un REQUEST en broadcast pidiendo la vieja.',
      'El servidor de esta red ve que esa dirección no es de su subred y responde con un NAK.',
      'Con un NAK, la notebook olvida la dirección y empieza de cero con un DISCOVER.'] },
];

const lan = () => { const o = elegir([[192, 168, 1 + azar(250)], [10, 1 + azar(250), 1 + azar(250)]]); return (h) => [...o, h].join('.'); };

function rondaOrden() {
  const s = elegir(SECUENCIAS), k = azar(s.msgs.length);
  const antes = s.msgs.slice(0, k);
  return {
    html: `<p>${s.contexto}</p>${antes.length ? `<p>Ya pasaron: ${antes.map((m) => `<code>${m}</code>`).join(' → ')}</p><p>¿Qué mensaje viene ahora?</p>` : '<p>¿Cuál es el primer mensaje?</p>'}`,
    opciones: TIPOS, correcta: TIPOS.indexOf(s.msgs[k]),
    explicacion: `<p>${s.por[k]}</p><p>Toda la secuencia: ${s.msgs.join(' → ')}.</p>`,
  };
}

// Opciones distintas: la correcta más hasta 3 distractores al azar de la lista.
function conDistractores(correcta, candidatos) {
  const ops = mezclar([correcta, ...mezclar(candidatos.filter((c) => c !== correcta)).slice(0, 3)]);
  return { opciones: ops, correcta: ops.indexOf(correcta) };
}

const fila = (p) => `${p.src}:${p.sport} → ${p.dst}:${p.dport}`;
const tabla = (ps, hasta) => `<div class="table-wrap"><table><thead><tr><th>#</th><th>Mensaje</th><th>Lo manda</th><th>Origen → destino</th></tr></thead><tbody>${ps.slice(0, hasta).map((p, i) => `<tr><td>${i + 1}</td><td>${p.msg}</td><td>${p.de}</td><td><code>${fila(p)}</code></td></tr>`).join('')}</tbody></table></div>`;

function rondaLease() {
  const lease = elegir([3600, 7200, 28800, 86400]), t2 = azar(2) === 1;
  const fmt = (s) => `${s} s (${s % 3600 ? `${s / 60} min` : `${s / 3600} h`})`;
  const valores = [0.5, 0.875, 1, 0.25].map((f) => fmt(lease * f));
  return {
    html: `<p>Un servidor da leases de <strong>${fmt(lease)}</strong> y no manda las opciones T1 ni T2. ¿Cuándo ${t2 ? 'pasa la PC a <strong>REBINDING</strong> (T2) y le pide la renovación, en broadcast, a cualquier servidor' : 'manda la PC el primer pedido de renovación, en unicast a su servidor (T1)'}?</p>`,
    ...conDistractores(valores[t2 ? 1 : 0], valores),
    explicacion: `<p>Por defecto T1 es la mitad del lease y T2 el 87,5 % (RFC 2131 §4.4.5): ${valores[0]} y ${valores[1]}. Si en T2 tampoco consigue respuesta, al vencer el lease (${valores[2]}) deja de usar la dirección.</p>`,
  };
}

function rondaIps() {
  const red = lan(), servidor = red(1 + azar(3)), ip = red(10 + azar(240)), b = azar(2) === 1, renovar = azar(3) === 0;
  const ps = intercambio({ servidor, ip, b, renovar }), k = azar(ps.length), p = ps[k];
  const ips = [NADIE, TODOS, ip, servidor], candidatos = [];
  for (const s of ips) for (const d of ips) if (s !== d && s !== TODOS && d !== NADIE) candidatos.push(`${s} → ${d}`);
  const correcta = `${p.src} → ${p.dst}`;
  const porque = p.de === 'cliente'
    ? (renovar ? 'En la renovación la PC ya tiene dirección y sabe quién es el servidor: va en unicast, de su IP a la del servidor.' : 'La PC todavía no tiene dirección (origen 0.0.0.0) ni sabe quién es el servidor (destino 255.255.255.255).')
    : renovar ? 'El REQUEST traía <code>ciaddr</code>: el servidor responde en unicast a esa dirección.'
      : b ? 'La PC prendió la bandera B (broadcast): el servidor responde a 255.255.255.255.' : 'Sin bandera B, el servidor responde en unicast a la dirección que ofrece (<code>yiaddr</code>), a la MAC de <code>chaddr</code>. Así es en dhcp.pcap.';
  return {
    html: `<p>Servidor DHCP <code>${servidor}</code> en la misma LAN; la PC va a quedar con <code>${ip}</code>. ${renovar ? 'Es una <strong>renovación en T1</strong>.' : `Pide dirección desde cero, con la bandera de broadcast <strong>${b ? 'prendida' : 'apagada'}</strong>.`}</p>
      ${tabla(ps, k)}<p>¿Qué IP de origen y de destino lleva el paquete ${k + 1}, el <code>${p.msg}</code>?</p>`,
    ...conDistractores(correcta, candidatos),
    explicacion: `<p>${porque}</p>${tabla(ps, ps.length)}`,
  };
}

function rondaRelay() {
  const red = lan(), relay = red(1), ip = red(10 + azar(240)), servidor = elegir(['10.0.99.10', '172.16.0.5', '192.168.3.53']), b = azar(2) === 1;
  const ps = intercambio({ servidor, ip, b, relay }), k = 1 + azar(ps.length - 1), p = ps[k];
  const giaddr = azar(3) === 0;
  const pregunta = giaddr ? `¿Qué valor lleva el campo <strong>giaddr</strong> del paquete ${k + 1}?` : `¿A qué IP y puerto de destino va el paquete ${k + 1}?`;
  const correcta = giaddr ? p.giaddr : `${p.dst}:${p.dport}`;
  const candidatos = giaddr ? [NADIE, relay, servidor, ip, TODOS] : [TODOS, ip, servidor, relay].flatMap((x) => [`${x}:67`, `${x}:68`]);
  const porque = {
    relay: p.msg.endsWith('OFFER') || p.msg.endsWith('ACK') ? 'El relay le entrega la respuesta a la PC con las mismas reglas que un servidor local: broadcast si la PC pidió la bandera B; si no, unicast a <code>yiaddr</code>, al puerto 68.'
      : 'El relay no reenvía el broadcast: escribe su IP de la LAN del cliente en <code>giaddr</code> y manda el mensaje en unicast al servidor, del puerto 67 al 67.',
    servidor: 'Con <code>giaddr</code> distinto de cero, el servidor responde al relay, a esa dirección y al puerto 67 (RFC 2131 §4.1). Además elige la subred de la dirección por el <code>giaddr</code>.',
  }[p.de];
  return {
    html: `<p>La PC está en la LAN del relay <code>${relay}</code> (su gateway, con <code>ip helper-address ${servidor}</code>); el servidor DHCP está en otra red. La PC va a quedar con <code>${ip}</code> y pide la bandera B <strong>${b ? 'prendida' : 'apagada'}</strong>.</p>
      ${tabla(ps, k)}<p>El paquete ${k + 1} es el <code>${p.msg}</code> que manda el ${p.de}. ${pregunta}</p>`,
    ...conDistractores(correcta, candidatos),
    explicacion: `<p>${porque ?? 'La PC todavía no tiene dirección: broadcast al puerto 67.'}</p>${tabla(ps, ps.length)}`,
  };
}

export const doraJuego = {
  id: 'dora',
  titulo: 'Ordená el DORA',
  intro: 'Discover, Offer, Request, Ack: el orden, quién manda cada mensaje y a qué dirección. En fácil, qué mensaje sigue; en medio, las IP de cada paquete y los tiempos del lease; en difícil, con un relay en el medio.',
  niveles: [{ id: 'facil', nombre: 'Fácil: el orden' }, { id: 'medio', nombre: 'Medio: las IP' }, { id: 'dificil', nombre: 'Difícil: con relay' }],
  generar: (nivel) => (nivel === 'facil' ? rondaOrden() : nivel === 'medio' ? (azar(4) === 0 ? rondaLease() : rondaIps()) : rondaRelay()),
};

// ---------- DNS ----------
// Zonas con su servidor. Las de princeton.edu, edu y com salen del ejemplo de Systems Approach §9.3.1 (CC BY 4.0);
// las demás son inventadas, con direcciones de documentación.
export const ZONAS = {
  '.': ['a.root-servers.net', '198.41.0.4'],
  edu: ['a3.nstld.com', '192.5.6.32'],
  com: ['a.gtld-servers.net', '192.5.6.30'],
  ar: ['ns1.tld-ar.ejemplo', '192.0.2.10'],
  'princeton.edu': ['dns.princeton.edu', '128.112.129.15'],
  'cs.princeton.edu': ['dns1.cs.princeton.edu', '128.112.136.10'],
  'ejemplo.com': ['ns1.ejemplo.com', '203.0.113.53'],
  'com.ar': ['ns1.com-ar.ejemplo', '192.0.2.20'],
  'tienda.com.ar': ['ns1.tienda.com.ar', '198.51.100.53'],
};
export const REGISTROS = {
  'email.princeton.edu': { A: '128.112.198.35' },
  'penguins.cs.princeton.edu': { A: '128.112.155.166' },
  'www.cs.princeton.edu': { CNAME: 'coreweb.cs.princeton.edu' },
  'coreweb.cs.princeton.edu': { A: '128.112.136.35' },
  'www.ejemplo.com': { A: '203.0.113.10' },
  'mail.ejemplo.com': { A: '203.0.113.25' },
  'tienda.ejemplo.com': { A: '203.0.113.80' },
  'www.tienda.com.ar': { CNAME: 'tienda.ejemplo.com' },
  'pagos.tienda.com.ar': { A: '198.51.100.7' },
};
const INEXISTENTES = ['wwww.ejemplo.com', 'pinguins.cs.princeton.edu', 'pago.tienda.com.ar', 'correo.princeton.edu'];

const etiquetas = (z) => (z === '.' ? 0 : z.split('.').length);
const bajo = (n, z) => z === '.' || n === z || n.endsWith(`.${z}`);
const porEtiquetas = (a, b) => etiquetas(a) - etiquetas(b);
const autoridad = (n) => Object.keys(ZONAS).filter((z) => bajo(n, z)).sort(porEtiquetas).at(-1);

// Puro. Lo que hace un resolver recursivo para contestarle a una PC: consultas iterativas desde la zona más
// cercana que ya conoce. cache: { zonas: [zonas cuyos servidores conoce], respuestas: { nombre: { A } | { CNAME } } }.
// Devuelve { pasos: [{ zona, nombre, tipo: 'referencia' | 'cname' | 'respuesta' | 'nxdomain', valor }], ip, deCache: [nombres] }.
export function resolver(nombre, cache = {}) {
  const zonas = new Set(['.', ...(cache.zonas || [])]), resp = { ...(cache.respuestas || {}) };
  const pasos = [], deCache = [];
  let n = nombre;
  for (let vueltas = 0; vueltas < 20; vueltas++) {
    if (resp[n]) {
      if (!pasos.some((p) => p.nombre === n)) deCache.push(n);
      if (resp[n].A) return { pasos, ip: resp[n].A, deCache };
      n = resp[n].CNAME; continue;
    }
    const z = [...zonas].filter((x) => bajo(n, x)).sort(porEtiquetas).at(-1);
    if (z === autoridad(n)) {
      const r = REGISTROS[n];
      if (!r) { pasos.push({ zona: z, nombre: n, tipo: 'nxdomain' }); return { pasos, ip: null, deCache }; }
      pasos.push({ zona: z, nombre: n, tipo: r.A ? 'respuesta' : 'cname', valor: r.A || r.CNAME });
      resp[n] = r; continue;
    }
    const hija = Object.keys(ZONAS).filter((x) => x !== z && bajo(x, z) && bajo(n, x)).sort(porEtiquetas)[0];
    pasos.push({ zona: z, nombre: n, tipo: 'referencia', valor: hija });
    zonas.add(hija);
  }
  throw new Error(`resolución sin fin para ${nombre}`);
}

const srv = (z) => `${ZONAS[z][0]} (${ZONAS[z][1]})`;
const textoPaso = (p) => ({
  referencia: () => `“no sé, preguntale a la zona <code>${p.valor}</code>”: NS ${ZONAS[p.valor][0]} y su A ${ZONAS[p.valor][1]}`,
  cname: () => `“${p.nombre} es un alias”: CNAME <code>${p.valor}</code>`,
  respuesta: () => `la respuesta: A <code>${p.valor}</code>`,
  nxdomain: () => '“ese nombre no existe”: NXDOMAIN',
}[p.tipo]());
const lista = (r) => `<ol>${r.pasos.map((p) => `<li>Al servidor de <code>${p.zona}</code>, ${srv(p.zona)}, por <code>${p.nombre}</code> → ${textoPaso(p)}.</li>`).join('')}</ol>${r.deCache.length ? `<p>Sale de la caché, sin preguntar: ${r.deCache.map((n) => `<code>${n}</code>`).join(', ')}.</p>` : ''}`;

// Caché al azar: algunas zonas del camino y, a veces, la respuesta final.
function cacheAlAzar(nombre, conRespuesta) {
  const camino = Object.keys(ZONAS).filter((z) => z !== '.' && bajo(nombre, z));
  const zonas = camino.filter((z) => azar(etiquetas(z) + 1) === 0 || (etiquetas(z) === 1 && azar(2)));
  const respuestas = conRespuesta && REGISTROS[nombre] ? { [nombre]: REGISTROS[nombre] } : {};
  return { zonas, respuestas };
}
const describirCache = (c) => {
  const partes = [...c.zonas.map((z) => `los servidores de <code>${z}</code>`), ...Object.keys(c.respuestas).map((n) => `la respuesta para <code>${n}</code>`)];
  return partes.length ? `En su caché (sin vencer) tiene ${partes.join(', ')}.` : 'Su caché está vacía (acaba de arrancar).';
};

function rondaDns(nivel) {
  const nombres = Object.keys(REGISTROS);
  const nombre = nivel === 'facil' || azar(4) ? elegir(nombres) : elegir(INEXISTENTES);
  const cache = cacheAlAzar(nombre, nivel === 'facil' && azar(6) === 0);
  const r = resolver(nombre, cache);
  const intro = `<p>Una PC le pide a su resolver (recursivo) la dirección de <code>${nombre}</code>. ${describirCache(cache)}</p>`;
  if (nivel === 'facil') {
    const CACHE = 'A nadie: la respuesta está en la caché';
    const camino = Object.keys(ZONAS).filter((z) => bajo(nombre, z)).sort(porEtiquetas).map(srv);
    const correcta = r.pasos.length ? srv(r.pasos[0].zona) : CACHE;
    return { html: `${intro}<p>¿A qué servidor le pregunta <strong>primero</strong> el resolver?</p>`, ...conDistractores(correcta, [...camino, CACHE]), explicacion: `<p>Arranca por la zona más cercana al nombre que ya conoce: la raíz si no sabe nada más.</p>${lista(r)}` };
  }
  if (nivel === 'medio' && r.pasos.length) {
    const p = elegir(r.pasos);
    const opciones = [...Object.keys(ZONAS).filter((z) => z !== '.' && bajo(p.nombre, z)).map((z) => textoPaso({ tipo: 'referencia', valor: z })),
      textoPaso({ tipo: 'nxdomain' }), ...Object.values(REGISTROS).filter((x) => x.A).map((x) => textoPaso({ tipo: 'respuesta', valor: x.A }))];
    if (REGISTROS[p.nombre]?.CNAME) opciones.push(textoPaso({ tipo: 'cname', valor: REGISTROS[p.nombre].CNAME, nombre: p.nombre }));
    const correcta = textoPaso(p);
    return { html: `${intro}<p>El resolver le pregunta por <code>${p.nombre}</code> al servidor de <code>${p.zona}</code>, ${srv(p.zona)}. ¿Qué le contesta?</p>`,
      ...conDistractores(correcta, opciones), explicacion: `<p>Un servidor contesta solo lo que sabe: si el nombre está en una zona delegada, devuelve una referencia a esa zona; si es su zona, la respuesta o NXDOMAIN.</p>${lista(r)}` };
  }
  const n = r.pasos.length;
  const nums = [n - 1, n, n + 1, n + 2, n + 3].filter((x) => x >= 0).map(String);
  return { html: `${intro}<p>¿Cuántas consultas manda el resolver a otros servidores hasta poder contestarle a la PC?</p>`,
    ...conDistractores(String(n), nums), explicacion: `${lista(r)}<p>Total: ${n}. Los alias (CNAME) obligan a resolver otro nombre, que puede estar en otra rama del árbol.</p>` };
}

export const dnsJuego = {
  id: 'dns-resolucion',
  titulo: 'Seguí la resolución DNS',
  intro: 'El resolver pregunta de a una zona por vez, desde la más cercana que ya conoce. En fácil, a quién le pregunta primero; en medio, qué le contestan; en difícil, cuántas consultas hacen falta, con alias y nombres que no existen.',
  niveles: [{ id: 'facil', nombre: 'Fácil: a quién primero' }, { id: 'medio', nombre: 'Medio: qué le contestan' }, { id: 'dificil', nombre: 'Difícil: cuántas consultas' }],
  generar: rondaDns,
};
