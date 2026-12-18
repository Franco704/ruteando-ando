// Juego U7: ¿Qué muestra este filtro? Filtros de visualización de Wireshark (Wireshark User's Guide, "Building Display
// Filter Expressions": campos, ==, !=, &&, || y !). Un subconjunto chico del lenguaje, evaluado sobre paquetes inventados.
import { azar, elegir, mezclar } from '../nucleo.js';

// Puro. Filtro: { campo, v } | { y: [f, g] } | { o: [f, g] } | { no: f }.
// Paquete: { src, dst, proto: 'tcp' | 'udp' | 'icmp', sport, dport, flags } (flags de TCP: 'S', 'SA', 'A', 'PA', 'FA', 'R').
export function cumple(f, p) {
  if (f.y) return f.y.every((g) => cumple(g, p));
  if (f.o) return f.o.some((g) => cumple(g, p));
  if (f.no) return !cumple(f.no, p);
  switch (f.campo) {
    case 'ip.addr': return p.src === f.v || p.dst === f.v;
    case 'ip.src': return p.src === f.v;
    case 'ip.dst': return p.dst === f.v;
    case 'tcp.port': case 'udp.port': return p.proto === f.campo.slice(0, 3) && (p.sport === f.v || p.dport === f.v);
    case 'tcp.dstport': return p.proto === 'tcp' && p.dport === f.v;
    case 'tcp.flags.syn': return p.proto === 'tcp' && p.flags.includes('S');
    case 'tcp.flags.reset': return p.proto === 'tcp' && p.flags.includes('R');
    case 'proto': return p.proto === f.v;
    default: throw new Error(`campo desconocido: ${f.campo}`);
  }
}

export function texto(f, dentro = false) {
  const par = (s) => (dentro ? `(${s})` : s);
  if (f.y) return par(f.y.map((g) => texto(g, true)).join(' && '));
  if (f.o) return par(f.o.map((g) => texto(g, true)).join(' || '));
  if (f.no) return `!${texto(f.no, true).replace(/^(?!\()(.*)$/, '($1)')}`;
  if (f.campo === 'proto') return f.v;
  if (f.campo.startsWith('tcp.flags')) return `${f.campo} == 1`;
  return `${f.campo} == ${f.v}`;
}

const HOSTS = ['10.0.0.5', '10.0.0.8', '10.0.0.20', '192.0.2.10', '198.51.100.7', '203.0.113.50'];
const SERVICIOS = [['tcp', 443], ['tcp', 80], ['tcp', 22], ['udp', 53], ['tcp', 53], ['udp', 123], ['icmp', null]];

function paquete() {
  const [proto, puerto] = elegir(SERVICIOS);
  const [cli, srv] = mezclar(HOSTS);
  const efimero = 49152 + azar(16000);
  const vuelta = azar(3) === 0; // a veces es la respuesta del servidor
  const p = { src: vuelta ? srv : cli, dst: vuelta ? cli : srv, proto, sport: vuelta ? puerto : efimero, dport: vuelta ? efimero : puerto, flags: '' };
  if (proto === 'tcp') p.flags = vuelta ? elegir(['SA', 'A', 'PA', 'R']) : elegir(['S', 'A', 'PA', 'FA']);
  if (proto === 'icmp') { p.sport = null; p.dport = null; }
  return p;
}

export const info = (p) => (p.proto === 'icmp' ? 'ICMP echo' : `${p.proto.toUpperCase()} ${p.sport} → ${p.dport}${p.flags ? ` [${p.flags}]` : ''}`);

// Un átomo que sale de un paquete de la lista: así el filtro casi siempre muestra algo
function atomo(ps, nivel) {
  const p = elegir(ps);
  const tipos = nivel === 'facil' ? ['ip.addr', 'ip.src', 'ip.dst', 'puerto', 'proto'] : ['ip.addr', 'ip.src', 'ip.dst', 'puerto', 'proto', 'tcp.flags.syn', 'tcp.flags.reset', 'tcp.dstport'];
  const t = elegir(tipos);
  if (t === 'ip.addr') return { campo: t, v: elegir([p.src, p.dst]) };
  if (t === 'ip.src') return { campo: t, v: p.src };
  if (t === 'ip.dst') return { campo: t, v: p.dst };
  if (t === 'proto') return { campo: t, v: p.proto };
  if (t === 'tcp.dstport') return { campo: t, v: p.dport ?? 443 };
  if (t.startsWith('tcp.flags')) return { campo: t };
  // El puerto bien conocido del paquete, a veces con el protocolo cruzado (tcp.port == 53 no muestra DNS por UDP)
  const bien = p.proto === 'icmp' ? 53 : Math.min(p.sport, p.dport);
  const proto = p.proto === 'icmp' || azar(4) === 0 ? elegir(['tcp', 'udp']) : p.proto;
  return { campo: `${proto}.port`, v: bien };
}

export function armarFiltro(ps, nivel) {
  const a = () => atomo(ps, nivel);
  if (nivel === 'facil') return a();
  if (nivel === 'medio') return elegir([{ y: [a(), a()] }, { o: [a(), a()] }]);
  return elegir([{ y: [a(), { no: a() }] }, { y: [{ o: [a(), a()] }, a()] }, { no: { o: [a(), a()] } }]);
}

const ORD = ['el 1', 'el 2', 'el 3', 'el 4'];
export function nombrar(set) {
  const xs = [0, 1, 2, 3].filter((i) => set[i]);
  if (!xs.length) return 'Ninguno';
  if (xs.length === 4) return 'Los cuatro';
  const t = xs.map((i) => ORD[i]);
  const s = t.length === 1 ? `Solo ${t[0]}` : `${t.slice(0, -1).join(', ')} y ${t.at(-1)}`;
  return s[0].toUpperCase() + s.slice(1);
}

function generar(nivel) {
  const ps = Array.from({ length: 4 }, paquete);
  const f = armarFiltro(ps, nivel);
  const ok = ps.map((p) => cumple(f, p));
  // Distractores: cambiar un solo paquete, la confusión más probable
  const vecinos = mezclar([0, 1, 2, 3]).slice(0, 3).map((i) => ok.map((x, j) => (j === i ? !x : x)));
  const opciones = mezclar([ok, ...vecinos].map(nombrar));
  const filas = ps.map((p, i) => `<tr><td>${i + 1}</td><td>${p.src}</td><td>${p.dst}</td><td>${info(p)}</td></tr>`).join('');
  const razones = ps.map((p, i) => `<li>Paquete ${i + 1}: ${ok[i] ? 'se muestra' : 'no se muestra'}.</li>`).join('');
  return {
    html: `<p>Filtro de visualización: <code>${texto(f)}</code></p>
<div class="table-wrap"><table><tr><th>N.º</th><th>Origen</th><th>Destino</th><th>Info</th></tr>${filas}</table></div><p>¿Qué paquetes muestra?</p>`,
    opciones, correcta: opciones.indexOf(nombrar(ok)),
    explicacion: `<ol>${razones}</ol><p><code>ip.addr</code> mira origen <em>o</em> destino; <code>tcp.port</code> mira los dos puertos pero solo en TCP (un DNS por UDP no tiene <code>tcp.port</code>); <code>tcp.flags.syn == 1</code> también muestra el SYN+ACK. <code>&&</code> pide las dos cosas, <code>||</code> alcanza con una y <code>!</code> da vuelta lo que tiene adelante.</p>`,
  };
}

export const filtrosJuego = {
  id: 'filtro-wireshark',
  titulo: '¿Qué muestra este filtro?',
  intro: 'Leé un filtro de visualización de Wireshark y decidí qué paquetes de la lista pasan. En fácil es un solo campo; en medio se combinan dos con && o ||; en difícil aparecen el ! y los paréntesis.',
  niveles: [{ id: 'facil', nombre: 'Fácil' }, { id: 'medio', nombre: 'Medio' }, { id: 'dificil', nombre: 'Difícil' }],
  generar,
};
