// Unidad 6, lección 3. Sin fuente conceptual para las funciones de switch de Cisco (solo el temario CCNA 4.7): todo con
// aviso. RFC 2131 §7 (DHCP sin autenticación) y RFC 826 (ARP acepta lo que llega). DHCP con relay de The Ultimate PCAP.
export const seguridadL2 = {
  id: 'seguridad-l2',
  unidad: 6,
  title: 'Seguridad de capa 2: port security, DHCP snooping, DAI y storm control',
  keywords: 'seguridad capa 2 l2 port security switchport port-security maximum sticky violation shutdown restrict protect err-disabled dhcp snooping trust untrusted binding tabla servidor dhcp falso rogue dai dynamic arp inspection arp spoofing envenenamiento storm control broadcast mac flooding ra guard',
  tldr: 'El switch es el primer lugar donde se puede frenar a un equipo que miente: port security limita qué MAC entran por cada puerto, DHCP snooping deja hablar como servidor DHCP solo a los puertos confiables y anota quién recibió qué IP, y DAI usa esa tabla para descartar ARP falsos. Storm control corta las tormentas de broadcast.',
  goals: [
    'Relacionar cada ataque de capa 2 con la función del switch que lo frena.',
    'Configurar port security y entender sus modos de violación.',
    'Configurar DHCP snooping y DAI, y saber qué puertos son confiables.',
    'Aplicar una ACL extendida y proteger las VTY en el mismo lab de Packet Tracer.',
  ],
  body: `
<h2>El problema</h2>
<p>Los protocolos de capa 2 confían en todos. ARP acepta respuestas que nadie pidió y actualiza su caché (lo viste en la lección de ARP y en su juego). DHCP no tiene autenticación: RFC 2131 lo admite en su §7, y cualquiera que conteste primero decide el gateway de la víctima. Un switch aprende cualquier MAC que le llegue. Y todo eso pasa <strong>dentro</strong> de la VLAN, donde el firewall y las ACL del router no ven nada. El único equipo que está en el medio es el switch.</p>

<h2>Cómo funciona</h2>
<div class="table-wrap"><table>
  <thead><tr><th>Ataque o falla</th><th>Qué pasa</th><th>Qué lo frena</th></tr></thead>
  <tbody>
    <tr><td>Inundar de MAC falsas</td><td>La tabla MAC se llena y el switch inunda todo como un hub: el atacante ve el tráfico ajeno</td><td>Port security</td></tr>
    <tr><td>Un equipo no autorizado</td><td>Alguien enchufa su notebook o un switch propio en una boca de la pared</td><td>Port security (y 802.1X)</td></tr>
    <tr><td>Servidor DHCP falso</td><td>Reparte un gateway y un DNS del atacante: hombre en el medio</td><td>DHCP snooping</td></tr>
    <tr><td>Agotar el pool de DHCP</td><td>Miles de pedidos con MAC inventadas dejan sin direcciones a los demás</td><td>DHCP snooping con límite de pedidos y port security</td></tr>
    <tr><td>ARP falso</td><td>“La IP del gateway está en mi MAC”: el tráfico pasa por el atacante</td><td>DAI</td></tr>
    <tr><td>Tormenta de broadcast</td><td>Un bucle o una placa enloquecida satura la VLAN</td><td>Storm control (y STP)</td></tr>
    <tr><td>Router Advertisement falso</td><td>Lo mismo que un DHCP falso, en IPv6</td><td>RA guard (unidad 4)</td></tr>
  </tbody>
</table></div>

<h3>Port security</h3>
<p>Limita cuántas MAC pueden aparecer en un puerto de acceso y, opcionalmente, cuáles. Las MAC permitidas se escriben a mano o se aprenden con <strong>sticky</strong> (la primera que aparece queda guardada en la configuración). Si aparece una de más, hay una <strong>violación</strong> y el switch hace una de tres cosas:</p>
<ul>
  <li><strong>shutdown</strong> (por defecto): apaga el puerto (estado <em>err-disabled</em>) y hay que levantarlo a mano o con recuperación automática.</li>
  <li><strong>restrict</strong>: descarta las tramas de la MAC de más, suma un contador y avisa por syslog.</li>
  <li><strong>protect</strong>: las descarta sin avisar.</li>
</ul>

<h3>DHCP snooping</h3>
<p>Divide los puertos en <strong>confiables</strong> (hacia el servidor DHCP o el router que hace de relay, y los enlaces entre switches) y <strong>no confiables</strong> (todo lo demás). En un puerto no confiable, el switch descarta los mensajes que solo manda un servidor (Offer, Ack, Nak): un servidor falso enchufado en una boca de usuario no llega a nadie. Además mira los Ack que pasan y arma la <strong>tabla de bindings</strong>: MAC, IP, VLAN, puerto y lease de cada cliente. Puede limitar cuántos mensajes DHCP por segundo acepta cada puerto, contra el agotamiento del pool.</p>

<h3>DAI (Dynamic ARP Inspection)</h3>
<p>En los puertos no confiables, revisa cada ARP contra la tabla de DHCP snooping: si la pareja IP–MAC no está ahí, lo descarta. Un atacante que diga “soy el gateway” no tiene esa entrada y su ARP no pasa. Los equipos con IP fija (servidores, impresoras) necesitan una entrada estática, o DAI también los bloquea.</p>

<h3>Storm control</h3>
<p>Fija un máximo de tráfico broadcast (o multicast, o unicast desconocido) por puerto, como porcentaje del ancho de banda o en paquetes por segundo. Si se supera, descarta el excedente o apaga el puerto.</p>
<div class="note verificar"><p>Port security, DHCP snooping, DAI y storm control son funciones de los switches de Cisco (y de otros fabricantes con otros nombres) y no tienen fuente conceptual en la carpeta, solo el tema 4.7 del temario CCNA: valores por defecto, modos de violación y comportamiento, a verificar en Packet Tracer. La inundación de MAC tampoco tiene fuente en la carpeta; el servidor DHCP falso y el agotamiento del pool sí: RFC 2131 §7.</p></div>

<h2>La captura</h2>
<p>¿Qué anotaría DHCP snooping? En The Ultimate PCAP (Johannes Weber), un cliente con MAC <code>00:e0:4c:68:7b:db</code> pide por relay una dirección (paquetes 49164 a 49179):</p>
<pre>49164  cliente 0.0.0.0 → broadcast   Request de 192.168.3.20 (la que tenía en otra red)
49165  3c:fa:30:04:91:14 (router)    NAK, servidor 192.168.3.53, desde 192.168.51.1
49166  cliente                       Discover
49177  router                        Offer 192.168.51.97
49178  cliente                       Request 192.168.51.97
49179  router                        ACK 192.168.51.97</pre>
<ul>
  <li>El ACK le daría al switch la entrada de binding: <code>00:e0:4c:68:7b:db</code> ↔ <code>192.168.51.97</code>, en la VLAN y el puerto por donde llegó el cliente.</li>
  <li>Todos los mensajes de servidor (NAK, Offer, ACK) llegan con la MAC del router, que hace de relay para el servidor 192.168.3.53: el puerto hacia el router es el que tiene que ser <strong>confiable</strong>. Si se olvida, DHCP snooping descarta las respuestas legítimas y nadie recibe dirección.</li>
  <li>Con DAI, un ARP que diga “192.168.51.97 está en otra MAC” se descartaría, porque no coincide con el binding.</li>
</ul>

<h2>Comandos</h2>
<pre><span class="c">Port security en los puertos de usuarios</span>
SW1(config)# interface range f0/1 - 2
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport port-security
SW1(config-if-range)# switchport port-security maximum 1
SW1(config-if-range)# switchport port-security mac-address sticky
SW1(config-if-range)# switchport port-security violation restrict
SW1# show port-security interface f0/1
SW1# show port-security address

<span class="c">DHCP snooping</span>
SW1(config)# ip dhcp snooping
SW1(config)# ip dhcp snooping vlan 10
SW1(config)# no ip dhcp snooping information option     <span class="c">si el router no acepta la opción 82</span>
SW1(config)# interface g0/1
SW1(config-if)# ip dhcp snooping trust                   <span class="c">hacia el router</span>
SW1(config)# interface range f0/1 - 24
SW1(config-if-range)# ip dhcp snooping limit rate 10
SW1# show ip dhcp snooping binding

<span class="c">DAI</span>
SW1(config)# ip arp inspection vlan 10
SW1(config)# interface g0/1
SW1(config-if)# ip arp inspection trust
SW1# show ip arp inspection statistics vlan 10

<span class="c">Storm control y recuperación</span>
SW1(config-if)# storm-control broadcast level 5.00
SW1(config)# errdisable recovery cause psecure-violation
SW1(config)# errdisable recovery interval 300</pre>
<div class="note verificar"><p>Comandos de IOS a verificar en Packet Tracer (algunas versiones no tienen DAI ni storm control).</p></div>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Las violaciones son alertas.</strong> Un mensaje de violación de port security o un puerto en <em>err-disabled</em> dice “alguien enchufó algo que no debía”. Lo mismo un DHCP descartado en un puerto no confiable: hay un servidor DHCP donde no debería haberlo.</li>
  <li><strong>La tabla de bindings es evidencia.</strong> MAC, IP, VLAN, puerto y hora: con ella se llega de una IP en una alerta a la boca de la pared donde está el equipo.</li>
  <li><strong>Lo que no se protege.</strong> Estas funciones se configuran puerto por puerto y VLAN por VLAN. El switch que alguien agregó “por un rato”, la VLAN nueva sin DHCP snooping o el puerto marcado confiable de más son los huecos por donde pasa el ataque.</li>
</ul>
<div class="note verificar sin-fuente"><p>Los mensajes de syslog de estas funciones y su uso en un SOC no tienen fuente en la carpeta.</p></div>

<h2>Para leer más</h2>
<p>Estas funciones no tienen RFC: son de los switches. El temario CCNA v2.0 las pide como tema 4.7 (DHCP snooping, DAI, storm control, RA guard y port security). El porqué está en las RFC de los protocolos que protegen: RFC 2131 §7 (DHCP no autentica ni al cliente ni al servidor) y RFC 826 (un equipo actualiza su tabla ARP con lo que recibe, aunque no lo haya pedido).</p>
`,
  lab: {
    titulo: 'ACL y seguridad de capa 2 en Packet Tracer',
    herramienta: 'Packet Tracer',
    verificar: true,
    enunciado: `<p>Una LAN con dos PC, un “intruso” que levanta su propio servidor DHCP y un router que da DHCP y llega a un servidor. Protegés los puertos del switch, frenás el DHCP falso, prendés DAI, filtrás el acceso al servidor con una ACL extendida y limitás quién entra por SSH al router.</p>`,
    topologia: `PC-A (f0/1)   PC-B (f0/2)   Intruso: Server con DHCP (f0/3)
        \\            |            /
                   SW1  VLAN 10
                    │ g0/1
                   G0/0 192.168.10.1/24 (DHCP)
                    R1
                   G0/1 10.0.50.1/24
                    │
               Srv 10.0.50.10 (web)`,
    pasos: [
      { titulo: 'La red base', html: `<p>Todos los puertos de SW1 en la VLAN 10 (o en la 1, si preferís no crear VLAN). En R1, las direcciones y un pool DHCP para 192.168.10.0/24 con gateway .1. Srv con 10.0.50.10, gateway .1 y el servicio HTTP prendido. PC-A y PC-B en DHCP: que naveguen a <code>http://10.0.50.10</code>.</p>` },
      { titulo: 'El servidor DHCP falso', html: `<p>En el Intruso, prendé el servicio DHCP con un pool 192.168.10.0/24 que dé como gateway y DNS la IP del propio Intruso (por ejemplo, 192.168.10.250, fija). En PC-B, pedí dirección de nuevo varias veces. Antes de mirar: ¿de quién puede recibirla? ¿Qué pasa con su navegación si gana el Intruso?</p>` },
      { titulo: 'DHCP snooping', html: `<pre>SW1(config)# ip dhcp snooping
SW1(config)# ip dhcp snooping vlan 10
SW1(config)# no ip dhcp snooping information option
SW1(config)# interface g0/1
SW1(config-if)# ip dhcp snooping trust</pre>
<p>Repetí el pedido en PC-B. Mirá <code>show ip dhcp snooping binding</code>. ¿Qué pasaría si te olvidás del <code>trust</code> en g0/1?</p>` },
      { titulo: 'DAI', html: `<pre>SW1(config)# ip arp inspection vlan 10
SW1(config)# interface g0/1
SW1(config-if)# ip arp inspection trust</pre>
<p>Ponele a PC-A una IP fija (192.168.10.200, gateway .1) y probá un ping al gateway. Antes de mirar: ¿anda? ¿Por qué? Volvé a ponerla en DHCP.</p>` },
      { titulo: 'Port security', html: `<pre>SW1(config)# interface range f0/1 - 2
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport port-security
SW1(config-if-range)# switchport port-security maximum 1
SW1(config-if-range)# switchport port-security mac-address sticky</pre>
<p>Generá tráfico desde PC-A y PC-B. Después desconectá PC-A y conectá en f0/1 una PC nueva. ¿Qué estado muestra el puerto? Mirá <code>show port-security interface f0/1</code> y <code>show running-config interface f0/1</code>.</p>` },
      { titulo: 'ACL extendida y VTY', html: `<pre>R1(config)# ip access-list extended LAN-A-SRV
R1(config-ext-nacl)# 10 permit tcp 192.168.10.0 0.0.0.255 host 10.0.50.10 eq 80
R1(config-ext-nacl)# 20 deny icmp 192.168.10.0 0.0.0.255 host 10.0.50.10
R1(config-ext-nacl)# 30 permit ip any any
R1(config)# interface g0/0
R1(config-if)# ip access-group LAN-A-SRV in

R1(config)# ip domain-name lab.local
R1(config)# crypto key generate rsa modulus 2048
R1(config)# username admin secret Cl4ve-Lab
R1(config)# access-list 5 permit host 10.0.50.10
R1(config)# line vty 0 4
R1(config-line)# login local
R1(config-line)# transport input ssh
R1(config-line)# access-class 5 in</pre>
<p>Desde PC-B: ¿anda la web de Srv? ¿Y el ping? ¿Y <code>ssh -l admin 192.168.10.1</code>? Mirá <code>show access-lists</code>.</p>` },
    ],
    verificacion: `<pre>SW1# show ip dhcp snooping binding         <span class="c">una línea por PC, con MAC, IP, VLAN y puerto</span>
SW1# show port-security interface f0/1      <span class="c">Secure-shutdown y un contador de violaciones después del paso 5</span>
R1# show access-lists                       <span class="c">coincidencias en las líneas 10 y 20</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> PC-B se queda con el primer Offer que le llega, sea del router o del Intruso. Si gana el Intruso, PC-B tiene como gateway al Intruso, que no rutea: no navega (y si ruteara, vería todo su tráfico).</p>
<p><strong>Paso 3.</strong> Los Offer del Intruso entran por f0/3, un puerto no confiable, y SW1 los descarta: PC-B solo recibe del router. La tabla de bindings muestra la MAC de cada PC con su IP, la VLAN y el puerto. Sin <code>trust</code> en g0/1, también se descartarían los Offer del router y nadie recibiría dirección.</p>
<p><strong>Paso 4.</strong> El ping falla: PC-A con IP fija no está en la tabla de bindings, así que DAI descarta su ARP (ni siquiera puede averiguar la MAC del gateway). Para equipos con IP fija hace falta una entrada estática.</p>
<p><strong>Paso 5.</strong> Con sticky, cada puerto guardó la MAC de su PC en la configuración. La PC nueva es una segunda MAC: violación en modo shutdown (el de por defecto), puerto en <em>err-disabled</em>. Se levanta con <code>shutdown</code> y <code>no shutdown</code> (después de sacar la PC intrusa), o con recuperación automática.</p>
<p><strong>Paso 6.</strong> La web anda (línea 10), el ping al servidor no (línea 20), y el resto del tráfico pasa por la 30. El SSH desde PC-B falla aunque el usuario y la clave sean correctos: la ACL 5 de las VTY solo deja entrar desde 10.0.50.10. Sin la línea 30, todo lo que no sea web hacia Srv (incluido el DNS o un ping a cualquier otro lado) caería en el deny implícito.</p>`,
    jeremy: [{ curso: 'CCNA', dia: 'Day 35', tema: 'ACL extendidas' }, { curso: 'CCNA', dia: 'Day 42', tema: 'SSH' }, { curso: 'CCNA', dia: 'Day 49', tema: 'port security' }, { curso: 'CCNA', dia: 'Day 50', tema: 'DHCP snooping' }, { curso: 'CCNA', dia: 'Day 51', tema: 'DAI' }],
  },
  quiz: [
    { q: 'Un atacante enchufa un servidor DHCP en una boca de usuario. ¿Qué función lo frena?', o: ['Port security', 'DHCP snooping: descarta los mensajes de servidor en puertos no confiables', 'DAI', 'Storm control'], a: 1,
      e: 'Los Offer y Ack solo se aceptan por puertos confiables.' },
    { q: 'Prendiste DHCP snooping y ahora ninguna PC recibe dirección. ¿Qué te olvidaste?', o: ['El pool del router', 'Marcar como confiable el puerto hacia el router o el servidor DHCP', 'Prender DAI', 'Port security'], a: 1,
      e: 'Sin trust, las respuestas legítimas también se descartan.' },
    { q: '¿De dónde saca DAI las parejas IP–MAC válidas?', o: ['De la tabla ARP del router', 'De la tabla de bindings de DHCP snooping (y de entradas estáticas)', 'Del DNS', 'De la tabla MAC'], a: 1,
      e: 'Por eso un equipo con IP fija necesita una entrada estática.' },
    { q: 'Un puerto con port security en modo shutdown ve una segunda MAC. ¿Qué pasa?', o: ['Descarta solo esa MAC sin avisar', 'El puerto queda en err-disabled', 'Aprende las dos', 'Manda un trap y sigue igual'], a: 1,
      e: 'restrict descartaría y avisaría; protect descartaría sin avisar.' },
    { q: '¿Qué ataque frena port security con maximum 1?', o: ['ARP falso', 'Inundar la tabla MAC con miles de direcciones falsas desde un puerto', 'Servidor DHCP falso', 'RA falso'], a: 1,
      e: 'Y también que alguien enchufe un switch con varios equipos.' },
    { q: '¿Por qué el firewall del perímetro no frena un ARP falso dentro de la LAN?', o: ['Porque ARP está cifrado', 'Porque el ARP nunca sale de la VLAN: el único equipo en el camino es el switch', 'Porque ARP usa TCP', 'Sí lo frena'], a: 1,
      e: 'La capa 2 se protege en el switch.' },
    { q: 'En la captura, todas las respuestas DHCP llegan con la MAC del router, que hace de relay. ¿Qué puerto marcás como confiable?', o: ['El del cliente', 'El que va hacia el router', 'Todos', 'Ninguno'], a: 1,
      e: 'Por ahí entran los Offer, Ack y Nak legítimos.' },
  ],
  sources: [
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['4.7 Configure Layer 2 security features: DHCP snooping, dynamic ARP inspection, storm control, RA guard, port security. Solo nombra los temas.'] },
    { title: 'RFC 2131, Dynamic Host Configuration Protocol', ref: '30-rfc/rfc2131.txt', url: 'https://www.rfc-editor.org/rfc/rfc2131',
      points: ['§7: DHCP no tiene autenticación; un servidor no autorizado puede dar gateway y DNS falsos, y un cliente malicioso puede quedarse con todas las direcciones.'] },
    { title: 'RFC 826, An Ethernet Address Resolution Protocol', ref: '30-rfc/rfc826.txt', url: 'https://www.rfc-editor.org/rfc/rfc826',
      points: ['La regla de recepción: actualiza la entrada de quien manda, aunque no se haya pedido nada.'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Paquetes 49164 a 49179: NAK y DORA por relay, leídos con tshark.'] },
  ],
};
