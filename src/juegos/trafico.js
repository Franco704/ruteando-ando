// Juegos de la unidad 7. Los paquetes de "¿Qué protocolo es?" son líneas de las fichas de tshark generadas en la carpeta
// de fuentes (no se copia ninguna captura). El modelo de TCP sigue RFC 9293 §3.4 (SYN y FIN ocupan un número de
// secuencia), §3.5 (handshake), §3.5.2 (RST a un puerto cerrado) y §3.6 (cierre).
import { azar, elegir, mezclar, esc } from '../nucleo.js';

// ---------- ¿Qué protocolo es? ----------
// capa: lo que se ve debajo de la aplicación (EtherType, protocolo IP o transporte con puertos).
export const PAQUETES = [
  { nivel: 'facil', f: 'dhcp.pcap', n: 1, src: '0.0.0.0', dst: '255.255.255.255', capa: 'UDP 68 → 67', info: 'Discover - Transaction ID 0x3d1d', resp: 'DHCP', e: 'Origen 0.0.0.0 (todavía no tiene dirección), destino broadcast y puertos 68 → 67: un cliente DHCP buscando servidor.' },
  { nivel: 'facil', f: 'http.cap', n: 13, src: '145.254.160.237', dst: '145.253.2.203', capa: 'UDP 3009 → 53', info: 'Standard query 0x0023 A pagead2.googlesyndication.com', resp: 'DNS', e: 'UDP al puerto 53 con una pregunta por un registro A: DNS.' },
  { nivel: 'facil', f: 'http.cap', n: 4, src: '145.254.160.237', dst: '65.208.228.223', capa: 'TCP 3372 → 80', info: 'GET /download.html HTTP/1.1', resp: 'HTTP', e: 'TCP al puerto 80 con un GET en texto claro: HTTP.' },
  { nivel: 'facil', f: 'arp-storm.pcap', n: 1, src: 'Cisco_af:f4:54', dst: 'Broadcast', capa: 'EtherType 0x0806', info: 'Who has 24.166.173.159? Tell 24.166.172.1', resp: 'ARP', e: 'Sin cabecera IP, a broadcast y “¿quién tiene esta IP?”: ARP.' },
  { nivel: 'facil', f: 'ospf.cap', n: 1, src: '192.168.170.8', dst: '224.0.0.5', capa: 'IP, protocolo 89', info: 'Hello Packet', resp: 'OSPF', e: 'Protocolo IP 89 hacia 224.0.0.5 (todos los routers OSPF): un Hello de OSPF.' },
  { nivel: 'facil', f: 'intro-wireshark-trace1 (Kurose)', n: 2, src: 'fe80::a4f1:94ff:fec5:4e', dst: 'ff02::1', capa: 'IPv6, siguiente cabecera 58', info: 'Router Advertisement', resp: 'ICMPv6', e: 'Siguiente cabecera 58 y un Router Advertisement a todos los nodos: ICMPv6 (NDP).' },
  { nivel: 'facil', f: 'ipv4frags.pcap', n: 2, src: '2.1.1.2', dst: '2.1.1.1', capa: 'IP, protocolo 1', info: 'Echo (ping) request id=0x13c2, seq=1/256, ttl=64', resp: 'ICMP', e: 'Protocolo IP 1 y un Echo request: un ping, ICMP.' },
  { nivel: 'facil', f: 'v6.pcap', n: 19, src: '3ffe:501:410:0:2c0:dfff:fe47:33e', dst: '3ffe:507:0:1:200:86ff:fe05:80da', capa: 'TCP 22 → 1022', info: 'Server: Protocol (SSH-1.5-1.2.26)', resp: 'SSH', e: 'Desde el puerto 22 y el servidor anuncia su versión “SSH-1.5”: SSH.' },
  { nivel: 'medio', f: 'mpls-basic.cap', n: 3, src: '10.1.2.2', dst: '224.0.0.10', capa: 'IP, protocolo 88', resp: 'EIGRP', e: 'Protocolo IP 88 hacia 224.0.0.10: EIGRP. No usa ni TCP ni UDP.' },
  { nivel: 'medio', f: 'stp.pcap', n: 1, src: 'Cisco_87:85:04', dst: '01:80:c2:00:00:00', capa: 'LLC (sin EtherType)', resp: 'STP', e: 'Una trama LLC hacia 01:80:c2:00:00:00, la dirección de grupo de los bridges: una BPDU de STP.' },
  { nivel: 'medio', f: 'cdp.pcap', n: 1, src: 'Cisco_d5:d5:15', dst: '01:00:0c:cc:cc:cc', capa: 'LLC/SNAP', resp: 'CDP', e: 'La dirección 01:00:0c:cc:cc:cc es la de los protocolos de Cisco (CDP, VTP, DTP…); con SNAP, CDP.' },
  { nivel: 'medio', f: 'lldp.minimal.pcap', n: 1, src: 'ExtremeNetwo_1f:a7:26', dst: '01:80:c2:00:00:0e', capa: 'EtherType 0x88cc', resp: 'LLDP', e: 'EtherType 0x88cc hacia 01:80:c2:00:00:0e: LLDP, el CDP estándar.' },
  { nivel: 'medio', f: 'bgp.pcap', n: 8, src: '192.168.0.15', dst: '192.168.0.33', capa: 'TCP 2124 → 179', resp: 'BGP', e: 'TCP al puerto 179: BGP.' },
  { nivel: 'medio', f: 'intro-wireshark-trace1 (Kurose)', n: 6, src: '10.0.0.44', dst: '23.38.112.64', capa: 'TCP 53955 → 443', resp: 'TLS', e: 'TCP al puerto 443: HTTPS, es decir, HTTP dentro de TLS. Wireshark lo muestra como TLS porque no puede ver lo de adentro.' },
  { nivel: 'medio', f: 'tls-wireshark-trace1 (Kurose)', n: 1, src: '192.168.1.46', dst: '224.0.0.251', capa: 'UDP 5353 → 5353', resp: 'mDNS', e: 'UDP 5353 hacia 224.0.0.251: DNS multicast (mDNS), los equipos que se anuncian en la LAN.' },
  { nivel: 'medio', f: 'tls-wireshark-trace1 (Kurose)', n: 4, src: '192.168.1.46', dst: '224.0.0.251', capa: 'IP, protocolo 2', resp: 'IGMP', e: 'Protocolo IP 2: IGMP, el equipo avisa que quiere recibir ese grupo multicast.' },
  { nivel: 'medio', f: 'mpls-basic.cap', n: 32, src: '10.1.2.1', dst: '10.34.0.1', capa: 'TCP 11001 → 23', resp: 'Telnet', e: 'TCP al puerto 23: Telnet (todavía es el SYN; lo que viaje después irá en claro).' },
  { nivel: 'medio', f: 'v6.pcap', n: 13, src: 'fe80::260:97ff:fe07:69ea', dst: 'ff02::9', capa: 'UDP 521 → 521', resp: 'RIPng', e: 'UDP 521 hacia ff02::9 (todos los routers RIP): RIPng, RIP para IPv6.' },
  { nivel: 'dificil', f: '200722_tcp_anon.pcapng', n: 4, src: '192.168.200.135', dst: '192.168.200.21', capa: 'TCP 7875 → 2000', info: 'Len=6', resp: 'Ninguno: TCP con datos', e: 'El puerto 2000 no es de ningún protocolo que Wireshark reconozca: muestra los bytes como “data”. Mirando el contenido (Follow TCP Stream) dice “hello”: alguien usando algo como netcat.' },
  { nivel: 'dificil', f: 'ipv4frags.pcap', n: 1, src: '2.1.1.2', dst: '2.1.1.1', capa: 'IP, protocolo 1, MF=1, offset 0', resp: 'IPv4 (fragmento)', e: 'Es el primer fragmento de un ICMP grande: hasta reunir todos los fragmentos, Wireshark lo muestra como IPv4 y el ICMP aparece en el último.' },
  { nivel: 'dificil', f: 'The-Ultimate-PCAP', n: 47146, src: '194.247.4.10', dst: '100.93.7.250', capa: 'UDP 4500 → 4500', resp: 'ESP', e: 'UDP 4500 después de un IKE: es ESP metido en UDP para cruzar un NAT (NAT-T). Lo de adentro va cifrado.' },
  { nivel: 'dificil', f: 'dhcp-wireshark-trace1-1 (Kurose)', n: 2, src: '3.235.96.62', dst: '192.168.86.65', capa: 'TCP 443 → …', info: 'Encrypted Alert', resp: 'TLS', e: 'Desde el puerto 443 con un “Encrypted Alert”: un aviso de TLS, casi siempre el cierre de la sesión cifrada.' },
  { nivel: 'dificil', f: 'tls-wireshark-trace1 (Kurose)', n: 21, src: '192.168.0.254', dst: '192.168.1.245', capa: 'IP, protocolo 1 (lleva adentro una cabecera IP y UDP)', resp: 'ICMP', e: 'Un mensaje de error ICMP (Destination unreachable) lleva copiado el principio del paquete que falló: por eso se ven dos cabeceras IP. El protocolo del paquete es ICMP.' },
  { nivel: 'dificil', f: 'ethernet-wireshark-trace1 (Kurose)', n: 37, src: '185.156.73.21', dst: '128.119.247.66', capa: 'TCP 48760 → 12506', info: '[SYN] Win=1024 Len=0', resp: 'Ninguno: un SYN suelto', e: 'Un SYN a un puerto alto, desde Internet, con ventana 1024 y sin opciones: así se ven los SYN de un escaneo. No hay aplicación todavía, y quizás nunca la haya.' },
];
const NOMBRES = [...new Set(PAQUETES.map((p) => p.resp))];

function rondaProtocolo(nivel) {
  const p = elegir(PAQUETES.filter((x) => x.nivel === nivel));
  const opciones = mezclar([p.resp, ...mezclar(NOMBRES.filter((x) => x !== p.resp)).slice(0, 3)]);
  return {
    html: `<p>Paquete ${p.n} de <code>${esc(p.f)}</code>. ¿Qué protocolo es?</p>
<div class="table-wrap"><table><tbody>
<tr><th>Origen</th><td><code>${esc(p.src)}</code></td></tr>
<tr><th>Destino</th><td><code>${esc(p.dst)}</code></td></tr>
<tr><th>Debajo</th><td>${esc(p.capa)}</td></tr>
${p.info ? `<tr><th>Info</th><td><code>${esc(p.info)}</code></td></tr>` : ''}
</tbody></table></div>`,
    opciones, correcta: opciones.indexOf(p.resp),
    explicacion: `<p>${p.e}</p><p>Wireshark decide el protocolo mirando de abajo hacia arriba: EtherType, protocolo IP, y después el puerto (y a veces el contenido). Un puerto conocido es una pista, no una prueba.</p>`,
  };
}

export const protocoloJuego = {
  id: 'que-protocolo',
  titulo: '¿Qué protocolo es?',
  intro: 'Paquetes reales de las capturas de la unidad, con la columna de protocolo tapada. En fácil se ve la columna Info; en medio solo direcciones, protocolo IP o EtherType y puertos; en difícil, trampas: fragmentos, puertos sin protocolo conocido, ESP dentro de UDP, errores ICMP y escaneos.',
  niveles: [{ id: 'facil', nombre: 'Fácil: con Info' }, { id: 'medio', nombre: 'Medio: solo cabeceras' }, { id: 'dificil', nombre: 'Difícil: trampas' }],
  generar: rondaProtocolo,
};

// ---------- Flags del handshake TCP ----------
const MOD = 2 ** 32;
const suma = (a, b) => (a + b) % MOD;

// Una conexión completa: handshake, datos (con su ACK) y cierre de cuatro segmentos.
// datos: [{ de: 'c' | 's', len }]; cierra: 'c' | 's'.
export function conexion({ isnC, isnS, datos = [], cierra = 'c' }) {
  const sig = { c: suma(isnC, 1), s: suma(isnS, 1) }; // próximo número de secuencia de cada lado
  const otro = (x) => (x === 'c' ? 's' : 'c');
  const segs = [
    { de: 'c', flags: ['SYN'], seq: isnC, ack: null, len: 0 },
    { de: 's', flags: ['SYN', 'ACK'], seq: isnS, ack: sig.c, len: 0 },
    { de: 'c', flags: ['ACK'], seq: sig.c, ack: sig.s, len: 0 },
  ];
  for (const d of datos) {
    segs.push({ de: d.de, flags: ['PSH', 'ACK'], seq: sig[d.de], ack: sig[otro(d.de)], len: d.len });
    sig[d.de] = suma(sig[d.de], d.len);
    segs.push({ de: otro(d.de), flags: ['ACK'], seq: sig[otro(d.de)], ack: sig[d.de], len: 0 });
  }
  const a = cierra, b = otro(cierra);
  segs.push({ de: a, flags: ['FIN', 'ACK'], seq: sig[a], ack: sig[b], len: 0 });
  sig[a] = suma(sig[a], 1); // el FIN ocupa un número de secuencia
  segs.push({ de: b, flags: ['ACK'], seq: sig[b], ack: sig[a], len: 0 });
  segs.push({ de: b, flags: ['FIN', 'ACK'], seq: sig[b], ack: sig[a], len: 0 });
  sig[b] = suma(sig[b], 1);
  segs.push({ de: a, flags: ['ACK'], seq: sig[a], ack: sig[b], len: 0 });
  return segs;
}

// RFC 9293 §3.5.2, caso 1: un segmento sin ACK que llega a un puerto cerrado recibe RST con seq 0 y ack = seq + largo
// (el SYN cuenta como 1). Si trae ACK, el RST toma la secuencia de ese ACK y no lleva ACK.
export function rstCerrado(seg) {
  if (seg.flags.includes('ACK')) return { flags: ['RST'], seq: seg.ack, ack: null, len: 0 };
  const largo = seg.len + (seg.flags.includes('SYN') ? 1 : 0) + (seg.flags.includes('FIN') ? 1 : 0);
  return { flags: ['RST', 'ACK'], seq: 0, ack: suma(seg.seq, largo), len: 0 };
}

export const flagsTexto = (f) => f.join(', ');
const QUIEN = { c: 'cliente → servidor', s: 'servidor → cliente' };
const CORTO = { c: 'C→S', s: 'S→C' };
const segTexto = (s, i) => `${String(i + 1).padStart(2)} ${CORTO[s.de]} ${`[${flagsTexto(s.flags)}]`.padEnd(10)} Seq=${s.seq}${s.ack === null ? '' : ` Ack=${s.ack}`} Len=${s.len}`;
const FLAGS = ['SYN', 'SYN, ACK', 'ACK', 'PSH, ACK', 'FIN, ACK', 'RST, ACK'];

function datosAlAzar() {
  const n = 1 + azar(3);
  return Array.from({ length: n }, (_, i) => ({ de: i === 0 ? 'c' : elegir(['c', 's']), len: elegir([6, 120, 517, 1448, 1460]) }));
}

function rondaTcp(nivel) {
  const relativos = nivel === 'facil';
  const isnC = relativos ? 0 : azar(MOD), isnS = relativos ? 0 : azar(MOD);
  if (nivel === 'dificil' && azar(3) === 0) {
    const syn = { de: 'c', flags: ['SYN'], seq: isnC, ack: null, len: 0 };
    const r = rstCerrado(syn);
    const respuesta = `${r.seq} ${r.ack}`;
    return {
      html: `<p>Un cliente manda un SYN a un puerto donde no escucha nadie:</p><pre>${segTexto(syn, 0)}</pre><p>El servidor responde con un RST. Escribí su número de secuencia y su número de acuse, separados por un espacio.</p>`,
      placeholder: 'seq ack', respuesta,
      validar: (t) => t.trim().split(/\s+/).join(' ') === respuesta,
      explicacion: `<p>RFC 9293 §3.5.2: si el SYN no trae ACK, el RST sale con secuencia 0 y acusa “secuencia + largo”, y el SYN cuenta como 1: <code>${isnC} + 1 = ${r.ack}</code>. Respuesta: <code>[RST, ACK] Seq=0 Ack=${r.ack}</code>. Así se ve un puerto cerrado; un puerto filtrado por un firewall casi siempre no contesta nada.</p>`,
    };
  }
  const segs = conexion({ isnC, isnS, datos: datosAlAzar(), cierra: elegir(['c', 's']) });
  const k = nivel === 'facil' ? 1 + azar(segs.length - 1) : 2 + azar(segs.length - 2);
  const s = segs[k], visto = segs.slice(0, k).map(segTexto).join('\n');
  const pista = `${QUIEN[s.de]}${s.len ? `, con ${s.len} bytes de datos` : ''}`;
  if (nivel === 'facil') {
    const opciones = FLAGS;
    return {
      html: `<p>Los primeros segmentos de una conexión (números relativos; C es el cliente y S el servidor):</p><pre>${visto}</pre><p>El próximo segmento va ${pista}. ¿Qué flags lleva?</p>`,
      opciones, correcta: opciones.indexOf(flagsTexto(s.flags)),
      explicacion: `<p>Era <code>${segTexto(s, k)}</code>.</p><p>Handshake: SYN, SYN+ACK, ACK. Con datos va PSH+ACK y el otro lado acusa con ACK. Para cerrar, cada lado manda su FIN y el otro lo acusa: FIN+ACK, ACK, FIN+ACK, ACK. Después del primer SYN, todos los segmentos llevan ACK.</p>`,
    };
  }
  const campo = s.ack === null || azar(2) ? 'seq' : 'ack';
  const respuesta = String(s[campo]);
  return {
    html: `<p>Una conexión con números absolutos (C es el cliente y S el servidor):</p><pre>${visto}</pre><p>El próximo segmento va ${pista}, con flags <code>[${flagsTexto(s.flags)}]</code>. ¿Cuál es su número de <strong>${campo === 'seq' ? 'secuencia' : 'acuse (ack)'}</strong>?</p>`,
    placeholder: 'un número', respuesta,
    validar: (t) => t.trim() === respuesta,
    explicacion: `<p>Era <code>${segTexto(s, k)}</code>.</p><p>La secuencia de un lado avanza con los bytes que manda, y el SYN y el FIN cuentan como 1 cada uno. El ack es el próximo byte que se espera del otro lado: su última secuencia más su largo. Los números dan la vuelta en 2<sup>32</sup>.</p>`,
  };
}

export const tcpJuego = {
  id: 'tcp-flags',
  titulo: 'Flags del handshake TCP',
  intro: 'Conexiones TCP generadas al azar: handshake, datos y cierre. En fácil, adiviná las flags del próximo segmento con números relativos; en medio, calculá su secuencia o su acuse con números absolutos; en difícil, además, el RST de un puerto cerrado.',
  niveles: [{ id: 'facil', nombre: 'Fácil: flags' }, { id: 'medio', nombre: 'Medio: seq y ack' }, { id: 'dificil', nombre: 'Difícil: con RST' }],
  generar: rondaTcp,
};
