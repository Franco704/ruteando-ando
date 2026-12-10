// Unidad 10, lección 6 (cierra la unidad y lleva la tarea). RFC 7348 (VXLAN: §3 problema, §4.1 aprendizaje, §4.2 BUM por
// multicast, §4.3 MTU, §5 formato, §7 seguridad) y RFC 7432 (EVPN: §1 límites de VPLS, §4 aprendizaje por plano de control
// con MP-BGP, RD y RT, §7 tipos de ruta) resumidas. Adaptado de Peterson y Davie ("Virtual Networks All the Way Down":
// 4096 VLAN, VXLAN en UDP, VNI de 24 bits, puerto 4789; CC BY 4.0). Captura: The Ultimate PCAP, paquetes 34505–34588.
// RFC 8365 (EVPN sobre VXLAN) no está en la carpeta. Tarea propia.
export const vxlanEvpn = {
  id: 'vxlan-evpn',
  unidad: 10,
  title: 'VXLAN y EVPN',
  keywords: 'vxlan virtual extensible lan vni 24 bits udp 4789 vtep overlay underlay centro de datos multitenant 4096 vlan bum broadcast multicast ingress replication aprendizaje de mac evpn ethernet vpn mp-bgp plano de control mac/ip advertisement route tipo 2 tipo 3 rd rt multihoming geneve mtu 50 bytes',
  tldr: 'VXLAN mete una trama Ethernet entera dentro de UDP (puerto 4789) con un identificador de red de 24 bits, el VNI: 16 millones de redes de capa 2 sobre cualquier red IP, contra las 4096 VLAN. Los extremos (VTEP) aprenden las MAC mirando el tráfico, como un switch, o mejor, con EVPN: los equipos se anuncian las MAC por BGP, con los mismos RD y RT de la VPN de capa 3. Cuesta 50 bytes por paquete y no trae seguridad propia.',
  goals: [
    'Explicar por qué VXLAN reemplaza a las VLAN en un centro de datos.',
    'Leer en una captura las capas de un paquete VXLAN y calcular lo que agrega.',
    'Distinguir el aprendizaje de MAC por el plano de datos (VXLAN) y por el plano de control (EVPN).',
    'Elegir entre VRF-lite, VPN de capa 3 y VXLAN/EVPN para separar clientes.',
  ],
  body: `
<h2>El problema</h2>
<p>Un proveedor de nube aloja miles de clientes, cada uno con varias redes de capa 2 para sus máquinas virtuales, que además se mueven de un servidor físico a otro. Peterson y Davie cuentan por qué las VLAN no alcanzan: hay solo 4096, el centro de datos tiene que conectar <em>máquinas virtuales</em> y no los servidores donde corren, y estirar una VLAN por todo el edificio trae de vuelta STP y sus bloqueos (RFC 7348 §3). Hace falta una capa 2 virtual que viaje por encima de una red IP ruteada.</p>

<h2>Cómo funciona</h2>
<h3>Ethernet dentro de UDP</h3>
<p>VXLAN (<em>Virtual eXtensible LAN</em>) encapsula la trama Ethernet de la máquina virtual, entera, dentro de un paquete UDP. Lo hace un <strong>VTEP</strong> (<em>VXLAN Tunnel End Point</em>): el hipervisor o el switch al que está conectada la máquina. De adentro hacia afuera (RFC 7348 §5):</p>
<div class="table-wrap"><table>
  <tr><th>Capa</th><th>Bytes</th><th>Qué lleva</th></tr>
  <tr><td>Ethernet exterior</td><td>14</td><td>Del VTEP al siguiente salto del underlay</td></tr>
  <tr><td>IP exterior</td><td>20</td><td>VTEP de origen → VTEP de destino (o un grupo multicast)</td></tr>
  <tr><td>UDP</td><td>8</td><td>Destino <strong>4789</strong>; origen calculado con un hash de la trama interna, para repartir carga (ECMP); checksum normalmente en 0</td></tr>
  <tr><td>VXLAN</td><td>8</td><td>Bit I en 1 y el <strong>VNI</strong> de 24 bits: hasta 16 millones de redes</td></tr>
  <tr><td>Trama original</td><td>—</td><td>Ethernet de la máquina virtual, con sus MAC (y hasta su propia VLAN)</td></tr>
</table></div>
<p>Son <strong>50 bytes</strong> más por paquete sobre IPv4. RFC 7348 prohíbe que los VTEP fragmenten y recomienda subir la MTU del underlay para que entre la trama completa. La máquina virtual no se entera de nada: manda Ethernet y recibe Ethernet.</p>
<p>Peterson y Davie señalan la gracia: como es una capa 2 virtual de verdad, se puede anidar. Una VLAN dentro de una VXLAN que viaja por una VLAN del underlay.</p>

<h3>Cómo sabe un VTEP adónde mandar</h3>
<p>VXLAN solo define el formato. En RFC 7348 el VTEP aprende como un switch (§4.1): cuando recibe una trama de otro VTEP, anota “esta MAC de origen está detrás de esta IP de VTEP”. Para lo que todavía no conoce (broadcast como ARP, destinos desconocidos, multicast: lo que se llama <strong>BUM</strong>), cada VNI se asocia a un grupo multicast IP y la trama va a todos los VTEP de ese VNI (§4.2). Funciona, pero exige multicast en el underlay e inunda como una LAN.</p>

<h3>EVPN: anunciar en vez de inundar</h3>
<p><strong>EVPN</strong> (RFC 7432) cambia el aprendizaje entre equipos del plano de datos al <strong>plano de control</strong>: cada equipo de borde anuncia por <strong>BGP multiprotocolo</strong> las MAC que aprendió de sus máquinas locales, con una etiqueta y los mismos <strong>RD y RT</strong> de la VPN de capa 3 (§4). Las rutas principales (§7):</p>
<ul>
  <li><strong>Tipo 2, MAC/IP Advertisement</strong>: “la MAC tal (y su IP) está detrás de mí”. Con la IP, un equipo puede responder un ARP sin inundarlo.</li>
  <li><strong>Tipo 3, Inclusive Multicast Ethernet Tag</strong>: “quiero recibir el tráfico BUM de este segmento”. Permite replicar el broadcast a mano (<em>ingress replication</em>) sin multicast en el underlay.</li>
  <li><strong>Tipos 1 y 4</strong>: para un equipo conectado a dos bordes a la vez (multihoming), que VPLS no resolvía bien.</li>
</ul>
<p>RFC 7432 describe EVPN sobre MPLS, y aclara que el mismo modelo sirve sobre túneles IP. En los centros de datos la combinación habitual es <strong>EVPN como plano de control y VXLAN como plano de datos</strong>: el VNI hace el papel de la etiqueta.</p>
<div class="note verificar sin-fuente"><p>EVPN sobre VXLAN está definido en RFC 8365, que no está en la carpeta. Geneve (la otra encapsulación de la Ultimate PCAP, paquetes 34589–34672) tampoco tiene fuente.</p></div>

<h3>Cuál usar</h3>
<div class="table-wrap"><table>
  <tr><th></th><th>VRF-lite</th><th>VPN de capa 3 (BGP/MPLS)</th><th>VXLAN + EVPN</th></tr>
  <tr><td>Qué separa</td><td>Tablas de ruteo</td><td>Tablas de ruteo</td><td>Segmentos de capa 2 (y de capa 3 con VRF)</td></tr>
  <tr><td>Underlay</td><td>Un enlace por VRF</td><td>MPLS (LDP o RSVP)</td><td>Cualquier red IP</td></tr>
  <tr><td>Dónde</td><td>Pocas VRF, pocos routers</td><td>Backbone de proveedor, WAN</td><td>Centro de datos, nube</td></tr>
  <tr><td>Cabecera</td><td>0 (o una etiqueta 802.1Q)</td><td>4 u 8 bytes</td><td>50 bytes</td></tr>
</table></div>

<h2>La captura</h2>
<p>The Ultimate PCAP tiene una sección “VXLAN” (paquetes 34505 a 34588): 42 pings de <code>192.168.10.197</code> a <code>192.168.10.1</code>, encapsulados entre los VTEP <code>172.16.0.140</code> y <code>172.16.0.182</code>. El 34505:</p>
<pre>Ethernet  9e:6e:07:0d:58:03 → 22:b0:45:5e:c8:ed       148 bytes en total
IPv4      172.16.0.140 → 172.16.0.182                <span class="c">los VTEP: el underlay</span>
UDP       4789 → 6343
VXLAN     flag I = 1, VNI 7
Ethernet  14:7d:da:4c:8e:cc (Apple) → 5c:49:79:8e:23:a3 (AVM)   <span class="c">la trama original</span>
IPv4      192.168.10.197 → 192.168.10.1, ICMP echo request</pre>
<ul>
  <li><strong>148 = 98 + 50</strong>: la trama original (14 + 20 + 64) más los 50 de VXLAN.</li>
  <li>Las MAC de adentro son de una notebook y un router hogareño; las de afuera, de los VTEP. Los routers del underlay solo ven 172.16.0.x.</li>
  <li>Una curiosidad: acá el 4789 aparece como puerto de <em>origen</em> en la ida y de destino en la vuelta. RFC 7348 dice que el destino debería ser 4789 y que tiene que poder configurarse, porque hubo implementaciones con otros puertos. Wireshark lo decodifica igual porque reconoce el 4789 en cualquiera de los dos lados.</li>
</ul>

<h2>Comandos</h2>
<pre><span class="c"># Linux: un VTEP con el VNI 7</span>
ip link add vxlan7 type vxlan id 7 dstport 4789 local 172.16.0.140 remote 172.16.0.182
ip link set vxlan7 master br0
bridge fdb show dev vxlan7             <span class="c">qué MAC aprendió detrás de qué VTEP</span>
<span class="c"># FRR con EVPN</span>
leaf1# show bgp l2vpn evpn             <span class="c">rutas tipo 2 y 3</span>
leaf1# show evpn mac vni 7</pre>
<div class="note verificar sin-fuente"><p>Los comandos de VXLAN en Linux y de EVPN en FRR no tienen fuente en la carpeta. Para practicar con routers: <code>VXLAN/vxlan-bridging</code> y <code>EVPN/vxlan-bridging</code> de <a href="https://github.com/ipspace/netlab-examples" target="_blank" rel="noopener">netlab-examples</a>.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>VXLAN agranda la superficie de capa 2.</strong> RFC 7348 (§7) lo dice: antes, para atacar una LAN había que estar en ella; con MAC sobre IP, alcanza con poder mandar UDP al 4789 de un VTEP o unirse a su grupo multicast para inyectar tramas en un segmento ajeno. Los VTEP deben aceptar VXLAN solo de otros VTEP conocidos (ACL sobre el 4789).</li>
  <li><strong>No hay cifrado ni autenticación.</strong> El VNI no es un secreto. Entre centros de datos por redes ajenas, VXLAN va dentro de IPsec o MACsec.</li>
  <li><strong>El sensor tiene que mirar adentro.</strong> Un IDS en el underlay ve UDP entre dos VTEP; lo interesante está en la trama interna. Además, la misma IP interna puede existir en dos VNI distintos: el VNI es parte de la identidad del equipo, como la VRF.</li>
</ul>
<div class="note verificar sin-fuente"><p>VXLAN dentro de IPsec o MACsec como práctica no tiene fuente en la carpeta.</p></div>

<h2>RFC y repaso</h2>
<ul>
  <li><a href="https://www.rfc-editor.org/rfc/rfc7348" target="_blank" rel="noopener">RFC 7348</a>, VXLAN: §3 (el problema), §4.1 y §4.2 (aprendizaje y BUM), §4.3 (MTU), §5 (formato) y §7 (seguridad).</li>
  <li><a href="https://www.rfc-editor.org/rfc/rfc7432" target="_blank" rel="noopener">RFC 7432</a>, BGP MPLS-Based Ethernet VPN: §1, §4 y §7.</li>
  <li>Peterson y Davie, “Perspective: Virtual Networks All the Way Down”.</li>
  <li>La tarea de abajo junta toda la unidad.</li>
</ul>
`,
  quiz: [
    { q: '¿Por qué un proveedor de nube no puede usar solo VLAN para separar clientes?', o: ['Porque son lentas', 'Porque hay solo 4096 y hay que estirar la capa 2 por todo el centro de datos', 'Porque no funcionan con IPv4', 'Porque cifran'], a: 1,
      e: 'El VNI de VXLAN tiene 24 bits: 16 millones.' },
    { q: '¿Qué viaja dentro de un paquete VXLAN?', o: ['Un paquete IP', 'Una trama Ethernet entera', 'Una etiqueta MPLS', 'Solo el VNI'], a: 1,
      e: 'MAC sobre IP: la máquina virtual manda y recibe Ethernet.' },
    { q: 'En la captura, la trama mide 148 bytes y la original 98. ¿De dónde salen los 50?', o: ['Del ICMP', 'Ethernet exterior 14 + IP 20 + UDP 8 + VXLAN 8', 'Del padding', 'De la VLAN'], a: 1,
      e: 'Por eso hay que subir la MTU del underlay.' },
    { q: 'Sin EVPN, ¿cómo aprende un VTEP detrás de qué VTEP está una MAC?', o: ['Por BGP', 'Mirando el tráfico que recibe, como un switch, e inundando lo desconocido por multicast', 'Por DHCP', 'No lo aprende'], a: 1,
      e: 'RFC 7348 §4.1 y §4.2.' },
    { q: '¿Qué anuncia una ruta EVPN de tipo 2?', o: ['Un prefijo IP', 'Una MAC (y su IP) y detrás de qué equipo está', 'Un grupo multicast', 'El RD'], a: 1,
      e: 'MAC/IP Advertisement: el aprendizaje pasa al plano de control.' },
    { q: 'Para separar dos clientes con las mismas direcciones en el backbone MPLS de un proveedor, ¿qué es lo natural?', o: ['VXLAN', 'VPN de capa 3 BGP/MPLS', 'VLAN', 'NAT'], a: 1,
      e: 'VXLAN/EVPN es lo habitual en centros de datos; VRF-lite, para pocas VRF.' },
    { q: 'Según RFC 7348 §7, ¿qué riesgo agrega VXLAN?', o: ['Ninguno', 'Cualquiera que llegue por IP a un VTEP puede intentar inyectar tramas en un segmento de capa 2', 'Rompe TLS', 'Usa demasiados VNI'], a: 1,
      e: 'Se mitiga filtrando el 4789 para que solo hablen VTEP conocidos.' },
  ],
  tarea: {
    titulo: 'Dos clientes con las mismas direcciones sobre un mismo backbone',
    escenario: `<p>Trabajás en un proveedor regional (AS 65000) con un backbone MPLS: <strong>PE1</strong> en Córdoba, <strong>PE2</strong> en Rosario y un router <strong>P1</strong> en el medio. OSPF y LDP ya andan en el núcleo; los loopback son <code>192.0.2.1</code> (PE1), <code>192.0.2.2</code> (PE2) y <code>192.0.2.3</code> (P1).</p>
<p>Entran dos clientes nuevos, los dos con un sitio en cada ciudad y, por casualidad, con el mismo plan de direcciones:</p>
<div class="table-wrap"><table>
  <tr><th>Cliente</th><th>Córdoba (en PE1)</th><th>Rosario (en PE2)</th></tr>
  <tr><td>Farmacia</td><td>10.0.1.0/24</td><td>10.0.2.0/24</td></tr>
  <tr><td>Colegio</td><td>10.0.1.0/24</td><td>10.0.2.0/24</td></tr>
</table></div>
<p>Además, el proveedor ofrece un servicio de respaldo en <code>198.51.100.10</code>, conectado a PE2 en su propia VRF, al que los dos clientes tienen que llegar sin verse entre ellos.</p>
<p>Datos del plano de control: para el loopback de PE2, P1 anunció por LDP la etiqueta <strong>300</strong> y PE2 anunció <strong>3</strong>. PE2 asignó etiqueta VPN <strong>24</strong> a las rutas de Farmacia y <strong>25</strong> a las de Colegio.</p>`,
    entregables: [
      'El diseño de VRF en PE1 y PE2: nombre, RD y route targets de exportación e importación de cada una, incluida la del servicio de respaldo.',
      'Qué rutas tiene cada VRF de PE1 después de que todo converge, y qué sabe P1 de los clientes.',
      'La pila de etiquetas de un paquete de Farmacia de 10.0.1.20 a 10.0.2.30 en cada enlace (PE1→P1 y P1→PE2), y qué hace cada router.',
      'Por qué Farmacia no puede llegar al Colegio, aunque los dos lleguen al respaldo.',
      'Por qué elegís VPN de capa 3 y no VRF-lite ni VXLAN/EVPN para este caso.',
      'Dos riesgos de seguridad del diseño y cómo los controlarías.',
    ],
    criterios: [
      'Una VRF por cliente en cada PE con RD distinto (por ejemplo 65000:1 Farmacia, 65000:2 Colegio, 65000:9 Respaldo). Explico que el RD solo hace únicas las rutas.',
      'RT: Farmacia exporta e importa 65000:100; Colegio 65000:200; las dos importan además 65000:900 (respaldo). Respaldo exporta 65000:900 e importa 65000:100 y 65000:200. Las VRF de clientes no se importan entre sí.',
      'En PE1, la VRF Farmacia tiene 10.0.1.0/24 (conectada) y 10.0.2.0/24 (por BGP desde PE2) y 198.51.100.10; Colegio lo mismo con sus rutas. P1 no sabe nada de clientes: solo loopbacks y enlaces del núcleo.',
      'Pila: PE1→P1 [300 | 24]; P1→PE2 [24] por PHP. PE1 hace push de dos; P1 pop de la de transporte; PE2 saca la 24 y busca en la VRF Farmacia.',
      'Farmacia no llega al Colegio porque ninguna VRF de cliente importa el RT de la otra; el respaldo importa las dos, pero las rutas de una no se reexportan a la otra. Si el respaldo tuviera que contestar a dos 10.0.1.20, lo noto como problema y propongo NAT o direcciones distintas en ese servicio.',
      'Elección: VRF-lite exigiría subinterfaces por cliente en cada enlace (P1 incluido); VXLAN/EVPN es de capa 2 y de centro de datos; la VPN de capa 3 deja el núcleo sin cambios.',
      'Riesgos: un RT de importación de más une clientes (revisión de cambios); el núcleo debe descartar paquetes etiquetados que vengan de los CE (RFC 4364 §13.1); la VPN no cifra (IPsec entre CE si el cliente lo necesita).',
    ],
    solucion: `<p><strong>1. VRF.</strong></p>
<div class="table-wrap"><table>
  <tr><th>VRF</th><th>Dónde</th><th>RD</th><th>Exporta</th><th>Importa</th></tr>
  <tr><td>FARMACIA</td><td>PE1, PE2</td><td>65000:1</td><td>65000:100</td><td>65000:100, 65000:900</td></tr>
  <tr><td>COLEGIO</td><td>PE1, PE2</td><td>65000:2</td><td>65000:200</td><td>65000:200, 65000:900</td></tr>
  <tr><td>RESPALDO</td><td>PE2</td><td>65000:9</td><td>65000:900</td><td>65000:100, 65000:200</td></tr>
</table></div>
<p>El RD puede ser igual en los dos PE para la misma VRF o distinto por PE (más práctico si un día el cliente tiene dos conexiones): lo único que importa es que FARMACIA y COLEGIO no compartan RD, porque sus 10.0.1.0/24 chocarían en BGP. Quién ve a quién lo deciden solo los RT.</p>
<p><strong>2. Tablas.</strong> En PE1, FARMACIA: 10.0.1.0/24 conectada (o aprendida del CE), 10.0.2.0/24 por BGP con siguiente salto 192.0.2.2, y 198.51.100.10 por BGP (RT 65000:900). COLEGIO: lo mismo con sus rutas. La tabla global de PE1 tiene los loopback y los enlaces del núcleo. P1 solo tiene OSPF y LDP: ni una ruta de clientes (RFC 4364 §1.5).</p>
<p><strong>3. Pila.</strong> PE1 recibe el paquete por la interfaz de Farmacia, busca 10.0.2.30 en FARMACIA, encuentra la ruta de PE2 con etiqueta VPN 24 y siguiente salto 192.0.2.2. Pone la 24 y encima la 300 (la que P1 anunció para el loopback de PE2): <code>[300 | 24]</code> en PE1→P1. P1 mira la 300; como PE2 anunció 3 para su loopback, hace pop: <code>[24]</code> en P1→PE2. PE2 ve la 24, sabe que es FARMACIA, la saca, busca 10.0.2.30 en esa VRF y entrega. Un paquete del Colegio hacia la misma dirección viajaría con <code>[300 | 25]</code> y terminaría en otra VRF.</p>
<p><strong>4. Aislamiento.</strong> FARMACIA importa 100 y 900; COLEGIO, 200 y 900. Ninguna importa la otra, así que en FARMACIA no existe ninguna ruta que lleve al Colegio. RESPALDO importa las dos, pero BGP no reexporta lo que importó con otro RT, así que no hace de puente. Queda un problema real que conviene escribir: el respaldo ve dos 10.0.1.0/24 (uno por cliente) y no sabe a cuál contestar. Se resuelve con NAT en el borde de cada cliente hacia el respaldo, o dándole al servicio un rango propio por cliente.</p>
<p><strong>5. Elección.</strong> VRF-lite obligaría a crear subinterfaces y procesos de ruteo de cada cliente en PE1, P1 y PE2, y repetirlo con cada cliente nuevo. VXLAN/EVPN resuelve capa 2 y es lo habitual dentro de un centro de datos; acá los clientes piden ruteo entre sitios. La VPN de capa 3 usa el MPLS que ya existe, el núcleo no cambia y sumar un cliente es configurar dos VRF.</p>
<p><strong>6. Riesgos.</strong> (a) Un error de RT (importar 65000:200 en FARMACIA) une a los dos clientes sin que nada lo avise: los cambios de VRF se revisan y se prueban con un ping que tiene que fallar. (b) Si un PE aceptara paquetes etiquetados desde la interfaz de un CE, un cliente podría mandar <code>[25]</code> y entrar en la VRF del otro: las interfaces hacia clientes no aceptan MPLS (RFC 4364 §13.1). (c) La VPN separa pero no cifra: si el cliente necesita confidencialidad frente al proveedor, IPsec entre sus CE.</p>`,
  },
  sources: [
    { title: 'RFC 7348, Virtual eXtensible Local Area Network (VXLAN)', ref: '30-rfc/rfc7348.txt', url: 'https://www.rfc-editor.org/rfc/rfc7348',
      points: ['§3: límites de STP y de las 4096 VLAN. §4.1: aprendizaje de MAC remota por VTEP. §4.2: BUM por multicast. §4.3: no fragmentar, subir la MTU.', '§5: cabecera de 8 bytes, VNI de 24 bits, UDP 4789 configurable, puerto de origen por hash, checksum en 0. §7: superficie de ataque y ACL.'] },
    { title: 'RFC 7432, BGP MPLS-Based Ethernet VPN', ref: '30-rfc/rfc7432.txt', url: 'https://www.rfc-editor.org/rfc/rfc7432',
      points: ['§1: límites de VPLS. §4: aprendizaje de MAC entre PE por MP-BGP, RD y RT, MPLS o túneles IP. §7: rutas tipo 1 a 4.'] },
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/internetworking_trend.md', url: 'https://book.systemsapproach.org/internetworking/trend.html',
      points: ['“Virtual Networks All the Way Down”: 4096 VLAN, VXLAN como Ethernet en UDP, VNI de 24 bits, puerto 4789, anidamiento. Adaptado con atribución; CC BY 4.0.'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Paquetes 34505–34588 (sección VXLAN): VTEP 172.16.0.140 y 172.16.0.182, VNI 7, 148 bytes, leídos con tshark.'] },
    { title: 'RFC 4364, BGP/MPLS IP VPNs', ref: '30-rfc/rfc4364.txt', url: 'https://www.rfc-editor.org/rfc/rfc4364',
      points: ['Para la tarea: RD, RT, etiqueta VPN y §13.1.'] },
  ],
};
