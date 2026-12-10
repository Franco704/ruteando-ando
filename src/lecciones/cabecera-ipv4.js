// Unidad 1, lección 5. Texto propio sobre Systems Approach §3.3.2 Packet Format y Fragmentation and Reassembly (CC BY 4.0)
// y RFC 791 (resumida). Datos de captura: tshark sobre ipv4frags.pcap (campos y bytes; ver Fuentes).
export const cabeceraIpv4 = {
  id: 'cabecera-ipv4',
  unidad: 1,
  title: 'La cabecera IPv4 y la fragmentación',
  keywords: 'cabecera header ipv4 version hlen ihl tos largo total identificacion flags df mf offset desplazamiento ttl protocolo checksum mtu fragmentacion reensamblado path mtu discovery',
  tldr: 'Cada paquete IP lleva una cabecera de 20 bytes (sin opciones) con todo lo que un router necesita: a quién va, cuánto mide, cuántos saltos le quedan y qué hay adentro. Si el paquete no entra en la red siguiente, se parte en fragmentos que solo se rearman en el destino.',
  goals: [
    'Ubicar cada campo de la cabecera IPv4 en los bytes de una captura.',
    'Explicar para qué sirven el TTL, el protocolo y el checksum.',
    'Calcular los fragmentos de un datagrama dado el MTU: largo, MF y offset.',
    'Explicar por qué la fragmentación se evita y qué riesgo de seguridad trae.',
  ],
  body: `
<h2>El problema</h2>
<p>IP corre sobre redes muy distintas, y cada una tiene su propio tamaño máximo de paquete: Ethernet clásica acepta 1500 bytes de carga, algunas variantes 9000, un enlace serie viejo quizás 532. Un paquete que sale de una Ethernet puede tener que cruzar una red donde no entra. IP tenía dos opciones: obligar a que todos los paquetes sean diminutos (y gastar cabeceras de más) o saber <strong>partirlos y rearmarlos</strong>. Eligió lo segundo, y para eso la cabecera necesita más que dos direcciones.</p>

<h2>Cómo funciona</h2>
<h3>Los campos</h3>
<p>La cabecera se dibuja en filas de 32 bits, como en la RFC: la fila de arriba sale primero, y en cada fila sale primero el byte de la izquierda.</p>
<pre> 0               8               16              24            31
├───────┬───────┼───────────────┼───────────────────────────────┤
│Versión│ HLen  │      TOS      │          Largo total          │  bytes 0–3
├───────┴───────┴───────────────┼─────┬─────────────────────────┤
│        Identificación         │Flags│         Offset          │  bytes 4–7
├───────────────┬───────────────┼─────┴─────────────────────────┤
│      TTL      │   Protocolo   │           Checksum            │  bytes 8–11
├───────────────┴───────────────┴───────────────────────────────┤
│                       Dirección de origen                     │  bytes 12–15
├───────────────────────────────────────────────────────────────┤
│                      Dirección de destino                     │  bytes 16–19
├───────────────────────────────────────────────────────────────┤
│                 Opciones (casi nunca) y relleno               │
└───────────────────────────────────────────────────────────────┘</pre>
<div class="table-wrap"><table>
  <thead><tr><th>Campo</th><th>Bits</th><th>Para qué</th></tr></thead>
  <tbody>
    <tr><td>Versión</td><td>4</td><td>4 para IPv4. Va primero para que el que procesa sepa cómo leer el resto.</td></tr>
    <tr><td>HLen</td><td>4</td><td>Largo de la cabecera en palabras de 32 bits. Sin opciones vale 5: 20 bytes.</td></tr>
    <tr><td>TOS</td><td>8</td><td>Tipo de servicio: permite tratar distinto a ciertos paquetes (por ejemplo, ponerlos en una cola de baja demora). Hoy se usa para QoS: unidad 11.</td></tr>
    <tr><td>Largo total</td><td>16</td><td>Bytes del datagrama <em>con</em> la cabecera. Máximo 65 535.</td></tr>
    <tr><td>Identificación</td><td>16</td><td>La elige el emisor. Todos los fragmentos de un mismo datagrama llevan la misma.</td></tr>
    <tr><td>Flags</td><td>3</td><td>DF (<em>don't fragment</em>): prohibido fragmentar. MF (<em>more fragments</em>): vienen más fragmentos.</td></tr>
    <tr><td>Offset</td><td>13</td><td>Dónde va este fragmento dentro de los datos originales, en <strong>bloques de 8 bytes</strong>.</td></tr>
    <tr><td>TTL</td><td>8</td><td>Cada router le resta 1; si llega a 0, descarta el paquete. Corta los paquetes que dan vueltas en un bucle. 64 es un valor inicial habitual.</td></tr>
    <tr><td>Protocolo</td><td>8</td><td>A quién entregarle los datos al llegar: 1 ICMP, 6 TCP, 17 UDP. Es la clave de demultiplexación de la unidad 0.</td></tr>
    <tr><td>Checksum</td><td>16</td><td>Suma de control <em>solo de la cabecera</em>. Si no da, el paquete se descarta: una dirección corrompida podría entregarlo donde no va. Como el TTL cambia en cada salto, cada router la recalcula.</td></tr>
    <tr><td>Origen y destino</td><td>32 + 32</td><td>El destino es lo que mira cada router para decidir; el origen, para poder contestar.</td></tr>
  </tbody>
</table></div>

<h3>Fragmentar</h3>
<p>Cada red tiene un <strong>MTU</strong>: el datagrama IP más grande que entra en una trama. Si un router tiene que reenviar un datagrama más grande que el MTU de la salida (y DF no está puesto), lo parte:</p>
<ol class="steps">
  <li>Cada fragmento es un datagrama IP completo, con su propia cabecera, y viaja independiente de los demás.</li>
  <li>Todos llevan la <strong>misma identificación</strong> del original.</li>
  <li>Los datos se cortan en múltiplos de 8 bytes, y el <strong>offset</strong> dice dónde va cada pedazo (en bloques de 8).</li>
  <li>Todos menos el último llevan <strong>MF = 1</strong>.</li>
  <li>Solo el <strong>destino</strong> rearma, no los routers del camino. Si falta un fragmento, después de un tiempo tira los que llegaron: IP no recupera nada.</li>
</ol>
<p>El ejemplo de Systems Approach: un datagrama de 1420 bytes (20 de cabecera y 1400 de datos) llega a una red con MTU 532. Caben 512 bytes de datos por fragmento (532 − 20):</p>
<div class="table-wrap"><table>
  <thead><tr><th>Fragmento</th><th>Datos</th><th>Largo total</th><th>MF</th><th>Offset</th></tr></thead>
  <tbody>
    <tr><td>1</td><td>bytes 0 a 511</td><td>532</td><td>1</td><td>0</td></tr>
    <tr><td>2</td><td>bytes 512 a 1023</td><td>532</td><td>1</td><td>512 / 8 = 64</td></tr>
    <tr><td>3</td><td>bytes 1024 a 1399</td><td>396</td><td>0</td><td>1024 / 8 = 128</td></tr>
  </tbody>
</table></div>
<p>Rearmar cuesta: el destino reserva memoria esperando fragmentos que quizás no lleguen. Por eso hoy se trata de <strong>no fragmentar</strong>: los equipos descubren el MTU más chico del camino (<em>path MTU discovery</em>, con DF puesto y el aviso de ICMP de la próxima lección) y mandan paquetes que entren.</p>

<h2>La captura: un ping que no entra</h2>
<p><code>ipv4frags.pcap</code> (wiki de Wireshark) tiene tres paquetes: un ping de 2.1.1.2 a 2.1.1.1 partido en dos, y la respuesta.</p>
<pre>1  2.1.1.2 → 2.1.1.1  IPv4 1010  Fragmented IP protocol (proto=ICMP 1, off=0, ID=b5d0)
2  2.1.1.2 → 2.1.1.1  ICMP  466  Echo (ping) request  id=0x13c2, seq=1/256, ttl=64
3  2.1.1.1 → 2.1.1.2  ICMP 1442  Echo (ping) reply    id=0x13c2, seq=1/256, ttl=64</pre>
<p>Las cabeceras IP de los dos fragmentos, después de los 14 bytes de Ethernet:</p>
<pre><span class="c">fragmento 1</span>
45 00 <b>03 e4</b>    <span class="c">versión 4, HLen 5 (20 bytes), TOS 0, largo 996</span>
<b>b5 d0</b> <b>20 00</b>    <span class="c">ID 0xb5d0; 0x2000 = 001 0000000000000: MF = 1, offset 0</span>
<b>40</b> 01 9b 44    <span class="c">TTL 64, protocolo 1 (ICMP), checksum</span>
02 01 01 02    <span class="c">origen 2.1.1.2</span>
02 01 01 01    <span class="c">destino 2.1.1.1</span>

<span class="c">fragmento 2</span>
45 00 <b>01 c4</b>    <span class="c">largo 452</span>
<b>b5 d0</b> <b>00 7a</b>    <span class="c">la misma ID; 0x007a: MF = 0, offset 122 → 122 × 8 = 976 bytes</span>
40 01 bc ea    <span class="c">el checksum cambia porque cambiaron el largo y los flags</span>
02 01 01 02 02 01 01 01</pre>
<p>Las cuentas cierran: el primer fragmento lleva 996 − 20 = 976 bytes de datos (múltiplo de 8: 122 bloques), y el segundo empieza justo ahí y lleva 452 − 20 = 432. En total, 1408 bytes: los 8 de la cabecera ICMP más 1400 de datos, lo que da un <code>ping -s 1400</code>. Que el primer fragmento mida 996 sugiere un MTU de 1000 en la salida de 2.1.1.2 (980 de datos redondeados para abajo a múltiplo de 8). La respuesta, de 1428 bytes, vuelve <strong>entera</strong> y con otra ID: el camino de vuelta admite paquetes más grandes. Wireshark muestra el ping recién en el paquete 2, cuando tiene todos los pedazos.</p>

<h2>Comandos</h2>
<div class="note verificar sin-fuente"><p>Los comandos de esta sección no tienen fuente en la carpeta: comprobalos con <code>man ping</code>, <code>man ip-link</code> y la ayuda de Windows.</p></div>
<pre>$ ip link show dev eth0                  <span class="c">el MTU de la interfaz (mtu 1500)</span>
$ ping -c 1 -s 1400 10.0.0.2             <span class="c">Linux: 1400 bytes de datos ICMP</span>
$ ping -c 1 -M do -s 1472 10.0.0.2       <span class="c">con DF: falla si no entra (1472 + 8 + 20 = 1500)</span>
&gt; ping -f -l 1472 10.0.0.2                <span class="c">Windows: -f pone DF, -l es el tamaño</span></pre>
<p>Filtros de Wireshark: <code>ip.flags.mf == 1 || ip.frag_offset &gt; 0</code> (todos los fragmentos), <code>ip.flags.df == 1</code>, <code>ip.ttl &lt; 5</code>.</p>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Fragmentos como arma.</strong> Rearmar exige reservar memoria hasta que lleguen todos; mandar muchos primeros fragmentos sin el resto es una forma de denegación de servicio. Systems Approach lo menciona como la razón por la que se evita fragmentar.</li>
  <li><strong>Fragmentos para esconderse.</strong> Un filtro que mira solo el primer fragmento no ve los puertos ni el contenido de los siguientes. Un IDS tiene que rearmar igual que el destino para ver lo mismo. En una red moderna, ver fragmentos sin motivo (VPN, túneles) ya es raro.</li>
  <li><strong>El TTL dice de dónde viene.</strong> Los sistemas arrancan con valores típicos (64, 128, 255). Un paquete que llega con TTL 57 probablemente salió con 64 y cruzó 7 routers. Si un “servidor interno” te habla con un TTL que no cuadra con la distancia, algo no es lo que parece.</li>
  <li><strong>La identificación delata.</strong> Algunos sistemas la incrementan de a uno; mirarla en paquetes de un mismo origen puede revelar cuántos paquetes manda un equipo, o si detrás de una IP hay varios.</li>
</ul>
<div class="note verificar sin-fuente"><p>Los valores iniciales de TTL por sistema operativo y el comportamiento del campo de identificación no tienen fuente en la carpeta (Systems Approach solo dice que 64 es el valor por defecto habitual).</p></div>

<!--juegos-->

<h2>La RFC</h2>
<p><strong>RFC 791</strong> (1981), <em>Internet Protocol</em>. Sobre la cabecera y la fragmentación, con palabras propias:</p>
<ul>
  <li><strong>El modelo</strong> (§2.2): IP entrega datagramas de un módulo a otro, salto a salto, sin conexión ni garantías. Cada módulo usa los campos de la cabecera para decidir.</li>
  <li><strong>La cabecera</strong> (§3.1): define cada campo; el TTL se mide en segundos pero se resta al menos 1 en cada módulo que procesa el datagrama, así que en la práctica cuenta saltos.</li>
  <li><strong>La fragmentación</strong> (§2.3, §3.1 y §3.2): todo módulo tiene que poder reenviar datagramas de 68 bytes sin partir, y todo destino tiene que aceptar al menos 576 bytes (rearmados). Si DF está puesto y el datagrama no entra, se descarta.</li>
  <li><strong>El checksum</strong> (§3.1): complemento a uno de la suma en complemento a uno de las palabras de 16 bits de la cabecera; se recalcula en cada salto.</li>
</ul>
`,
  juegos: ['cabecera-ipv4'],
  lab: {
    titulo: 'Fragmentación entre dos namespaces',
    herramienta: 'Linux: namespaces',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Uní dos namespaces con un <code>veth</code>, bajale el MTU a 1000 y reproducí la captura <code>ipv4frags.pcap</code>: un ping de 1400 bytes que sale en dos fragmentos. Después prohibí la fragmentación y buscá el ping más grande que entra.</p>
      <p>Necesitás Linux con <code>sudo</code>, <code>iproute2</code>, <code>tcpdump</code> y <code>ping</code>. Si no tenés Linux, el lab de IP de Kurose y Ross hace la misma observación con <code>traceroute</code> y trae una traza (los paquetes 179 a 181 son un datagrama de 3000 bytes partido en tres; enlace en Fuentes).</p>`,
    topologia: `┌── namespace a ──┐                  ┌── namespace b ──┐
│ va 10.0.0.1/24  ├──── veth, MTU 1000 ──┤ vb 10.0.0.2/24  │
└─────────────────┘                  └─────────────────┘`,
    pasos: [
      { titulo: 'Armar la red', html: `<pre>sudo ip netns add a
sudo ip netns add b
sudo ip link add va type veth peer name vb
sudo ip link set va netns a
sudo ip link set vb netns b
sudo ip -n a addr add 10.0.0.1/24 dev va
sudo ip -n b addr add 10.0.0.2/24 dev vb
sudo ip -n a link set va mtu 1000 up
sudo ip -n b link set vb mtu 1000 up</pre>` },
      { titulo: 'Un ping que no entra', html: `<pre><span class="c"># terminal 2</span>
sudo ip netns exec b tcpdump -n -v -i vb icmp or 'ip[6:2] &amp; 0x3fff != 0'

<span class="c"># terminal 1</span>
sudo ip netns exec a ping -c 1 -s 1400 10.0.0.2</pre>
<p>Antes de mirar: ¿cuántos fragmentos esperás? ¿Qué largo total, qué MF y qué offset tiene cada uno?</p>` },
      { titulo: 'Prohibir la fragmentación', html: `<pre>sudo ip netns exec a ping -c 1 -M do -s 1400 10.0.0.2
sudo ip netns exec a ping -c 1 -M do -s 972 10.0.0.2
sudo ip netns exec a ping -c 1 -M do -s 973 10.0.0.2</pre>
<p>Antes de mirar: ¿cuál anda y cuál no? ¿Por qué justo 972?</p>` },
      { titulo: 'Limpiar', html: `<pre>sudo ip netns del a
sudo ip netns del b</pre>` },
    ],
    verificacion: `<pre>sudo ip -n a link show va     <span class="c">mtu 1000</span>
<span class="c">en tcpdump, paso 2: dos paquetes con la misma id; el primero con flags [+] y offset 0</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> Dos fragmentos, igual que en ipv4frags.pcap: el primero con largo total 996, MF = 1 (tcpdump muestra <code>flags [+]</code>) y offset 0; el segundo con largo 452, MF = 0 y offset 976 (tcpdump muestra el offset en bytes, Wireshark en bloques: 122). La respuesta de b también sale fragmentada, porque vb tiene el mismo MTU.</p>
      <p><strong>Paso 3.</strong> Con <code>-M do</code> (DF puesto), 1400 falla en el propio emisor con un error de mensaje demasiado largo y el MTU de 1000. 972 anda: 972 de datos + 8 de ICMP + 20 de IP = 1000, justo el MTU. 973 ya no entra.</p>`,
    jeremy: [{ curso: 'ENCOR', dia: 'lab 004', tema: 'MTU' }],
  },
  quiz: [
    { q: 'El primer byte de una cabecera IPv4 es 0x46. ¿Cuánto mide la cabecera?', o: ['20 bytes', '24 bytes', '46 bytes', '6 bytes'], a: 1,
      e: 'Versión 4, HLen 6. HLen cuenta palabras de 32 bits: 6 × 4 = 24 bytes, o sea 4 bytes de opciones.' },
    { q: '¿Qué indica el campo Protocolo con valor 17?', o: ['ICMP', 'TCP', 'UDP', 'IPv6'], a: 2,
      e: '1 es ICMP, 6 TCP y 17 UDP. Es lo que usa el destino para saber a quién entregarle los datos.' },
    { q: '¿Por qué cada router tiene que recalcular el checksum de la cabecera?', o: ['Porque cambia la dirección de destino', 'Porque le resta 1 al TTL, y eso cambia la cabecera', 'Porque el checksum cubre también los datos', 'No lo recalcula'], a: 1,
      e: 'El TTL cambia en cada salto, y el checksum cubre la cabecera entera.' },
    { q: 'Un datagrama de 1420 bytes (1400 de datos) cruza una red con MTU 532. ¿Qué offset lleva el tercer fragmento?', o: ['1024', '128', '64', '376'], a: 1,
      e: 'Cada fragmento lleva 512 bytes de datos. El tercero empieza en el byte 1024, y el offset cuenta bloques de 8: 1024 / 8 = 128.' },
    { q: 'En ipv4frags.pcap el segundo fragmento tiene 0x007a en los bytes de flags y offset. ¿Qué significa?', o: ['DF = 1, offset 122', 'MF = 1, offset 122', 'MF = 0 y offset 122 bloques: es el último fragmento y sus datos empiezan en el byte 976', 'No es un fragmento'], a: 2,
      e: 'Los tres bits altos están en 0 (ni DF ni MF) y el offset es 0x7a = 122. 122 × 8 = 976, justo lo que trajo el primer fragmento.' },
    { q: '¿Dónde se rearman los fragmentos?', o: ['En el primer router', 'En cada router del camino', 'Solo en el destino', 'En el switch'], a: 2,
      e: 'Cada fragmento viaja como un datagrama independiente, quizás por caminos distintos. Solo el destino los junta.' },
    { q: 'Un paquete te llega con TTL 120. ¿Qué es lo más probable?', o: ['Salió con 128 y cruzó 8 routers', 'Salió con 120 y no cruzó ninguno', 'Está fragmentado', 'Es ICMP'], a: 0,
      e: 'Los valores iniciales suelen ser 64, 128 o 255. 128 − 120 = 8 saltos. No es una prueba, pero es una pista útil.' },
    { q: '¿Por qué hoy se trata de evitar la fragmentación?', o: ['Porque IPv4 la prohíbe', 'Porque rearmar consume recursos del destino, un fragmento perdido tira todo el datagrama y se puede usar para ataques', 'Porque los switches no la soportan', 'Porque cambia las direcciones'], a: 1,
      e: 'Por eso los equipos descubren el MTU del camino y mandan paquetes que entren, con DF puesto.' },
  ],
  sources: [
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/internetworking_basic-ip.md',
      url: 'https://book.systemsapproach.org/internetworking/basic-ip.html',
      points: ['§3.3.2 Packet Format: cada campo de la cabecera, el TTL como contador de saltos y 64 por defecto, el checksum.', 'Fragmentation and Reassembly: MTU, identificación, MF, offset en bloques de 8, el ejemplo de 1420 bytes con MTU 532, el riesgo de denegación de servicio y path MTU discovery.', 'Licencia CC BY 4.0.'] },
    { title: 'RFC 791, Internet Protocol', ref: '30-rfc/rfc791.txt', url: 'https://www.rfc-editor.org/rfc/rfc791',
      points: ['§2.2 Model of Operation.', '§2.3 Function Description: fragmentación.', '§3.1 Internet Header Format: campos, TTL y checksum.', '§3.2 Discussion: 68 y 576 bytes.', 'Resumido con palabras propias.'] },
    { title: 'Captura ipv4frags.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/ipv4frags.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Ficha: los tres paquetes.', 'Campos y bytes propios con tshark -x y -T fields: largo, ID, flags, offset, TTL y checksum de cada fragmento.'] },
    { title: 'J. Kurose y K. Ross, Wireshark Lab: IP v9', ref: '40-trafico/kurose-labs/Wireshark_IP_v9.md', url: 'https://gaia.cs.umass.edu/kurose_ross/wireshark.php',
      points: ['Part 2 Fragmentation: un datagrama de 3000 bytes de traceroute, paquetes 179 a 181 de ip-wireshark-trace1-1.', 'Solo se resume y se enlaza.'] },
  ],
};
