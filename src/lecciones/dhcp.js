// Unidad 5, lección 1. Systems Approach §3.3.7 adaptado (CC BY 4.0); RFC 2131 resumida; dhcp.pcap y The Ultimate PCAP
// decodificadas con tshark (solo campos). Lab con dnsmasq entre namespaces (sudo, sin fuente). Comandos IOS a verificar.
export const dhcp = {
  id: 'dhcp',
  unidad: 5,
  title: 'DHCPv4: cliente, servidor y relay',
  keywords: 'dhcp dhcpv4 bootp dora discover offer request ack nak decline release inform lease concesion t1 t2 renovacion rebinding relay agente ip helper-address giaddr yiaddr ciaddr chaddr bandera broadcast 67 68 pool excluded-address dnsmasq 169.254 apipa',
  tldr: 'Una PC recién conectada no sabe su IP ni la del servidor: grita un DISCOVER en broadcast, elige una oferta y la confirma. La dirección se presta por un tiempo (lease) y se renueva a la mitad. Si el servidor está en otra red, el router hace de relay.',
  goals: [
    'Seguir los cuatro mensajes del DORA y saber quién manda cada uno y a qué dirección.',
    'Explicar el lease y cuándo se renueva (T1 y T2).',
    'Entender qué hace un relay y por qué el servidor necesita el campo giaddr.',
    'Diagnosticar una PC con 169.254.x.x y configurar un servidor y un relay DHCP.',
  ],
  body: `
<h2>El problema</h2>
<p>Una MAC viene grabada de fábrica y sirve en cualquier red. Una IP no: tiene que tener la parte de red de la LAN donde está el equipo, así que no se puede grabar de fábrica, y cambia si la notebook se muda. Además del IP, el equipo necesita la máscara, el router por defecto y el DNS. Configurar todo eso a mano en cada equipo es lento y es una fuente segura de errores, como dos PC con la misma dirección (Systems Approach §3.3.7).</p>
<p>DHCP resuelve las dos cosas: un servidor guarda la configuración y la reparte. Puede dar siempre la misma IP a cada MAC (una reserva) o, lo más común, prestar direcciones de un <strong>pool</strong>: al administrador le alcanza con definir un rango por red.</p>

<h2>Cómo funciona</h2>
<h3>El DORA</h3>
<p>El primer problema es encontrar al servidor sin saber su dirección y sin tener una propia. Por eso el cliente arranca con broadcast:</p>
<pre>PC (0.0.0.0:68)    → 255.255.255.255:67   DHCPDISCOVER  "¿hay algún servidor?"
Servidor (:67)     → PC (:68)              DHCPOFFER     "te ofrezco 192.168.0.10, por una hora"
PC (0.0.0.0:68)    → 255.255.255.255:67   DHCPREQUEST   "quiero la de ese servidor"
Servidor (:67)     → PC (:68)              DHCPACK       "es tuya"</pre>
<ul>
  <li>Va sobre UDP: el servidor escucha en el puerto <strong>67</strong> y el cliente en el <strong>68</strong>.</li>
  <li>El REQUEST también va en broadcast, con la opción <em>server identifier</em> del servidor elegido: si había varios, los otros se enteran de que perdieron y liberan lo que habían ofrecido.</li>
  <li>Todos los mensajes de un intercambio llevan el mismo <strong>xid</strong> (identificador de transacción) que eligió el cliente.</li>
  <li>¿A quién le contesta el servidor? Si el cliente pidió la bandera <strong>B</strong> (broadcast), a 255.255.255.255; si no, en unicast a la dirección que le ofrece, usando la MAC del campo <code>chaddr</code>.</li>
</ul>
<p>Los campos que más importan vienen de BOOTP: <code>chaddr</code> (la MAC del cliente), <code>yiaddr</code> (“your IP”: la que le dan), <code>ciaddr</code> (la que el cliente ya tiene, si tiene) y <code>giaddr</code> (la del relay). El resto viaja en <strong>opciones</strong>: tipo de mensaje (53), máscara (1), router (3), DNS (6), lease (51), servidor (54), T1 (58) y T2 (59).</p>

<h3>Los otros mensajes</h3>
<ul>
  <li><strong>DHCPNAK</strong>: el servidor rechaza un pedido, por ejemplo la dirección vieja de una notebook que ahora está en otra red. El cliente empieza de cero.</li>
  <li><strong>DHCPDECLINE</strong>: el cliente descubre que la dirección que le dieron ya está en uso (lo comprueba con ARP) y la devuelve.</li>
  <li><strong>DHCPRELEASE</strong>: el cliente devuelve la dirección antes de tiempo (lo que hace <code>ipconfig /release</code>).</li>
  <li><strong>DHCPINFORM</strong>: un equipo con IP fija pide solo los demás datos (DNS, dominio).</li>
</ul>

<h3>El lease: prestada, no regalada</h3>
<p>Si el servidor diera direcciones para siempre, se quedaría sin pool: los equipos que se apagan o se van no avisan. Por eso cada dirección se presta por un tiempo, el <strong>lease</strong>, y el cliente tiene dos relojes:</p>
<ul>
  <li><strong>T1</strong> (por defecto, la mitad del lease): le pide al mismo servidor, en <strong>unicast</strong>, que se la extienda. Es un REQUEST con su dirección en <code>ciaddr</code>.</li>
  <li><strong>T2</strong> (por defecto, el 87,5 %): si su servidor no contestó, se lo pide en broadcast a cualquiera.</li>
  <li>Si vence el lease sin respuesta, deja de usar la dirección.</li>
</ul>

<h3>El relay: un servidor para muchas redes</h3>
<p>El broadcast no pasa los routers. Poner un servidor en cada LAN sería caro y difícil de mantener, así que en cada LAN hay un <strong>relay</strong> (casi siempre el router, su gateway) configurado con un solo dato: la IP del servidor. El relay:</p>
<ol>
  <li>Recibe el DISCOVER en broadcast.</li>
  <li>Escribe <strong>su IP de esa LAN en <code>giaddr</code></strong>, suma uno al campo <code>hops</code> y se lo manda en unicast al servidor, del puerto 67 al 67.</li>
  <li>El servidor mira <code>giaddr</code> para saber de qué subred dar la dirección, y le responde al relay, a esa IP y al puerto 67.</li>
  <li>El relay se lo entrega al cliente en su LAN.</li>
</ol>
<p>La renovación en T1 no necesita relay: el cliente ya tiene IP y le escribe al servidor directo, como a cualquier otro equipo.</p>
<div class="note"><p>Un equipo Windows o macOS sin respuesta de DHCP se pone una dirección <code>169.254.x.x</code> (link-local: se vio en la lección de direcciones especiales). Verla en un cliente es casi un diagnóstico: el DISCOVER no llegó a ningún servidor, o la respuesta no volvió.</p></div>

<h2>La captura</h2>
<p><code>dhcp.pcap</code> (de la wiki de Wireshark) es un DORA completo de cuatro paquetes. Lo que muestra <code>tshark -V</code>:</p>
<pre>1  0.0.0.0     → 255.255.255.255  Discover  xid 0x3d1d  chaddr 00:0b:82:01:fc:42
                                     pide: máscara (1), router (3), DNS (6)
2  192.168.0.1 → 192.168.0.10     Offer     xid 0x3d1d  yiaddr 192.168.0.10
                                     máscara /24, lease 3600 s, T1 1800 s, T2 3150 s
3  0.0.0.0     → 255.255.255.255  Request   xid 0x3d1e  pide 192.168.0.10 al servidor 192.168.0.1
4  192.168.0.1 → 192.168.0.10     ACK       xid 0x3d1e  yiaddr 192.168.0.10</pre>
<ul>
  <li>La bandera B está apagada: por eso el Offer y el ACK van en unicast a 192.168.0.10, una dirección que el cliente todavía no usa.</li>
  <li>T1 y T2 son exactamente el 50 % y el 87,5 % de 3600.</li>
  <li>El cliente (un teléfono IP Grandstream, por la MAC) pidió router y DNS, y el servidor <strong>no se los dio</strong>: con esa configuración solo podría hablar dentro de su LAN. Es una falla típica de un pool mal armado.</li>
  <li>El xid cambia entre el Discover y el Request. RFC 2131 §4.4.1 pide que el Request lleve el mismo xid que el Offer: este cliente no la sigue al pie de la letra, y el servidor igual lo atiende.</li>
</ul>
<p>The Ultimate PCAP (Johannes Weber) trae dos casos más. Un <strong>relay</strong> (paquetes 36937 a 36946): el router 192.168.69.1 reenvía el Discover al servidor 192.168.3.53, del puerto 67 al 67, con <code>giaddr</code> 192.168.69.1 y <code>hops</code> 1, y le entrega la respuesta al cliente, que queda con 192.168.69.240. Y un <strong>NAK</strong> (paquetes 3416 a 3418): un equipo pide en broadcast una dirección que no es de la red, el servidor 192.168.30.1 responde NAK y el equipo arranca de nuevo con un Discover.</p>

<h2>Comandos</h2>
<pre><span class="c">IOS: el router como servidor DHCP</span>
R1(config)# ip dhcp excluded-address 192.168.10.1 192.168.10.20    <span class="c">no repartir estas</span>
R1(config)# ip dhcp pool LAN10
R1(dhcp-config)# network 192.168.10.0 255.255.255.0
R1(dhcp-config)# default-router 192.168.10.1
R1(dhcp-config)# dns-server 192.168.10.5
R1(dhcp-config)# lease 0 8                                          <span class="c">días horas</span>
R1# show ip dhcp binding                                            <span class="c">quién tiene qué IP</span>
R1# show ip dhcp pool

<span class="c">IOS: el router como relay en la LAN del cliente</span>
R2(config)# interface g0/1
R2(config-if)# ip helper-address 10.0.99.10

<span class="c">IOS: una interfaz como cliente (por ejemplo, la que da a un proveedor)</span>
R3(config-if)# ip address dhcp</pre>
<div class="note verificar"><p>Comandos de IOS a verificar en Packet Tracer.</p></div>
<pre><span class="c">Windows</span>
ipconfig /all              <span class="c">"DHCP habilitado", servidor DHCP, lease obtenido y vencimiento</span>
ipconfig /release
ipconfig /renew

<span class="c">Linux</span>
ip -4 addr show            <span class="c">"dynamic" y valid_lft: lo que le queda al lease</span>
sudo dhclient -v eth0      <span class="c">o dhcpcd, o NetworkManager: depende de la distribución</span></pre>
<div class="note verificar sin-fuente"><p>Comandos de Windows y Linux sin fuente en la carpeta.</p></div>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Servidor DHCP falso.</strong> Cualquiera que conteste un Discover antes que el servidor real decide el gateway y el DNS de la víctima: es un hombre en el medio sin tocar un cable. La defensa es DHCP snooping, en la unidad 6.</li>
  <li><strong>Agotamiento del pool.</strong> Un atacante pide direcciones con miles de MAC inventadas hasta vaciar el pool; los equipos legítimos quedan sin IP (y listos para aceptar al servidor falso).</li>
  <li><strong>Los logs de DHCP son evidencia.</strong> Para saber qué equipo tenía cierta IP a cierta hora, hay que mirar los leases: IP, MAC, nombre y horario. Systems Approach lo advierte: DHCP hace más dinámica la relación entre equipo y dirección, y eso complica encontrar a un equipo que se porta mal.</li>
</ul>
<div class="note verificar sin-fuente"><p>Los ataques de servidor falso y de agotamiento no tienen fuente en la carpeta; RFC 2131 §7 solo dice que DHCP no tiene autenticación y que un servidor no autorizado puede dar datos falsos.</p></div>

<!--juegos-->

<h2>La RFC</h2>
<p>RFC 2131 define DHCP. §2 resume los campos del mensaje (<code>op</code>, <code>xid</code>, <code>ciaddr</code>, <code>yiaddr</code>, <code>giaddr</code>, <code>chaddr</code>) y la bandera B. §3.1 recorre el intercambio completo; §3.2, el de un cliente que reusa su dirección (donde aparece el NAK). §4.1 define a quién responde el servidor: al relay si <code>giaddr</code> no es cero; a <code>ciaddr</code> si el cliente ya tiene dirección; en broadcast si pidió la bandera B; si no, en unicast a <code>yiaddr</code>. §4.4.1 pide que el Request repita el xid del Offer y que el cliente compruebe la dirección (por ejemplo, con ARP) antes de usarla; §4.4.5 define T1 y T2 con sus valores por defecto, y §7 admite que el protocolo no tiene autenticación.</p>
`,
  lab: {
    titulo: 'Un servidor DHCP y DNS con dnsmasq entre namespaces',
    herramienta: 'Linux: namespaces',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Armás un servidor con <code>dnsmasq</code> en un namespace y un cliente en otro. Capturás el DORA, esperás la renovación en T1 y le hacés al mismo <code>dnsmasq</code> una consulta de DNS, que se usa en la próxima lección.</p>
      <p>Necesitás Linux con <code>sudo</code>, <code>iproute2</code>, <code>tcpdump</code>, <code>dnsmasq</code>, un cliente DHCP (<code>dhcpcd</code> o <code>dhclient</code>) y <code>dig</code> (paquete <code>bind-utils</code> o <code>dnsutils</code>). Si no tenés Linux, la traza del lab de DHCP de Kurose y Ross muestra los mismos mensajes (enlace en Fuentes).</p>`,
    topologia: `┌── namespace cli ──┐                 ┌── namespace srv ──┐
│ vc  (por DHCP)    ├──────── veth ───────┤ vs 10.0.0.1/24    │
└───────────────────┘                 │ dnsmasq: DHCP y DNS│
                                      └───────────────────┘`,
    pasos: [
      { titulo: 'Armar la red', html: `<pre>sudo ip netns add cli
sudo ip netns add srv
sudo ip link add vc type veth peer name vs
sudo ip link set vc netns cli
sudo ip link set vs netns srv
sudo ip -n srv addr add 10.0.0.1/24 dev vs
sudo ip -n srv link set vs up
sudo ip -n cli link set vc up
<span class="c"># que el cliente escriba su resolv.conf acá y no en el de tu equipo</span>
sudo mkdir -p /etc/netns/cli
sudo touch /etc/netns/cli/resolv.conf</pre>
<p><code>ip netns exec</code> monta los archivos de <code>/etc/netns/cli/</code> encima de los de <code>/etc</code>: sin ese paso, el cliente DHCP podría pisar el DNS de tu propia máquina.</p>` },
      { titulo: 'Levantar dnsmasq', html: `<pre><span class="c"># terminal 1</span>
sudo ip netns exec srv dnsmasq --no-daemon --bind-interfaces --interface=vs \\
  --dhcp-range=10.0.0.100,10.0.0.150,2m --dhcp-option=option:router,10.0.0.1 \\
  --no-resolv --local=/lab/ --address=/intranet.lab/10.0.0.80 \\
  --log-dhcp --log-queries</pre>
<p>El lease es de 2 minutos (el mínimo de dnsmasq) para ver la renovación sin esperar. <code>--local=/lab/</code> hace que dnsmasq conteste solo lo que sabe de <code>.lab</code>.</p>` },
      { titulo: 'Capturar el DORA', html: `<pre><span class="c"># terminal 2</span>
sudo ip netns exec srv tcpdump -n -e -v -i vs port 67 or port 68

<span class="c"># terminal 3 (una de las dos)</span>
sudo ip netns exec cli dhcpcd -4 -B -C resolv.conf vc
sudo ip netns exec cli dhclient -4 -d -v vc</pre>
<p>Antes de mirar: ¿qué IP de origen y de destino tiene cada uno de los cuatro mensajes? ¿El Offer va a broadcast o a la IP ofrecida? Después, en la terminal 1, buscá el lease que registró dnsmasq.</p>` },
      { titulo: 'Esperar T1', html: `<p>Dejá el cliente corriendo y mirá tcpdump. Antes de mirar: ¿a qué segundo esperás el próximo mensaje, quién lo manda y con qué IP de origen y destino?</p>` },
      { titulo: 'Preguntarle un nombre', html: `<pre>sudo ip netns exec cli dig @10.0.0.1 intranet.lab
sudo ip netns exec cli dig @10.0.0.1 nada.lab
sudo ip netns exec cli cat /etc/resolv.conf</pre>
<p>¿Qué código de respuesta trae cada consulta? ¿Qué servidor de DNS le dio el DHCP al cliente?</p>` },
      { titulo: 'Limpiar', html: `<pre><span class="c"># cortar dnsmasq, tcpdump y el cliente con Ctrl+C</span>
sudo ip netns del cli
sudo ip netns del srv
sudo rm -r /etc/netns/cli</pre>` },
    ],
    verificacion: `<pre>sudo ip -n cli -4 addr show vc     <span class="c">una 10.0.0.1xx/24 "dynamic"</span>
sudo ip -n cli route              <span class="c">default via 10.0.0.1</span></pre>`,
    solucion: `<p><strong>Paso 3.</strong> Discover y Request salen de 0.0.0.0 a 255.255.255.255, del puerto 68 al 67. Offer y ACK salen de 10.0.0.1:67; si van a la IP ofrecida o a broadcast depende de la bandera B que pida tu cliente (tcpdump la muestra como <code>Flags [Broadcast]</code>). En la terminal 1, dnsmasq muestra cada mensaje (<code>DHCPDISCOVER(vs)</code>, <code>DHCPOFFER(vs) 10.0.0.1xx</code>…) y las opciones que mandó.</p>
<p><strong>Paso 4.</strong> A los 60 segundos (la mitad de 2 minutos), el cliente manda un REQUEST en unicast, de su IP a 10.0.0.1, y dnsmasq responde con un ACK unicast. No hay Discover ni broadcast.</p>
<p><strong>Paso 5.</strong> <code>intranet.lab</code> responde NOERROR con A 10.0.0.80; <code>nada.lab</code>, NXDOMAIN (el nombre no existe). El DNS del cliente es 10.0.0.1: dnsmasq se ofrece a sí mismo como DNS si no se le dice otra cosa.</p>`,
    jeremy: [{ curso: 'CCNA', dia: 'Day 38', tema: 'DNS' }, { curso: 'CCNA', dia: 'Day 39', tema: 'DHCP' }],
  },
  juegos: ['dora'],
  quiz: [
    { q: '¿Por qué el DHCPDISCOVER sale con origen 0.0.0.0 y destino 255.255.255.255?', o: ['Porque es un error del cliente', 'Porque el cliente todavía no tiene IP ni sabe cuál es la del servidor', 'Porque DHCP no usa IP', 'Para atravesar routers'], a: 1,
      e: 'Es el problema de encontrar al servidor sin estar configurado.' },
    { q: 'Un lease de 8 horas sin opciones T1 ni T2. ¿Cuándo intenta renovar el cliente por primera vez?', o: ['A las 8 horas', 'A las 4 horas, en unicast a su servidor', 'A las 7 horas, en broadcast', 'Nunca: pide uno nuevo'], a: 1,
      e: 'T1 = 50 % del lease. A las 7 h (T2, 87,5 %) pasaría a broadcast.' },
    { q: '¿Qué hace un router configurado con <code>ip helper-address</code> cuando recibe un DISCOVER?', o: ['Lo descarta', 'Lo inunda a todas sus interfaces', 'Pone su IP de esa LAN en giaddr y lo manda en unicast al servidor', 'Responde él con una dirección'], a: 2,
      e: 'Con giaddr, el servidor sabe de qué subred dar la dirección y a quién responder.' },
    { q: 'En dhcp.pcap el servidor responde el Offer a 192.168.0.10, una IP que el cliente todavía no usa. ¿Por qué?', o: ['Porque el cliente prendió la bandera B', 'Porque la bandera B está apagada: el servidor responde en unicast a yiaddr y a la MAC del chaddr', 'Porque hay un relay', 'Es un error de la captura'], a: 1,
      e: 'RFC 2131 §4.1. Con la bandera B prendida, iría a 255.255.255.255.' },
    { q: 'Una PC tiene 169.254.33.7. ¿Qué indica?', o: ['Que DHCP le dio una dirección privada', 'Que no recibió respuesta de ningún servidor DHCP y se puso una link-local', 'Que el DNS falla', 'Que el lease venció hace poco y está bien'], a: 1,
      e: 'Hay que buscar por qué el DISCOVER no llega o la respuesta no vuelve: cable, VLAN, relay, servidor.' },
    { q: 'En dhcp.pcap, el cliente pide router y DNS en el Discover y el servidor no los manda. ¿Qué le va a pasar?', o: ['Nada: los deduce de la máscara', 'Va a hablar con su LAN pero no va a salir de ella ni resolver nombres', 'No va a recibir IP', 'Va a usar 8.8.8.8'], a: 1,
      e: 'Falta default-router y dns-server en el pool.' },
    { q: 'Una notebook vuelve de otra oficina y pide su dirección vieja. El servidor contesta DHCPNAK. ¿Qué hace la notebook?', o: ['Usa igual la dirección vieja', 'Empieza de cero con un DISCOVER', 'Manda un DECLINE', 'Se queda sin red hasta reiniciar'], a: 1,
      e: 'Como en los paquetes 3416 a 3418 de The Ultimate PCAP.' },
    { q: '¿Qué datos de los logs de DHCP sirven en una investigación?', o: ['Ninguno: DHCP no deja rastro', 'IP, MAC, nombre del equipo y horario de cada lease', 'Solo las contraseñas', 'Solo la máscara'], a: 1,
      e: 'Permiten responder “quién tenía esta IP a esta hora”.' },
  ],
  sources: [
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach, §3.3.7 Host Configuration (DHCP)', ref: '10-libros/systems-approach/internetworking_basic-ip.md', url: 'https://book.systemsapproach.org/internetworking/basic-ip.html',
      points: ['Por qué las IP no se graban de fábrica; pool y reservas; DISCOVER a 255.255.255.255; relay; chaddr y yiaddr; lease.', 'La advertencia de que DHCP complica ubicar a un equipo que se porta mal.', 'Licencia CC BY 4.0: adaptado.'] },
    { title: 'RFC 2131, Dynamic Host Configuration Protocol', ref: '30-rfc/rfc2131.txt', url: 'https://www.rfc-editor.org/rfc/rfc2131',
      points: ['§2: campos y bandera B; §3.1 y §3.2: intercambios y NAK.', '§4.1: a quién responde el servidor (giaddr, ciaddr, bandera B, yiaddr); §4.4.4 y §4.4.5: broadcast y unicast, T1 y T2.', '§7: sin autenticación.'] },
    { title: 'J. Kurose y K. Ross, Wireshark Lab: DHCP v9', ref: '40-trafico/kurose-labs/Wireshark_DHCP_v9.md', url: 'https://gaia.cs.umass.edu/kurose_ross/wireshark.php',
      points: ['Práctica guiada con traza propia. Se enlaza; no se copian sus consignas.'] },
    { title: 'Captura dhcp.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/dhcp.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Decodificación propia con tshark -V: xid, bandera B, opciones pedidas y dadas, lease, T1 y T2.'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Paquetes 36937 a 36946 (relay con giaddr y hops) y 3416 a 3418 (NAK), leídos con tshark.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['1.7 Troubleshoot DHCPv4 client, server, and relay on IOS devices. Solo nombra el tema.'] },
  ],
};
