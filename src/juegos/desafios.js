// Fase 14: desafíos de captura. Cada uno es una pregunta con una respuesta que se comprueba abriendo la captura.
// Capturas de la wiki de Wireshark (SampleCaptures): se enlazan, no se suben. Todas las respuestas se sacaron con
// tshark -n -r <archivo> sobre las copias de 40-trafico/muestras (diciembre de 2026).
import { elegir } from '../nucleo.js';

const WIKI = 'https://wiki.wireshark.org/SampleCaptures';

// Para comparar: sin mayúsculas ni espacios de más; una MAC con guiones vale igual que con dos puntos.
export const normalizar = (t) => String(t).trim().toLowerCase().replace(/\s+/g, ' ').replace(/-/g, ':');

export const DESAFIOS = [
  // N1
  { nivel: 'facil', archivo: 'dhcp.pcap', filtro: 'dhcp', q: '¿Qué dirección IPv4 le ofrece el servidor al cliente?', r: ['192.168.0.10'],
    e: 'El OFFER (paquete 2) y el ACK (4) llevan 192.168.0.10 en <code>yiaddr</code> (“your IP address”); el servidor es 192.168.0.1.' },
  { nivel: 'facil', archivo: 'dhcp.pcap', filtro: 'dhcp.option.dhcp == 5', q: '¿Cuántos segundos dura el préstamo (lease) que da el ACK?', r: ['3600'],
    e: 'Opción 51 del ACK: 3600 s, una hora. El cliente intentará renovar a la mitad (T1).' },
  { nivel: 'facil', archivo: 'dns.cap', filtro: 'dns.qry.name == "www.netbsd.org" && dns.flags.response == 1', q: '¿Qué dirección IPv4 devuelve el servidor para www.netbsd.org?', r: ['204.152.190.12'],
    e: 'Paquete 10: la respuesta a la consulta A (tipo 1) del paquete 9.' },
  { nivel: 'facil', archivo: 'dns.cap', filtro: 'dns.flags.rcode != 0', q: '¿Qué código de respuesta (número de rcode) recibe la consulta por www.example.notginh?', r: ['3', 'nxdomain'],
    e: 'Paquete 22: rcode 3, NXDOMAIN. El dominio no existe.' },
  { nivel: 'facil', archivo: 'cdp.pcap', filtro: 'cdp', q: '¿Qué plataforma (modelo) anuncia el equipo por CDP?', r: ['cisco 1601', '1601'],
    e: 'El campo Platform dice “cisco 1601”; el Device ID es R1 y el puerto, Ethernet0.' },
  { nivel: 'facil', archivo: 'http.cap', filtro: 'http.request', q: '¿Qué ruta (URI) pide el navegador en la primera petición HTTP?', r: ['/download.html'],
    e: 'Paquete 4: <code>GET /download.html</code> a www.ethereal.com. La segunda petición (18) es un anuncio de otro servidor.' },
  // N2
  { nivel: 'medio', archivo: 'stp.pcap', filtro: 'stp', q: '¿Cuál es la MAC del puente raíz que anuncian las BPDU?', r: ['00:1c:0e:87:78:00'],
    e: 'Root Identifier: prioridad 32768 y MAC 00:1c:0e:87:78:00. El que manda las BPDU es otro switch (00:1c:0e:87:85:00).' },
  { nivel: 'medio', archivo: 'stp.pcap', filtro: 'stp', q: '¿Qué costo de camino a la raíz anuncia el switch que manda las BPDU?', r: ['4'],
    e: 'Root Path Cost 4: un enlace de 1 Gbps en la escala corta de costos que Cisco usa por defecto. El switch está a un salto de la raíz.' },
  { nivel: 'medio', archivo: 'ipv4frags.pcap', filtro: 'ip.flags.mf == 1 || ip.frag_offset > 0', q: 'El segundo fragmento, ¿desde qué byte del dato original empieza? (offset en bytes)', r: ['976'],
    e: 'El campo dice 122, en unidades de 8 bytes: 122 × 8 = 976. Es lo que trae el primero: 996 − 20 de cabecera.' },
  { nivel: 'medio', archivo: 'ipv4frags.pcap', filtro: 'ip.id == 0xb5d0', q: '¿Cuántos bytes tiene el mensaje ICMP una vez reensamblado (sin la cabecera IP)?', r: ['1408'],
    e: 'Primer fragmento 996 − 20 = 976 bytes; segundo 452 − 20 = 432. En total 1408. La respuesta del paquete 3 viaja entera: 1428 = 1408 + 20.' },
  { nivel: 'medio', archivo: 'arp-storm.pcap', filtro: 'arp.opcode == 1', q: '¿Qué dirección IPv4 es la más buscada en las peticiones ARP?', r: ['69.76.222.157'],
    e: 'Con Estadísticas → Puntos finales, o <code>tshark -T fields -e arp.dst.proto_ipv4 | sort | uniq -c</code>: 69.76.222.157 aparece 10 veces, preguntada por 69.76.216.1.' },
  { nivel: 'medio', archivo: 'vlan.cap.gz', filtro: 'vlan', q: '¿Qué VLAN lleva más tramas?', r: ['32'],
    e: 'La VLAN 32, con 221 tramas etiquetadas; le sigue la 104 con 69. Estadísticas → Conversaciones o un <code>uniq -c</code> sobre <code>vlan.id</code>.' },
  // N3
  { nivel: 'dificil', archivo: 'bgp.pcap.gz', filtro: 'bgp.type == 1', q: '¿Qué número de AS anuncian los dos routers en su OPEN?', r: ['65033', 'as65033'],
    e: 'Los dos dicen My AS 65033: es una sesión iBGP, entre routers del mismo sistema autónomo.' },
  { nivel: 'dificil', archivo: 'bgp.pcap.gz', filtro: 'bgp.type == 1', q: '¿Qué Hold Time (segundos) proponen en el OPEN?', r: ['180'],
    e: 'Hold Time 180 en los dos: se usa el menor de los propuestos, y los KEEPALIVE van cada un tercio (60 s).' },
  { nivel: 'dificil', archivo: 'mpls-basic.cap', filtro: 'mpls', q: '¿Qué etiqueta MPLS llevan los paquetes etiquetados?', r: ['29'],
    e: 'Etiqueta 29 en los 17 paquetes etiquetados. Las respuestas vuelven sin etiqueta: el penúltimo salto la sacó (PHP).' },
  { nivel: 'dificil', archivo: 'ospf.cap', filtro: 'ospf.msg == 1', q: 'Según los Hello, ¿cuál es el router designado (DR)?', r: ['192.168.170.8'],
    e: 'Los Hello de 192.168.170.8 se nombran DR a sí mismos; el último ya muestra a 192.168.170.2 como BDR. Área 0.0.0.1, Hello 10 s y Dead 40 s.' },
];

export function comprobar(d, texto) {
  const t = normalizar(texto);
  return d.r.some((r) => normalizar(r) === t);
}

function generar(nivel) {
  const d = elegir(DESAFIOS.filter((x) => x.nivel === nivel));
  return {
    html: `<p>Bajá <strong><code>${d.archivo}</code></strong> de las <a href="${WIKI}" target="_blank" rel="noopener">capturas de ejemplo de la wiki de Wireshark</a> y abrila.</p><p><strong>${d.q}</strong></p>`,
    placeholder: 'tu respuesta',
    respuesta: d.r[0],
    validar: (t) => comprobar(d, t),
    explicacion: `<p>${d.e}</p><p>Filtro para encontrarlo: <code>${d.filtro}</code></p>`,
  };
}

export const desafiosJuego = {
  id: 'desafios',
  titulo: 'Desafíos de captura',
  intro: 'Una pregunta por captura, con una respuesta que solo sale de abrirla en Wireshark. Fácil: servicios y aplicaciones. Medio: capa 2 e IP. Difícil: protocolos de ruteo.',
  niveles: [{ id: 'facil', nombre: 'Fácil' }, { id: 'medio', nombre: 'Medio' }, { id: 'dificil', nombre: 'Difícil' }],
  generar,
};
