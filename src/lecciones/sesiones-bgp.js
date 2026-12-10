// Unidad 9, lección 2. RFC 4271 (§1.1, §3, §4.2 OPEN y Hold Time, §4.4 KEEPALIVE, §5.1.2 y §5.1.3 AS_PATH y NEXT_HOP
// hacia pares internos, §8 FSM, §9.2 no re-anunciar entre pares internos) resumida; CNP3 (protocols_bgp.md: mensajes,
// Adj-RIB-In, Loc-RIB, Adj-RIB-Out, filtros; CC BY-SA 3.0, adaptado). Captura bgp.pcap (wiki de Wireshark) leída con
// tshark. Lab sobre bgp-ebgp-basics de containerlab-free-labs (MIT): pasos propios.
export const sesionesBgp = {
  id: 'sesiones-bgp',
  unidad: 9,
  title: 'Sesiones eBGP e iBGP',
  keywords: 'bgp sesion tcp 179 open update notification keepalive hold time keepalive maquina de estados idle connect active opensent openconfirm established ebgp ibgp par interno par externo next_hop as_path vacio malla completa route reflector adj-rib-in loc-rib adj-rib-out filtro de importacion exportacion frr vtysh containerlab',
  tldr: 'Dos routers BGP no se descubren solos: cada sesión se configura a mano y corre sobre TCP 179. Se abren con OPEN, se mantienen con KEEPALIVE, se informan cambios con UPDATE y se cierran con NOTIFICATION. Una sesión entre AS distintos es eBGP; dentro del mismo AS, iBGP, que no agrega el AS al camino, no cambia el NEXT_HOP y no reenvía a otro par interno.',
  goals: [
    'Nombrar los cuatro mensajes de BGP y para qué sirve cada uno.',
    'Explicar el Hold Time y el KEEPALIVE, y los estados de una sesión.',
    'Distinguir eBGP de iBGP y lo que cambia en AS_PATH, NEXT_HOP y reenvío.',
    'Levantar sesiones eBGP en FRR y leer show ip bgp summary y show ip bgp.',
  ],
  body: `
<h2>El problema</h2>
<p>OSPF busca vecinos solo, con Hello por multicast. Entre dominios eso sería un riesgo: nadie quiere que un router desconocido le inyecte rutas. Además, entre dos AS pueden viajar cientos de miles de prefijos, y no se pueden mandar todos cada 30 segundos. BGP resuelve las dos cosas: sesiones configuradas a mano, sobre una conexión confiable, y solo cambios después del primer intercambio.</p>

<h2>Cómo funciona</h2>
<h3>Una sesión es una conexión TCP</h3>
<p>BGP corre sobre <strong>TCP, puerto 179</strong>. TCP se ocupa de la confiabilidad (acuses, retransmisiones, orden), así que BGP no necesita inventarla. Un router nunca arma una sesión que no se le configuró: hay que darle la IP del vecino y su número de AS. Mientras la sesión TCP siga arriba, el vínculo se considera vivo.</p>

<h3>Cuatro mensajes</h3>
<div class="table-wrap"><table>
  <tr><th>Mensaje</th><th>Para qué</th></tr>
  <tr><td><strong>OPEN</strong></td><td>Lo primero después del handshake de TCP: versión (4), AS propio, <strong>Hold Time</strong> propuesto, <strong>BGP Identifier</strong> (el router ID) y parámetros opcionales (capacidades).</td></tr>
  <tr><td><strong>KEEPALIVE</strong></td><td>Confirma el OPEN y después mantiene viva la sesión cuando no hay novedades.</td></tr>
  <tr><td><strong>UPDATE</strong></td><td>Anuncia prefijos nuevos o cambiados (con sus atributos: AS_PATH, NEXT_HOP…) y retira los que dejaron de ser alcanzables.</td></tr>
  <tr><td><strong>NOTIFICATION</strong></td><td>Avisa un error y cierra la sesión. Al cerrarse, se borran todas las rutas aprendidas por ella.</td></tr>
</table></div>
<p>El Hold Time que se usa es el <strong>menor</strong> de los dos propuestos, y tiene que ser 0 o al menos 3 segundos. Si pasa ese tiempo sin recibir nada, la sesión se da por caída. RFC 4271 sugiere mandar un KEEPALIVE cada tercio del Hold Time (con 90 s, cada 30 s, los valores de ejemplo de CNP3).</p>

<h3>Los estados</h3>
<p>La máquina de estados de RFC 4271 (§8) pasa por <strong>Idle</strong> (quieto), <strong>Connect</strong> (intentando abrir TCP), <strong>Active</strong> (reintentando, o esperando que el otro conecte), <strong>OpenSent</strong> (mandó su OPEN), <strong>OpenConfirm</strong> (recibió un OPEN válido, espera el KEEPALIVE) y <strong>Established</strong> (recién ahí se intercambian UPDATE). Una sesión que oscila entre Connect y Active casi siempre es un problema de alcance o de TCP (filtro, IP mal configurada); una que llega a OpenSent y vuelve a Idle, un desacuerdo en el OPEN (AS equivocado, por ejemplo).</p>

<h3>Adentro del router</h3>
<p>CNP3 describe tres estructuras. Lo que llega de cada vecino queda en su <strong>Adj-RIB-In</strong>; pasa por el <strong>filtro de importación</strong> de ese vecino; lo aceptado entra en la <strong>Loc-RIB</strong>, donde el proceso de decisión elige una mejor ruta por prefijo y la instala en la tabla de reenvío; y para cada vecino, el <strong>filtro de exportación</strong> decide qué de eso anunciarle (su <strong>Adj-RIB-Out</strong>). Un router solo puede anunciar la ruta que él mismo eligió. Y descarta toda ruta que ya traiga su propio AS en el AS_PATH: así BGP evita los lazos.</p>

<h3>eBGP e iBGP</h3>
<p>Una sesión con un vecino de otro AS es <strong>eBGP</strong>; con uno del mismo AS, <strong>iBGP</strong>. iBGP sirve para que todos los routers de borde de un AS conozcan lo que aprendieron los demás. Tres reglas de RFC 4271 cambian:</p>
<ul>
  <li><strong>AS_PATH</strong>: al anunciar a un par externo, el router antepone su AS. A un par interno, no; lo que el propio AS origina viaja con el AS_PATH <strong>vacío</strong>.</li>
  <li><strong>NEXT_HOP</strong>: hacia un par externo, normalmente se pone la propia dirección. Hacia un par interno, una ruta aprendida de afuera conserva el NEXT_HOP del router externo, salvo que se configure lo contrario (“next-hop-self”). Si los routers internos no saben llegar a esa dirección, la ruta no sirve.</li>
  <li><strong>No se reenvía entre pares internos</strong>: lo aprendido de un par iBGP no se anuncia a otro par iBGP. Por eso todos los routers BGP de un AS necesitan una sesión con todos los demás (malla completa) o un <strong>route reflector</strong> que haga de excepción.</li>
</ul>

<h2>La captura</h2>
<p><code>bgp.pcap</code> (wiki de Wireshark) tiene 20 paquetes entre <code>192.168.0.15</code> y <code>192.168.0.33</code>:</p>
<ul>
  <li><strong>1 a 4</strong>: el final de una sesión anterior. <code>.33</code> cierra desde el puerto 179 con FIN y la conexión termina.</li>
  <li><strong>5 a 7</strong>: 8 segundos después, <code>.15</code> abre una conexión nueva desde el puerto 2124 al <strong>179</strong>.</li>
  <li><strong>8 y 10</strong>: los dos OPEN. Versión 4, los dos en el <strong>AS 65033</strong> (es una sesión <strong>iBGP</strong>), Hold Time 180, BGP Identifier igual a su IP, sin parámetros opcionales (un router viejo: no anuncia capacidades).</li>
  <li><strong>12 y 13</strong>: un KEEPALIVE de cada lado confirma los OPEN: sesión establecida. Con Hold Time 180, los KEEPALIVE siguientes irían cada 60 s.</li>
  <li><strong>16</strong>: <code>.15</code> manda en un solo segmento un KEEPALIVE y dos UPDATE: <code>172.16.0.0/16</code> (ORIGIN INCOMPLETE) y <code>192.168.4.0/22</code> (ORIGIN IGP), los dos con AS_PATH <code>{500,500} 65211</code>, NEXT_HOP <code>192.168.0.15</code> y LOCAL_PREF 100, que solo viaja en iBGP.</li>
  <li><strong>17</strong>: <code>.33</code> anuncia <code>10.0.0.0/8</code> con ORIGIN EGP, MED 0, LOCAL_PREF 100 y <strong>AS_PATH vacío</strong>: es una ruta originada en el propio AS, que hacia un par interno viaja sin ningún número de AS.</li>
</ul>
<p>Los números 500 y 65211 entre llaves son un AS_SET, la forma de resumir varios AS cuando se agregan prefijos; se ve en la lección siguiente.</p>

<h2>Comandos</h2>
<pre>r2# show ip bgp summary               <span class="c">vecinos, su AS, estado o cantidad de prefijos recibidos</span>
r1# show ip bgp                       <span class="c">la tabla BGP: prefijos, NEXT_HOP, AS_PATH; &gt; marca la mejor</span>
r1# show ip bgp 192.168.3.0/24        <span class="c">el detalle de un prefijo</span>
r1# show ip bgp neighbors 10.1.1.2    <span class="c">estado, timers, mensajes contados</span>
r1(config)# router bgp 100
r1(config-router)# neighbor 10.1.1.2 remote-as 200
r1(config-router)# address-family ipv4 unicast
r1(config-router-af)# network 192.168.1.0/24</pre>
<div class="note verificar sin-fuente"><p>Los comandos son de FRR (<code>vtysh</code>) y salen de las configuraciones del lab de containerlab-free-labs; la sintaxis de IOS es parecida pero no tiene fuente en la carpeta. Comprobalos en el lab o en Packet Tracer.</p></div>
<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Una sesión que se cae borra rutas.</strong> Una NOTIFICATION o un Hold Time vencido retira de golpe todo lo aprendido. Los logs de cambio de estado de BGP (vecino arriba o abajo) son de los que se alertan siempre.</li>
  <li><strong>El 179 no se deja abierto a cualquiera.</strong> RFC 7454 pide filtrar el acceso al puerto 179 para que solo lleguen los vecinos configurados; un RST o un SYN falso puede tirar una sesión. Se ve en la lección de políticas, junto con GTSM y la autenticación de TCP.</li>
  <li><strong>Una captura de BGP cuenta mucho.</strong> Los OPEN dicen el AS y las capacidades de cada lado; los UPDATE, qué se anunció y retiró y cuándo. Ante un incidente de routing, una captura del puerto 179 o el registro de UPDATE de un colector es evidencia de primera.</li>
</ul>

<h2>RFC y repaso</h2>
<ul>
  <li><a href="https://www.rfc-editor.org/rfc/rfc4271" target="_blank" rel="noopener">RFC 4271</a>: §4.2 (OPEN, Hold Time), §4.4 (KEEPALIVE: un tercio del Hold Time), §5.1.2 y §5.1.3 (AS_PATH y NEXT_HOP hacia pares internos y externos), §8 (máquina de estados) y §9.2 (lo aprendido de un par interno no se reenvía a otro).</li>
  <li>CNP3, “The Border Gateway Protocol”: mensajes, Adj-RIB-In, Loc-RIB y Adj-RIB-Out, y el pseudocódigo de los filtros.</li>
  <li>Para seguir: los labs de <a href="https://bgplabs.net/" target="_blank" rel="noopener">bgplab</a> de Ivan Pepelnjak (MIT) traen sesiones eBGP, iBGP y route reflectors con netlab.</li>
</ul>
`,
  lab: {
    titulo: 'eBGP entre cuatro routers FRR con containerlab',
    herramienta: 'containerlab + FRR',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Levantá cuatro routers FRR en fila con el lab <strong>bgp-ebgp-basics</strong> de <code>containerlab-free-labs</code> (licencia MIT; enlace en Fuentes): r1 en el AS 100, r2 en el 200, r3 en el 300 y r4 otra vez en el AS 100. Cada uno anuncia su loopback. Vas a mirar las sesiones, los caminos, un lazo que BGP evita y una sesión que se cae.</p>
<p>Necesitás Linux con <code>sudo</code>, Docker, containerlab, <code>git</code> y <code>tcpdump</code>. Si no tenés Linux, armá la topología en Packet Tracer con cuatro routers.</p>`,
    topologia: `  AS 100          AS 200          AS 300          AS 100
   r1 ──10.1.1.0/24── r2 ──10.2.2.0/24── r3 ──10.3.3.0/24── r4
 192.168.1.0/24   192.168.2.0/24   192.168.3.0/24   192.168.4.0/24`,
    pasos: [
      { titulo: 'Levantar el lab', html: `<pre>git clone https://github.com/ciscoittech/containerlab-free-labs
cd containerlab-free-labs/bgp-ebgp-basics
cat configs/r2/frr.conf                <span class="c">dos vecinos y una red anunciada</span>
sudo containerlab deploy -t topology.clab.yml</pre>
<p>Como en el lab de OSPF: si falta la imagen <code>frr-ssh:latest</code>, cambiala por <code>frrouting/frr:latest</code> en el <code>topology.clab.yml</code> y borrá los bloques <code>ports</code>. Entrás con <code>docker exec</code>.</p>` },
      { titulo: 'Las sesiones', html: `<pre>docker exec -it clab-bgp-ebgp-basics-r2 vtysh
r2# show ip bgp summary</pre>
<p>¿Cuántos vecinos tiene r2, de qué AS y en qué estado? ¿Cuántos prefijos recibió de cada uno?</p>` },
      { titulo: 'Los caminos', html: `<pre>docker exec -it clab-bgp-ebgp-basics-r1 vtysh
r1# show ip bgp
r1# show ip bgp 192.168.3.0/24</pre>
<p>¿Qué AS_PATH tiene <code>192.168.3.0/24</code> y cuál es su NEXT_HOP? ¿Aparece <code>192.168.4.0/24</code>, la red de r4? Antes de mirar: ¿qué AS_PATH traería esa ruta al llegar a r1?</p>` },
      { titulo: 'Unir las dos mitades del AS 100', html: `<p>r1 y r4 son del mismo AS pero no se ven. Una salida es permitir una vez el propio AS en el camino:</p>
<pre>r1# configure terminal
r1(config)# router bgp 100
r1(config-router)# address-family ipv4 unicast
r1(config-router-af)# neighbor 10.1.1.2 allowas-in 1
r1(config-router-af)# end
r1# clear ip bgp 10.1.1.2 soft in
r1# show ip bgp 192.168.4.0/24</pre>
<p>¿Aparece ahora? ¿Por qué esto es una excepción que se usa con cuidado?</p>` },
      { titulo: 'Ver y cortar una sesión', html: `<pre><span class="c"># terminal 1: capturar en el enlace r2–r3</span>
sudo ip netns exec clab-bgp-ebgp-basics-r3 tcpdump -ni eth1 -v tcp port 179

<span class="c"># terminal 2: apagar la sesión desde r2</span>
docker exec -it clab-bgp-ebgp-basics-r2 vtysh
r2# configure terminal
r2(config)# router bgp 200
r2(config-router)# neighbor 10.2.2.2 shutdown</pre>
<p>¿Qué mensaje BGP aparece en la captura? En r1, ¿qué pasó con <code>192.168.3.0/24</code>? Volvé a levantarla con <code>no neighbor 10.2.2.2 shutdown</code> y mirá en la captura los OPEN, los KEEPALIVE y los UPDATE. Al terminar:</p>
<pre>sudo containerlab destroy -t topology.clab.yml</pre>` },
    ],
    verificacion: `<pre>r2# show ip bgp summary          <span class="c">dos vecinos (AS 100 y AS 300), cada uno con prefijos recibidos</span>
r1# show ip bgp 192.168.3.0/24   <span class="c">AS_PATH 200 300, NEXT_HOP 10.1.1.2</span>
r1# show ip bgp                  <span class="c">sin 192.168.4.0/24 hasta el allowas-in</span>
tcpdump                          <span class="c">NOTIFICATION al apagar; OPEN, KEEPALIVE y UPDATE al volver</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> r2 tiene dos vecinos eBGP: <code>10.1.1.1</code> (AS 100) y <code>10.2.2.2</code> (AS 300), establecidos. En lugar del estado, FRR muestra cuántos prefijos recibió de cada uno.</p>
<p><strong>Paso 3.</strong> <code>192.168.3.0/24</code> llega con AS_PATH <code>200 300</code> (el más cercano a la izquierda) y NEXT_HOP <code>10.1.1.2</code>, la dirección de r2 en el enlace: en eBGP el router pone su propia dirección. <code>192.168.4.0/24</code> no está: llegaría con AS_PATH <code>200 300 100</code>, y r1, que es del AS 100, descarta toda ruta con su propio AS en el camino. Lo mismo hace r4 con <code>192.168.1.0/24</code>. (La guía del lab original da en un lugar la salida contraria; lo que manda es la regla de lazos.)</p>
<p><strong>Paso 4.</strong> Con <code>allowas-in 1</code>, r1 acepta rutas que traigan su AS una vez y aparece <code>192.168.4.0/24</code>. Es una excepción porque desactiva justo la protección contra lazos: se usa en casos como este (un AS partido en dos sitios que se unen a través de otro) y con el número mínimo de repeticiones. RFC 7454 recomienda no hacerlo salvo que se estudie el impacto.</p>
<p><strong>Paso 5.</strong> Al apagar, r2 manda una <strong>NOTIFICATION</strong> (cese administrativo) y se cierra TCP. r1 recibe de r2 un UPDATE que retira <code>192.168.3.0/24</code>: ya no tiene camino. Al levantarla: handshake TCP al 179, un OPEN de cada lado (AS 200 y AS 300, Hold Time, router ID y capacidades), un KEEPALIVE de cada lado y los UPDATE con las rutas.</p>`,
  },
  quiz: [
    { q: '¿Sobre qué corre BGP?', o: ['UDP 179', 'TCP 179', 'IP protocolo 89', 'UDP 520'], a: 1,
      e: 'TCP le da la confiabilidad; 89 es OSPF y UDP 520 es RIP.' },
    { q: 'Un router propone Hold Time 180 y el otro 90. ¿Cuál se usa?', o: ['180', '90: el menor', '135', 'Cada uno el suyo'], a: 1,
      e: 'RFC 4271 §4.2.' },
    { q: '¿Qué mensaje cierra una sesión por un error?', o: ['UPDATE', 'KEEPALIVE', 'NOTIFICATION', 'OPEN'], a: 2,
      e: 'Y al cerrarse se retiran todas las rutas aprendidas por esa sesión.' },
    { q: 'En bgp.pcap los dos OPEN dicen AS 65033. ¿Qué tipo de sesión es?', o: ['eBGP', 'iBGP: los dos routers son del mismo AS', 'Una sesión rota', 'Un route reflector'], a: 1,
      e: 'Por eso los UPDATE traen LOCAL_PREF, que solo viaja entre pares internos.' },
    { q: 'En la captura, 10.0.0.0/8 llega con AS_PATH vacío. ¿Por qué?', o: ['Un error', 'Es una ruta originada en el propio AS: hacia un par interno no se agrega ningún AS', 'Es un retiro', 'Porque ORIGIN es EGP'], a: 1,
      e: 'RFC 4271 §5.1.2 b.' },
    { q: 'R1 aprende una ruta del par iBGP R2. ¿Se la anuncia al par iBGP R3?', o: ['Sí, siempre', 'No: lo aprendido por iBGP no se reenvía a otro par iBGP (salvo un route reflector)', 'Solo si es eBGP', 'Solo la ruta por defecto'], a: 1,
      e: 'Por eso hace falta malla completa o route reflectors.' },
    { q: 'En el lab, ¿por qué r1 (AS 100) no tiene la red de r4 (AS 100)?', o: ['r4 no la anuncia', 'Llega con AS_PATH 200 300 100 y r1 descarta rutas con su propio AS', 'Falta OSPF', 'Por el Hold Time'], a: 1,
      e: 'La prevención de lazos de BGP. allowas-in la desactiva a propósito.' },
  ],
  sources: [
    { title: 'RFC 4271, A Border Gateway Protocol 4 (BGP-4)', ref: '30-rfc/rfc4271.txt', url: 'https://www.rfc-editor.org/rfc/rfc4271',
      points: ['§4.2 a §4.5: OPEN, UPDATE, KEEPALIVE y NOTIFICATION; Hold Time; un tercio del Hold Time entre KEEPALIVE.', '§5.1.2 y §5.1.3: AS_PATH y NEXT_HOP hacia pares internos y externos. §8: máquina de estados. §9.2: no reenviar entre pares internos.'] },
    { title: 'O. Bonaventure, Computer Networking: Principles, Protocols and Practice', ref: '10-libros/cnp3-bonaventure/protocols_bgp.md', url: 'https://www.computer-networking.info/',
      points: ['“The Border Gateway Protocol”: TCP 179, mensajes, Adj-RIB-In, Loc-RIB, Adj-RIB-Out, filtros de importación y exportación, descarte de rutas con el AS propio. Adaptado con atribución; CC BY-SA 3.0.'] },
    { title: 'Captura bgp.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/bgp.pcap.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['OPEN, KEEPALIVE y UPDATE leídos con tshark: AS 65033, Hold Time 180, prefijos, AS_PATH, NEXT_HOP, LOCAL_PREF, MED y communities.'] },
    { title: 'containerlab-free-labs: bgp-ebgp-basics', ref: '70-labs/containerlab-free-labs/bgp-ebgp-basics/', url: 'https://github.com/ciscoittech/containerlab-free-labs',
      points: ['Topología de cuatro routers FRR (AS 100, 200, 300 y 100), direcciones y configuraciones. Licencia MIT; los pasos del lab son propios.'] },
    { title: 'I. Pepelnjak, bgplab', ref: '70-labs/bgplab/', url: 'https://bgplabs.net/',
      points: ['Labs de sesiones, iBGP, route reflectors, allowas-in y políticas con netlab. Licencia MIT; se recomienda, no se copia.'] },
  ],
};
