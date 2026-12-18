// Unidad 1, lección 6. Texto propio sobre Systems Approach §3.3.8 (CC BY 4.0) y RFC 792 (resumida).
// Datos de captura: tshark sobre ipv4frags.pcap y sobre la traza ip-wireshark-trace1-1 del lab IP de Kurose (solo campos, ver Fuentes).
export const icmp = {
  id: 'icmp',
  unidad: 1,
  title: 'ICMP, ping y traceroute',
  keywords: 'icmp internet control message protocol echo request reply tipo 8 0 destination unreachable 3 time exceeded 11 redirect 5 ping traceroute tracert ttl path mtu fragmentation needed pmtud plpmtud mss adjust-mss packet too big agujero negro',
  tldr: 'IP descarta paquetes sin dar explicaciones; ICMP es el canal por el que un router o un host avisa “no pude, y por esto”. Sobre esos avisos se construyen las dos herramientas de diagnóstico más usadas: ping y traceroute.',
  goals: [
    'Explicar para qué existe ICMP y por qué no hace confiable a IP.',
    'Reconocer los tipos y códigos más comunes: echo, destino inalcanzable, tiempo excedido y redirect.',
    'Explicar cómo traceroute descubre los routers del camino jugando con el TTL.',
    'Interpretar en una captura los mensajes de ICMP y lo que traen adentro.',
  ],
  body: `
<h2>El problema</h2>
<p>Un router recibe un paquete y no sabe adónde mandarlo. O el TTL llegó a 0. O el paquete no entra en la red siguiente y tiene DF puesto. En todos los casos IP lo descarta. Si nadie le avisa al emisor, este va a seguir reintentando a ciegas, y el que diagnostica no tiene por dónde empezar.</p>

<h2>Cómo funciona</h2>
<p>ICMP (<em>Internet Control Message Protocol</em>) viaja <strong>dentro de IP</strong>, con protocolo 1, pero es parte de IP: toda implementación lo trae. Cada mensaje empieza con un <strong>tipo</strong>, un <strong>código</strong> que lo precisa y un checksum.</p>
<div class="table-wrap"><table>
  <thead><tr><th>Tipo</th><th>Mensaje</th><th>Códigos frecuentes</th><th>Quién lo manda y cuándo</th></tr></thead>
  <tbody>
    <tr><td>8 / 0</td><td>Echo / Echo reply</td><td>0</td><td>Lo que usa <code>ping</code>: “¿estás?” y “acá estoy”.</td></tr>
    <tr><td>3</td><td>Destino inalcanzable</td><td>0 red, 1 host, 2 protocolo, 3 puerto, 4 hace falta fragmentar y DF está puesto</td><td>Un router que no tiene ruta (0) o no llega al host (1); el destino que no tiene ese protocolo (2) o nadie escuchando en ese puerto (3).</td></tr>
    <tr><td>11</td><td>Tiempo excedido</td><td>0 TTL vencido en tránsito, 1 tiempo de rearmado vencido</td><td>Un router que bajó el TTL a 0, o un destino que se cansó de esperar fragmentos.</td></tr>
    <tr><td>5</td><td>Redirect</td><td>0 red, 1 host</td><td>Un router que le avisa a un host que, para ese destino, hay un router mejor en la misma red.</td></tr>
    <tr><td>12</td><td>Problema de parámetros</td><td>0</td><td>Algo en la cabecera no se puede procesar.</td></tr>
  </tbody>
</table></div>
<p>Los mensajes de error traen adentro la <strong>cabecera IP del paquete que falló y sus primeros 8 bytes de datos</strong>. Con eso el emisor sabe qué paquete se perdió y, como esos 8 bytes incluyen los puertos de TCP o UDP, a qué aplicación avisarle.</p>
<p>Dos reglas evitan avalanchas: <strong>no se manda un ICMP de error por otro ICMP de error</strong>, y de un datagrama fragmentado solo se avisa por el primer fragmento.</p>
<div class="note"><p>ICMP <strong>no hace confiable a IP</strong>. Un error puede no generarse, perderse o estar filtrado. La ausencia de un aviso no significa que el paquete llegó.</p></div>

<h3>ping</h3>
<p>Manda un <em>echo</em> (tipo 8) con un identificador y un número de secuencia, y espera el <em>echo reply</em> (tipo 0) con los mismos números. Mide el RTT de cada uno y cuenta los perdidos. Que responda prueba que hay ida y vuelta a nivel IP; que no responda no prueba casi nada, porque muchos equipos y firewalls bloquean el echo.</p>

<h3>traceroute</h3>
<p>Aprovecha el TTL. Manda un paquete hacia el destino con TTL 1: el primer router lo baja a 0, lo descarta y devuelve un <strong>tiempo excedido</strong> con <em>su</em> dirección de origen. Después repite con TTL 2, 3… hasta que contesta el destino. Cada salto se prueba tres veces y se anota el RTT de cada una.</p>
<ol class="flow">
  <li>TTL 1 → contesta el router 1</li>
  <li>TTL 2 → contesta el router 2</li>
  <li>…</li>
  <li>Llega al destino: puerto inalcanzable o echo reply</li>
</ol>
<p>En Linux y macOS, <code>traceroute</code> manda UDP a puertos altos poco probables; el destino lo delata con un <em>puerto inalcanzable</em> (tipo 3, código 3). En Windows, <code>tracert</code> manda echo y el destino contesta con un echo reply. Un salto con <code>* * *</code> es un router que no manda tiempo excedido (o un firewall que lo filtra), no necesariamente un corte.</p>

<h3>Redirect</h3>
<p>Un host tiene como gateway a R1, pero para cierto destino R2 (en la misma red) es mejor. R1 reenvía el paquete igual y además le manda un <strong>redirect</strong> al host, que agrega la ruta.</p>

<h3>Path MTU discovery</h3>
<p>El emisor no sabe el MTU de cada enlace del camino, solo el del suyo. RFC 9293 (§3.7.2) recuerda las dos salidas fáciles y por qué no alcanzan: suponer el mínimo (576 bytes en IPv4, 1280 en IPv6) desperdicia capacidad; mandar 1500 y que los routers fragmenten tiene todos los problemas de la lección anterior. La salida es <strong>descubrir</strong> el MTU del camino:</p>
<ol>
  <li>El emisor manda sus paquetes con <strong>DF</strong> puesto, del tamaño de su enlace.</li>
  <li>Un router que no puede pasar uno sin fragmentarlo lo descarta y devuelve un <strong>tipo 3, código 4</strong> (“hace falta fragmentar y DF está puesto”). En IPv6 es el <em>Packet Too Big</em>, que trae el MTU del siguiente salto (RFC 4443 §3.2), porque ahí los routers nunca fragmentan.</li>
  <li>El emisor achica y reintenta. TCP lo hace solo: arma segmentos más chicos para esa conexión.</li>
</ol>
<p>Todo depende de que el aviso llegue. Si un firewall del camino tira ese ICMP, el emisor nunca se entera: el saludo de TCP (paquetes chicos) anda, y la conexión se cuelga cuando empiezan los paquetes grandes. Para no depender de ICMP, RFC 9293 recomienda también <strong>PLPMTUD</strong>: que la propia capa de transporte pruebe tamaños y vea cuáles llegan.</p>
<p>El otro arreglo vive en el router. En el <strong>MSS</strong> del SYN cada punta de TCP dice el segmento más grande que acepta (unidad 7). Un router en la entrada de un túnel puede <strong>reescribir el MSS</strong> de los SYN que pasan para que los segmentos entren en el túnel, aunque las puntas no sepan que existe. Es lo que hace el ejemplo de DMVPN de la unidad 11: <code>ip mtu 1400</code> e <code>ip tcp adjust-mss 1360</code> (1400 − 20 de IP − 20 de TCP). RFC 9293 avisa del error contrario: un MSS demasiado chico le pone un techo a la conexión aunque el camino aguante más.</p>
<div class="note verificar sin-fuente"><p>Que los routers IPv4 actuales también pongan el MTU del siguiente salto en el código 4 viene de la RFC 1191, que no está en la carpeta (RFC 792 original no tiene ese campo). En el lab de la lección de ICMPv6 y NDP vas a ver un Packet Too Big real con <code>mtu 1280</code>.</p></div>

<h2>La captura</h2>
<h3>Un echo, en bytes</h3>
<p>En <code>ipv4frags.pcap</code> (la de la lección anterior), los datos del primer fragmento empiezan con la cabecera ICMP:</p>
<pre><b>08</b> <b>00</b> 4d 71 <b>13 c2</b> <b>00 01</b> …   <span class="c">tipo 8 (echo), código 0, checksum, identificador 0x13c2, secuencia 1</span></pre>
<p>La respuesta (paquete 3) es tipo 0 con el mismo identificador 0x13c2 y la misma secuencia: así <code>ping</code> empareja cada respuesta con su pedido.</p>
<h3>Un traceroute real</h3>
<p>El lab de IP de Kurose y Ross trae la traza <code>ip-wireshark-trace1-1</code>: un traceroute desde una PC de una casa (192.168.86.61) hacia gaia.cs.umass.edu. Filtrando los tiempos excedidos:</p>
<pre><span class="c">$ tshark -r ip-wireshark-trace1-1.pcapng -Y "icmp.type==11" -T fields -e ip.src -e icmp.code</span>
192.168.86.1    0    <span class="c">salto 1, tres veces: el router de la casa</span>
10.0.0.1        0    <span class="c">salto 2: ¡privada! hay otro equipo con NAT antes del proveedor</span>
96.120.66.9     0    <span class="c">salto 3: ya en el proveedor</span>
68.87.181.105   0    <span class="c">salto 4</span>
…</pre>
<p>Y la sonda que provoca el primero:</p>
<pre>44  192.168.86.61 → 128.119.245.12  UDP  64928 → <b>33435</b>      <span class="c">TTL 1</span>
45  192.168.86.1  → 192.168.86.61   ICMP Time-to-live exceeded
48  192.168.86.61 → 128.119.245.12  UDP  64928 → <b>33436</b>      <span class="c">otra sonda, otro puerto</span></pre>
<p>Cada sonda va a un puerto distinto, y como el ICMP de respuesta trae adentro la cabecera UDP original, traceroute sabe a cuál responde cada aviso. Entre sonda y sonda, la traza muestra consultas DNS al revés (PTR): traceroute intentando ponerle nombre a cada router.</p>
<div class="note tip"><p>Para leer un traceroute como analista: las direcciones privadas en los primeros saltos son tu red (y la del proveedor, si usa NAT); el salto donde aparece la primera pública es tu salida a Internet. Si el RTT pega un salto grande entre dos routers y se mantiene, ahí hay distancia (o una cola).</p></div>

<h2>Comandos</h2>
<div class="note verificar sin-fuente"><p>Las opciones de <code>ping</code> y <code>traceroute</code> de Linux y Windows no tienen fuente en la carpeta: comprobalas con <code>man</code> y la ayuda de Windows.</p></div>
<pre>$ <b>ping -c 4 192.168.1.1</b>         <span class="c">Linux: 4 echos (sin -c sigue hasta Ctrl+C)</span>
&gt; ping 192.168.1.1                 <span class="c">Windows: 4 echos por defecto</span>
$ <b>traceroute -n 8.8.8.8</b>         <span class="c">-n: sin resolver nombres (más rápido)</span>
$ traceroute -I 8.8.8.8          <span class="c">con echo en vez de UDP</span>
&gt; tracert -d 8.8.8.8               <span class="c">Windows, sin nombres</span></pre>
<div class="note verificar"><p>Los comandos de IOS no tienen fuente en la carpeta: probalos en Packet Tracer.</p></div>
<pre>R1# ping 10.0.0.2                 <span class="c">IOS: "!" es respuesta, "." es tiempo agotado, "U" es inalcanzable</span>
R1# traceroute 10.0.0.2</pre>
<p>Filtros de Wireshark: <code>icmp</code>, <code>icmp.type == 11</code>, <code>icmp.type == 3 &amp;&amp; icmp.code == 4</code> (avisos de MTU).</p>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Barridos.</strong> Muchos echo desde un mismo origen a direcciones consecutivas es un escaneo de descubrimiento (“¿quién está vivo?”). Muchos <em>puerto inalcanzable</em> saliendo de un servidor hacia un mismo origen suelen ser un escaneo UDP que va golpeando puertos cerrados.</li>
  <li><strong>Túneles.</strong> Los echo pueden llevar datos arbitrarios. Echos con cargas grandes, que cambian en cada paquete, o a un ritmo constante hacia un mismo destino de Internet pueden ser un canal encubierto.</li>
  <li><strong>Redirects falsos.</strong> Un redirect cambia la tabla de un host sin verificación, como el ARP. Un atacante en la misma red puede usarlo para ponerse en el medio; por eso suelen ignorarse en equipos de usuarios.</li>
  <li><strong>No bloquees todo ICMP.</strong> Filtrar el tipo 3 código 4 rompe path MTU discovery: las conexiones arrancan bien y se cuelgan al mandar paquetes grandes. Es un clásico de “la VPN se conecta pero no anda”. Cuando se diagnostica, un <code>ping -M do -s 1472</code> (lección anterior) que falla mientras uno chico anda señala justo esto.</li>
</ul>
<div class="note verificar sin-fuente"><p>Los patrones de escaneo, túneles ICMP y el consejo sobre redirects no tienen fuente en la carpeta; las bases (qué hace cada mensaje) sí, en la RFC 792 y Systems Approach.</p></div>

<h2>La RFC</h2>
<p><strong>RFC 792</strong> (1981), <em>Internet Control Message Protocol</em>. Lo esencial, con palabras propias:</p>
<ul>
  <li><strong>El propósito</strong> (introducción): dar información sobre problemas en el entorno de comunicación, no hacer confiable a IP. Puede no llegar ningún aviso.</li>
  <li><strong>Las reglas</strong>: nunca un ICMP por otro ICMP de error; solo se avisa por el fragmento 0 de un datagrama fragmentado.</li>
  <li><strong>El formato común</strong>: tipo, código y checksum; los errores llevan la cabecera IP original y los primeros 64 bits de sus datos.</li>
  <li><strong>Los mensajes</strong>: destino inalcanzable (3, códigos 0 a 5), tiempo excedido (11), problema de parámetros (12), <em>source quench</em> (4), redirect (5, códigos 0 a 3), echo (8 y 0), timestamp (13 y 14) e information (15 y 16).</li>
</ul>
`,
  quiz: [
    { q: '¿Qué tipos ICMP usa ping?', o: ['3 y 11', '8 (echo) y 0 (echo reply)', '5 y 12', '13 y 14'], a: 1,
      e: 'El pedido es tipo 8 y la respuesta tipo 0, con el mismo identificador y secuencia.' },
    { q: '¿Cómo descubre traceroute la dirección de cada router del camino?', o: ['Le pregunta al DNS', 'Manda paquetes con TTL 1, 2, 3…; cada router que lo baja a 0 devuelve un tiempo excedido con su dirección de origen', 'Lee la tabla de ruteo del gateway', 'Usa ARP'], a: 1,
      e: 'El origen del ICMP tipo 11 es el router que descartó la sonda. Subiendo el TTL de a uno, aparece salto por salto.' },
    { q: 'En Linux, ¿cómo sabe traceroute que llegó al destino?', o: ['Porque recibe un tiempo excedido', 'Porque el destino contesta puerto inalcanzable (tipo 3, código 3) a la sonda UDP', 'Porque el TTL llega a 64', 'Porque recibe un redirect'], a: 1,
      e: 'Las sondas van a puertos UDP altos donde nadie escucha; el destino avisa que el puerto no existe.' },
    { q: 'Un router recibe un paquete con DF puesto que no entra en el MTU de la salida. ¿Qué devuelve?', o: ['Tiempo excedido', 'Destino inalcanzable, código 4: hace falta fragmentar y DF está puesto', 'Redirect', 'Nada'], a: 1,
      e: 'Es la pieza que usa path MTU discovery para que el emisor achique sus paquetes.' },
    { q: '¿Qué trae adentro un mensaje ICMP de error, y para qué?', o: ['Nada más que el tipo y el código', 'La cabecera IP del paquete que falló y sus primeros 8 bytes de datos, para identificar el paquete y la aplicación', 'La tabla de ruteo del router', 'La MAC del emisor'], a: 1,
      e: 'Esos 8 bytes incluyen los puertos de TCP o UDP: así se sabe a quién avisarle.' },
    { q: 'En el traceroute de la traza de Kurose, el segundo salto es 10.0.0.1. ¿Qué indica?', o: ['Que el destino es privado', 'Que entre el router de la casa y el proveedor hay otro equipo con direcciones privadas, probablemente otro NAT', 'Que traceroute falló', 'Que es un redirect'], a: 1,
      e: '10.0.0.1 es RFC 1918: no está en Internet. La primera dirección pública aparece en el tercer salto.' },
    { q: 'Un traceroute muestra <code>* * *</code> en el salto 5 y después sigue normal hasta el destino. ¿Qué pasa en el salto 5?', o: ['El enlace está cortado', 'Ese router no manda tiempo excedido o alguien lo filtra; el tráfico pasa igual', 'El TTL era muy alto', 'El destino no existe'], a: 1,
      e: 'Si los saltos siguientes contestan, los paquetes pasan por el 5. Solo que ese router no avisa.' },
    { q: 'Para “asegurar” la red, alguien bloquea todo ICMP en el firewall. ¿Qué puede romperse?', o: ['Nada', 'Path MTU discovery: sin el aviso de “hace falta fragmentar”, las conexiones con paquetes grandes se cuelgan', 'El DNS', 'ARP'], a: 1,
      e: 'El tipo 3 código 4 es necesario. Conviene filtrar ICMP con criterio, no entero.' },
  ],
  sources: [
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/internetworking_basic-ip.md',
      url: 'https://book.systemsapproach.org/internetworking/basic-ip.html',
      points: ['§3.3.8 Error Reporting (ICMP): mensajes de error, el redirect con R1 y R2, ping y traceroute.', 'Licencia CC BY 4.0.'] },
    { title: 'RFC 9293, Transmission Control Protocol', ref: '30-rfc/rfc9293.txt', url: 'https://www.rfc-editor.org/rfc/rfc9293',
      points: ['§3.7.1 MSS y §3.7.2 Path MTU Discovery: 576 y 1280 por defecto, PMTUD con DF e ICMP, PLPMTUD sin depender de ICMP, el riesgo de un MSS demasiado chico.'] },
    { title: 'RFC 4443, ICMPv6', ref: '30-rfc/rfc4443.txt', url: 'https://www.rfc-editor.org/rfc/rfc4443',
      points: ['§3.2 Packet Too Big: lo manda un router que no puede reenviar por el MTU de salida, con el MTU del siguiente salto.'] },
    { title: 'ipSpace, netlab-examples: DMVPN', ref: '70-labs/netlab-examples/DMVPN/hub.j2', url: 'https://github.com/ipspace/netlab-examples',
      points: ['ip mtu 1400 e ip tcp adjust-mss 1360 en el túnel. Licencia MIT.'] },
    { title: 'RFC 792, Internet Control Message Protocol', ref: '30-rfc/rfc792.txt', url: 'https://www.rfc-editor.org/rfc/rfc792',
      points: ['Introduction: propósito y las reglas de no responder a ICMP ni a fragmentos que no sean el 0.', 'Formato y códigos de Destination Unreachable, Time Exceeded, Parameter Problem, Redirect y Echo.', 'Resumido con palabras propias.'] },
    { title: 'J. Kurose y K. Ross, Wireshark Lab: IP v9', ref: '40-trafico/kurose-labs/Wireshark_IP_v9.md', url: 'https://gaia.cs.umass.edu/kurose_ross/wireshark.php',
      points: ['Part 1: cómo funciona traceroute (UDP en Linux y macOS, echo en Windows) y el tiempo excedido tipo 11.', 'Campos propios con tshark sobre ip-wireshark-trace1-1: orígenes de los tipo 11 y puertos de las sondas.', 'La traza no se redistribuye: se descarga del sitio de los autores.'] },
    { title: 'Captura ipv4frags.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/ipv4frags.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Cabecera ICMP del echo y su respuesta (identificador 0x13c2, secuencia 1).'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md', points: ['1.6: alcanzabilidad de la red en clientes. Solo nombra el tema.'] },
  ],
};
