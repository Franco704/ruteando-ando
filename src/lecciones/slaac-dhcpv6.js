// Unidad 4, lección 5. Texto propio. RFC 4862 y 8415 resumidas; RFC 4861 (banderas M y O); CNP3 adaptado
// (CC BY-SA 3.0); el RA de v6.pcap decodificado con tshark. Lab en Packet Tracer, comandos IOS a verificar.
export const slaacDhcpv6 = {
  id: 'slaac-dhcpv6',
  unidad: 4,
  title: 'SLAAC y DHCPv6',
  keywords: 'slaac stateless address autoconfiguration autoconfiguracion router advertisement prefijo bandera a l m o managed other dhcpv6 stateful stateless solicit advertise request reply information-request 546 547 ff02::1:2 duid delegacion de prefijos ia_pd lifetime valid preferred ipv6 address autoconfig',
  tldr: 'Con SLAAC, el router anuncia el prefijo de la LAN y cada equipo arma su dirección solo, sin que nadie lleve la cuenta. DHCPv6 puede sumar datos (DNS) o asignar las direcciones él. Qué hace cada equipo lo deciden las banderas del Router Advertisement.',
  goals: [
    'Seguir los pasos de SLAAC, desde la link-local hasta la dirección global.',
    'Leer un Router Advertisement: prefijo, banderas A, L, M y O, vidas útiles y MTU.',
    'Distinguir SLAAC solo, SLAAC con DHCPv6 sin estado, y DHCPv6 con estado.',
    'Configurar una LAN dual stack con SLAAC y rutas estáticas IPv6 en Packet Tracer.',
  ],
  body: `
<h2>El problema</h2>
<p>En IPv4 una PC sin DHCP no tiene dirección (o tiene una 169.254, que no sirve para salir). En IPv6 se pensó desde el principio que un equipo se pudiera configurar solo: el identificador de interfaz ya lo tiene (EUI-64 o al azar), solo le falta saber el prefijo de la LAN y quién es el router. Eso se lo dice el Router Advertisement.</p>

<h2>Cómo funciona</h2>
<h3>SLAAC paso a paso</h3>
<ol>
  <li><strong>Link-local.</strong> Arma <code>fe80::</code> + su identificador y hace DAD (un NS preguntando por ella misma). Si nadie responde, la usa.</li>
  <li><strong>Router Solicitation.</strong> Para no esperar el próximo RA periódico, manda un RS a <code>ff02::2</code>.</li>
  <li><strong>Router Advertisement.</strong> El router responde a <code>ff02::1</code> con el prefijo y las banderas.</li>
  <li><strong>Dirección global.</strong> Por cada prefijo con la bandera <strong>A</strong> (autónomo), pega su identificador al prefijo, hace DAD otra vez y la usa.</li>
  <li><strong>Router por defecto.</strong> Si el RA trae una vida útil de router mayor que cero, lo anota como default, por su link-local.</li>
</ol>
<p>Nadie lleva la cuenta de qué dirección tiene cada equipo: por eso es “sin estado”.</p>

<h3>Lo que trae un RA</h3>
<ul>
  <li><strong>Cur Hop Limit</strong>: el hop limit que deberían usar los hosts (64 es habitual).</li>
  <li><strong>Banderas M y O</strong>: <strong>M</strong> (managed) dice “las direcciones se piden por DHCPv6”; <strong>O</strong> (other) dice “otros datos, como el DNS, por DHCPv6”.</li>
  <li><strong>Router Lifetime</strong>: cuántos segundos vale este router como default. 0 = “no me uses como default”.</li>
  <li><strong>Opción de prefijo</strong>: el prefijo y su largo, la bandera <strong>L</strong> (este prefijo está en el enlace: hablale directo), la <strong>A</strong> (podés autoconfigurarte con él) y dos vidas útiles: la <strong>preferida</strong> (hasta cuándo usarla para conexiones nuevas) y la <strong>válida</strong> (hasta cuándo sirve).</li>
  <li><strong>Opción MTU</strong> y la MAC del router.</li>
</ul>
<p>Las vidas útiles sirven para cambiar de prefijo sin cortar nada: se anuncia el viejo con vida corta y el nuevo con vida larga, y los equipos migran solos.</p>

<h3>Tres formas de configurar una LAN</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Modo</th><th>Banderas del RA</th><th>Dirección</th><th>DNS</th></tr></thead>
  <tbody>
    <tr><td>Solo SLAAC</td><td>A=1, M=0, O=0</td><td>SLAAC</td><td>En el RA o configurado a mano</td></tr>
    <tr><td>SLAAC + DHCPv6 sin estado</td><td>A=1, M=0, O=1</td><td>SLAAC</td><td>DHCPv6 (Information-request y Reply)</td></tr>
    <tr><td>DHCPv6 con estado</td><td>M=1 (y A=0 si no se quiere SLAAC)</td><td>DHCPv6</td><td>DHCPv6</td></tr>
  </tbody>
</table></div>
<p>En los tres, el <strong>router por defecto</strong> lo da el RA. Sin router que mande RA, una PC con DHCPv6 tiene dirección pero no sabe por dónde salir.</p>
<div class="note verificar sin-fuente"><p>Que DHCPv6 no tenga una opción de router por defecto, y que el DNS pueda venir en el RA (RFC 8106), no está en la carpeta; CNP3 menciona la opción de DNS en el RA por RFC 6106.</p></div>

<h3>DHCPv6</h3>
<p>Los clientes escuchan en UDP <strong>546</strong> y los servidores y relays en <strong>547</strong>. El cliente no sabe quién es el servidor: le escribe a <code>ff02::1:2</code> (todos los servidores y relays DHCP del enlace) desde su link-local. El intercambio con estado tiene cuatro mensajes:</p>
<pre>Cliente → ff02::1:2   SOLICIT       "¿hay servidores?"
Servidor → cliente    ADVERTISE     "yo, y te puedo dar esto"
Cliente → ff02::1:2   REQUEST       "quiero eso"
Servidor → cliente    REPLY         "tomá: dirección, DNS, vidas útiles"</pre>
<p>Cada cliente se identifica con un <strong>DUID</strong>, no con su MAC. Un router de borde también puede pedirle a su proveedor un <strong>prefijo entero</strong> (delegación de prefijos) y repartirlo en sus LAN: así recibe un hogar su /56.</p>
<div class="note verificar"><p>Ojo con CNP3: dice que el servidor DHCPv6 escucha en el puerto 67 (es el de DHCP de IPv4) y que el RS va a <code>FF01::2</code>. RFC 8415 dice 547 y la captura muestra el RS a <code>ff02::2</code>.</p></div>

<h2>La captura: un RA de verdad</h2>
<p>En <code>v6.pcap</code>, la PC manda un RS (paquete 131) y el router responde 0,3 s después con este RA (paquete 132), a <code>ff02::1</code> con hop limit 255:</p>
<pre>Cur hop limit: 64
Flags: M=0, O=0                       <span class="c">nada de DHCPv6: solo SLAAC</span>
Router lifetime: 1800 s               <span class="c">usame de default por 30 minutos</span>
Reachable time: 30000 ms   Retrans timer: 1000 ms
Opción: dirección de enlace 00:60:97:07:69:ea
Opción: MTU 1500
Opción: prefijo 3ffe:507:0:1::/64, banderas L y A
        vida válida 3600000 s, preferida 3600000 s   <span class="c">unos 41 días</span></pre>
<p>Con ese prefijo y su identificador EUI-64, la PC ya tenía <code>3ffe:507:0:1:200:86ff:fe05:80da</code>: el mismo identificador de su link-local.</p>

<h2>Comandos</h2>
<pre><span class="c">IOS: router que anuncia el prefijo (SLAAC)</span>
R1(config)# ipv6 unicast-routing                     <span class="c">sin esto, no manda RA</span>
R1(config)# interface g0/0
R1(config-if)# ipv6 address 2001:db8:acad:10::1/64
<span class="c">Para SLAAC + DHCPv6 sin estado: ipv6 nd other-config-flag</span>
<span class="c">Para DHCPv6 con estado: ipv6 nd managed-config-flag</span>

<span class="c">IOS: el router como cliente</span>
R2(config-if)# ipv6 address autoconfig               <span class="c">SLAAC</span>
R2(config-if)# ipv6 address dhcp                     <span class="c">DHCPv6</span>
R1# show ipv6 interface g0/0                         <span class="c">intervalos de RA y banderas</span></pre>
<div class="note verificar"><p>Comandos de IOS a verificar en Packet Tracer.</p></div>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Sin registro de quién tuvo qué.</strong> Con SLAAC no hay un servidor con la lista de direcciones asignadas, como el de DHCP en IPv4. Para saber qué equipo tuvo una IPv6 a cierta hora, hay que juntar los cachés de vecinos de los routers (IPv6 ↔ MAC) y las tablas MAC de los switches (MAC ↔ puerto).</li>
  <li><strong>Las direcciones temporales cambian.</strong> Un equipo con extensiones de privacidad sale con otra dirección cada tanto: la misma PC aparece como varias IPv6 en los logs del mismo día.</li>
  <li><strong>El RA manda.</strong> Quien puede mandar un RA en la LAN decide el prefijo, el router por defecto y si los equipos van a DHCPv6. Es el ataque de la próxima lección.</li>
</ul>
<div class="note verificar sin-fuente"><p>La práctica de correlacionar cachés de vecinos y tablas MAC no tiene fuente en la carpeta.</p></div>

<h2>La RFC</h2>
<p>RFC 4862 define SLAAC: la link-local (§5.3), DAD (§5.4), la búsqueda de RA (§5.5.1) y el procesamiento del prefijo, que ignora los que no tienen la bandera A o tienen la preferida mayor que la válida (§5.5.3). RFC 4861 §4.2 define las banderas M y O del RA. RFC 8415 define DHCPv6: sin estado (§6.1), delegación de prefijos (§6.3), <code>ff02::1:2</code> (§7.1), los puertos 546 y 547 (§7.2), los mensajes (§7.3) y el DUID (§11).</p>
`,
  lab: {
    titulo: 'Dual stack con SLAAC y rutas estáticas IPv6 en Packet Tracer',
    herramienta: 'Packet Tracer',
    verificar: true,
    enunciado: `<p>Dos routers unidos por un enlace, cada uno con su LAN. Agregás IPv6 a una red que ya anda en IPv4: las PC se configuran solas con SLAAC y los routers se conocen con rutas estáticas IPv6. Al final cambiás una LAN a SLAAC con DHCPv6 sin estado.</p>`,
    topologia: `PC-A
 │  LAN 1: 192.168.1.0/24, 2001:db8:acad:1::/64
G0/0
 R1
G0/1
 │  enlace: 10.0.12.0/30, 2001:db8:acad:ff::/64
G0/1
 R2
G0/0
 │  LAN 2: 192.168.2.0/24, 2001:db8:acad:2::/64
PC-B`,
    pasos: [
      { titulo: 'IPv4 primero', html: `<p>Armá la red solo con IPv4: direcciones en los routers (.1 en cada LAN, .1 y .2 en el enlace), PC con IP fija y gateway, y una estática en cada router hacia la LAN del otro. Comprobá que PC-A le hace ping a PC-B.</p>` },
      { titulo: 'Direcciones IPv6 en los routers', html: `<pre>R1(config)# ipv6 unicast-routing
R1(config)# interface g0/0
R1(config-if)# ipv6 address 2001:db8:acad:1::1/64
R1(config-if)# ipv6 address fe80::1 link-local
R1(config)# interface g0/1
R1(config-if)# ipv6 address 2001:db8:acad:ff::1/64
R1(config-if)# ipv6 address fe80::1 link-local</pre>
<p>En R2, lo mismo con <code>2001:db8:acad:2::1</code>, <code>2001:db8:acad:ff::2</code> y link-local <code>fe80::2</code>. Revisá con <code>show ipv6 interface brief</code>.</p>` },
      { titulo: 'SLAAC en las PC', html: `<p>En cada PC, en la configuración de IPv6, elegí <strong>Automatic</strong> (o corré <code>ipv6config</code> en la consola). Antes de mirar: ¿qué prefijo va a tener PC-A? ¿Y qué gateway? Después compará el identificador de interfaz con la MAC de la PC (<code>ipconfig /all</code>).</p>` },
      { titulo: 'Rutas estáticas IPv6', html: `<pre>R1(config)# ipv6 route 2001:db8:acad:2::/64 g0/1 fe80::2
R2(config)# ipv6 route ::/0 2001:db8:acad:ff::1</pre>
<p>R1 usa una ruta de red con salto link-local (hay que nombrar la interfaz); R2, una default con salto global. Probá <code>ping</code> de PC-A a la IPv6 de PC-B y mirá <code>show ipv6 route static</code>.</p>` },
      { titulo: 'SLAAC con DHCPv6 sin estado', html: `<pre>R2(config)# ipv6 dhcp pool LAN2
R2(config-dhcpv6)# dns-server 2001:db8:acad:2::53
R2(config-dhcpv6)# domain-name ejemplo.lab
R2(config)# interface g0/0
R2(config-if)# ipv6 dhcp server LAN2
R2(config-if)# ipv6 nd other-config-flag</pre>
<p>Volvé a pedir configuración automática en PC-B. ¿Cambió su dirección? ¿Qué dato nuevo tiene?</p>` },
    ],
    verificacion: `<pre>R1# show ipv6 route                <span class="c">C y L para las suyas, S para 2001:db8:acad:2::/64</span>
PC-A> ipconfig                     <span class="c">una link-local fe80:: y una 2001:db8:acad:1:...</span>
PC-A> ping 2001:db8:acad:2::...    <span class="c">responde</span></pre>`,
    solucion: `<p><strong>Paso 3.</strong> PC-A toma el prefijo <code>2001:db8:acad:1::/64</code> del RA de R1 y su identificador sale de la MAC (EUI-64, con <code>ff:fe</code> en el medio y el bit U/L invertido), o es al azar, según cómo lo haga Packet Tracer. El gateway es <code>fe80::1</code>: la link-local de R1, no la global. Por eso conviene fijar link-locals fáciles.</p>
<p><strong>Paso 4.</strong> Sin las estáticas, PC-A llega a R1 pero no a PC-B: R1 no conoce <code>2001:db8:acad:2::/64</code>. La de R1 necesita la interfaz porque <code>fe80::2</code> podría estar en cualquier enlace. La de R2 no: <code>2001:db8:acad:ff::1</code> está en una red conectada y el router sabe por dónde.</p>
<p><strong>Paso 5.</strong> La dirección no cambia (sigue siendo SLAAC, porque el RA mantiene la bandera A y M=0). Lo nuevo es el DNS y el dominio, que vienen por DHCPv6 gracias a la bandera O.</p>`,
    jeremy: [{ curso: 'CCNA', dia: 'Day 31', tema: 'IPv6 parte 1' }, { curso: 'CCNA', dia: 'Day 32', tema: 'IPv6 parte 2' }, { curso: 'CCNA', dia: 'Day 33', tema: 'IPv6 parte 3' }],
  },
  quiz: [
    { q: 'En SLAAC, ¿de dónde saca la PC el prefijo de la LAN?', o: ['De un servidor DHCPv6', 'Del Router Advertisement', 'De su MAC', 'Del DNS'], a: 1,
      e: 'El RA trae la opción de prefijo con la bandera A.' },
    { q: 'Un RA llega con M=0 y O=1. ¿Qué hace la PC?', o: ['Pide la dirección por DHCPv6', 'Arma la dirección con SLAAC y pide el DNS por DHCPv6', 'No se configura', 'Usa solo la link-local'], a: 1,
      e: 'Es SLAAC + DHCPv6 sin estado.' },
    { q: '¿A qué dirección le escribe un cliente DHCPv6 para encontrar servidores?', o: ['255.255.255.255', 'ff02::1', 'ff02::1:2', 'ff02::2'], a: 2,
      e: 'All_DHCP_Relay_Agents_and_Servers, por UDP 547.' },
    { q: 'Una PC tiene dirección por DHCPv6 con estado pero no puede salir de la LAN. El router no manda RA. ¿Qué le falta?', o: ['El DNS', 'El router por defecto: lo da el RA, no DHCPv6', 'La link-local', 'El DUID'], a: 1,
      e: 'Sin RA no hay default router.' },
    { q: 'El RA de v6.pcap tiene Router Lifetime 1800. ¿Qué significa?', o: ['El prefijo vale 1800 s', 'La PC puede usar a ese router como default durante 1800 s, si no se renueva', 'El router se reinicia en 30 minutos', 'El hop limit es 1800'], a: 1,
      e: 'Con 0, el router diría “no me uses como default”.' },
    { q: 'Querés cambiar el prefijo de una LAN sin cortar conexiones. ¿Qué hacés con los RA?', o: ['Apagás el viejo de golpe', 'Anunciás el viejo con vida preferida corta y el nuevo con vida larga, por un tiempo', 'Usás DHCPv4', 'Cambiás las MAC'], a: 1,
      e: 'Las conexiones nuevas usan el prefijo nuevo y las viejas terminan solas.' },
    { q: 'En el lab, ¿por qué la ruta <code>ipv6 route 2001:db8:acad:2::/64 g0/1 fe80::2</code> lleva la interfaz <code>g0/1</code>?', o: ['No hace falta, es decorativa', 'Porque fe80::2 es link-local: sin la interfaz sería ambigua', 'Porque es un /64', 'Porque fe80::2 es multicast'], a: 1,
      e: 'Una link-local solo tiene sentido junto con su enlace.' },
  ],
  sources: [
    { title: 'RFC 4862, IPv6 Stateless Address Autoconfiguration', ref: '30-rfc/rfc4862.txt', url: 'https://www.rfc-editor.org/rfc/rfc4862',
      points: ['§5.3: link-local; §5.4: DAD; §5.5.1: Router Solicitation.', '§5.5.3: procesamiento de la opción de prefijo (bandera A, vidas útiles preferida y válida).'] },
    { title: 'RFC 4861, Neighbor Discovery for IPv6', ref: '30-rfc/rfc4861.txt', url: 'https://www.rfc-editor.org/rfc/rfc4861',
      points: ['§4.2: formato del RA, banderas M y O, Router Lifetime, Reachable Time y Retrans Timer.'] },
    { title: 'RFC 8415, Dynamic Host Configuration Protocol for IPv6', ref: '30-rfc/rfc8415.txt', url: 'https://www.rfc-editor.org/rfc/rfc8415',
      points: ['§6.1: DHCP sin estado (Information-request y Reply); §6.3: delegación de prefijos.', '§7.1: ff02::1:2; §7.2: UDP 546 y 547; §7.3: Solicit, Advertise, Request, Reply.', '§11: DUID.'] },
    { title: 'O. Bonaventure, CNP3, Interactions between IPv6 and the datalink layer', ref: '10-libros/cnp3-bonaventure/protocols_ipv6.md', url: 'https://www.computer-networking.info/',
      points: ['SLAAC paso a paso, campos del RA, renumeración con vidas útiles y la opción de DNS en el RA.', 'Dos datos del texto no coinciden con las RFC (puerto 67 de DHCPv6, RS a FF01::2): se usaron las RFC.', 'Licencia CC BY-SA 3.0.'] },
    { title: 'Captura v6.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/v6.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Decodificación propia con tshark -V del RS (paquete 131) y el RA (paquete 132).'] },
  ],
};
