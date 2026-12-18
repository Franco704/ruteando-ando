// Unidad 7, lección 1. Wireshark User's Guide (GPL v2) resumida: filtros de captura (libpcap) y de visualización.
// Paquetes del juego y de la captura: fichas de tshark de la carpeta de fuentes.
export const wireshark = {
  id: 'wireshark',
  unidad: 7,
  title: 'Wireshark: capturar y filtrar',
  keywords: 'wireshark tshark tcpdump dumpcap captura pcap pcapng interfaz modo promiscuo filtro de captura bpf libpcap filtro de visualizacion display filter ip.addr tcp.port contains matches in operadores lista de paquetes detalle bytes columnas disector puerto mirror span tap ring buffer',
  tldr: 'Wireshark captura paquetes de una interfaz y los muestra decodificados capa por capa. Hay dos lenguajes de filtro: el de captura (libpcap: host, port, net), que decide qué se guarda, y el de visualización (ip.addr == …, tcp.port == …), que decide qué se muestra de lo que ya se guardó.',
  goals: [
    'Saber dónde capturar para ver el tráfico que interesa.',
    'Leer las tres partes de la ventana: lista, detalle y bytes.',
    'Escribir filtros de captura y de visualización, y no confundirlos.',
    'Reconocer un protocolo por lo que se ve debajo de él.',
  ],
  body: `
<h2>El problema</h2>
<p>Hasta ahora, las capturas de este sitio venían ya leídas: “el paquete 13 es una consulta DNS”. En una red real nadie te lo dice. Un equipo manda cientos de paquetes por segundo, de decenas de protocolos, y la pregunta (“¿por qué no carga esta página?”, “¿con quién habló este equipo?”) está escondida en tres o cuatro de ellos. Hace falta capturar en el lugar correcto y filtrar sin perder lo importante.</p>

<h2>Cómo funciona</h2>
<h3>Dónde capturar</h3>
<p>Wireshark solo ve lo que llega a la interfaz donde captura. En la propia PC, eso es su tráfico (y los broadcast de la VLAN). Para ver lo de otros equipos en una red conmutada hay que llevar las tramas hasta el analizador: un puerto espejo del switch (SPAN), un tap en el cable, o capturar en el propio router o servidor. Recordá la unidad 2: un switch no le manda a tu puerto el unicast de los demás.</p>
<div class="note verificar sin-fuente"><p>Puertos espejo y taps no están en la carpeta: a verificar.</p></div>

<h3>La ventana</h3>
<ul>
  <li><strong>Lista de paquetes</strong>: una línea por paquete, con número, tiempo, origen, destino, protocolo, largo e Info. El número es de Wireshark, no del protocolo: TCP no numera paquetes.</li>
  <li><strong>Detalle</strong>: el paquete elegido, capa por capa (trama, Ethernet, IP, TCP, aplicación). Cada campo tiene un nombre de filtro.</li>
  <li><strong>Bytes</strong>: el paquete en hexadecimal y en texto; al marcar un campo del detalle, se resaltan sus bytes.</li>
</ul>
<p>El protocolo lo decide un <strong>disector</strong> que va de abajo hacia arriba: el EtherType dice “IPv4”, el campo protocolo dice “TCP”, el puerto dice “HTTP”. Si el puerto no es de nada conocido, Wireshark muestra los bytes como <em>data</em>. Un puerto es una convención, no una garantía: nada impide usar el 80 para otra cosa.</p>

<h3>Dos lenguajes de filtro</h3>
<div class="table-wrap"><table>
  <thead><tr><th></th><th>Filtro de captura</th><th>Filtro de visualización</th></tr></thead>
  <tbody>
    <tr><td>Cuándo</td><td>Antes de capturar</td><td>Después, sobre lo capturado</td></tr>
    <tr><td>Efecto</td><td>Lo que no coincide <strong>no se guarda</strong></td><td>Lo que no coincide se oculta, pero sigue en el archivo</td></tr>
    <tr><td>Lenguaje</td><td>libpcap (el mismo de <code>tcpdump</code>)</td><td>Propio de Wireshark, con los nombres de campo</td></tr>
    <tr><td>Ejemplo</td><td><code>tcp port 23 and host 10.0.0.5</code></td><td><code>ip.addr == 10.0.0.5 &amp;&amp; tcp.port == 23</code></td></tr>
  </tbody>
</table></div>
<p><strong>Filtros de captura.</strong> Se arman con primitivas unidas por <code>and</code>, <code>or</code> y <code>not</code>: <code>[src|dst] host</code>, <code>ether host</code>, <code>[src|dst] net 10.0.0.0/8</code>, <code>[tcp|udp] [src|dst] port 53</code>, <code>less</code> y <code>greater</code> (largo), <code>ip proto</code>, <code>broadcast</code> y <code>multicast</code>. Sirven cuando hay mucho tráfico y espacio limitado; el riesgo es dejar afuera justo lo que después hacía falta.</p>
<p><strong>Filtros de visualización.</strong> Un protocolo solo (<code>dns</code>, <code>arp</code>, <code>tcp</code>) o un campo comparado: <code>==</code>, <code>!=</code>, <code>&gt;</code>, <code>&lt;</code>, <code>contains</code> (contiene unos bytes o un texto) y <code>matches</code> (expresión regular). Se combinan con <code>&amp;&amp;</code>, <code>||</code> y <code>!</code>, y con <code>in</code> para conjuntos: <code>tcp.port in {80, 443, 8080}</code>. Los nombres van en minúsculas.</p>
<ul>
  <li><code>ip.addr == 192.168.0.1</code> coincide si el origen <em>o</em> el destino es esa dirección.</li>
  <li><code>ip.src != 10.0.0.5</code> significa que <em>ninguna</em> dirección de origen del paquete es esa (desde Wireshark 3.6).</li>
  <li><code>tcp.flags.syn == 1 &amp;&amp; tcp.flags.ack == 0</code>: solo los SYN que abren conexiones.</li>
  <li><code>http.request.method in {"GET", "HEAD"}</code>, <code>frame.len &gt; 1000</code>, <code>lower(http.server) contains "apache"</code>.</li>
</ul>
<p>Al lado de la lista, Wireshark marca problemas que detecta (retransmisiones, ACK duplicados, paquetes mal formados) en la <strong>información experta</strong>. Es una pista para empezar a mirar, no una conclusión: la guía lo dice así.</p>

<h2>La captura</h2>
<p>Las fichas de las capturas de este sitio son salida de <code>tshark</code>, la versión de línea de comandos de Wireshark. Así se ve la lista de <code>http.cap</code> (wiki de Wireshark), del 2004:</p>
<pre>  1  0.000000 145.254.160.237 → 65.208.228.223 TCP  62 3372 → 80 [SYN] Seq=0 Win=8760 Len=0 MSS=1460
  4  0.911310 145.254.160.237 → 65.208.228.223 HTTP 533 GET /download.html HTTP/1.1
 13  2.553672 145.254.160.237 → 145.253.2.203  DNS  89 Standard query 0x0023 A pagead2.googlesyndication.com</pre>
<ul>
  <li>Con el filtro <code>dns</code> quedan solo los paquetes 13 y 17 (pregunta y respuesta); con <code>http</code>, los cuatro que llevan HTTP; con <code>tcp.stream == 0</code>, la primera conexión entera.</li>
  <li>Si se hubiera capturado con el filtro <code>tcp port 80</code>, la consulta DNS del paquete 13 no estaría en el archivo, y no habría forma de saber cómo el navegador encontró el segundo servidor.</li>
  <li>El paquete 13 tiene 89 bytes en el cable (columna de largo): 14 de Ethernet, 20 de IP, 8 de UDP y 47 de DNS.</li>
</ul>

<h2>Comandos</h2>
<pre>wireshark                                      <span class="c">elegir interfaz y, si hace falta, filtro de captura</span>
tshark -D                                      <span class="c">listar interfaces</span>
tshark -i eth0 -f "udp port 53" -w dns.pcapng  <span class="c">capturar solo DNS a un archivo</span>
tshark -r http.cap -Y "dns"                    <span class="c">leer un archivo con filtro de visualización</span>
tshark -r http.cap -Y "http.request" -T fields -e ip.src -e http.host -e http.request.uri
sudo tcpdump -n -i eth0 'tcp port 22 and host 10.0.0.5' -w ssh.pcap
tcpdump -n -r ssh.pcap                         <span class="c">leer lo capturado</span></pre>
<div class="note verificar sin-fuente"><p>Las opciones de <code>tshark</code> y <code>tcpdump</code> no están en la carpeta (la guía describe la interfaz gráfica): comprobalas con <code>man tshark</code> y <code>man tcpdump</code>. Capturar necesita permisos de administrador o pertenecer al grupo de captura; abrir un archivo, no.</p></div>

<!--juegos-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Capturar es una decisión.</strong> Un filtro de captura ahorra disco pero borra evidencia para siempre. En una investigación se captura amplio y se filtra al mirar.</li>
  <li><strong>El puerto miente a veces.</strong> Un programa malicioso puede hablar su propio protocolo por el 443 o el 53 justamente porque esos puertos suelen estar abiertos. Si el contenido no se parece al protocolo, la información experta y el detalle lo muestran (o Wireshark no lo puede decodificar).</li>
  <li><strong>Una captura tiene datos sensibles.</strong> Contraseñas en claro, cookies, correos: se guarda y se comparte con el mismo cuidado que cualquier dato personal.</li>
  <li><strong>Para cada pregunta, un filtro.</strong> “¿Con quién habló?” → <code>ip.addr == x</code> y Estadísticas › Conversaciones. “¿Qué nombres resolvió?” → <code>dns.flags.response == 0</code>. “¿Quién abrió conexiones?” → <code>tcp.flags.syn == 1 &amp;&amp; tcp.flags.ack == 0</code>.</li>
</ul>

<h2>Para leer más</h2>
<p>Wireshark no tiene RFC: es una herramienta. La <em>Wireshark User's Guide</em> trae todo lo de esta lección: “Filtering while capturing” (filtros de captura y sus primitivas), “Filtering Packets While Viewing” y “Building Display Filter Expressions” (operadores, <code>in</code>, funciones como <code>lower</code> y <code>len</code>) y “Expert Information”. El laboratorio <em>Getting Started</em> de Kurose y Ross es una buena primera práctica.</p>
`,
  juegos: ['que-protocolo', 'filtro-wireshark'],
  quiz: [
    { q: 'Capturaste con el filtro <code>tcp port 443</code>. Después querés ver las consultas DNS de ese momento. ¿Qué pasa?', o: ['Las ves con el filtro dns', 'No están: un filtro de captura descarta lo que no coincide y no se guarda', 'Aparecen como TLS', 'Hay que recargar el archivo'], a: 1,
      e: 'El filtro de visualización oculta; el de captura no guarda.' },
    { q: '¿Qué filtro de visualización muestra todo lo que entra o sale de 10.0.0.5?', o: ['host 10.0.0.5', 'ip.addr == 10.0.0.5', 'ip.src == 10.0.0.5', 'net 10.0.0.5'], a: 1,
      e: '<code>host</code> es sintaxis de captura; ip.src solo mira el origen.' },
    { q: '¿Cuál de estos es un filtro de <strong>captura</strong>?', o: ['tcp.port == 22', 'udp port 53 and not host 10.0.0.1', 'dns.flags.response == 1', 'http contains "admin"'], a: 1,
      e: 'Las primitivas host, port y net son de libpcap.' },
    { q: 'Wireshark muestra un paquete TCP al puerto 2000 como “data”. ¿Qué significa?', o: ['Que está cifrado', 'Que no reconoce un protocolo de aplicación en ese puerto y muestra los bytes tal cual', 'Que es un error', 'Que es un ataque'], a: 1,
      e: 'Como en 200722_tcp_anon.pcapng; Follow TCP Stream deja leer el contenido.' },
    { q: '¿Qué filtro muestra solo los segmentos que abren conexiones TCP?', o: ['tcp.flags.syn == 1', 'tcp.flags.syn == 1 && tcp.flags.ack == 0', 'tcp.flags.ack == 1', 'tcp.stream == 0'], a: 1,
      e: 'El SYN+ACK también tiene syn en 1.' },
    { q: 'Desde tu PC, en un switch, capturás y no ves el tráfico entre otros dos equipos de la VLAN. ¿Por qué?', o: ['Wireshark está mal configurado', 'El switch solo manda a tu puerto lo dirigido a vos y los broadcast; hace falta un puerto espejo o capturar en otro lugar', 'Falta el filtro', 'Por el NAT'], a: 1,
      e: 'Es la tabla MAC de la unidad 2.' },
    { q: 'La información experta marca “suspected retransmission”. ¿Qué hacés?', o: ['Concluir que la red pierde paquetes', 'Tomarlo como pista y mirar los paquetes involucrados para confirmar', 'Ignorarlo', 'Reiniciar la captura'], a: 1,
      e: 'La guía lo dice: es el punto de partida, no el final.' },
  ],
  sources: [
    { title: "Wireshark User's Guide", ref: '40-trafico/wireshark-users-guide.md', url: 'https://www.wireshark.org/docs/wsug_html_chunked/',
      points: ['“Filtering while capturing”: lenguaje de libpcap, primitivas host, net, port, less/greater, proto, broadcast.', '“Filtering Packets While Viewing” y “Building Display Filter Expressions”: operadores, != desde 3.6, in, funciones.', '“Expert Information”: una pista, no una conclusión. GPL v2: resumida con palabras propias.'] },
    { title: 'Capturas de la wiki de Wireshark (SampleCaptures) y trazas de Kurose y Ross', ref: '40-trafico/muestras/*.md, 40-trafico/kurose-labs/trazas/*.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Las líneas del juego y de la captura salen de las fichas de tshark; las capturas se enlazan.'] },
    { title: 'J. Kurose y K. Ross, Wireshark Lab: Getting Started v9', ref: '40-trafico/kurose-labs/Wireshark_Intro_v9.0.md', url: 'https://gaia.cs.umass.edu/kurose_ross/wireshark.php',
      points: ['Primera práctica con Wireshark: se enlaza, no se copian sus consignas.'] },
  ],
};
