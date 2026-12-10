// Unidad 2, lección 1. Texto propio sobre CNP3, Ethernet (O. Bonaventure, CC BY-SA 3.0).
// Datos de captura: tshark sobre stp.pcap y arp-storm.pcap (ver Fuentes).
export const ethernet = {
  id: 'ethernet',
  unidad: 2,
  title: 'Ethernet y la trama',
  keywords: 'ethernet trama frame mac 48 bits oui unicast multicast broadcast ig lg ethertype 0x0800 0x0806 0x86dd 802.3 largo llc crc fcs preambulo 64 bytes 1500 mtu dix',
  tldr: 'Ethernet le pone a cada paquete un sobre con dos direcciones MAC de 48 bits, un campo que dice qué lleva adentro y un CRC al final. Leer ese sobre de memoria es la base de todo lo que sigue en switching.',
  goals: [
    'Describir los campos de una trama Ethernet y sus tamaños mínimo y máximo.',
    'Leer una MAC: fabricante (OUI), unicast o multicast, global o local.',
    'Distinguir una trama DIX (EtherType) de una 802.3 (largo + LLC) por el valor del campo de tipo.',
    'Reconocer en una captura qué EtherType lleva cada trama.',
  ],
  body: `
<h2>El problema</h2>
<p>Varios equipos comparten un mismo medio. Cada trama tiene que decir <strong>para quién es</strong> (para que los demás la ignoren rápido), <strong>de quién viene</strong> (para poder contestar), <strong>qué lleva adentro</strong> (IPv4, IPv6, ARP…) y si llegó <strong>sana</strong>. Y todo eso sin que nadie tenga que configurar direcciones a mano.</p>

<h2>Cómo funciona</h2>
<h3>La trama</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Campo</th><th>Bytes</th><th>Qué es</th></tr></thead>
  <tbody>
    <tr><td>Preámbulo</td><td>—</td><td>Patrón para que el receptor sincronice su reloj. Wireshark no lo muestra.</td></tr>
    <tr><td>MAC destino</td><td>6</td><td>Va primero: la placa decide enseguida si la trama es para ella y, si no, deja de procesarla.</td></tr>
    <tr><td>MAC origen</td><td>6</td><td>Siempre unicast.</td></tr>
    <tr><td>Tipo (EtherType)</td><td>2</td><td>Qué lleva: <code>0x0800</code> IPv4, <code>0x86DD</code> IPv6, <code>0x0806</code> ARP.</td></tr>
    <tr><td>Datos</td><td>46 a 1500</td><td>Si hay menos de 46, se rellena.</td></tr>
    <tr><td>CRC (FCS)</td><td>4</td><td>Detecta errores de transmisión mucho mejor que el checksum de IP. La placa lo saca antes de entregar, por eso tampoco suele verse en las capturas.</td></tr>
  </tbody>
</table></div>
<p>El mínimo de 64 bytes (14 de cabecera, 46 de datos y 4 de CRC) viene de la Ethernet original de coaxial: con un <em>slot time</em> de 51,2 µs a 10 Mbps, una trama más corta podía terminar de salir antes de que el emisor se enterara de una colisión. El máximo de 1500 bytes de datos fue un compromiso de la época: suficiente para IP sin obligar a las placas a tener mucha memoria. Esos 1500 son el MTU de Ethernet que vimos en la unidad 1.</p>

<h3>La dirección MAC</h3>
<p>48 bits, escritos como seis bytes en hex (<code>00:1c:0e:87:85:04</code>). Los primeros 24 bits son el <strong>OUI</strong>, el bloque que se le asigna a cada fabricante; los otros 24 los numera el fabricante, así que cada OUI da para unos 16 millones de placas. Que la dirección venga de fábrica y sea única en el mundo es lo que hace a Ethernet <em>plug and play</em>.</p>
<p>Dos bits del primer byte cambian el significado:</p>
<ul>
  <li><strong>I/G</strong> (el bit menos significativo, <code>0x01</code>): 0 es una placa (unicast), 1 es un grupo (multicast). <code>01:80:c2:00:00:00</code> es multicast; <code>ff:ff:ff:ff:ff:ff</code>, el broadcast, es el caso de “todos”.</li>
  <li><strong>L/G</strong> (<code>0x02</code>): 0 es una dirección de fábrica, 1 una asignada localmente, como las que inventan las máquinas virtuales o el <code>02:00:00:00:00:99</code> del lab de ARP.</li>
</ul>

<h3>DIX y 802.3: el mismo campo, dos lecturas</h3>
<p>La Ethernet original (DIX, de Digital, Intel y Xerox) pone en los bytes 12 y 13 el <strong>tipo</strong>. Cuando la IEEE la estandarizó como 802.3 quería que el receptor supiera cuántos bytes útiles había si la trama venía rellenada, y cambió ese campo por un <strong>largo</strong>. Sin tipo, hacía falta otra cabecera que dijera qué hay adentro: LLC (802.2). Las dos conviven porque ningún EtherType vale 1500 o menos:</p>
<pre>bytes 12–13 ≤ 1500  →  es un largo: trama 802.3, sigue una cabecera LLC
bytes 12–13 &gt; 1500  →  es un tipo:  trama DIX (0x0800, 0x0806, 0x86DD…)</pre>
<p>IP siempre va en tramas DIX. Las 802.3 con LLC las vas a ver en protocolos de los propios switches, como STP.</p>

<h2>La captura: las dos tramas</h2>
<p>Una trama de <code>arp-storm.pcap</code> (DIX) y una de <code>stp.pcap</code> (802.3), las dos de la wiki de Wireshark:</p>
<pre><span class="c">arp-storm.pcap, trama 1</span>
<b>ff ff ff ff ff ff</b> 00 07 0d af f4 54 <b>08 06</b> 00 01 …   <span class="c">broadcast; origen Cisco; 0x0806 &gt; 1500: tipo ARP</span>

<span class="c">stp.pcap, trama 1</span>
<b>01 80 c2 00 00 00</b> 00 1c 0e 87 85 04 <b>00 26</b> <b>42 42 03</b> …   <span class="c">multicast; origen Cisco; 0x0026 = 38: largo</span>
                                                     <span class="c">LLC: DSAP 0x42, SSAP 0x42 (STP), control 0x03</span></pre>
<p>Wireshark lo dice igual al decodificar la segunda: “IEEE 802.3 Ethernet, Length: 38” seguido de “Logical-Link Control”. En el destino marca <em>IG bit: Group address</em> y en el origen <em>Individual address</em>; en los dos, <em>LG bit: Globally unique address (factory default)</em>. Las dos tramas miden 60 bytes en la captura: los 64 del mínimo sin los 4 del CRC.</p>

<h2>Comandos</h2>
<div class="note verificar sin-fuente"><p>Los comandos de Linux y Windows de esta sección no tienen fuente en la carpeta: comprobalos con la ayuda del sistema.</p></div>
<pre>$ <b>ip link show dev eth0</b>               <span class="c">MAC (link/ether) y MTU de la interfaz</span>
&gt; getmac /v                           <span class="c">Windows: MAC de cada interfaz</span>
$ sudo tcpdump -e -n -i eth0 -c 5     <span class="c">-e muestra las MAC y el EtherType de cada trama</span></pre>
<p>Filtros de Wireshark: <code>eth.addr == 00:1c:0e:87:85:04</code>, <code>eth.dst == ff:ff:ff:ff:ff:ff</code>, <code>eth.type == 0x0806</code>, <code>eth.ig == 1</code> (multicast y broadcast), <code>llc</code> (tramas 802.3).</p>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>El OUI delata al fabricante.</strong> Wireshark traduce los primeros 24 bits (“Cisco_87:85:04”). Un equipo que dice ser una impresora con una MAC de un fabricante de placas para PC, o una MAC de máquina virtual en una red donde no hay virtualización, merece una pregunta.</li>
  <li><strong>Las MAC administradas localmente</strong> (bit L/G en 1) son comunes en máquinas virtuales y en equipos que eligen su propia MAC. También son lo primero que usa quien quiere falsificar una MAC.</li>
  <li><strong>La MAC no sale del segmento.</strong> Cada router arma una trama nueva con sus propias MAC. En un log de un servidor remoto, la MAC de origen es la del último router, no la del atacante.</li>
</ul>

<h2>Para leer más</h2>
<p>Ethernet no es una RFC sino un estándar de la IEEE (802.3), que no está en la carpeta. CNP3, en su capítulo de Ethernet, cuenta la historia: el prototipo de Xerox de 3 Mbps con direcciones de 8 bits, el paso a 48 bits, el formato DIX, el cambio de tipo por largo en 802.3 y la llegada del par trenzado y los hubs.</p>
`,
  quiz: [
    { q: '¿Cuánto mide como mínimo una trama Ethernet, contando el CRC?', o: ['46 bytes', '60 bytes', '64 bytes', '1500 bytes'], a: 2,
      e: '14 de cabecera + 46 de datos + 4 de CRC. En las capturas se ven 60 porque la placa ya sacó el CRC.' },
    { q: 'Los bytes 12 y 13 de una trama valen 0x0026. ¿Qué significa?', o: ['Es una trama IPv4', 'Es un largo (38): trama 802.3, y lo que sigue es una cabecera LLC', 'Es un error de CRC', 'Es una trama con VLAN'], a: 1,
      e: 'Un valor de 1500 o menos es un largo. Los EtherType siempre son mayores, así que las dos formas conviven.' },
    { q: '¿Qué EtherType lleva un paquete IPv6?', o: ['0x0800', '0x0806', '0x86DD', '0x8100'], a: 2,
      e: '0x0800 es IPv4, 0x0806 ARP y 0x86DD IPv6.' },
    { q: 'La MAC destino 01:80:c2:00:00:00 es…', o: ['Unicast, de un switch Cisco', 'Multicast: el bit menos significativo del primer byte está en 1', 'Broadcast', 'Inválida'], a: 1,
      e: '0x01 tiene el bit I/G en 1: es una dirección de grupo. La usan los switches para STP.' },
    { q: '¿Qué indican los primeros 24 bits de una MAC unicast?', o: ['La VLAN', 'El fabricante (OUI)', 'El puerto del switch', 'La red IP'], a: 1,
      e: 'El OUI es el bloque asignado a cada fabricante; los 24 bits siguientes los numera él.' },
    { q: '¿Por qué la MAC de destino va antes que la de origen?', o: ['Por costumbre', 'Para que cada placa sepa cuanto antes si la trama es para ella y deje de procesarla si no', 'Para el CRC', 'Porque el switch lee solo el origen'], a: 1,
      e: 'CNP3 lo explica así: una interfaz puede descartar enseguida una trama que no es para ella.' },
    { q: 'Una MAC empieza con 02. ¿Qué podés decir?', o: ['Que es de un equipo Cisco', 'Que es multicast', 'Que está administrada localmente (bit L/G en 1), no viene de fábrica', 'Que es broadcast'], a: 2,
      e: '0x02 tiene en 1 el segundo bit menos significativo: dirección local, típica de máquinas virtuales o cambiada a mano.' },
  ],
  sources: [
    { title: 'O. Bonaventure, CNP3, Ethernet', ref: '10-libros/cnp3-bonaventure/protocols_ethernet.md', url: 'https://www.computer-networking.info/',
      points: ['Historia de DIX, slot time de 51,2 µs y trama mínima de 64 bytes.', 'Direcciones de 48 bits, OUI y bit de multicast.', 'Formato DIX: destino, origen, EtherType (0x0800, 0x86DD, 0x806), datos de 46 a 1500, CRC de 32 bits.', '802.3: largo en lugar de tipo, LLC, y la convivencia por valores mayores a 1500.', 'Licencia CC BY-SA 3.0.'] },
    { title: 'Capturas stp.pcap y arp-storm.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/stp.md y arp-storm.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Bytes de la primera trama de cada una con tshark -x y su decodificación con tshark -V (largo 38, LLC 0x42, bits I/G y L/G).'] },
  ],
};
