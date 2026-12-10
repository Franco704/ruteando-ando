// Unidad 4, lección 2. Texto propio. RFC 4291 (§2.4 a §2.8, Apéndice A) resumida; CNP3 protocols_ipv6 adaptado
// (CC BY-SA 3.0); direcciones de v6.pcap. ULA por CNP3 (RFC 4193 no está en la carpeta).
export const ipv6Tipos = {
  id: 'ipv6-tipos',
  unidad: 4,
  title: 'Tipos de direcciones IPv6 y EUI-64',
  keywords: 'tipos de direcciones ipv6 unicast global 2000::/3 link-local fe80::/10 ula unique local fc00::/7 fd00 multicast ff00::/8 ff02::1 ff02::2 solicited-node ff02::1:ff anycast loopback ::1 sin especificar :: ipv4-mapped ::ffff eui-64 modificado ff:fe bit u/l privacidad',
  tldr: 'Una interfaz IPv6 tiene varias direcciones a la vez: siempre una link-local (fe80::), casi siempre una global, y escucha varios grupos multicast. El identificador de interfaz puede salir de la MAC con EUI-64 modificado: MAC partida al medio, ff:fe en el centro y un bit invertido.',
  goals: [
    'Reconocer el tipo de una dirección IPv6 por sus primeros bits.',
    'Explicar para qué sirven la link-local, la global, la ULA y los multicast ff02::1, ff02::2 y solicited-node.',
    'Armar un identificador de interfaz EUI-64 modificado a partir de una MAC.',
    'Explicar el problema de privacidad de EUI-64.',
  ],
  body: `
<h2>El problema</h2>
<p>En IPv4 una interfaz suele tener una dirección. Con <code>ip -6 addr</code> en una PC con IPv6 aparecen dos o tres, y además la PC está escuchando direcciones multicast que nunca configuró. Para leer una captura o una tabla de ruteo IPv6 hay que saber qué es cada una.</p>

<h2>Cómo funciona</h2>
<h3>El tipo se lee en los primeros bits</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Tipo</th><th>Prefijo</th><th>Para qué</th></tr></thead>
  <tbody>
    <tr><td>Sin especificar</td><td><code>::/128</code></td><td>“Todavía no tengo dirección”: origen mientras se configura.</td></tr>
    <tr><td>Loopback</td><td><code>::1/128</code></td><td>El propio equipo, como 127.0.0.1.</td></tr>
    <tr><td>Multicast</td><td><code>ff00::/8</code></td><td>Un grupo de receptores. IPv6 no tiene broadcast.</td></tr>
    <tr><td>Link-local</td><td><code>fe80::/10</code></td><td>Solo en el enlace: un router no la reenvía.</td></tr>
    <tr><td>Unique local (ULA)</td><td><code>fc00::/7</code> (en la práctica <code>fd00::/8</code>)</td><td>Como las privadas de IPv4: para usar adentro, sin salir a Internet.</td></tr>
    <tr><td>Global unicast</td><td>Todo lo demás; hoy se asigna de <code>2000::/3</code></td><td>Públicas, ruteables en Internet.</td></tr>
  </tbody>
</table></div>
<p>Además, <code>::ffff:0:0/96</code> (IPv4-mapped) representa una IPv4 dentro de una IPv6, como <code>::ffff:192.0.2.10</code>: aparece en logs de servidores que atienden IPv4 e IPv6 por el mismo socket. <code>2001:db8::/32</code> está reservado para documentación: por eso aparece en todos los ejemplos.</p>
<div class="note verificar sin-fuente"><p>El rango <code>2001:db8::/32</code> de documentación (RFC 3849) y el uso de <code>fd00::/8</code> para ULA (RFC 4193) no están en la carpeta; ULA aparece en CNP3 con su prefijo <code>fc00::/7</code>.</p></div>

<h3>Link-local: siempre está</h3>
<p>Cada interfaz con IPv6 arma su link-local sola, apenas se activa: <code>fe80::</code> + su identificador de interfaz de 64 bits. Con ella habla con los vecinos del enlace antes de tener cualquier otra dirección: descubre routers, resuelve MAC, hace OSPFv3 (unidad 3). Como la misma <code>fe80::1</code> puede existir en cada enlace, para usarla hay que decir la interfaz: <code>fe80::1%eth0</code> en Linux, o con la interfaz en una ruta estática de IOS.</p>

<h3>Multicast que todos escuchan</h3>
<p>Una multicast es <code>ff</code> + 4 bits de banderas + 4 bits de <strong>alcance</strong> + 112 de grupo. El alcance <code>2</code> es el enlace local (<code>ff02::</code>), el <code>5</code> el sitio y el <code>e</code> global.</p>
<ul>
  <li><code>ff02::1</code>: todos los nodos del enlace. Lo más parecido a un broadcast.</li>
  <li><code>ff02::2</code>: todos los routers del enlace.</li>
  <li><code>ff02::1:ffXX:XXXX</code>, la <strong>solicited-node</strong>: los últimos 24 bits de cada dirección unicast propia pegados a <code>ff02::1:ff00:0/104</code>. Es a donde se pregunta “¿quién tiene esta IPv6?” (lección de NDP): solo la escuchan los pocos equipos con esos 24 bits.</li>
</ul>
<p>RFC 4291 §2.8 lista lo que un host tiene que reconocer como propio: la link-local de cada interfaz, sus otras unicast, el loopback, <code>ff02::1</code> y una solicited-node por cada unicast. Un router suma <code>ff02::2</code> y la anycast <strong>subnet-router</strong> (el prefijo de cada subred con el identificador en cero).</p>

<h3>EUI-64 modificado</h3>
<p>Una forma de armar el identificador de interfaz de 64 bits es a partir de la MAC de 48 (RFC 4291, Apéndice A):</p>
<ol>
  <li>Partir la MAC al medio y meter <code>ff:fe</code>: <code>00:60:97 | 07:69:ea</code> → <code>00:60:97:ff:fe:07:69:ea</code>.</li>
  <li>Invertir el bit universal/local, el séptimo del primer byte: <code>00</code> = 00000000 → 00000010 = <code>02</code>.</li>
  <li>Agrupar de a 16 bits: <code>0260:97ff:fe07:69ea</code>, que se escribe <code>260:97ff:fe07:69ea</code>.</li>
</ol>
<p>La link-local queda <code>fe80::260:97ff:fe07:69ea</code>. Ese <code>ff:fe</code> en el medio es la marca: cuando lo ves, la MAC está adentro de la dirección.</p>
<p>El problema: la MAC no cambia, así que el identificador tampoco. La misma notebook tiene la misma mitad de dirección en su casa, en el trabajo y en un bar: se la puede seguir. Por eso existen las <strong>extensiones de privacidad</strong>, que generan identificadores al azar y los cambian cada tanto. Los sistemas actuales las usan para salir a Internet; EUI-64 queda en routers y equipos viejos o configurados así.</p>
<div class="note verificar sin-fuente"><p>Que los sistemas operativos actuales usen identificadores al azar por defecto (RFC 8981, 7217) no tiene fuente en la carpeta; CNP3 solo menciona las extensiones de privacidad de RFC 4941.</p></div>

<h2>La captura</h2>
<p><code>v6.pcap</code> (wiki de Wireshark) es tráfico de 6bone, la red experimental de IPv6 de fines de los 90, con prefijos <code>3ffe::</code> que hoy ya no se usan. Casi todas sus direcciones son EUI-64:</p>
<div class="table-wrap"><table>
  <thead><tr><th>MAC (de la trama)</th><th>Dirección IPv6 de la misma interfaz</th></tr></thead>
  <tbody>
    <tr><td><code>00:00:86:05:80:da</code> (la PC)</td><td><code>fe80::200:86ff:fe05:80da</code> y <code>3ffe:507:0:1:200:86ff:fe05:80da</code></td></tr>
    <tr><td><code>00:60:97:07:69:ea</code> (el router, 3Com)</td><td><code>fe80::260:97ff:fe07:69ea</code> y <code>3ffe:507:0:1:260:97ff:fe07:69ea</code></td></tr>
  </tbody>
</table></div>
<p>Las dos interfaces tienen una link-local y una global con el <strong>mismo</strong> identificador. Y en el paquete 138 la PC pregunta por el router a <code>ff02::1:ff07:69ea</code>: la solicited-node, con los últimos 24 bits (<code>07:69:ea</code>) de la dirección buscada. La trama va a la MAC multicast <code>33:33:ff:07:69:ea</code>.</p>
<div class="note verificar sin-fuente"><p>La regla de la MAC multicast (<code>33:33</code> + los últimos 32 bits) es de RFC 2464, que no está en la carpeta: acá sale de la captura.</p></div>

<h2>Comandos</h2>
<pre><span class="c">IOS</span>
R1(config-if)# ipv6 address 2001:db8:acad:10::/64 eui-64   <span class="c">identificador desde la MAC</span>
R1(config-if)# ipv6 address fe80::1 link-local             <span class="c">link-local fija, fácil de recordar</span>
R1# show ipv6 interface g0/0                              <span class="c">direcciones y grupos multicast a los que se unió</span>

<span class="c">Linux</span>
ip -6 addr show dev eth0                                   <span class="c">scope link, scope global, temporary</span>
ip -6 maddr show dev eth0                                  <span class="c">los grupos multicast</span></pre>
<div class="note verificar"><p>Comandos de IOS a verificar en Packet Tracer.</p></div>
<div class="note verificar sin-fuente"><p>Comandos de Linux sin fuente en la carpeta.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>La MAC adentro de la IP.</strong> Una dirección con <code>ff:fe</code> en el medio revela la MAC, y con ella el fabricante (el OUI de la unidad 2). En una investigación, sirve para unir una IPv6 de un log con un equipo físico.</li>
  <li><strong>Seguimiento entre redes.</strong> El mismo identificador EUI-64 en distintos prefijos es el mismo equipo moviéndose. Útil para un analista, y también para un rastreador.</li>
  <li><strong>Link-local en lugares raros.</strong> Tráfico con origen <code>fe80::</code> que aparece del otro lado de un router es un error de configuración o algo peor: un router no debe reenviarlo.</li>
</ul>

<!--juegos-->

<h2>La RFC</h2>
<p>RFC 4291 identifica el tipo por los bits altos (§2.4), define el loopback y la sin especificar (§2.5.2 y §2.5.3), la link-local <code>fe80::/10</code> (§2.5.6), las multicast con banderas y alcance (§2.7), las predefinidas <code>ff02::1</code>, <code>ff02::2</code> y la solicited-node (§2.7.1), las direcciones que cada nodo debe reconocer (§2.8) y, en el Apéndice A, el EUI-64 modificado con la inversión del bit U/L.</p>
`,
  juegos: ['eui64'],
  quiz: [
    { q: '¿De qué tipo es <code>fe80::a5b:eff:fe3c:115d</code>?', o: ['Global unicast', 'Link-local', 'Multicast', 'ULA'], a: 1,
      e: 'fe80::/10: solo vale en el enlace.' },
    { q: '¿Qué dirección se parece más a un broadcast de IPv4?', o: ['ff02::2', 'ff02::1', '::', 'fe80::1'], a: 1,
      e: 'ff02::1 es el grupo de todos los nodos del enlace. IPv6 no tiene broadcast.' },
    { q: '¿Cuál es la solicited-node de <code>2001:db8::abcd:1234</code>?', o: ['ff02::1:ffcd:1234', 'ff02::1:ff00:1234', 'ff02::abcd:1234', 'ff02::1:abcd:1234'], a: 0,
      e: 'Los últimos 24 bits son cd:1234; se pegan a ff02::1:ff00:0/104.' },
    { q: 'MAC <code>00:1a:2b:3c:4d:5e</code>. ¿Cuál es su identificador EUI-64 modificado?', o: ['001a:2bff:fe3c:4d5e', '021a:2bff:fe3c:4d5e', '021a:2bfe:ff3c:4d5e', '001a:2b3c:4d5e:fffe'], a: 1,
      e: 'ff:fe en el medio y el bit U/L invertido: 00 → 02.' },
    { q: '¿Por qué se inventaron las extensiones de privacidad?', o: ['Para cifrar el tráfico', 'Porque con EUI-64 el identificador es siempre el mismo y permite seguir al equipo de una red a otra', 'Para ocultar el prefijo', 'Para evitar NDP'], a: 1,
      e: 'Generan identificadores al azar que cambian.' },
    { q: 'Un servidor registra conexiones desde <code>::ffff:203.0.113.7</code>. ¿Qué es?', o: ['Una dirección IPv6 nativa', 'Un cliente IPv4 visto por un socket IPv6 (IPv4-mapped)', 'Una link-local', 'Un error'], a: 1,
      e: 'La IPv4 va en los últimos 32 bits.' },
  ],
  sources: [
    { title: 'RFC 4291, IP Version 6 Addressing Architecture', ref: '30-rfc/rfc4291.txt', url: 'https://www.rfc-editor.org/rfc/rfc4291',
      points: ['§2.4: tabla de tipos por prefijo.', '§2.5.5.2: IPv4-mapped; §2.5.6: link-local fe80::/10.', '§2.6.1: anycast subnet-router; §2.7: banderas y alcance de multicast; §2.7.1: ff02::1, ff02::2 y solicited-node ff02::1:ffXX:XXXX.', '§2.8: direcciones que un nodo debe reconocer.', 'Apéndice A: EUI-64 modificado.'] },
    { title: 'O. Bonaventure, CNP3, IPv6 addressing architecture e Interactions between IPv6 and the datalink layer', ref: '10-libros/cnp3-bonaventure/protocols_ipv6.md', url: 'https://www.computer-networking.info/',
      points: ['ULA fc00::/7 como las privadas de IPv4; varias direcciones por host.', 'Conversión de MAC a identificador y la nota sobre privacidad (RFC 4941).', 'Licencia CC BY-SA 3.0.'] },
    { title: 'Captura v6.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/v6.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Decodificación propia con tshark: MAC y direcciones EUI-64 de la PC y el router; NS a ff02::1:ff07:69ea con MAC 33:33:ff:07:69:ea (paquete 138).'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['1.4: direccionamiento IPv6 unicast y EUI-64 modificado. Solo nombra los temas.'] },
  ],
};
