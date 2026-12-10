// Unidad 10, lección 1. Adaptado de L. Peterson y B. Davie, Computer Networks: A Systems Approach (§3.3.9 "Virtual
// Networks and Tunnels"; CC BY 4.0): túnel IP como enlace virtual, tabla de R1 con interfaz virtual, para qué sirven y
// sus costos. Captura: The Ultimate PCAP (J. Weber), paquetes 20741–20752 leídos con tshark. RFC 2784 (GRE) no está en la
// carpeta. Lab propio con namespaces.
export const gre = {
  id: 'gre',
  unidad: 10,
  title: 'Túneles y GRE',
  keywords: 'tunel tunnel gre generic routing encapsulation protocolo 47 encapsular ip en ip interfaz virtual tunnel0 tunnel source destination overlay underlay mtu 1476 fragmentacion keepalive gre sobre ipsec vpn sitio a sitio namespaces ip tunnel',
  tldr: 'Un túnel mete un paquete entero dentro de otro paquete IP dirigido al otro extremo. Para la red del medio es un paquete más; para los dos routers de las puntas es un enlace directo. GRE es la forma más común de hacerlo: agrega una cabecera IP (protocolo 47) y 4 bytes propios. Sirve para unir sitios con direcciones privadas, pasar protocolos que la red del medio no conoce o correr un protocolo de ruteo encima. No cifra nada.',
  goals: [
    'Explicar qué es un túnel y qué ve cada router del camino.',
    'Leer en una captura las dos cabeceras IP de un paquete GRE.',
    'Calcular la MTU que queda dentro de un túnel GRE.',
    'Levantar un túnel GRE entre dos namespaces y verlo con tcpdump.',
  ],
  body: `
<h2>El problema</h2>
<p>Una empresa tiene dos sucursales: <code>10.1.0.0/24</code> y <code>10.2.0.0/24</code>. Las dos salen a Internet, pero Internet no sabe llegar a direcciones privadas: un paquete de <code>10.1.0.5</code> a <code>10.2.0.9</code> se descarta en el primer router del proveedor. Hace falta que los dos routers de borde se vean como si tuvieran un cable directo entre ellos, aunque en el medio haya diez redes que no saben nada de la empresa.</p>

<h2>Cómo funciona</h2>
<h3>Un enlace virtual</h3>
<p>Peterson y Davie lo explican así: un <strong>túnel IP</strong> es un enlace punto a punto virtual entre dos nodos separados por cualquier cantidad de redes. Se crea en el router de entrada dándole la dirección IP del router del otro extremo. Cada vez que el router de entrada manda un paquete por ese enlace virtual, lo <strong>encapsula</strong> dentro de otro datagrama IP: origen, él mismo; destino, el otro extremo.</p>
<p>En la tabla de reenvío del router de entrada, el túnel es una interfaz más:</p>
<div class="table-wrap"><table>
  <tr><th>Red</th><th>Siguiente salto</th></tr>
  <tr><td>10.1.0.0/24 (la LAN propia)</td><td>Interfaz 0</td></tr>
  <tr><td>10.2.0.0/24 (la otra sucursal)</td><td><strong>Interfaz virtual 0</strong> (el túnel)</td></tr>
  <tr><td>Por defecto</td><td>Interfaz 1 (hacia Internet)</td></tr>
</table></div>
<p>Un paquete hacia <code>10.2.0.9</code> sale por la interfaz virtual: el router le agrega la cabecera IP dirigida al otro extremo y lo vuelve a procesar como si recién hubiera llegado. Ese destino es público, así que sale por la ruta por defecto. Para Internet es un paquete normal. El router del otro extremo ve su propia dirección, saca la cabecera exterior, encuentra el paquete original y lo reenvía a su LAN.</p>
<p>A la red que lleva los paquetes exteriores se la llama <strong>underlay</strong>; a la red virtual que forman los túneles, <strong>overlay</strong>. La idea se repite en toda la unidad.</p>

<h3>Para qué sirve</h3>
<ul>
  <li>Unir sitios con direcciones privadas a través de una red pública.</li>
  <li>Pasar algo que la red del medio no soporta: multicast, un protocolo de ruteo (OSPF entre las dos sucursales, por encima del túnel), incluso protocolos que no son IP.</li>
  <li>Forzar que un paquete llegue a un lugar aunque su cabecera original diga otra cosa.</li>
  <li>Con cifrado encima, un enlace privado de verdad sobre una red pública. El túnel solo no lo es.</li>
</ul>

<h3>GRE</h3>
<p><strong>GRE</strong> (<em>Generic Routing Encapsulation</em>) es el formato de túnel más usado entre routers. La cabecera IP exterior lleva <strong>protocolo 47</strong>, y después viene una cabecera GRE mínima de 4 bytes: unos bits de opciones y el tipo de lo que va adentro, con los mismos códigos que Ethernet (<code>0x0800</code> para IPv4). Por eso es “genérico”: adentro puede ir casi cualquier cosa.</p>
<div class="note verificar sin-fuente"><p>RFC 2784 (GRE) no está en la carpeta. El protocolo 47, los 4 bytes y el tipo 0x0800 están comprobados en la captura de abajo; las opciones de la cabecera (clave, número de secuencia), no.</p></div>

<h3>Lo que cuesta</h3>
<p>Peterson y Davie lo resumen: el túnel alarga los paquetes (malo para los chicos), puede obligar a fragmentar, les da más trabajo a los routers de las puntas y suma configuración que alguien tiene que mantener. En números: GRE sobre IPv4 agrega 20 + 4 = <strong>24 bytes</strong>. Si el underlay tiene MTU 1500, adentro del túnel caben 1476. Un equipo que no lo sepa y mande paquetes de 1500 con DF prendido no pasa, y el síntoma clásico es “el ping anda pero las páginas grandes se cuelgan” (lo viste en la unidad 2 con la fragmentación).</p>

<h2>La captura</h2>
<p>The Ultimate PCAP tiene un túnel GRE entre <code>172.16.23.2</code> y <code>192.168.47.1</code> (paquetes 20741 a 20752). El 20749 es un ping que viaja por adentro:</p>
<pre>Ethernet II                         98 bytes en total
IPv4  172.16.23.2 → 192.168.47.1    protocolo 47 (GRE), TTL 255, largo 84
GRE   flags 0x0000, tipo 0x0800 (IPv4)                     <span class="c">4 bytes</span>
IPv4  172.23.11.56 → 192.168.42.11                       <span class="c">el paquete original, TTL 127</span>
ICMP  Echo request</pre>
<p>El largo exterior (84) es 20 de la IP exterior, 4 de GRE y los 60 del paquete original. Los routers del medio solo miran la primera cabecera IP; las direcciones de adentro, <code>172.23.11.56</code> y <code>192.168.42.11</code>, no tienen por qué ser alcanzables desde el underlay.</p>
<p>Los paquetes 20741 a 20748 son más raros: GRE con tipo <code>0x0000</code> dentro de GRE. Es el <strong>keepalive</strong> de GRE que usan los routers Cisco: el extremo arma un paquete GRE dirigido a sí mismo, lo mete dentro de otro dirigido al otro extremo y lo manda. El otro lo desencapsula, encuentra un paquete para el primero y lo reenvía. Si vuelve, el túnel anda. Wireshark lo marca como “Possible GRE keepalive packet”.</p>
<div class="note verificar sin-fuente"><p>El mecanismo de keepalive de GRE se deduce de la captura y del rótulo de Wireshark; no hay documentación de Cisco sobre él en la carpeta.</p></div>

<h2>Comandos</h2>
<pre><span class="c"># Linux (lo vas a usar en el lab)</span>
ip tunnel add gre1 mode gre local 192.0.2.2 remote 198.51.100.2 ttl 255
ip addr add 172.16.0.1/30 dev gre1
ip link set gre1 up
ip route add 10.2.0.0/24 dev gre1

<span class="c"># IOS</span>
R1(config)# interface Tunnel0
R1(config-if)# ip address 172.16.0.1 255.255.255.252
R1(config-if)# tunnel source GigabitEthernet0/0
R1(config-if)# tunnel destination 198.51.100.2
R1(config)# ip route 10.2.0.0 255.255.255.0 Tunnel0
R1# show interfaces Tunnel0</pre>
<div class="note verificar"><p>La sintaxis IOS del túnel no tiene fuente en la carpeta: comprobala en Packet Tracer (el lab de Jeremy del día 53 arma exactamente esto). Los comandos de Linux se prueban en el lab.</p></div>
<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>GRE no cifra.</strong> En la captura se lee el ping de adentro como si no hubiera túnel. Entre sitios se usa GRE sobre IPsec (lo viste en la unidad 6): GRE da la interfaz y el ruteo, IPsec la confidencialidad.</li>
  <li><strong>Un túnel es un agujero en el firewall si nadie lo mira.</strong> El firewall del borde ve protocolo 47 entre dos IP y nada más; lo de adentro se mete en la red interna sin pasar por sus reglas. Un túnel GRE (u otro) hacia una IP desconocida es un indicador clásico de exfiltración o de acceso persistente.</li>
  <li><strong>Para analizar, hay que desencapsular.</strong> Un IDS que no entienda GRE ve solo la cabecera exterior. Wireshark, Zeek y Suricata decodifican GRE, pero conviene confirmar que el sensor lo haga y alertar sobre protocolo 47 donde no se espera.</li>
</ul>
<div class="note verificar sin-fuente"><p>Que GRE sin cifrar se use para exfiltración y la decodificación de GRE en Zeek y Suricata no tienen fuente en la carpeta.</p></div>

<h2>RFC y repaso</h2>
<ul>
  <li>Peterson y Davie, <em>Computer Networks: A Systems Approach</em>, §3.3.9 “Virtual Networks and Tunnels”.</li>
  <li>RFC 2784 (GRE) no está en la carpeta: <a href="https://www.rfc-editor.org/rfc/rfc2784" target="_blank" rel="noopener">rfc-editor.org/rfc/rfc2784</a>.</li>
  <li>Para practicar en Packet Tracer: el lab de túneles GRE del curso CCNA de Jeremy’s IT Lab (día 53).</li>
</ul>
`,
  lab: {
    titulo: 'Un túnel GRE entre dos sucursales con namespaces',
    herramienta: 'Linux (namespaces, ip tunnel, tcpdump)',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Armás dos sucursales y un “Internet” en el medio que no sabe nada de redes privadas. Primero comprobás que las LAN no se ven; después levantás un túnel GRE y mirás desde el medio qué viaja. Necesitás <code>iproute2</code> (con el módulo <code>ip_gre</code> del kernel), <code>ping</code> y <code>tcpdump</code>.</p>`,
    topologia: `  [ sa ]  192.0.2.2 ──── 192.0.2.1 [ isp ] 198.51.100.1 ──── 198.51.100.2 [ sb ]
  lo 10.1.0.1/24                                                  lo 10.2.0.1/24
         └──────────── gre1 172.16.0.1/30 ═══ 172.16.0.2/30 gre1 ────────────┘`,
    pasos: [
      { titulo: 'Armar la red', html: `<pre>sudo ip netns add sa; sudo ip netns add isp; sudo ip netns add sb
sudo ip link add a-isp netns sa type veth peer name isp-a netns isp
sudo ip link add b-isp netns sb type veth peer name isp-b netns isp
sudo ip -n sa addr add 192.0.2.2/24 dev a-isp
sudo ip -n isp addr add 192.0.2.1/24 dev isp-a
sudo ip -n isp addr add 198.51.100.1/24 dev isp-b
sudo ip -n sb addr add 198.51.100.2/24 dev b-isp
sudo ip -n sa addr add 10.1.0.1/24 dev lo; sudo ip -n sb addr add 10.2.0.1/24 dev lo
for n in sa isp sb; do sudo ip -n $n link set lo up; done
sudo ip -n sa link set a-isp up; sudo ip -n sb link set b-isp up
sudo ip -n isp link set isp-a up; sudo ip -n isp link set isp-b up
sudo ip netns exec isp sysctl -w net.ipv4.ip_forward=1
sudo ip -n sa route add default via 192.0.2.1
sudo ip -n sb route add default via 198.51.100.1</pre>` },
      { titulo: 'Sin túnel', html: `<pre>sudo ip netns exec sa ping -c 2 198.51.100.2              <span class="c">las direcciones "públicas" se ven</span>
sudo ip netns exec sa ping -c 2 -I 10.1.0.1 10.2.0.1       <span class="c">las LAN no</span></pre>
<p>¿Por qué falla el segundo? Mirá <code>sudo ip -n isp route</code>: ¿qué rutas tiene el “Internet”?</p>` },
      { titulo: 'Levantar el túnel', html: `<pre>sudo ip -n sa tunnel add gre1 mode gre local 192.0.2.2 remote 198.51.100.2 ttl 255
sudo ip -n sa addr add 172.16.0.1/30 dev gre1; sudo ip -n sa link set gre1 up
sudo ip -n sa route add 10.2.0.0/24 dev gre1
sudo ip -n sb tunnel add gre1 mode gre local 198.51.100.2 remote 192.0.2.2 ttl 255
sudo ip -n sb addr add 172.16.0.2/30 dev gre1; sudo ip -n sb link set gre1 up
sudo ip -n sb route add 10.1.0.0/24 dev gre1
sudo ip netns exec sa ping -c 2 -I 10.1.0.1 10.2.0.1</pre>
<p>Ahora anda, sin tocar el “Internet”. Mirá <code>sudo ip -n sa route</code> y <code>sudo ip -n sa link show gre1</code>: ¿qué MTU tiene la interfaz del túnel?</p>` },
      { titulo: 'Mirar desde el medio', html: `<pre><span class="c"># terminal 1</span>
sudo ip netns exec isp tcpdump -ni isp-a -v
<span class="c"># terminal 2</span>
sudo ip netns exec sa ping -c 1 -I 10.1.0.1 10.2.0.1</pre>
<p>¿Qué direcciones ve el router del medio en la cabecera exterior? ¿Qué protocolo? ¿Se ven las direcciones de adentro y el contenido del ping?</p>` },
      { titulo: 'La MTU del túnel', html: `<pre>sudo ip netns exec sa ping -c 1 -M do -s 1448 -I 10.1.0.1 10.2.0.1
sudo ip netns exec sa ping -c 1 -M do -s 1449 -I 10.1.0.1 10.2.0.1</pre>
<p>¿Cuál pasa? Explicá el número con la MTU del underlay y lo que agrega GRE. Al terminar:</p>
<pre>for n in sa isp sb; do sudo ip netns del $n; done</pre>` },
    ],
    verificacion: `<pre>ping -I 10.1.0.1 10.2.0.1   <span class="c">falla sin túnel, anda con túnel</span>
ip link show gre1          <span class="c">mtu 1476</span>
tcpdump en isp             <span class="c">192.0.2.2 > 198.51.100.2: GREv0 ... 10.1.0.1 > 10.2.0.1: ICMP echo request</span>
ping -M do -s 1448 / 1449  <span class="c">1448 pasa, 1449 no</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> El “Internet” solo conoce sus dos redes conectadas (192.0.2.0/24 y 198.51.100.0/24). Un paquete hacia 10.2.0.1 llega a <code>isp</code> por la ruta por defecto de <code>sa</code> y ahí no tiene ruta: se descarta (y <code>isp</code> responde con ICMP de red inalcanzable).</p>
<p><strong>Paso 3.</strong> En <code>sa</code>, la ruta a 10.2.0.0/24 apunta a <code>gre1</code>, la interfaz virtual. El paquete se encapsula hacia 198.51.100.2, que <code>isp</code> sí sabe alcanzar. <code>gre1</code> tiene MTU 1476: 1500 de la veth menos 24 (20 de la IP exterior y 4 de GRE).</p>
<p><strong>Paso 4.</strong> tcpdump muestra una cabecera exterior 192.0.2.2 → 198.51.100.2 con GRE (protocolo 47) y, adentro, 10.1.0.1 → 10.2.0.1 ICMP echo request, legible. El túnel no cifra: el que está en el medio ve todo.</p>
<p><strong>Paso 5.</strong> Pasa 1448 y falla 1449. Con <code>-s 1448</code> el paquete interno mide 1448 + 8 (ICMP) + 20 (IP) = 1476, justo la MTU del túnel; con 1449 mide 1477 y, como <code>-M do</code> prohíbe fragmentar, <code>ping</code> avisa que el mensaje es demasiado largo (MTU 1476).</p>`,
    jeremy: [{ curso: 'CCNA', dia: 'Day 53', tema: 'GRE Tunnels' }],
  },
  quiz: [
    { q: '¿Qué hace el router de entrada de un túnel IP?', o: ['Cifra el paquete', 'Mete el paquete entero dentro de otro datagrama IP dirigido al otro extremo', 'Cambia la dirección de destino', 'Lo fragmenta siempre'], a: 1,
      e: 'Encapsular: el paquete original viaja como datos del exterior.' },
    { q: '¿Qué ven los routers del medio de un túnel GRE?', o: ['Las direcciones del paquete original', 'Solo la cabecera IP exterior: entre los dos extremos, protocolo 47', 'Nada', 'Una etiqueta MPLS'], a: 1,
      e: 'Para ellos es un paquete más entre dos direcciones públicas.' },
    { q: 'Underlay con MTU 1500 y túnel GRE sobre IPv4. ¿Cuánto cabe adentro?', o: ['1500', '1476', '1480', '1450'], a: 1,
      e: '20 bytes de IP exterior + 4 de GRE = 24.' },
    { q: 'En la captura, el paquete 20749 mide 84 bytes de IP exterior. ¿De dónde sale?', o: ['84 de datos', '20 de IP exterior + 4 de GRE + 60 del paquete original', 'Es el MTU', '64 + 20'], a: 1,
      e: 'Adentro va el ping completo de 60 bytes.' },
    { q: '¿GRE cifra el tráfico?', o: ['Sí, con AES', 'No: hace falta IPsec (GRE sobre IPsec) para la confidencialidad', 'Solo los keepalive', 'Sí, si se usa clave'], a: 1,
      e: 'En la captura y en el lab el ping de adentro se lee entero.' },
    { q: '¿Para qué sirve correr OSPF por encima de un túnel GRE entre dos sucursales?', o: ['Para nada', 'Para que las LAN de cada sucursal se aprendan por el túnel como si hubiera un cable directo', 'Para cifrar', 'Para que Internet aprenda las redes privadas'], a: 1,
      e: 'GRE lleva multicast, así que un protocolo de ruteo puede correr encima.' },
    { q: 'Un firewall de borde ve protocolo 47 hacia una IP desconocida. ¿Por qué preocupa?', o: ['No preocupa', 'Puede ser un túnel que mete o saca tráfico sin pasar por las reglas que miran lo de adentro', 'Es un ping', 'Es DNS'], a: 1,
      e: 'Un túnel no autorizado es un camino por fuera del control.' },
  ],
  sources: [
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/internetworking_basic-ip.md', url: 'https://book.systemsapproach.org/internetworking/basic-ip.html',
      points: ['§3.3.9 “Virtual Networks and Tunnels”: el túnel como enlace virtual, la interfaz virtual en la tabla de reenvío, para qué sirven los túneles y lo que cuestan. Adaptado con atribución; CC BY 4.0.'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Paquetes 20741–20752: túnel GRE entre 172.16.23.2 y 192.168.47.1, ping encapsulado y keepalive, leídos con tshark.'] },
  ],
};
