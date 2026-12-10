// Unidad 0, lección 2. Texto propio sobre Systems Approach §1.3 (CC BY 4.0) y CNP3 "The reference models" (CC BY-SA 3.0).
// Datos de captura: fichas 40-trafico/muestras/http.md y The-Ultimate-PCAP.pcapng.md.
export const capas = {
  id: 'capas',
  unidad: 0,
  title: 'Capas y encapsulamiento',
  keywords: 'osi tcp/ip modelo de referencia cinco capas siete capas cabecera trailer encapsulamiento demultiplexación ethertype puerto pdu trama paquete segmento',
  tldr: 'Una red es demasiado compleja para pensarla de una sola vez, así que se divide en capas. Cada capa le agrega su cabecera a lo que le pasa la de arriba y confía en la de abajo. En una captura, esas capas se ven una dentro de otra, como cajas.',
  goals: [
    'Nombrar las cinco capas del modelo de referencia y las siete de OSI, con su unidad de datos.',
    'Explicar el encapsulamiento y la demultiplexación con un ejemplo real.',
    'Leer la jerarquía de protocolos de una captura.',
    'Reconocer un túnel: capas que se repiten dentro de otras.',
  ],
  body: `
<h2>El problema</h2>
<p>Mandar una página web de un lado al otro del mundo implica señales eléctricas, tarjetas de red, switches, routers, rutas, retransmisiones, puertos y el propio HTTP. Si cada programa tuviera que ocuparse de todo eso, nadie podría escribir un navegador.</p>
<p>La solución de siempre en ingeniería es la <strong>abstracción</strong>: dividir el problema en capas, donde cada una ofrece un servicio a la de arriba y usa el de la de abajo, sin necesidad de saber cómo está hecho por dentro.</p>

<h2>Cómo funciona</h2>
<h3>Cinco capas</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Capa</th><th>Qué hace</th><th>Unidad de datos</th><th>Ejemplos</th></tr></thead>
  <tbody>
    <tr><td>5. Aplicación</td><td>Lo que usa el programa</td><td>mensaje</td><td>HTTP, DNS</td></tr>
    <tr><td>4. Transporte</td><td>Un canal entre procesos de dos hosts</td><td>segmento (o mensaje)</td><td>TCP, UDP</td></tr>
    <tr><td>3. Red</td><td>Llevar paquetes de punta a punta, atravesando routers</td><td>paquete</td><td>IPv4, IPv6</td></tr>
    <tr><td>2. Enlace</td><td>Llevar tramas entre equipos conectados al mismo medio</td><td>trama</td><td>Ethernet, Wi-Fi</td></tr>
    <tr><td>1. Física</td><td>Mover bits como señales eléctricas, ópticas o de radio</td><td>bit</td><td>cobre, fibra, aire</td></tr>
  </tbody>
</table></div>
<p>El modelo <strong>OSI</strong> de la ISO usa siete capas: agrega <em>sesión</em> y <em>presentación</em> entre transporte y aplicación. Ninguna red funciona hoy sobre OSI, pero su vocabulario quedó: por eso se dice “un switch de capa 2” o “un firewall de capa 7”.</p>
<p>La capa física no es confiable: puede cambiar un bit por interferencia, entregar bits de más o de menos. Las capas de arriba se encargan de detectarlo y, si hace falta, de corregirlo.</p>
<p>Las tres capas de abajo están en todos los nodos de la red, incluidos switches y routers. Transporte y aplicación, en general, solo en los hosts de los extremos.</p>

<h3>Encapsulamiento</h3>
<ol class="steps">
  <li>La aplicación le pasa a transporte una tira de bytes. Transporte no la interpreta: le agrega su <strong>cabecera</strong> adelante, con lo que su par del otro lado necesita saber.</li>
  <li>Red hace lo mismo con lo que le dio transporte, y enlace con lo que le dio red. Algunas capas agregan además un <strong>tráiler</strong> al final.</li>
  <li>Del otro lado, cada capa lee y saca su cabecera y le pasa el resto, la <strong>carga útil</strong>, a la de arriba. La aplicación recibe exactamente los bytes que se mandaron, sin ver ninguna cabecera.</li>
</ol>
<h3>Demultiplexación</h3>
<p>¿Cómo sabe cada capa a quién pasarle la carga útil? Cada cabecera lleva una <strong>clave de demultiplexación</strong>: en Ethernet, el EtherType (0x0800 para IPv4, 0x0806 para ARP); en IPv4, el campo Protocolo (TCP, UDP, ICMP…); en TCP y UDP, el puerto de destino. Así muchas aplicaciones comparten una sola IP, y muchos protocolos comparten un solo cable.</p>

<h2>La captura: cajas dentro de cajas</h2>
<p>La captura <code>http.cap</code> de la wiki de Wireshark tiene 43 tramas: una visita a una página web, con sus consultas DNS. Su jerarquía de protocolos muestra el encapsulamiento tal cual:</p>
<pre><span class="c">$ tshark -r http.cap -q -z io,phs</span>
frame                       frames:43
  eth                       frames:43
    ip                      frames:43
      tcp                   frames:41
        <b>http</b>                frames:4
      udp                   frames:2
        <b>dns</b>                 frames:2</pre>
<p>Leela de arriba hacia abajo como “dentro de”: las 43 tramas Ethernet llevan IP; adentro de IP, 41 llevan TCP y 2 llevan UDP. Solo 4 de las 41 de TCP llevan HTTP: el resto son el saludo de TCP, confirmaciones y los pedazos del contenido. Las 2 de UDP son las consultas DNS que el navegador hizo antes para averiguar la IP del servidor.</p>
<p>Un túnel se reconoce porque las capas <strong>se repiten</strong>. En <em>The Ultimate PCAP</em>, de Johannes Weber, aparece esto:</p>
<pre>eth → ip → udp → <b>vxlan</b> → eth → ip → icmp      <span class="c">84 tramas: un ping dentro de un túnel VXLAN</span>
eth → ip → <b>gre</b> → ip → tcp → ssh                <span class="c">SSH dentro de un túnel GRE</span></pre>
<p>Un ping entero, con su propia trama Ethernet, viaja como carga útil de un paquete UDP. Lo vamos a ver en detalle en la lección de virtualización.</p>

<h2>Comandos</h2>
<pre>tshark -r captura.pcap -q -z io,phs     <span class="c">jerarquía de protocolos</span>
tshark -r captura.pcap -V -c 1          <span class="c">la primera trama, capa por capa</span>
tshark -r captura.pcap -Y http          <span class="c">solo las tramas que llevan HTTP</span></pre>
<p>En Wireshark, la jerarquía está en <em>Estadísticas → Jerarquía de protocolos</em>, y el panel de detalle muestra cada capa como una línea que se despliega. Los filtros de visualización llevan el nombre de la capa: <code>eth</code>, <code>ip</code>, <code>tcp</code>, <code>http</code>, <code>vxlan</code>.</p>

<!--juegos-->

<h2>Mirada SOC</h2>
<p>Un analista lee las alertas por capas, aunque no lo diga: “la IP 10.1.1.5 (red) abrió una conexión TCP al puerto 443 (transporte) y mandó una consulta DNS rara (aplicación)”. Tres cosas para tener en cuenta:</p>
<ul>
  <li><strong>La clave de demultiplexación es una promesa, no una garantía.</strong> El puerto 443 dice “esto es HTTPS”, pero nada impide mandar otra cosa por ahí. Las herramientas buenas identifican el protocolo por su contenido, no por el puerto.</li>
  <li><strong>Los túneles esconden capas.</strong> Un sensor que no decodifica GRE o VXLAN ve un paquete UDP o GRE y nada más. En <em>The Ultimate PCAP</em> hay SSH y Telnet viajando adentro de GRE.</li>
  <li><strong>Cada capa deja su huella.</strong> Una conexión rara se puede rastrear hacia abajo: qué IP, qué MAC, qué puerto del switch.</li>
</ul>

<h2>Para leer más</h2>
<p>Esta unidad no tiene RFC. La idea de capas está en el capítulo 1 de <em>Computer Networks: A Systems Approach</em> (arquitectura, encapsulamiento, multiplexación y OSI) y en el capítulo de modelos de referencia de <em>CNP3</em>, que describe cada una de las cinco capas y qué servicio da.</p>
`,
  juegos: ['encapsula'],
  quiz: [
    { q: '¿Qué hace una capa con lo que le pasa la capa de arriba?', o: ['Lo interpreta y lo reescribe', 'Le agrega su cabecera (y a veces un tráiler) sin interpretar el contenido', 'Lo divide siempre en bits', 'Lo cifra'], a: 1,
      e: 'Para la capa de abajo, el mensaje de arriba es una tira de bytes sin significado. Le agrega su cabecera con la información de control para su par del otro lado.' },
    { q: '¿Cómo se llama la unidad de datos de la capa de enlace?', o: ['Bit', 'Trama', 'Paquete', 'Segmento'], a: 1,
      e: 'Enlace junta los bits en tramas. En red se habla de paquetes, en transporte de segmentos o mensajes y en física de bits.' },
    { q: 'En OSI hay siete capas y en el modelo de cinco hay cinco. ¿Cuáles agrega OSI?', o: ['Física y enlace', 'Sesión y presentación', 'Red y transporte', 'Aplicación y gestión'], a: 1,
      e: 'OSI agrega sesión y presentación entre transporte y aplicación. En la práctica, esas funciones las resuelven las aplicaciones.' },
    { q: 'En la jerarquía de http.cap hay 41 tramas TCP pero solo 4 HTTP. ¿Qué son las otras 37?', o: ['Errores de captura', 'Tramas de TCP sin carga HTTP propia: saludo, confirmaciones y pedazos del contenido', 'Consultas DNS', 'Tramas de otra red'], a: 1,
      e: 'Wireshark solo marca como HTTP las tramas donde decodifica un mensaje HTTP. El saludo, las confirmaciones y los segmentos intermedios de la respuesta quedan como TCP.' },
    { q: '¿Qué campo le dice al receptor que la carga de una trama Ethernet es ARP y no IPv4?', o: ['El puerto de destino', 'El EtherType', 'El TTL', 'La MAC de origen'], a: 1,
      e: 'El EtherType es la clave de demultiplexación de Ethernet: 0x0806 es ARP y 0x0800 es IPv4.' },
    { q: 'Ves una captura con eth → ip → udp → vxlan → eth → ip → icmp. ¿Qué significa?', o: ['Que la captura está dañada', 'Que una trama Ethernet completa viaja como carga útil de un paquete UDP: un túnel', 'Que hay dos placas de red en la misma PC', 'Que ICMP usa UDP'], a: 1,
      e: 'Cuando las capas se repiten es un túnel: VXLAN encapsula una trama Ethernet entera dentro de UDP sobre IP.' },
  ],
  sources: [
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/foundation_architecture.md',
      url: 'https://book.systemsapproach.org/foundation/architecture.html',
      points: ['§1.3.1 y §1.3.2: capas, cabecera, tráiler, carga útil y encapsulamiento.', '§1.3.3: multiplexación y clave de demultiplexación.', '§1.3.4: el modelo OSI, sus unidades de datos y qué capas están en cada nodo.', 'Licencia CC BY 4.0.'] },
    { title: 'O. Bonaventure, CNP3, The reference models', ref: '10-libros/cnp3-bonaventure/principles_referencemodels.md',
      url: 'https://beta.computer-networking.info/syllabus/default/principles/referencemodels.html',
      points: ['El modelo de cinco capas y el servicio no confiable de la capa física.', 'Licencia CC BY-SA 3.0.'] },
    { title: 'Captura http.cap (wiki de Wireshark, SampleCaptures)', ref: '40-trafico/muestras/http.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Jerarquía de protocolos de la ficha: 43 tramas, 41 TCP, 4 HTTP, 2 UDP/DNS.'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Jerarquía de la ficha: 84 tramas VXLAN con un ping adentro; SSH y Telnet dentro de GRE.', 'Solo se usan datos de la ficha; la captura se descarga del sitio del autor.'] },
  ],
};
