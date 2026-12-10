// Unidad 4, lección 3. Texto propio. RFC 8200 resumida; CNP3 protocols_ipv6 adaptado (CC BY-SA 3.0);
// cabecera del paquete 16 de v6.pcap decodificada con tshark.
export const cabeceraIpv6 = {
  id: 'cabecera-ipv6',
  unidad: 4,
  title: 'La cabecera IPv6 y sus extensiones',
  keywords: 'cabecera ipv6 header 40 bytes version traffic class flow label payload length next header hop limit cabeceras de extension hop-by-hop routing fragment destination options ah esp fragmentacion solo en el origen mtu minimo 1280 path mtu discovery packet too big 86dd',
  tldr: 'La cabecera IPv6 mide siempre 40 bytes y tiene 8 campos: sin checksum, sin opciones y sin fragmentación en los routers. Lo opcional va en cabeceras de extensión encadenadas por el campo Next Header. Solo el origen fragmenta, y todo enlace IPv6 tiene que llevar al menos 1280 bytes.',
  goals: [
    'Leer los 8 campos de una cabecera IPv6 en hexadecimal.',
    'Comparar la cabecera IPv6 con la IPv4 de la unidad 1: qué se fue y por qué.',
    'Seguir una cadena de cabeceras de extensión con Next Header.',
    'Explicar cómo se fragmenta en IPv6 y qué rompe filtrar ICMPv6 Packet Too Big.',
  ],
  body: `
<h2>El problema</h2>
<p>En la unidad 1 leíste la cabecera IPv4: tamaño variable por las opciones, un checksum que cada router recalcula porque cambia el TTL, y fragmentación que puede hacer cualquier router del camino. Todo eso cuesta en cada salto. IPv6 aprovechó el cambio de versión para simplificar lo que hace un router con cada paquete.</p>

<h2>Cómo funciona</h2>
<h3>Los 40 bytes</h3>
<pre> 0               1               2               3
+-------+-------+---------------+-------------------------------+
|Version| Traffic Class |              Flow Label               |
+-------+---------------+-------+---------------+---------------+
|        Payload Length         |  Next Header  |   Hop Limit   |
+-------------------------------+---------------+---------------+
|                     Source Address (128 bits)                 |
|                     Destination Address (128 bits)            |
+---------------------------------------------------------------+</pre>
<div class="table-wrap"><table>
  <thead><tr><th>Campo</th><th>Bits</th><th>Qué hace</th><th>En IPv4</th></tr></thead>
  <tbody>
    <tr><td>Version</td><td>4</td><td>Vale 6.</td><td>Igual (4)</td></tr>
    <tr><td>Traffic Class</td><td>8</td><td>Prioridad (DSCP) y ECN.</td><td>El byte de tipo de servicio</td></tr>
    <tr><td>Flow Label</td><td>20</td><td>Marca los paquetes de un mismo flujo, para que los routers los traten igual sin mirar puertos.</td><td>No existía</td></tr>
    <tr><td>Payload Length</td><td>16</td><td>Bytes después de la cabecera de 40 (extensiones incluidas).</td><td>Total Length incluía la cabecera</td></tr>
    <tr><td>Next Header</td><td>8</td><td>Qué viene después: 6 TCP, 17 UDP, 58 ICMPv6, o una extensión.</td><td>Protocol</td></tr>
    <tr><td>Hop Limit</td><td>8</td><td>Cada router le resta 1; en 0, se descarta.</td><td>TTL</td></tr>
  </tbody>
</table></div>
<p><strong>Lo que se fue</strong>: el largo de cabecera (siempre 40), el <strong>checksum</strong> (Ethernet tiene CRC y TCP y UDP tienen el suyo; recalcularlo en cada router no valía la pena), los campos de fragmentación (pasaron a una extensión) y las opciones (también extensiones). En Ethernet, IPv6 va con EtherType <code>0x86dd</code>.</p>

<h3>Cabeceras de extensión</h3>
<p>Cada cabecera dice en su Next Header qué viene después, y así se arma una cadena que termina en TCP, UDP o ICMPv6:</p>
<pre>IPv6 (NH=0) → Hop-by-Hop (NH=43) → Routing (NH=44) → Fragment (NH=6) → TCP</pre>
<div class="table-wrap"><table>
  <thead><tr><th>Extensión</th><th>Next Header</th><th>Quién la procesa</th></tr></thead>
  <tbody>
    <tr><td>Hop-by-Hop Options</td><td>0</td><td>Cada router del camino. Siempre va primera.</td></tr>
    <tr><td>Routing</td><td>43</td><td>Los nodos listados en ella.</td></tr>
    <tr><td>Fragment</td><td>44</td><td>Solo el destino.</td></tr>
    <tr><td>Destination Options</td><td>60</td><td>El destino (o los de la Routing, si va antes).</td></tr>
    <tr><td>AH y ESP (IPsec)</td><td>51 y 50</td><td>El destino.</td></tr>
  </tbody>
</table></div>
<div class="note verificar sin-fuente"><p>Los números 50 y 51 de ESP y AH son de IANA; RFC 8200 solo define 0, 43, 44 y 60.</p></div>
<p>RFC 8200 recomienda ese orden y que cada una aparezca una vez (Destination Options, hasta dos). Un router común solo mira la cabecera fija y, si está, la Hop-by-Hop.</p>
<p>La Routing de tipo 0, que dejaba al origen elegir por qué routers pasar, se eliminó por graves problemas de seguridad (CNP3 cuenta la historia).</p>

<h3>Fragmentación: solo en el origen</h3>
<p>Un router IPv6 <strong>nunca fragmenta</strong>. Si un paquete no entra en el MTU del enlace de salida, lo descarta y le manda al origen un ICMPv6 <strong>Packet Too Big</strong> con el MTU que sí entra. El origen achica sus paquetes (Path MTU Discovery) o fragmenta él mismo con la cabecera Fragment: offset en unidades de 8 bytes, bandera M (“hay más”) e Identification de 32 bits (la de IPv4 tenía 16).</p>
<p>Para que esto funcione siempre, IPv6 exige que <strong>todo enlace lleve al menos 1280 bytes</strong>. Un enlace más chico tiene que fragmentar y reensamblar por debajo de IPv6. Mandar paquetes de 1280 bytes o menos funciona en cualquier camino.</p>
<p>Consecuencia: si un firewall descarta todos los ICMPv6, el Packet Too Big no llega, el origen sigue mandando paquetes grandes y la conexión se cuelga después del saludo, cuando empiezan los datos. Es el “agujero negro de PMTU”.</p>
<div class="note verificar sin-fuente"><p>El nombre “agujero negro de PMTU” y el síntoma de que la conexión se cuelga tras el saludo no tienen fuente en la carpeta; la mecánica (sin Packet Too Big no hay descubrimiento del MTU) sí, en CNP3 y RFC 8200.</p></div>

<h2>La captura: el SYN del paquete 16</h2>
<p>En <code>v6.pcap</code> la PC abre una sesión SSH. Los primeros bytes de la trama:</p>
<pre>00 60 97 07 69 ea  00 00 86 05 80 da  <b>86 dd</b>                 <span class="c">Ethernet: destino, origen, EtherType IPv6</span>
<b>60 00 00 00</b>                                              <span class="c">versión 6, traffic class 0, flow label 0</span>
<b>00 28</b>  <b>06</b>  <b>40</b>                                          <span class="c">payload 40 bytes, next header 6 (TCP), hop limit 64</span>
3f fe 05 07 00 00 00 01 02 00 86 ff fe 05 80 da          <span class="c">origen 3ffe:507:0:1:200:86ff:fe05:80da</span>
3f fe 05 01 04 10 00 00 02 c0 df ff fe 47 03 3e          <span class="c">destino 3ffe:501:410:0:2c0:dfff:fe47:33e</span>
03 fe 00 16 ...                                          <span class="c">TCP: puerto 1022 → 22</span></pre>
<p>El payload de 40 bytes es todo TCP (20 de cabecera + 20 de opciones). Flow label y traffic class están en cero en los 161 paquetes de la captura.</p>
<p>Un detalle del saludo: la PC anuncia un MSS de 1440 (1500 − 40 − 20) y el servidor uno de <strong>1220</strong> = 1280 − 40 − 20. Del lado del servidor el enlace tiene el MTU mínimo de IPv6, seguramente un túnel. Los dos lados usan el menor de los dos MSS, y la sesión nunca necesita fragmentar.</p>
<div class="note verificar sin-fuente"><p>Que del lado del servidor haya un túnel es una deducción por el MSS; la captura no lo muestra.</p></div>

<h2>Comandos</h2>
<pre>ping -6 -s 1452 -M do 2001:db8::1     <span class="c">Linux: 1452 + 8 (ICMPv6) + 40 = 1500, sin fragmentar</span>
tcpdump -ni eth0 -v ip6               <span class="c">muestra hlim, flowlabel, next header</span>
tshark -r v6.pcap -Y 'frame.number==16' -x</pre>
<div class="note verificar sin-fuente"><p>Opciones de <code>ping</code> y <code>tcpdump</code> sin fuente en la carpeta.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Cadenas raras.</strong> Las extensiones permiten esconder el TCP o UDP detrás de varias cabeceras. Un filtro o un IDS que no recorre la cadena entera no ve el puerto. Paquetes con muchas extensiones, o con el primer fragmento demasiado chico para llevar la cabecera TCP, son sospechosos por sí mismos.</li>
  <li><strong>Fragmentos.</strong> Como en IPv4, los fragmentos sirven para evadir filtros y para agotar la memoria de reensamblado del destino.</li>
  <li><strong>No bloquear todo ICMPv6.</strong> Sin Packet Too Big no hay PMTU. La regla “ICMP afuera” de IPv4 rompe IPv6.</li>
</ul>
<div class="note verificar sin-fuente"><p>Las técnicas de evasión con extensiones y fragmentos no tienen fuente en la carpeta (CNP3 solo menciona los problemas de seguridad de fragmentar).</p></div>

<h2>La RFC</h2>
<p>RFC 8200 (la especificación de IPv6, que reemplazó a la 2460) define la cabecera de 40 bytes (§3), las extensiones y su orden recomendado (§4 y §4.1), la cabecera Fragment, con fragmentación solo en el origen (§4.5), el MTU mínimo de 1280 (§5) y el Flow Label (§6).</p>
`,
  quiz: [
    { q: '¿Cuánto mide la cabecera fija de IPv6?', o: ['20 bytes', 'Entre 20 y 60 bytes', '40 bytes siempre', '128 bytes'], a: 2,
      e: 'Lo opcional va en extensiones, fuera de la cabecera fija.' },
    { q: '¿Por qué IPv6 no tiene checksum en la cabecera?', o: ['Porque los paquetes no se corrompen', 'Porque Ethernet y TCP/UDP ya verifican errores, y recalcularlo en cada router era caro', 'Porque lo lleva el Flow Label', 'Porque lo hace IPsec'], a: 1,
      e: 'En IPv4 cada router lo recalcula porque cambia el TTL.' },
    { q: 'Cabecera: <code>60 00 00 00 00 28 06 40</code>. ¿Qué viene después de la cabecera IPv6 y con cuántos saltos más puede viajar?', o: ['UDP, 40', 'TCP, 64', 'ICMPv6, 64', 'TCP, 40'], a: 1,
      e: 'Next Header 06 = TCP; Hop Limit 0x40 = 64. El 0x28 (40) es el Payload Length.' },
    { q: 'Un router IPv6 recibe un paquete de 1500 bytes para un enlace con MTU 1400. ¿Qué hace?', o: ['Lo fragmenta', 'Lo descarta y manda un ICMPv6 Packet Too Big con MTU 1400', 'Lo manda igual', 'Recorta el paquete'], a: 1,
      e: 'Solo el origen fragmenta en IPv6.' },
    { q: '¿Qué MTU mínimo garantiza IPv6 en cualquier enlace?', o: ['576', '1280', '1500', '9000'], a: 1,
      e: 'RFC 8200 §5.' },
    { q: 'Un firewall descarta todo ICMPv6. Las conexiones TCP abren pero se cuelgan al mandar datos grandes. ¿Por qué?', o: ['Por el Flow Label', 'No llegan los Packet Too Big y el origen nunca achica los paquetes', 'Porque TCP necesita ping', 'Porque falta el checksum'], a: 1,
      e: 'El saludo usa paquetes chicos; el problema aparece con los grandes.' },
    { q: 'En el saludo de v6.pcap el servidor anuncia MSS 1220. ¿Qué MTU tiene su enlace?', o: ['1220', '1260', '1280', '1500'], a: 2,
      e: '1220 + 20 de TCP + 40 de IPv6 = 1280.' },
  ],
  sources: [
    { title: 'RFC 8200, Internet Protocol, Version 6 (IPv6) Specification', ref: '30-rfc/rfc8200.txt', url: 'https://www.rfc-editor.org/rfc/rfc8200',
      points: ['§3: cabecera de 40 bytes y sus 8 campos.', '§4 y §4.1: extensiones, orden recomendado, cada una a lo sumo una vez (Destination Options dos).', '§4.5: cabecera Fragment; solo fragmenta el origen.', '§5: MTU mínimo de 1280 bytes. §6: Flow Label.'] },
    { title: 'O. Bonaventure, CNP3, IPv6 packet format y ICMP version 6', ref: '10-libros/cnp3-bonaventure/protocols_ipv6.md', url: 'https://www.computer-networking.info/',
      points: ['Por qué no hay checksum; Next Header 6, 17, 58 y la cadena de extensiones.', 'Codificación de opciones por sus bits altos; Routing tipo 0 eliminada por seguridad.', 'Fragmentación solo en el origen, Packet Too Big y Path MTU Discovery.', 'Licencia CC BY-SA 3.0.'] },
    { title: 'Captura v6.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/v6.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Decodificación propia con tshark -x del paquete 16 (SYN de SSH); MSS 1440 y 1220 en el saludo; flow label y traffic class en cero en toda la captura.'] },
  ],
};
