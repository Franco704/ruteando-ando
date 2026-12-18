// Unidad 11, lección 5. Texto propio. Overlays de ruteo y RON de Systems Approach §9.4.1 (CC BY 4.0: la desigualdad
// triangular, el sondeo N × N, la recuperación en 20 s y el nombre SD-WAN); DMVPN del ejemplo DMVPN de netlab-examples
// (MIT: plantillas hub.j2 y spoke.j2, Readme con show dmvpn y tablas de ruteo); emulador de WAN de WAN/wemulate (MIT).
export const wan = {
  id: 'wan',
  unidad: 11,
  title: 'WAN: del enlace del proveedor a DMVPN y SD-WAN',
  keywords: 'wan red de area amplia sucursal mpls del proveedor internet 4g lte hub and spoke estrella malla dmvpn mgre gre multipunto nhrp nhs nbma spoke hub underlay overlay ip mtu 1400 adjust-mss 1360 sd-wan ron resilient overlay network desigualdad triangular sondeo latencia perdida local breakout netem wemulate',
  tldr: 'Para unir sucursales hay dos caminos: comprarle al proveedor una red privada (un MPLS como el de la unidad 10) o armar túneles propios sobre Internet. Con túneles fijos, cada sucursal nueva es un túnel más; DMVPN lo resuelve con un solo túnel multipunto en el hub y NHRP para que cada sucursal descubra la dirección real de las otras. SD-WAN suma la idea de medir todo el tiempo cada camino (latencia, pérdida) y mandar cada aplicación por el mejor, porque el camino que elige BGP no siempre es el más rápido.',
  goals: [
    'Comparar una WAN del proveedor con una WAN de túneles sobre Internet.',
    'Explicar cómo DMVPN arma un overlay hub and spoke con mGRE y NHRP, y leer un show dmvpn.',
    'Explicar con la desigualdad triangular por qué medir caminos mejora a BGP, y qué agrega SD-WAN.',
    'Calcular el MTU y el MSS de un túnel y decir qué se rompe si no se ajustan.',
  ],
  body: `
<h2>El problema</h2>
<p>Una empresa tiene la casa central y 30 sucursales. Hoy las une un MPLS del proveedor: anda bien, pero es caro y cada sucursal nueva tarda semanas. Cada sucursal ya tiene Internet barato y un 4G. ¿Se pueden unir por ahí, con la misma seguridad, sin escribir 30 configuraciones a mano y aprovechando el mejor enlace en cada momento?</p>

<h2>Cómo funciona</h2>
<h3>Dos formas de armar una WAN</h3>
<div class="table-wrap"><table>
  <thead><tr><th></th><th>Red del proveedor</th><th>Túneles sobre Internet</th></tr></thead>
  <tbody>
    <tr><td>Qué es</td><td>El proveedor te vende la conexión entre sedes; adentro, una VPN de capa 3 sobre MPLS (unidad 10)</td><td>Cada sede tiene Internet y vos armás túneles GRE o IPsec entre ellas</td></tr>
    <tr><td>Quién rutea</td><td>El proveedor, con tus rutas en su VRF</td><td>Vos, con OSPF o BGP encima de los túneles</td></tr>
    <tr><td>Confidencialidad</td><td>Separación lógica del proveedor, sin cifrar</td><td>La que pongas: GRE sola no cifra, IPsec sí</td></tr>
    <tr><td>Calidad</td><td>Acordada en el contrato</td><td>La de Internet: varía todo el tiempo</td></tr>
  </tbody>
</table></div>
<p>En el lenguaje de la unidad 10, Internet es el <strong>underlay</strong> y los túneles son el <strong>overlay</strong>: una red virtual con sus propias direcciones, montada encima.</p>

<h3>Hub and spoke con túneles fijos</h3>
<p>Lo más simple: un túnel de cada sucursal (<em>spoke</em>) a la central (<em>hub</em>). Funciona, pero tiene dos problemas. Cada sucursal nueva es un túnel más que configurar en el hub. Y dos sucursales que se hablan pasan por la central: el doble de recorrido y el doble de carga en el hub.</p>

<h3>DMVPN: un túnel multipunto</h3>
<p>DMVPN arma el mismo overlay con dos piezas:</p>
<ul>
  <li><strong>mGRE</strong> (<code>tunnel mode gre multipoint</code>): un único túnel en el hub que acepta a todos los spokes. No tiene <code>tunnel destination</code>: el destino de cada paquete se decide paquete a paquete.</li>
  <li><strong>NHRP</strong>: una tabla que une la dirección del túnel de cada router (overlay) con su dirección real en Internet (la NBMA, underlay). Cada spoke conoce al hub de antemano (es su <em>servidor NHRP</em>) y se registra con él al arrancar; el hub aprende así a todos los spokes sin configurar nada por cada uno.</li>
</ul>
<p>Encima del túnel corre un protocolo de ruteo como si fuera una LAN: en el ejemplo de netlab, OSPF en modo punto a multipunto. El mismo ejemplo tiene <strong>dos hubs</strong>, cada uno con su túnel y su red NHRP: los spokes se registran en los dos, y un costo OSPF de 2000 en el segundo hub lo deja de respaldo.</p>
<p>Lo que ve el hub1 del ejemplo:</p>
<pre>hub1#show dmvpn
Interface: Tunnel0, IPv4 NHRP Details
Type:Hub, NHRP Peers:2,

 # Ent  Peer NBMA Addr Peer Tunnel Add State  UpDn Tm Attrb
     1 172.16.0.3          192.168.1.3    UP 00:22:05     D
     1 172.16.0.4          192.168.1.4    UP 00:03:44     D</pre>
<p>Dos spokes: el de túnel 192.168.1.3 está en Internet en 172.16.0.3. La <code>D</code> (dinámica) dice que el hub los aprendió por registro; en el spoke, la entrada del hub tiene <code>S</code> (estática): esa sí se configuró.</p>
<div class="note verificar"><p>Que los spokes puedan además armar túneles <em>directos</em> entre ellos (pidiéndole al hub la dirección NBMA del otro spoke) es la otra mitad de DMVPN, y el ejemplo no la usa: una ACL impide a propósito el tráfico entre spokes por la red 4G. Probalo en Packet Tracer o en el lab de netlab antes de darlo por bueno.</p></div>

<h3>El MTU del túnel</h3>
<p>Cada túnel agrega cabeceras: 24 bytes GRE sobre IP, más lo de IPsec si cifra. Un paquete de 1500 que entra al túnel no cabe en el enlace de 1500 de abajo. Por eso el ejemplo fija en cada túnel:</p>
<pre>ip mtu 1400              <span class="c">el túnel acepta paquetes de hasta 1400</span>
ip tcp adjust-mss 1360   <span class="c">reescribe el MSS de los SYN: 1400 − 20 IP − 20 TCP</span></pre>
<p>El MSS que viaja en el SYN le dice al otro lado el segmento más grande que puede mandar (unidad 7). Si el router lo baja a 1360 al pasar, las dos puntas de una conexión TCP arman segmentos que entran en el túnel aunque no sepan que existe. Es el arreglo de fondo para lo que la lección de ICMP llama path MTU discovery.</p>

<h3>SD-WAN: medir el camino</h3>
<p>Peterson y Davie cuentan el origen de la idea. En Internet <strong>no se cumple la desigualdad triangular</strong>: a veces ir de A a B pasando por C es más rápido que ir directo. No es un error: BGP nunca prometió el camino más corto, solo <em>algún</em> camino, elegido además por quién le paga a quién (unidad 9).</p>
<p>Un experimento llamado <strong>RON</strong> (<em>Resilient Overlay Network</em>) lo aprovechó: unos pocos nodos medían todo el tiempo, entre <em>cada par</em>, la latencia, el ancho de banda disponible y la pérdida, y mandaban el tráfico por el mejor camino del overlay, directo o a través de otro nodo. Mejoró un poco el rendimiento, pero sobre todo se recuperaba rápido: en 64 horas de 2001, con 12 nodos, detectó 32 cortes de más de 30 minutos y se recuperó de todos en menos de 20 segundos en promedio. Casi siempre alcanzaba con pasar por un solo nodo intermedio. El precio: medir entre todos los pares solo escala a unas decenas de nodos, que es justo el tamaño de una empresa con sucursales. Los autores lo dicen sin vueltas: hoy esa idea se vende con el nombre de <strong>SD-WAN</strong>.</p>
<p>Un producto SD-WAN agrega a eso lo que una empresa necesita:</p>
<ul>
  <li><strong>Varios underlays a la vez</strong> en cada sucursal (MPLS, Internet, 4G) con túneles cifrados sobre todos.</li>
  <li><strong>Política por aplicación</strong>: la voz por el enlace con menos pérdida, los respaldos por el más barato, y cambiar de camino cuando la medición empeora.</li>
  <li><strong>Un controlador</strong> que reparte la configuración y la política: una sucursal nueva se enchufa y baja todo sola.</li>
  <li><strong>Salida local a Internet</strong> (<em>local breakout</em>): el tráfico hacia la nube sale directo desde la sucursal en lugar de dar la vuelta por la central.</li>
</ul>
<div class="note verificar sin-fuente"><p>De SD-WAN la carpeta solo tiene el párrafo de Systems Approach que lo identifica con RON. La lista de lo que agrega un producto (política por aplicación, controlador, salida local) no tiene fuente: compará con la documentación de algún fabricante.</p></div>

<h2>La captura</h2>
<p>No hay una captura de DMVPN en la carpeta. Si armás el lab de netlab, filtrá con <code>gre</code> y <code>nhrp</code> en Wireshark: vas a ver los registros de cada spoke con el hub, y el OSPF que viaja <em>dentro</em> de GRE, con dos cabeceras IP (la de Internet afuera y la del túnel adentro), como en la lección de GRE. Con <code>tunnel protection ipsec</code> solo verías ESP.</p>

<h2>Comandos</h2>
<p>El túnel del hub, de la plantilla <code>hub.j2</code> del ejemplo (con valores fijos en lugar de las variables):</p>
<pre>interface Tunnel0
 ip address 192.168.1.1 255.255.255.0
 ip mtu 1400
 ip nhrp authentication CLAVE
 ip nhrp map multicast dynamic        <span class="c">mandar multicast (OSPF) a cada spoke registrado</span>
 ip nhrp network-id 1
 ip tcp adjust-mss 1360
 ip ospf network point-to-multipoint
 tunnel source GigabitEthernet0/1
 tunnel mode gre multipoint</pre>
<p>Y el de un spoke (<code>spoke.j2</code>):</p>
<pre>interface Tunnel0
 ip address 192.168.1.3 255.255.255.0
 ip mtu 1400
 ip nhrp authentication CLAVE
 ip nhrp nhs 192.168.1.1              <span class="c">el hub es el servidor NHRP</span>
 ip nhrp map 192.168.1.1 10.0.1.1     <span class="c">túnel del hub → su dirección real</span>
 ip nhrp map multicast 192.168.1.1
 ip nhrp network-id 1
 ip tcp adjust-mss 1360
 tunnel source GigabitEthernet0/1
 tunnel destination 10.0.1.1

show dmvpn
show ip nhrp</pre>
<div class="note verificar"><p>Los comandos salen de las plantillas del ejemplo DMVPN de netlab-examples, hechas para routers IOS; Packet Tracer puede no soportar DMVPN. El Readme agrega que para cifrar se suma un perfil IPsec y <code>tunnel protection ipsec profile</code> (con <code>shared</code> en los spokes).</p></div>
<p>Para emular una WAN mala en un lab, el ejemplo <code>WAN/wemulate</code> de netlab pone un nodo emulador entre dos equipos. En Linux, lo mismo se hace con <code>tc netem</code>, como en el lab de abajo.</p>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>El túnel tiene que estar cifrado.</strong> GRE y NHRP solos viajan en claro por Internet: cualquiera en el camino ve todo el tráfico de la empresa. La clave de NHRP no reemplaza a IPsec.</li>
  <li><strong>Lo que no pasa por la central no se ve.</strong> Con túneles directos entre sucursales o con salida local a Internet, ese tráfico ya no cruza el firewall ni el sensor de la casa central. El diseño de monitoreo tiene que acompañar: sensores o flujos en cada sucursal (lección de flujos de la unidad 8).</li>
  <li><strong>El 4G como puerta trasera.</strong> El enlace de respaldo suele tener menos controles. El ejemplo de netlab lo cierra con una ACL; revisá que el tuyo también tenga filtros.</li>
  <li><strong>El controlador es la llave de todo.</strong> En SD-WAN, quien entra al controlador cambia la política de todas las sucursales a la vez. Es una cuenta privilegiada más, con el mismo cuidado que la gestión de la unidad 12.</li>
</ul>

<h2>Para leer más</h2>
<p>Systems Approach, §9.4.1 (overlays de ruteo, RON y la desigualdad triangular). El ejemplo <code>DMVPN/</code> de netlab-examples: Readme con la topología, las notas de diseño (IPsec hacia el proveedor 4G, ACL entre spokes, ruteo recursivo, hubs activo y pasivo) y las salidas de <code>show dmvpn</code> y de las tablas de ruteo.</p>
`,
  lab: {
    titulo: 'La desigualdad triangular con tres namespaces',
    herramienta: 'Linux (namespaces, tc netem, ping)',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Armás tres sedes, A, B y C, unidas en triángulo. Al enlace directo A–B le ponés una latencia alta y pérdida con <code>tc netem</code>; a los enlaces con C, poca latencia. Medís los dos caminos y mandás el tráfico de A a B por C, como haría RON. Necesitás <code>iproute2</code> (con <code>tc</code>) y <code>ping</code>.</p>`,
    topologia: `          [ C ]
     10.0.13.3   10.0.23.3
       /  5 ms     5 ms  \\
[ A ] ─────── 60 ms, 5 % de pérdida ─────── [ B ]
10.0.12.1                               10.0.12.2`,
    pasos: [
      { titulo: 'Las tres sedes', html: `<pre>for n in A B C; do sudo ip netns add $n; done
sudo ip link add ab type veth peer name ba
sudo ip link add ac type veth peer name ca
sudo ip link add bc type veth peer name cb
sudo ip link set ab netns A; sudo ip link set ac netns A
sudo ip link set ba netns B; sudo ip link set bc netns B
sudo ip link set ca netns C; sudo ip link set cb netns C
sudo ip -n A addr add 10.0.12.1/24 dev ab; sudo ip -n B addr add 10.0.12.2/24 dev ba
sudo ip -n A addr add 10.0.13.1/24 dev ac; sudo ip -n C addr add 10.0.13.3/24 dev ca
sudo ip -n B addr add 10.0.23.2/24 dev bc; sudo ip -n C addr add 10.0.23.3/24 dev cb
for d in "A ab" "A ac" "B ba" "B bc" "C ca" "C cb"; do set -- $d; sudo ip -n $1 link set $2 up; done
for n in A B C; do sudo ip -n $n link set lo up; done
sudo ip netns exec C sysctl -w net.ipv4.ip_forward=1
sudo ip -n B addr add 10.9.9.9/32 dev lo        <span class="c">la "red" de la sede B</span>
sudo ip -n C route add 10.9.9.9/32 via 10.0.23.2  <span class="c">C sabe llegar a esa red</span></pre>` },
      { titulo: 'Una WAN mala y una buena', html: `<pre>sudo ip netns exec A tc qdisc add dev ab root netem delay 60ms loss 5%
sudo ip netns exec B tc qdisc add dev ba root netem delay 60ms loss 5%
for d in "A ac" "C ca" "C cb" "B bc"; do set -- $d; sudo ip netns exec $1 tc qdisc add dev $2 root netem delay 5ms; done
sudo ip -n A route add 10.9.9.9/32 via 10.0.12.2          <span class="c">el camino "de BGP": directo</span>
sudo ip -n B route add 10.0.13.0/24 via 10.0.23.3
sudo ip netns exec A ping -c 40 -i 0.2 10.9.9.9</pre>
<p>Antes de mirar: ¿qué tiempo de ida y vuelta esperás por el enlace directo? ¿Y por C?</p>` },
      { titulo: 'Medir el otro camino', html: `<pre>sudo ip -n A route add 10.0.23.0/24 via 10.0.13.3
sudo ip netns exec A ping -c 40 -i 0.2 10.0.23.2       <span class="c">B, pero por su dirección del lado de C</span></pre>
<p>Compará el promedio y la pérdida con los del paso anterior.</p>` },
      { titulo: 'Cambiar de camino', html: `<pre>sudo ip -n A route replace 10.9.9.9/32 via 10.0.13.3
sudo ip netns exec A ping -c 40 -i 0.2 10.9.9.9
sudo ip netns exec A tracepath -n 10.9.9.9</pre>
<p>Al terminar:</p>
<pre>for n in A B C; do sudo ip netns del $n; done</pre>` },
    ],
    verificacion: `<pre><span class="c">paso 2: rtt min de unos 120 ms, promedio más alto y algunos paquetes perdidos</span>
<span class="c">paso 3: unos 20 ms y sin pérdida</span>
<span class="c">paso 4: el mismo destino, ahora a unos 20 ms, con C como salto intermedio</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> netem demora 60 ms en cada sentido: el mínimo da unos 120 ms de ida y vuelta, y el promedio sube porque los pings salen cada 200 ms y se encolan detrás de los demorados. Con 5 % de pérdida en cada punta se pierde alrededor de un ping de cada diez (en la prueba, 2 de 40).</p>
<p><strong>Paso 3.</strong> Por C son cuatro enlaces de 5 ms (dos de ida, dos de vuelta): unos 20 ms y sin pérdida. Dos saltos le ganan a uno: no se cumple la desigualdad triangular.</p>
<p><strong>Paso 4.</strong> Con la ruta por C, el mismo destino responde en unos 20 ms, y <code>tracepath</code> muestra a 10.0.13.3 en el medio. (Si C contesta <code>!N</code>, le falta la ruta a 10.9.9.9 del paso 1.) Eso hacía RON, con la diferencia de que medía solo, todo el tiempo, y cambiaba la ruta sin que nadie tipee nada. Si apagás el enlace a C (<code>sudo ip -n A link set ac down</code>), la ruta queda apuntando a un salto muerto: por eso un overlay que mide tiene que volver a elegir cuando la medición falla.</p>`,
  },
  quiz: [
    { q: 'Unís sucursales con túneles GRE sobre Internet, sin IPsec. ¿Qué ve alguien en el camino?', o: ['Nada: GRE cifra', 'Todo el tráfico de la empresa en claro, dentro de GRE', 'Solo las direcciones', 'Solo el OSPF'], a: 1,
      e: 'GRE encapsula, no cifra. Para confidencialidad hace falta IPsec sobre o alrededor del túnel.' },
    { q: 'En DMVPN, ¿qué guarda NHRP?', o: ['Las rutas OSPF', 'La relación entre la dirección del túnel de cada router y su dirección real en Internet', 'Las claves de IPsec', 'Las VLAN'], a: 1,
      e: 'NHRP une overlay (dirección del túnel) y underlay (dirección NBMA). Los spokes se registran con el hub, que es el servidor.' },
    { q: 'En <code>show dmvpn</code> del hub, un spoke aparece con el atributo D. ¿Qué significa?', o: ['Que está caído', 'Que el hub lo aprendió de forma dinámica, porque el spoke se registró', 'Que es el hub de respaldo', 'Que usa IPv6'], a: 1,
      e: 'D es dinámica; en el spoke, la entrada del hub es S, estática, porque se configuró con ip nhrp map.' },
    { q: '¿Por qué un túnel con <code>ip mtu 1400</code> lleva también <code>ip tcp adjust-mss 1360</code>?', o: ['Para cifrar', 'Para que las puntas de cada conexión TCP armen segmentos que entren en el túnel: 1400 − 20 de IP − 20 de TCP', 'Porque OSPF lo pide', 'Para bajar la latencia'], a: 1,
      e: 'El router reescribe el MSS del SYN al pasar; así nadie manda segmentos más grandes que el túnel.' },
    { q: 'Según Systems Approach, ¿por qué un overlay como RON puede encontrar caminos mejores que BGP?', o: ['Porque BGP es lento', 'Porque BGP solo busca algún camino, guiado por políticas comerciales, y en Internet ir por un tercero a veces es más rápido', 'Porque RON usa IPv6', 'Porque RON no tiene pérdida'], a: 1,
      e: 'No se cumple la desigualdad triangular: A→C→B puede tardar menos que A→B.' },
    { q: '¿Por qué RON no escala a toda Internet?', o: ['Porque necesita MPLS', 'Porque mide cada par de nodos todo el tiempo: N × N sondeos solo son razonables con unas decenas de nodos', 'Porque cifra todo', 'Porque solo anda con TCP'], a: 1,
      e: 'Por eso encaja en una empresa con unas decenas de sedes: justo lo que hoy se vende como SD-WAN.' },
    { q: 'Con SD-WAN, las sucursales salen directo a Internet hacia la nube. ¿Qué cambia para el SOC?', o: ['Nada', 'Ese tráfico ya no pasa por el firewall ni el sensor de la central: hace falta visibilidad en cada sucursal', 'Todo el tráfico se cifra dos veces', 'Ya no hace falta monitorear'], a: 1,
      e: 'La salida local ahorra enlace a la central, pero saca tráfico del punto donde se miraba.' },
  ],
  sources: [
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/applications_overlays.md', url: 'https://book.systemsapproach.org/applications/overlays.html',
      points: ['§9.4.1 Routing Overlays, “Resilient Overlay Networks”: desigualdad triangular, BGP busca algún camino, sondeo N × N de latencia, ancho de banda y pérdida, 32 cortes recuperados en menos de 20 s, un nodo intermedio alcanza, SD-WAN.', 'Licencia CC BY 4.0.'] },
    { title: 'ipSpace, netlab-examples: DMVPN', ref: '70-labs/netlab-examples/DMVPN/', url: 'https://github.com/ipspace/netlab-examples',
      points: ['Readme: topología con proveedor 4G, notas de diseño y salidas de show dmvpn y de las tablas de ruteo.', 'hub.j2 y spoke.j2: mGRE, NHRP, ip mtu 1400, adjust-mss 1360, OSPF punto a multipunto. Licencia MIT, © Ivan Pepelnjak (ipSpace.net AG) y colaboradores.'] },
    { title: 'ipSpace, netlab-examples: WAN/wemulate', ref: '70-labs/netlab-examples/WAN/wemulate/topology.yml', url: 'https://github.com/ipspace/netlab-examples',
      points: ['Dos equipos con un emulador de WAN en el medio. Licencia MIT.'] },
  ],
};
