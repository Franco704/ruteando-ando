// Juegos U11. "Diseño en tres capas": funciones de cada capa, enlaces con y sin núcleo (N·2 contra N·(N−1)/2) y
// sobresuscripción de uplinks, todo de la Campus LAN and Wireless LAN Design Guide de Cisco (2020), resumida.
// "Clasificá el tráfico": campo DS de RFC 2474 (DSCP de 6 bits, Default 000000, Class Selector xxx000 compatible con la
// precedencia IP, §4.2.2.3). EF = 46 y AFxy = 8x + 2y vienen de RFC 3246 y 2597, y la tabla aplicación → clase de
// RFC 4594: ninguna está en la carpeta (la lección lo avisa). EF = 0xb8 lo confirma la captura VoIP de The Ultimate PCAP.
import { azar, elegir, mezclar } from '../nucleo.js';

// ---------- Diseño en tres capas ----------

// Puro. Enlaces redundantes entre n bloques de distribución: con núcleo, dos por bloque; sin núcleo, malla completa.
export const enlaces = (n, nucleo) => (nucleo ? n * 2 : (n * (n - 1)) / 2);

// Puro. grupos = [[puertos, Gbps], ...] de acceso; uplinks = [cantidad, Gbps]. Devuelve la relación x de "x:1".
export const sobresuscripcion = (grupos, [n, g]) =>
  Math.round((grupos.reduce((s, [p, v]) => s + p * v, 0) / (n * g)) * 100) / 100;

const CAPAS = ['Acceso', 'Distribución', 'Núcleo'];
const FUNCIONES = [
  ['Dar PoE a los teléfonos IP y a los AP', 0],
  ['Pedir 802.1X antes de dejar entrar a una PC', 0],
  ['DHCP snooping, DAI y BPDU guard en los puertos de usuarios', 0],
  ['Poner la VLAN de voz en el puerto del teléfono', 0],
  ['Puertos multigigabit para los AP Wi-Fi 6', 0],
  ['Encolar la voz en el uplink de un switch de piso', 0],
  ['Ser la frontera entre la capa 2 del edificio y la capa 3', 1],
  ['Resumir las rutas del edificio hacia el resto del campus', 1],
  ['Ser el gateway de las VLAN del edificio', 1],
  ['Juntar los uplinks de todos los switches de piso', 1],
  ['Cortar el dominio de STP para que un lazo no salga del edificio', 1],
  ['Unir los bloques de distribución de varios edificios', 2],
  ['Reenviar rápido, solo en capa 3 y sin políticas complicadas', 2],
  ['Enlaces de 100 Gbps entre el centro de datos y cada edificio', 2],
];

function generarCapas(nivel) {
  if (nivel === 'facil') {
    const [f, k] = elegir(FUNCIONES);
    return {
      html: `<p>En un campus de varios edificios con diseño jerárquico, ¿en qué capa va esto?</p><p><strong>${f}</strong></p>`,
      opciones: CAPAS, correcta: k,
      explicacion: `<p><strong>${CAPAS[k]}.</strong> ${['El acceso es donde se conectan las personas y los equipos: ahí van la energía, la seguridad de cada puerto y la primera clasificación del tráfico.', 'La distribución junta el acceso de un edificio, es la frontera entre capa 2 y capa 3 y el lugar natural para resumir rutas y contener fallas.', 'El núcleo solo une distribuciones: capa 3, rápido y simple, porque si se cae, se cae todo.'][k]}</p>`,
    };
  }
  if (nivel === 'medio') {
    const n = 3 + azar(8), nucleo = azar(2) === 0, ok = enlaces(n, nucleo), otro = enlaces(n, !nucleo);
    const cand = new Set([ok, otro, n, n * (n - 1), n + 1].filter((x) => x > 0));
    while (cand.size < 4) cand.add(ok + 1 + azar(6));
    const opciones = mezclar([...cand].slice(0, 4)).map(String);
    return {
      html: `<p>Un campus tiene <strong>${n} bloques de distribución</strong> (uno por edificio), cada uno con dos switches. Si ${nucleo ? 'los unís a través de una capa de <strong>núcleo</strong>' : 'los unís <strong>todos con todos, sin núcleo</strong>'}, ¿cuántos enlaces redundantes hacen falta según la guía de Cisco?</p>`,
      opciones, correcta: opciones.indexOf(String(ok)),
      explicacion: `<p>Con núcleo: N × 2 = ${n * 2}. Sin núcleo: N × (N − 1) / 2 = ${(n * (n - 1)) / 2}. La malla crece con el cuadrado de N y el núcleo en línea recta: desde 6 distribuciones el núcleo usa menos enlaces (con 5 empatan). La guía recomienda núcleo con más de tres distribuciones, también para achicar el dominio de falla y las fibras entre edificios.</p>`,
    };
  }
  // difícil: sobresuscripción de un switch o de un stack
  const sw = 1 + azar(4), mg = elegir([0, 8, 12]), vel = elegir([2.5, 5, 10]);
  const grupos = [[sw * (48 - mg), 1], ...(mg ? [[sw * mg, vel]] : [])];
  const up = [elegir([2, 4]), elegir([10, 25, 40])];
  const ok = sobresuscripcion(grupos, up);
  const fmt = (x) => `${String(x).replace('.', ',')}:1`;
  const cand = new Set([ok, sobresuscripcion(grupos, [up[0] / 2, up[1]]), sobresuscripcion([[sw * 48, 1]], up), Math.round((ok / 2) * 100) / 100]);
  while (cand.size < 4) cand.add(Math.round((ok + 1 + azar(5)) * 100) / 100);
  const vals = mezclar([...cand].slice(0, 4));
  const total = grupos.reduce((s, [p, v]) => s + p * v, 0);
  return {
    html: `<p>${sw === 1 ? 'Un switch de acceso de 48 puertos' : `Un stack de ${sw} switches de acceso de 48 puertos`}${mg ? `: ${mg} puertos por switch van a ${String(vel).replace('.', ',')} Gbps (AP) y el resto a 1 Gbps` : ', todos a 1 Gbps'}. Sube con <strong>${up[0]} × ${up[1]} Gbps</strong>, todos activos (EtherChannel). ¿Cuál es la sobresuscripción máxima del uplink?</p>`,
    opciones: vals.map(fmt), correcta: vals.indexOf(ok),
    explicacion: `<p>Acceso: ${grupos.map(([p, v]) => `${p} × ${String(v).replace('.', ',')}`).join(' + ')} = ${String(total).replace('.', ',')} Gbps. Uplink: ${up[0] * up[1]} Gbps. Relación ${fmt(ok)}. La guía cuenta casos reales de hasta 20:1 entre acceso y distribución; cuanto más alta, más probable la congestión momentánea, y por eso se encola la voz en el uplink.</p>`,
  };
}

export const tresCapasJuego = {
  id: 'tres-capas',
  titulo: 'Diseño en tres capas',
  intro: 'Acceso, distribución y núcleo: ubicá cada función en su capa (fácil), contá los enlaces que ahorra un núcleo (medio) y calculá la sobresuscripción de un uplink (difícil). Todo sale de la guía de diseño de campus de Cisco.',
  niveles: [{ id: 'facil', nombre: 'Fácil' }, { id: 'medio', nombre: 'Medio' }, { id: 'dificil', nombre: 'Difícil' }],
  generar: generarCapas,
};

// ---------- Clasificá el tráfico ----------

// Puro. Nombre → DSCP decimal: Default/DF = 0, CSx = 8x, AFxy = 8x + 2y, EF = 46. null si no es un nombre válido.
export function valorDscp(nombre) {
  const s = nombre.toUpperCase();
  if (s === 'DF' || s === 'DEFAULT') return 0;
  if (s === 'EF') return 46;
  let m = s.match(/^CS([0-7])$/);
  if (m) return 8 * m[1];
  m = s.match(/^AF([1-4])([1-3])$/);
  return m ? 8 * m[1] + 2 * m[2] : null;
}
const NOMBRES = ['DF', 'EF', ...[1, 2, 3, 4, 5, 6, 7].map((x) => `CS${x}`), ...[1, 2, 3, 4].flatMap((x) => [1, 2, 3].map((y) => `AF${x}${y}`))];
// Puro. DSCP decimal → nombre, o null si no es uno de los estándar.
export const nombreDscp = (v) => NOMBRES.find((n) => valorDscp(n) === v) ?? null;
// El byte entero (ToS en IPv4, Traffic Class en IPv6): el DSCP ocupa los 6 bits altos y ECN los 2 bajos (en 0).
export const byteTos = (v) => `0x${(v << 2).toString(16).padStart(2, '0')}`;
// Lo que ve un equipo que solo mira la precedencia IP: los 3 bits altos (RFC 2474 §4.2.2.3).
export const precedencia = (v) => v >> 3;

const APPS = [
  ['La voz de una llamada (RTP)', 'EF', 'necesita poco retardo, poca variación y casi nada de pérdida: va a la cola de prioridad'],
  ['Una videoconferencia', 'AF41', 'es interactiva y pesada; tolera algo más que la voz, así que va a una cola con ancho de banda reservado'],
  ['Los mensajes de OSPF y BGP entre routers', 'CS6', 'es tráfico de control de la red; RFC 2474 exige que CS6 y CS7 salgan antes que el tráfico común'],
  ['Una consulta al sistema de facturación', 'AF21', 'es un dato transaccional: alguien espera la respuesta, pero no se corta si tarda un poco'],
  ['La copia de respaldo de la noche', 'AF11', 'es masivo y elástico: puede esperar'],
  ['La navegación web de todos los días', 'DF', 'es el servicio de siempre, best effort'],
];

function generarQos(nivel) {
  if (nivel === 'facil') {
    const [app, k, por] = elegir(APPS);
    const opciones = mezclar([k, ...mezclar(APPS.map((a) => a[1]).filter((x) => x !== k)).slice(0, 3)]);
    return {
      html: `<p>Política de QoS de una empresa con voz y video. ¿Con qué DSCP marcás esto?</p><p><strong>${app}</strong></p>`,
      opciones: opciones.map((n) => `${n} (${valorDscp(n)})`), correcta: opciones.indexOf(k),
      explicacion: `<p><strong>${k} (${valorDscp(k)})</strong>: ${por}. Es la convención de RFC 4594; cada red puede tener la suya, siempre que la respete de punta a punta.</p>`,
    };
  }
  if (nivel === 'medio') {
    const n = elegir(NOMBRES.filter((x) => x !== 'DF')), v = valorDscp(n);
    if (azar(2)) {
      const cand = new Set([v, v + 2, v - 2, v + 8, v - 8].filter((x) => x >= 0 && x < 64));
      while (cand.size < 4) cand.add(azar(64));
      const opciones = mezclar([...cand].slice(0, 4));
      return { html: `<p>¿Qué valor decimal tiene el DSCP <strong>${n}</strong>?</p>`, opciones: opciones.map(String), correcta: opciones.indexOf(v), explicacion: explicar(n) };
    }
    const cand = new Set([n, ...mezclar(NOMBRES.filter((x) => x !== n)).slice(0, 3)]);
    const opciones = mezclar([...cand]);
    return { html: `<p>Un paquete llega con DSCP <strong>${v}</strong> (${v.toString(2).padStart(6, '0')} en binario). ¿Qué clase es?</p>`, opciones, correcta: opciones.indexOf(n), explicacion: explicar(n) };
  }
  // difícil: byte en hexadecimal, precedencia vista por un equipo viejo o descarte dentro de una clase AF
  const tipo = elegir(['hex', 'prec', 'descarte']);
  if (tipo === 'descarte') {
    const x = 1 + azar(4), opciones = [1, 2, 3].map((y) => `AF${x}${y}`);
    return {
      html: `<p>El enlace se congestiona y la cola de la clase AF${x} se llena. ¿Qué paquetes empieza a descartar primero el router?</p>`,
      opciones, correcta: 2,
      explicacion: `<p>En AFxy, la x es la cola y la y la <strong>precedencia de descarte</strong>: AF${x}3 se descarta antes que AF${x}2, y AF${x}2 antes que AF${x}1. Es la idea de RIO/WRED de Peterson y Davie: un borde marca “dentro del perfil” lo que respeta lo contratado y con descarte más alto lo que se pasa.</p>`,
    };
  }
  const n = elegir(NOMBRES.filter((x) => x !== 'DF')), v = valorDscp(n);
  if (tipo === 'hex') {
    const cand = new Set([byteTos(v), `0x${v.toString(16).padStart(2, '0')}`, byteTos(v ^ 2), byteTos((v + 8) % 64)]);
    while (cand.size < 4) cand.add(byteTos(azar(64)));
    const opciones = mezclar([...cand].slice(0, 4));
    return {
      html: `<p>Wireshark muestra el campo DS entero, en hexadecimal, como en “Differentiated Services Field: 0x…”. Si el DSCP es <strong>${n}</strong> y ECN está en 0, ¿qué valor aparece?</p>`,
      opciones, correcta: opciones.indexOf(byteTos(v)),
      explicacion: `<p>${n} = ${v} = ${v.toString(2).padStart(6, '0')}. El DSCP ocupa los 6 bits altos del byte y ECN los 2 bajos: ${v.toString(2).padStart(6, '0')}00 = <strong>${byteTos(v)}</strong> (es multiplicar por 4). En la captura VoIP de la lección, EF aparece como 0xb8.</p>`,
    };
  }
  const opciones = mezclar([0, 1, 2, 3, 4, 5, 6, 7]).filter((p) => p !== precedencia(v)).slice(0, 3).concat(precedencia(v));
  const ops = mezclar(opciones);
  return {
    html: `<p>Un switch viejo solo entiende la <strong>precedencia IP</strong> (los 3 primeros bits del viejo byte ToS). Le llega un paquete marcado <strong>${n}</strong>. ¿Qué precedencia ve?</p>`,
    opciones: ops.map(String), correcta: ops.indexOf(precedencia(v)),
    explicacion: `<p>${n} = ${v.toString(2).padStart(6, '0')}: los 3 bits altos son ${(v >> 3).toString(2).padStart(3, '0')} = <strong>${precedencia(v)}</strong>. RFC 2474 (§4.2.2.3) lo dice con un ejemplo: 011010 puede tratarse igual que 011000. Por eso los DSCP se eligieron compatibles con la precedencia.</p>`,
  };
}

function explicar(n) {
  const v = valorDscp(n), b = v.toString(2).padStart(6, '0');
  if (n === 'EF') return `<p>EF (Expedited Forwarding) = <strong>46</strong> = ${b}: la clase de poco retardo y poca pérdida, la de la voz.</p>`;
  if (n.startsWith('CS')) return `<p>${n} = ${n[2]} × 8 = <strong>${v}</strong> = ${b}. Los Class Selector tienen la forma xxx000 (RFC 2474 §4.2.2.1): los tres bits de la vieja precedencia IP y tres ceros.</p>`;
  return `<p>${n} = 8 × ${n[2]} + 2 × ${n[3]} = <strong>${v}</strong> = ${b}. En AFxy, la x (1 a 4) es la cola y la y (1 a 3) la precedencia de descarte.</p>`;
}

export const qosJuego = {
  id: 'qos-clase',
  titulo: 'Clasificá el tráfico',
  intro: 'Marcá cada aplicación con su DSCP (fácil), pasá de nombre a número y de número a nombre (medio), y leé el byte como lo muestra Wireshark, la precedencia que ve un equipo viejo y qué se descarta primero (difícil).',
  niveles: [{ id: 'facil', nombre: 'Fácil' }, { id: 'medio', nombre: 'Medio' }, { id: 'dificil', nombre: 'Difícil' }],
  generar: generarQos,
};
