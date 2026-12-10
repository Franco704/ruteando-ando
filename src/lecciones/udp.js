// Unidad 7, lección 2. RFC 768 y RFC 1122 §4.1.3 resumidas; DNS de http.cap (wiki de Wireshark) y traceroute por UDP
// de The Ultimate PCAP leídos con tshark.
export const udp = {
  id: 'udp',
  unidad: 7,
  title: 'UDP: lo mínimo para llegar a una aplicación',
  keywords: 'udp user datagram protocol rfc 768 puerto origen destino longitud checksum pseudo cabecera protocolo 17 sin conexion datagrama dns dhcp ntp snmp syslog tftp port unreachable icmp traceroute 33434 amplificacion spoofing',
  tldr: 'UDP le agrega a IP solo dos puertos, un largo y un checksum: 8 bytes. No hay conexión, ni orden, ni retransmisión: si algo se pierde, la aplicación se entera (o no). Por eso es rápido y por eso lo usan DNS, DHCP, NTP, SNMP y syslog.',
  goals: [
    'Leer los cuatro campos de la cabecera UDP en una captura.',
    'Explicar qué no hace UDP y quién se encarga de eso.',
    'Reconocer el Port Unreachable de ICMP como respuesta a un puerto UDP cerrado.',
    'Ver por qué UDP facilita la falsificación de origen y la amplificación.',
  ],
  body: `
<h2>El problema</h2>
<p>IP lleva datagramas de un equipo a otro, pero un equipo tiene muchos programas a la vez: el navegador, el cliente DNS, el agente SNMP. Hace falta decir a <em>qué programa</em> va cada datagrama. Para una consulta DNS de un paquete, armar una conexión de ida y vuelta antes de preguntar sería más caro que la pregunta misma. UDP resuelve lo primero y nada más.</p>

<h2>Cómo funciona</h2>
<h3>La cabecera</h3>
<pre> 0               15 16              31
+------------------+------------------+
|  puerto origen   |  puerto destino  |
+------------------+------------------+
|      largo       |     checksum     |
+------------------+------------------+
|              datos ...              |</pre>
<ul>
  <li><strong>Puerto de origen</strong>: a dónde contestar. Es opcional: si no se usa, va en 0.</li>
  <li><strong>Puerto de destino</strong>: qué programa recibe en el otro equipo.</li>
  <li><strong>Largo</strong>: cabecera más datos, en bytes. El mínimo es 8 (sin datos).</li>
  <li><strong>Checksum</strong>: cubre la cabecera, los datos y una <strong>pseudo cabecera</strong> con las direcciones IP de origen y destino, el protocolo y el largo. Así detecta también un datagrama que llegó al equipo equivocado. En IPv4, un checksum en 0 significa “no se calculó”.</li>
</ul>
<p>En IP, UDP es el <strong>protocolo 17</strong>.</p>

<h3>Lo que UDP no hace</h3>
<p>No hay conexión: cada datagrama sale solo. No hay acuse de recibo, ni retransmisión, ni orden, ni control de cuánto se manda. Si hace falta, lo hace la aplicación: el cliente DNS vuelve a preguntar si no hay respuesta; TFTP numera bloques y espera el ACK de cada uno (unidad 5). A cambio: nada de handshake, nada de estado en el servidor y una cabecera de 8 bytes contra los 20 o más de TCP.</p>

<h3>Puerto cerrado</h3>
<p>Si llega un datagrama a un puerto donde no escucha nadie, el equipo <em>debería</em> contestar con un ICMP <strong>Destination Unreachable, código 3 (Port Unreachable)</strong> (RFC 1122 §4.1.3.1). Ese mensaje lleva copiado el principio del datagrama original, así el emisor sabe cuál falló. El traceroute de Linux se aprovecha de eso: manda datagramas UDP a puertos altos que nadie usa, con TTL creciente; los routers del camino responden “tiempo excedido” y el destino final, “puerto inalcanzable”.</p>

<h2>La captura</h2>
<p>La consulta DNS de <code>http.cap</code> (wiki de Wireshark), paquetes 13 y 17:</p>
<pre>13  145.254.160.237:3009 → 145.253.2.203:53   UDP largo 55   checksum 0x10af   (IP 75 bytes, trama 89)
17  145.253.2.203:53 → 145.254.160.237:3009   UDP largo 154  checksum 0x3002</pre>
<ul>
  <li>La respuesta invierte los puertos: el 3009 que eligió el cliente es la dirección de vuelta.</li>
  <li>55 = 8 de cabecera UDP + 47 de DNS. Por encima, IP suma 20 (75) y Ethernet 14 (89).</li>
  <li>Entre la pregunta (2,55 s) y la respuesta (2,91 s) no hay ningún otro paquete de UDP: ni handshake, ni acuse.</li>
</ul>
<p>Y un traceroute por UDP en The Ultimate PCAP (Johannes Weber), paquetes 35615 a 35641:</p>
<pre>35618  192.168.3.85 → 5.35.226.136   UDP → 33467   TTL 12
35619  192.168.3.85 → 5.35.226.136   UDP → 33468   TTL 12
35621  5.35.226.136 → 192.168.3.85   ICMP tipo 3 código 3 (Port Unreachable)
         adentro: IP TTL 1, UDP → 33468
35623  87.230.114.222 → 192.168.3.85 ICMP tipo 11 (tiempo excedido), adentro UDP → 33463</pre>
<ul>
  <li>Cada sonda va a un puerto distinto (33464, 33465…): así el traceroute sabe a qué sonda corresponde cada respuesta mirando el UDP copiado adentro del ICMP.</li>
  <li>Con TTL 12, la sonda llegó al destino con TTL 1: el destino está a 12 saltos. Como en el puerto 33468 no escucha nadie, responde Port Unreachable y el traceroute sabe que terminó.</li>
  <li>Entre medio hay consultas DNS a 1.1.1.1: el traceroute resuelve los nombres de los saltos.</li>
</ul>

<h2>Comandos</h2>
<pre>nc -u -l 9999                         <span class="c">escuchar UDP en el 9999 (en otra terminal)</span>
echo hola | nc -u -w1 127.0.0.1 9999  <span class="c">mandar un datagrama</span>
ss -uln                               <span class="c">puertos UDP en escucha en Linux</span>
netstat -an -p udp                    <span class="c">en Windows</span>
traceroute 1.1.1.1                    <span class="c">Linux: sondas UDP por defecto</span>
tshark -r http.cap -Y udp -T fields -e udp.srcport -e udp.dstport -e udp.length</pre>
<div class="note verificar sin-fuente"><p>Las opciones de <code>nc</code>, <code>ss</code>, <code>netstat</code> y <code>traceroute</code> no están en la carpeta (y <code>nc</code> cambia entre versiones). El rango de puertos de traceroute sale de la captura, no de una fuente.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Falsificar el origen es fácil.</strong> Como no hay handshake, nadie comprueba que la IP de origen sea real. Con TCP, un origen falso no completa la conexión; con UDP, el servidor contesta igual… a la víctima.</li>
  <li><strong>Amplificación.</strong> Si una pregunta chica genera una respuesta grande (en la captura: 47 bytes de pregunta, 146 de respuesta), un atacante manda preguntas con el origen de la víctima y los servidores la inundan. DNS, NTP y SNMP abiertos a Internet son los clásicos: es lo que se vio en la unidad 5.</li>
  <li><strong>Escaneos de UDP.</strong> Una ráfaga de Port Unreachable saliendo de un equipo dice que alguien le está probando puertos. El silencio no prueba nada: puede ser un puerto abierto que no contestó o un firewall que descartó.</li>
  <li><strong>Datos por donde no se espera.</strong> Tráfico UDP grande y sostenido a un puerto que no es de ningún servicio conocido merece una mirada: VPN, juegos, streaming… o una exfiltración.</li>
</ul>
<div class="note verificar sin-fuente"><p>La amplificación y los escaneos de UDP no tienen fuente en la carpeta.</p></div>

<h2>La RFC</h2>
<p>RFC 768 tiene tres páginas: el formato, los campos (puerto de origen opcional, largo mínimo 8, checksum con pseudo cabecera y el 0 que significa “sin checksum”) y el número de protocolo 17. Dice que no garantiza ni la entrega ni la protección contra duplicados, y que quien necesite eso use TCP. RFC 1122 §4.1.3 completa lo que debe hacer un equipo: §4.1.3.1 el Port Unreachable para puertos sin nadie escuchando, §4.1.3.4 los checksums.</p>
`,
  quiz: [
    { q: '¿Cuántos bytes tiene la cabecera UDP?', o: ['4', '8', '20', 'Depende de las opciones'], a: 1,
      e: 'Dos puertos, largo y checksum: 2 bytes cada uno.' },
    { q: 'Un datagrama UDP tiene largo 55. ¿Cuántos bytes de datos lleva?', o: ['55', '47', '35', '63'], a: 1,
      e: 'El largo incluye los 8 bytes de la cabecera.' },
    { q: '¿Qué incluye el checksum UDP además de la cabecera y los datos?', o: ['Nada', 'Una pseudo cabecera con las IP de origen y destino, el protocolo y el largo', 'La cabecera Ethernet', 'El TTL'], a: 1,
      e: 'Así también detecta un datagrama que llegó al destino equivocado.' },
    { q: 'Mandás un datagrama UDP a un puerto donde no escucha nadie. ¿Qué se espera recibir?', o: ['Un RST', 'Un ICMP Destination Unreachable, código 3 (Port Unreachable)', 'Nada nunca', 'Un SYN+ACK'], a: 1,
      e: 'RFC 1122 §4.1.3.1. El RST es de TCP.' },
    { q: 'Si una respuesta DNS se pierde, ¿quién se encarga?', o: ['UDP la retransmite', 'La aplicación: el cliente DNS vuelve a preguntar', 'IP', 'El router'], a: 1,
      e: 'UDP no tiene retransmisión.' },
    { q: '¿Por qué UDP sirve para ataques de amplificación y TCP no tanto?', o: ['Porque UDP es más rápido', 'Porque sin handshake el servidor contesta a la IP de origen sin comprobarla, y la respuesta puede ser mucho más grande que la pregunta', 'Porque UDP no tiene checksum', 'Porque UDP usa puertos altos'], a: 1,
      e: 'Con TCP, un origen falso no completa el handshake.' },
    { q: 'En la captura de traceroute, la respuesta del destino trae adentro una cabecera IP con TTL 1. ¿Qué indica?', o: ['Que el destino está a un salto', 'Que la sonda llegó con TTL 1: salió con 12, así que el destino está a 12 saltos', 'Que hubo un error', 'Que es IPv6'], a: 1,
      e: 'El ICMP copia el paquete tal como llegó.' },
  ],
  sources: [
    { title: 'RFC 768, User Datagram Protocol', ref: '30-rfc/rfc768.txt', url: 'https://www.rfc-editor.org/rfc/rfc768',
      points: ['Formato, campos, pseudo cabecera, checksum 0 y protocolo 17; sin garantía de entrega.'] },
    { title: 'RFC 1122, Requirements for Internet Hosts', ref: '30-rfc/rfc1122.txt', url: 'https://www.rfc-editor.org/rfc/rfc1122',
      points: ['§4.1.3.1: Port Unreachable para un puerto sin escucha; §4.1.3.4: checksums de UDP.'] },
    { title: 'Captura http.cap (wiki de Wireshark, SampleCaptures)', ref: '40-trafico/muestras/http.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Paquetes 13 y 17: consulta DNS por UDP, leídos con tshark.'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Paquetes 35615 a 35641: traceroute por UDP, leídos con tshark.'] },
    { title: 'J. Kurose y K. Ross, Wireshark Lab: UDP v9', ref: '40-trafico/kurose-labs/Wireshark_UDP_v9.md', url: 'https://gaia.cs.umass.edu/kurose_ross/wireshark.php',
      points: ['Práctica para mirar los campos de UDP en una captura propia: se enlaza.'] },
  ],
};
