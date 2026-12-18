// Unidad 4, lección 4. Texto propio. RFC 4443 y 4861 resumidas; CNP3 protocols_ipv6 adaptado (CC BY-SA 3.0);
// NDP y traceroute6 de v6.pcap decodificados con tshark.
export const icmpv6Ndp = {
  id: 'icmpv6-ndp',
  unidad: 4,
  title: 'ICMPv6 y Neighbor Discovery: el ARP de IPv6',
  keywords: 'icmpv6 next header 58 destination unreachable packet too big time exceeded parameter problem echo request reply ndp neighbor discovery neighbor solicitation advertisement ns na router solicitation advertisement rs ra redirect 133 134 135 136 137 hop limit 255 solicited-node cache de vecinos reachable stale probe nud dad traceroute6',
  tldr: 'ICMPv6 hace lo que hacía ICMP en IPv4 y además reemplaza a ARP: con Neighbor Solicitation y Neighbor Advertisement un equipo averigua la MAC de un vecino, y con Router Solicitation y Router Advertisement encuentra los routers. Todo va con hop limit 255, para que un mensaje de afuera del enlace se note.',
  goals: [
    'Nombrar los mensajes de error e informativos de ICMPv6 y qué los dispara.',
    'Seguir en una captura una resolución de dirección con NS a la solicited-node y NA.',
    'Explicar los cinco mensajes de NDP, los estados del caché de vecinos y la detección de duplicados.',
    'Explicar por qué NDP usa hop limit 255 y por qué no se puede filtrar ICMPv6 entero.',
  ],
  body: `
<h2>El problema</h2>
<p>En IPv4 hay dos protocolos distintos alrededor de IP: ICMP para errores y ping, y ARP para encontrar la MAC de un vecino (unidad 2). ARP ni siquiera es IP: va directo sobre Ethernet, por broadcast. IPv6 juntó las dos cosas en <strong>ICMPv6</strong> (Next Header 58), que viaja dentro de IPv6, y cambió el broadcast por multicast.</p>

<h2>Cómo funciona</h2>
<h3>Mensajes de ICMPv6</h3>
<p>Cada mensaje tiene un tipo de 8 bits, un código y un checksum. Los tipos 0 a 127 son <strong>errores</strong> y llevan adentro todo lo que entre del paquete que lo causó; del 128 en adelante, <strong>informativos</strong>.</p>
<div class="table-wrap"><table>
  <thead><tr><th>Tipo</th><th>Mensaje</th><th>Cuándo</th></tr></thead>
  <tbody>
    <tr><td>1</td><td>Destination Unreachable</td><td>Código 0 sin ruta, 1 prohibido por un filtro, 3 dirección inalcanzable, 4 puerto inalcanzable.</td></tr>
    <tr><td>2</td><td>Packet Too Big</td><td>El paquete no entra en el MTU de salida; lleva el MTU (lección anterior).</td></tr>
    <tr><td>3</td><td>Time Exceeded</td><td>Código 0: el hop limit llegó a 0. Código 1: no se pudo reensamblar.</td></tr>
    <tr><td>4</td><td>Parameter Problem</td><td>Un campo o una extensión que no se entiende.</td></tr>
    <tr><td>128 y 129</td><td>Echo Request y Reply</td><td>El ping.</td></tr>
  </tbody>
</table></div>

<h3>Neighbor Discovery (NDP)</h3>
<p>NDP son cinco mensajes ICMPv6. Todos viajan con <strong>hop limit 255</strong> y quien los recibe descarta los que llegan con otro valor: un mensaje que cruzó un router ya vale 254 o menos, así que nadie de afuera del enlace puede inyectar uno.</p>
<div class="table-wrap"><table>
  <thead><tr><th>Tipo</th><th>Mensaje</th><th>Para qué</th></tr></thead>
  <tbody>
    <tr><td>133</td><td>Router Solicitation (RS)</td><td>Un host pide que los routers se anuncien ya, a <code>ff02::2</code>.</td></tr>
    <tr><td>134</td><td>Router Advertisement (RA)</td><td>Un router anuncia que existe, su prefijo, el MTU y cómo configurarse, a <code>ff02::1</code> (lección siguiente).</td></tr>
    <tr><td>135</td><td>Neighbor Solicitation (NS)</td><td>“¿Cuál es la MAC de esta IPv6?”, o “¿seguís ahí?”.</td></tr>
    <tr><td>136</td><td>Neighbor Advertisement (NA)</td><td>“Esta IPv6 es mía y mi MAC es esta.”</td></tr>
    <tr><td>137</td><td>Redirect</td><td>Un router le dice a un host que para cierto destino hay un mejor siguiente salto en el mismo enlace.</td></tr>
  </tbody>
</table></div>

<h3>Resolver una dirección</h3>
<ol>
  <li>A quiere mandarle a B y no tiene su MAC. Manda un NS a la <strong>solicited-node</strong> de B (<code>ff02::1:ff</code> + los últimos 24 bits de la IPv6 de B), con la MAC de A en una opción. A diferencia del broadcast de ARP, solo lo procesan los equipos que tienen esos 24 bits.</li>
  <li>B responde con un NA <strong>unicast</strong> con su MAC. El NA trae tres banderas: <strong>R</strong> (soy router), <strong>S</strong> (es respuesta a una pregunta) y <strong>O</strong> (pisá lo que tengas guardado).</li>
  <li>A guarda la pareja en su <strong>caché de vecinos</strong>.</li>
</ol>

<h3>¿Seguís ahí? (NUD)</h3>
<p>El caché de vecinos tiene estados: <strong>INCOMPLETE</strong> (preguntando), <strong>REACHABLE</strong> (confirmado hace poco), <strong>STALE</strong> (pasó el tiempo, se sigue usando), <strong>DELAY</strong> y <strong>PROBE</strong> (verificando). Para verificar, el equipo manda un NS <strong>unicast</strong> directo a la MAC que ya conoce. Si nadie contesta, borra la entrada. Es la detección de vecino inalcanzable (NUD).</p>

<h3>¿Alguien más usa mi dirección? (DAD)</h3>
<p>Antes de usar una dirección nueva, un equipo manda un NS preguntando por ella misma, con origen <code>::</code> (todavía no tiene dirección). Si alguien responde, la dirección está ocupada y no la usa. Se hace con la link-local y con cada global.</p>

<h2>La captura: NDP y traceroute6 en v6.pcap</h2>
<p>La PC (<code>…:200:86ff:fe05:80da</code>) y su router (<code>…:260:97ff:fe07:69ea</code>) en 65 segundos:</p>
<div class="table-wrap"><table>
  <thead><tr><th>Paquetes</th><th>Qué pasa</th></tr></thead>
  <tbody>
    <tr><td>3 y 4</td><td>La PC le pregunta al router por su link-local con un NS <strong>unicast</strong> (a la MAC que ya conoce): es NUD. El router responde con NA con las banderas R y S.</td></tr>
    <tr><td>86 a 113</td><td>Un <strong>traceroute6</strong> a <code>3ffe:501:410:0:2c0:dfff:fe47:33e</code>: tres sondas UDP por salto, a puertos 33436 en adelante, con hop limit 1, 2, 3 y 4. Responden con Time Exceeded el router de la LAN, <code>3ffe:501:0:1802:260:97ff:feb6:7ff0</code> y <code>3ffe:501:1800:2345::2</code>; en el salto 4, el destino responde Destination Unreachable, código 4 (puerto inalcanzable).</td></tr>
    <tr><td>131 y 132</td><td>La PC manda un RS a <code>ff02::2</code> y el router responde un RA a <code>ff02::1</code> 0,3 s después (lección siguiente).</td></tr>
    <tr><td>138 y 139</td><td>La PC necesita la MAC de la dirección <strong>global</strong> del router: NS a <code>ff02::1:ff07:69ea</code> (MAC destino <code>33:33:ff:07:69:ea</code>). El router responde con NA con R, S y O.</td></tr>
    <tr><td>140 a 157</td><td>Cinco pings a esa dirección, con hop limit 64 de ida y de vuelta: están en el mismo enlace.</td></tr>
  </tbody>
</table></div>
<p>Todos los mensajes NDP de la captura tienen hop limit 255; los pings y el resto, 64. Y el traceroute muestra cómo baja: la respuesta del destino llega con 61 (64 menos tres routers).</p>

<h2>Comandos</h2>
<pre><span class="c">Linux</span>
ip -6 neigh show                       <span class="c">caché de vecinos: REACHABLE, STALE, router</span>
ping -6 ff02::1%eth0                   <span class="c">todos los nodos del enlace responden</span>
traceroute -6 2001:db8::1
<span class="c">Windows</span>
netsh interface ipv6 show neighbors
<span class="c">IOS</span>
R1# show ipv6 neighbors
R1# debug ipv6 nd</pre>
<div class="note verificar"><p>Comandos de IOS a verificar en Packet Tracer.</p></div>
<div class="note verificar sin-fuente"><p>Comandos de Linux y Windows sin fuente en la carpeta.</p></div>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>El mismo ataque que ARP.</strong> NDP no tiene autenticación: cualquiera en el enlace puede mandar un NA con la bandera O diciendo “la IPv6 del router es mía”. Es el envenenamiento de ARP de la unidad 2, con otro nombre. El hop limit 255 solo frena a los de afuera del enlace.</li>
  <li><strong>Negar todas las direcciones.</strong> Un equipo que responde a cada DAD “esa dirección es mía” impide que cualquier otro se configure.</li>
  <li><strong>No filtrar ICMPv6 entero.</strong> Sin NDP no hay IPv6 en el enlace, y sin Packet Too Big se rompe el descubrimiento del MTU. En el borde se filtra con criterio (Echo desde afuera, sí o no), pero NDP y Packet Too Big tienen que pasar.</li>
  <li><strong>ping a ff02::1.</strong> Desde adentro de una LAN, un ping a todos los nodos devuelve la lista de equipos con IPv6 en segundos: el reconocimiento que en un /64 sería imposible por barrido.</li>
</ul>
<div class="note verificar sin-fuente"><p>Los ataques a NDP (NA falso, negación de DAD) y la recomendación de filtrado (RFC 4890) no están en la carpeta. CNP3 menciona SEND (RFC 3971) como la versión segura de NDP.</p></div>

<h2>La RFC</h2>
<p>RFC 4443 define ICMPv6: el formato general (§2.1), los errores Destination Unreachable (§3.1), Packet Too Big (§3.2), Time Exceeded (§3.3) y Parameter Problem (§3.4), y el Echo (§4). RFC 4861 define Neighbor Discovery: los cinco mensajes con hop limit 255 (§4), la validación que descarta los que llegan con otro valor (§6.1 y §7.1), la resolución de direcciones (§7.2), los estados del caché y NUD (§7.3) y el Redirect (§8).</p>
`,
  lab: {
    titulo: 'NDP, DAD y Packet Too Big entre tres namespaces',
    herramienta: 'Linux (namespaces, tcpdump)',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Armás un host, un router y otro host con IPv6, y mirás en vivo lo de esta lección: la resolución de una dirección con Neighbor Solicitation y Advertisement, un Packet Too Big cuando un paquete no entra en un enlace de 1280 bytes, y una detección de dirección duplicada que falla. Necesitás <code>iproute2</code>, <code>ping</code> y <code>tcpdump</code>.</p>`,
    topologia: `[ a ] 2001:db8:1::a ── 2001:db8:1::1 [ r ] 2001:db8:2::1 ── 2001:db8:2::b [ b ]
                     MTU 1500                          MTU 1280`,
    pasos: [
      { titulo: 'La red', html: `<pre>for n in a r b; do sudo ip netns add $n; done
sudo ip link add ar type veth peer name ra
sudo ip link add rb type veth peer name vb
sudo ip link set ar netns a; sudo ip link set ra netns r
sudo ip link set rb netns r; sudo ip link set vb netns b
sudo ip netns exec r sysctl -qw net.ipv6.conf.all.forwarding=1
sudo ip -n a -6 addr add 2001:db8:1::a/64 dev ar; sudo ip -n r -6 addr add 2001:db8:1::1/64 dev ra
sudo ip -n r -6 addr add 2001:db8:2::1/64 dev rb; sudo ip -n b -6 addr add 2001:db8:2::b/64 dev vb
for d in "a ar" "r ra" "r rb" "b vb"; do set -- $d; sudo ip -n $1 link set $2 up; done
sudo ip -n r link set rb mtu 1280; sudo ip -n b link set vb mtu 1280
sudo ip -n a -6 route add default via 2001:db8:1::1
sudo ip -n b -6 route add default via 2001:db8:2::1</pre>` },
      { titulo: 'Resolver al vecino', html: `<pre><span class="c"># terminal 1</span>
sudo ip netns exec a tcpdump -n -i ar icmp6
<span class="c"># terminal 2</span>
sudo ip netns exec a ping -c 1 2001:db8:1::1
sudo ip netns exec a ip -6 neigh show</pre>
<p>Antes de mirar: ¿a qué dirección va el primer Neighbor Solicitation? Calculá la multicast solicited-node de 2001:db8:1::1.</p>` },
      { titulo: 'Un paquete que no entra', html: `<pre>sudo ip netns exec a ping -c 2 -s 1400 2001:db8:2::b
sudo ip netns exec a ip -6 route get 2001:db8:2::b</pre>
<p>Con la terminal 1 abierta: ¿qué le contesta r al primer ping? ¿Qué cambia en el segundo? ¿Qué agregó el kernel a la ruta?</p>` },
      { titulo: 'Una dirección duplicada', html: `<pre>sudo ip -n b -6 addr add 2001:db8:2::1/64 dev vb      <span class="c">la misma que tiene r</span>
sleep 3
sudo ip -n b -6 addr show dev vb</pre>
<p>¿Qué estado tiene la dirección nueva? Al terminar: <code>for n in a r b; do sudo ip netns del $n; done</code>.</p>` },
    ],
    verificacion: `<pre><span class="c">paso 2: neighbor solicitation a ff02::1:ff00:1, neighbor advertisement de vuelta; en neigh, el router como REACHABLE</span>
<span class="c">paso 3: packet too big, mtu 1280 de 2001:db8:1::1; el segundo ping sale en dos fragmentos y vuelve; la ruta dice mtu 1280</span>
<span class="c">paso 4: dadfailed tentative</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> La solicited-node se arma con <code>ff02::1:ff</code> y los últimos 24 bits de la dirección: para 2001:db8:1::1 es <code>ff02::1:ff00:1</code>. A esa multicast va el Neighbor Solicitation (“who has 2001:db8:1::1”); r contesta con un Neighbor Advertisement unicast y recién ahí sale el echo. <code>ip -6 neigh</code> muestra la MAC de r, la marca <code>router</code> y el estado <code>REACHABLE</code>. Puede aparecer además un Router Solicitation a <code>ff02::2</code>: es a buscando routers por su cuenta.</p>
<p><strong>Paso 3.</strong> El primer ping (1400 de datos + 8 de ICMPv6 + 40 de IPv6 = 1448 bytes) no entra en el enlace de 1280. r no fragmenta, porque IPv6 no lo permite en el camino: lo descarta y le manda a a un <strong>Packet Too Big</strong> con <code>mtu 1280</code> (RFC 4443 §3.2). ping lo muestra como un error y ese ping se pierde. El kernel de a guarda el dato en la ruta (<code>mtu 1280</code>, con vencimiento) y el segundo ping lo fragmenta <em>en el origen</em>: dos fragmentos, de 1232 y 176 bytes de datos. Es path MTU discovery funcionando: si un firewall tirara el Packet Too Big, a seguiría mandando 1448 bytes para siempre.</p>
<p><strong>Paso 4.</strong> Antes de usar una dirección, b manda un Neighbor Solicitation preguntando por ella. r la tiene y contesta: la dirección queda <code>dadfailed tentative</code> y b nunca la usa. Así DAD evita que dos equipos se pisen, siempre que el otro esté prendido y conteste.</p>`,
  },
  quiz: [
    { q: '¿Qué reemplaza a ARP en IPv6?', o: ['DHCPv6', 'Neighbor Solicitation y Neighbor Advertisement de ICMPv6', 'Router Advertisement', 'Un ARP versión 6'], a: 1,
      e: 'NDP va sobre ICMPv6, dentro de IPv6, y usa multicast en lugar de broadcast.' },
    { q: 'Para averiguar la MAC de <code>2001:db8::12:3456</code>, ¿a qué dirección va el NS?', o: ['ff02::1', 'ff02::2', 'ff02::1:ff12:3456', 'La propia 2001:db8::12:3456'], a: 2,
      e: 'La solicited-node usa los últimos 24 bits: 12:3456.' },
    { q: 'Llega un Neighbor Advertisement con hop limit 254. ¿Qué hace el host?', o: ['Lo acepta', 'Lo descarta: tuvo que cruzar un router', 'Responde con otro NA', 'Lo reenvía'], a: 1,
      e: 'NDP exige 255: así nadie de afuera del enlace puede inyectar mensajes.' },
    { q: 'Un NS con dirección de origen <code>::</code> es…', o: ['Un error', 'Una detección de duplicados (DAD): el equipo todavía no tiene dirección', 'Un router anunciándose', 'Un ping'], a: 1,
      e: 'Pregunta por la dirección que quiere usar antes de usarla.' },
    { q: 'En v6.pcap la PC manda un NS directo (unicast) al router por una dirección que ya conoce. ¿Para qué?', o: ['Para resolver la MAC por primera vez', 'Para verificar que el vecino sigue alcanzable (NUD)', 'Para detectar duplicados', 'Para pedir un prefijo'], a: 1,
      e: 'La resolución inicial va a la solicited-node; la verificación, unicast.' },
    { q: 'En el traceroute6 de la captura, el último salto responde Destination Unreachable código 4. ¿Qué significa?', o: ['Que no hay ruta', 'Que llegó al destino y no había nada escuchando en ese puerto UDP', 'Que un firewall lo bloqueó', 'Que el paquete era muy grande'], a: 1,
      e: 'Así sabe traceroute que llegó.' },
    { q: '¿Por qué no conviene bloquear todo ICMPv6 en un firewall?', o: ['Porque el ping es obligatorio', 'Porque NDP y Packet Too Big son ICMPv6: sin ellos no anda IPv6', 'Porque ICMPv6 está cifrado', 'No hay problema en bloquearlo'], a: 1,
      e: 'A diferencia de IPv4, en IPv6 ICMP es parte del funcionamiento básico.' },
    { q: 'Un router IPv6 recibe un paquete de 1448 bytes para un enlace con MTU 1280. ¿Qué hace?', o: ['Lo fragmenta', 'Lo descarta y le manda al origen un Packet Too Big con el MTU 1280', 'Lo manda igual', 'Le baja el hop limit'], a: 1,
      e: 'En IPv6 solo fragmenta el origen. El Packet Too Big es lo que le permite achicar o fragmentar el siguiente.' },
  ],
  sources: [
    { title: 'RFC 4443, ICMPv6', ref: '30-rfc/rfc4443.txt', url: 'https://www.rfc-editor.org/rfc/rfc4443',
      points: ['§2.1: tipos 0-127 de error y 128-255 informativos.', '§3.1 a §3.4: Destination Unreachable y sus códigos, Packet Too Big, Time Exceeded, Parameter Problem.', '§4: Echo Request y Reply.'] },
    { title: 'RFC 4861, Neighbor Discovery for IPv6', ref: '30-rfc/rfc4861.txt', url: 'https://www.rfc-editor.org/rfc/rfc4861',
      points: ['§4: RS 133, RA 134, NS 135, NA 136 y Redirect 137, todos con hop limit 255; banderas R, S y O del NA.', '§7.2: resolución con NS a la solicited-node.', '§7.3: NUD y estados INCOMPLETE, REACHABLE, STALE, DELAY y PROBE.', '§8: Redirect.'] },
    { title: 'O. Bonaventure, CNP3, ICMP version 6 e Interactions between IPv6 and the datalink layer', ref: '10-libros/cnp3-bonaventure/protocols_ipv6.md', url: 'https://www.computer-networking.info/',
      points: ['Mensajes de error y códigos, ping6 y traceroute6, límite de tasa de ICMP.', 'NDP como reemplazo de ARP, DAD con origen ::, el truco del hop limit 255 y SEND.', 'Licencia CC BY-SA 3.0.'] },
    { title: 'Captura v6.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/v6.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Decodificación propia con tshark: NS unicast (NUD) y a la solicited-node, banderas de los NA, traceroute6 de los paquetes 86 a 113, RS y RA, hop limit 255 en NDP.'] },
  ],
};
