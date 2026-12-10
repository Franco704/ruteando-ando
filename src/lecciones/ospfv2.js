// Unidad 3, lección 4. Texto propio. RFC 2328 resumida; captura ospf.cap decodificada con tshark; lab sobre
// containerlab-free-labs/ospf-basics (MIT, se enlaza, no se copia). Sintaxis IOS y FRR a verificar.
export const ospfv2 = {
  id: 'ospfv2',
  unidad: 3,
  title: 'OSPFv2 de área única',
  keywords: 'ospf ospfv2 open shortest path first area 0 backbone router id hello dead interval vecino adyacencia full 2-way exstart exchange loading dr bdr designated router punto a punto costo reference bandwidth lsa router-lsa network-lsa external 224.0.0.5 224.0.0.6 protocolo 89 frr containerlab',
  tldr: 'OSPF es el protocolo de estado de enlace estándar para IPv4. Los routers se descubren con HELLO, sincronizan su base de datos, inundan LSA y cada uno corre Dijkstra. En una LAN eligen un DR para no tener que sincronizarse todos con todos.',
  goals: [
    'Seguir en una captura cómo dos routers pasan de Down a Full.',
    'Explicar qué tiene que coincidir para que dos vecinos levanten.',
    'Explicar el router ID, el DR y el BDR, y cuándo no hace falta elegirlos (punto a punto).',
    'Configurar OSPF de área única y leer vecinos, rutas y base de datos.',
  ],
  body: `
<h2>El problema</h2>
<p>La lección anterior explicó estado de enlace en abstracto. OSPF lo convierte en paquetes concretos: va directo sobre IP (protocolo 89), usa multicast con TTL 1 y tiene cinco tipos de mensaje. Si sabés qué esperar en cada paso, un vecino que “no levanta” se diagnostica en minutos.</p>

<h2>Cómo funciona</h2>
<h3>Router ID y área</h3>
<p>Cada router se identifica con un <strong>router ID</strong> de 32 bits escrito como una IPv4. Conviene fijarlo a mano: si no, el router elige uno solo a partir de sus direcciones, y un cambio de direcciones puede cambiarle la identidad. Un <strong>área</strong> es un grupo de routers que comparten la misma base de datos; el área 0 es el troncal. En redes chicas alcanza una sola área.</p>
<div class="note verificar"><p>Cómo elige IOS el router ID cuando no lo fijás (el loopback más alto, si no la interfaz más alta) no tiene fuente en la carpeta.</p></div>

<h3>Los cinco mensajes</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Tipo</th><th>Mensaje</th><th>Para qué</th></tr></thead>
  <tbody>
    <tr><td>1</td><td>Hello</td><td>Descubrir vecinos, mantenerlos vivos, elegir DR. Cada <code>HelloInterval</code> (10 s en LAN).</td></tr>
    <tr><td>2</td><td>Database Description (DBD)</td><td>Mandar el índice de la base: los encabezados de los LSA que tengo.</td></tr>
    <tr><td>3</td><td>LS Request</td><td>Pedir los LSA que me faltan o tengo viejos.</td></tr>
    <tr><td>4</td><td>LS Update</td><td>Mandar LSA completos.</td></tr>
    <tr><td>5</td><td>LS Acknowledgment</td><td>Confirmar que llegaron: la inundación es confiable.</td></tr>
  </tbody>
</table></div>

<h3>De Down a Full</h3>
<ol>
  <li><strong>Down → Init.</strong> Recibo un Hello del vecino, pero mi router ID todavía no aparece en su lista de vecinos.</li>
  <li><strong>2-Way.</strong> Me veo en su Hello: la comunicación es de ida y vuelta. Entre los vecinos en 2-Way o más se elige DR y BDR.</li>
  <li><strong>ExStart.</strong> Se decide quién es maestro (el router ID más alto) y el número de secuencia de los DBD.</li>
  <li><strong>Exchange.</strong> Se intercambian los DBD.</li>
  <li><strong>Loading.</strong> Se piden con LS Request los LSA que faltan y llegan en LS Update.</li>
  <li><strong>Full.</strong> Las bases son iguales: la adyacencia está completa.</li>
</ol>
<p>Para pasar de Init tienen que <strong>coincidir</strong> en el Hello: el área, la máscara de la red (en LAN), el <code>HelloInterval</code> y el <code>RouterDeadInterval</code>. En ExStart y Exchange además cuenta el MTU: cada DBD dice el MTU de la interfaz que lo manda, y si es más grande de lo que la interfaz que lo recibe acepta, el DBD se rechaza. Un vecino trabado en ExStart o Exchange es el síntoma típico de MTU distintos.</p>
<div class="note verificar"><p>La regla del MTU está en RFC 2328 (§10.6), pero el síntoma en IOS no lo verifiqué: probalo en Packet Tracer con un MTU distinto en un extremo.</p></div>

<h3>DR y BDR</h3>
<p>En una LAN con N routers, que todos se sincronicen con todos son N×(N−1)/2 adyacencias. OSPF elige un <strong>Designated Router</strong> (y un Backup): cada router forma adyacencia completa solo con ellos dos, y con el resto se queda en 2-Way. El DR representa a la LAN en la base (el network-LSA) y recibe las actualizaciones en <code>224.0.0.6</code> (AllDRouters); él las reparte a todos en <code>224.0.0.5</code> (AllSPFRouters).</p>
<ul>
  <li>Gana la <strong>prioridad</strong> más alta (por defecto 1); si empatan, el router ID más alto. Prioridad 0: nunca es DR ni BDR.</li>
  <li><strong>No hay desalojo</strong>: si ya hay un DR, el que llega lo acepta aunque tenga más prioridad. El DR depende del orden en que arrancan.</li>
</ul>
<p>En un enlace <strong>punto a punto</strong> (dos routers, por ejemplo un /30 entre ellos) no hace falta DR: configurando la interfaz como punto a punto, la adyacencia se forma más rápido y la base queda más simple.</p>

<h3>Costo</h3>
<p>Cada interfaz tiene un costo de salida mayor que 0, y la métrica de una ruta es la suma de los costos del camino. IOS lo calcula como un ancho de banda de referencia (100 Mbps por defecto) dividido el de la interfaz, con mínimo 1: FastEthernet, GigabitEthernet y más rápidas valen todas 1 si no subís la referencia.</p>
<div class="note verificar"><p>La fórmula del costo y la referencia de 100 Mbps son de IOS; RFC 2328 solo dice que el costo se configura por interfaz.</p></div>

<h2>La captura: dos routers se hacen vecinos</h2>
<p><code>ospf.cap</code> (wiki de Wireshark) tiene 31 paquetes en 63 segundos, todos OSPF sobre IP con TTL 1, en el área 0.0.0.1 de la LAN 192.168.170.0/24:</p>
<div class="table-wrap"><table>
  <thead><tr><th>Paquetes</th><th>Qué pasa</th></tr></thead>
  <tbody>
    <tr><td>1 a 6</td><td>El router 192.168.170.8 manda Hello a <code>224.0.0.5</code> cada 10,01 s: Hello 10, Dead 40, prioridad 1. Está solo y ya se declara DR; BDR 0.0.0.0, sin vecinos.</td></tr>
    <tr><td>7</td><td>Aparece 192.168.170.2 con su primer Hello: DR 0.0.0.0, sin vecinos (estado Init para el otro).</td></tr>
    <tr><td>8 y 9</td><td>Cada uno ya lista al otro como vecino: 2-Way. Ojo: desde el 9, el router de la IP .2 se presenta con router ID <strong>192.168.170.3</strong>. El router ID no tiene por qué ser la IP de la interfaz.</td></tr>
    <tr><td>10 a 16</td><td>DBD. El primero sale con los bits I (init), M (more) y MS (master) y MTU 1500: es ExStart. Después, Exchange.</td></tr>
    <tr><td>17 y 18</td><td>LS Request en los dos sentidos: Loading.</td></tr>
    <tr><td>19 a 30</td><td>LS Update y LS Ack. El DR (.8) manda los Update a <code>224.0.0.5</code>; el otro, que no es DR, a <code>224.0.0.6</code>.</td></tr>
    <tr><td>31</td><td>Hello de .8: DR 192.168.170.8, BDR 192.168.170.2, vecino 192.168.170.3.</td></tr>
  </tbody>
</table></div>
<p>El paquete 31 muestra una sutileza de RFC 2328: los campos DR y BDR van con la <strong>IP de la interfaz</strong> (por eso dice .2), y la lista de vecinos con el <strong>router ID</strong> (por eso dice .3). El nuevo no le sacó el puesto al DR: no hay desalojo.</p>
<p>La base que viaja en los Update tiene:</p>
<ul>
  <li><strong>Router-LSA</strong> (tipo 1) de cada router. El de .8 tiene número de secuencia <code>0x80000dc3</code> y edad 994 s: lleva tiempo en la red. El de 192.168.170.3 tiene <code>0x80000001</code> y edad 2: recién nacido. Anuncia la red 192.168.170.0/24 con costo 10.</li>
  <li><strong>Network-LSA</strong> (tipo 2) de la LAN, generado por el DR .8.</li>
  <li><strong>AS-External-LSA</strong> (tipo 5): seis prefijos de afuera de OSPF (80.212.16.0, 148.121.171.0, 192.130.120.0, 192.168.0.0, 192.168.1.0 y 192.168.172.0), externos tipo 2 con métrica 20. Los anuncian los IDs .2 y .3: ese router redistribuye rutas.</li>
</ul>
<p>Que haya router-LSA y externos con los dos IDs (.2 y .3) sugiere que el router cambió de ID entre los paquetes 7 y 9, por ejemplo al reiniciar el proceso. Los LSA del ID viejo quedan en la base hasta que expiren por edad.</p>
<div class="note verificar sin-fuente"><p>Esa explicación del cambio de router ID es una interpretación de la captura: la ficha no dice qué pasó.</p></div>

<h2>Comandos</h2>
<pre><span class="c">IOS</span>
R1(config)# router ospf 1
R1(config-router)# router-id 1.1.1.1
R1(config-router)# network 10.0.12.0 0.0.0.3 area 0      <span class="c">wildcard, no máscara</span>
R1(config-router)# passive-interface g0/2                <span class="c">anuncia la LAN pero no manda Hello a los usuarios</span>
R1(config-router)# auto-cost reference-bandwidth 100000
R1(config)# interface g0/1
R1(config-if)# ip ospf 1 area 0                         <span class="c">alternativa a network</span>
R1(config-if)# ip ospf network point-to-point
R1(config-if)# ip ospf priority 0                       <span class="c">nunca DR en esta LAN</span>

R1# show ip ospf neighbor          <span class="c">vecinos, estado (FULL/DR, 2WAY/DROTHER) y tiempo muerto</span>
R1# show ip ospf interface brief   <span class="c">área, costo, estado (DR, BDR, P2P)</span>
R1# show ip route ospf
R1# show ip ospf database</pre>
<div class="note verificar"><p>Toda la sintaxis de IOS a verificar en Packet Tracer.</p></div>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Hello hacia los usuarios.</strong> Una interfaz de usuarios sin <code>passive-interface</code> manda Hello a <code>224.0.0.5</code>: cualquiera con FRR en una notebook puede hacerse vecino y anunciar rutas. Pasiva y, si hace falta OSPF ahí, con autenticación.</li>
  <li><strong>El mapa en la captura.</strong> Los LSA viajan sin cifrar: una captura en la LAN muestra routers, redes y costos, como la de arriba. Los externos además muestran qué redes vienen de afuera.</li>
  <li><strong>Vecinos que caen.</strong> Un vecino que pasa a Down cada tanto (el log de cambios de adyacencia) es una alerta operativa, y también lo que se ve si alguien desconecta o reemplaza un equipo.</li>
</ul>
<div class="note verificar sin-fuente"><p>Los ataques con vecinos falsos no tienen fuente en la carpeta.</p></div>

<h2>La RFC</h2>
<p>RFC 2328 (OSPF versión 2) define OSPF directo sobre IP con protocolo 89 y las direcciones AllSPFRouters (<code>224.0.0.5</code>) y AllDRouters (<code>224.0.0.6</code>). §9.4 trata la elección de DR y BDR (prioridad, desempate por router ID, prioridad 0 inelegible y aceptación del DR existente); §10.1 los estados del vecino de Down a Full; §10.5 los campos del Hello que tienen que coincidir; §A.3.2 el formato del Hello, con DR y BDR por dirección de interfaz. El Apéndice C sugiere 10 s de Hello para una LAN.</p>
`,
  lab: {
    titulo: 'OSPF entre tres routers FRR con containerlab',
    herramienta: 'containerlab + FRR',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Levantá tres routers FRR en triángulo con el lab <strong>ospf-basics</strong> de <code>containerlab-free-labs</code> (licencia MIT; enlace en Fuentes). Mirá cómo se hacen vecinos, qué rutas aprenden y qué pasa si rompés un parámetro del Hello. FRR usa una CLI muy parecida a la de IOS (<code>vtysh</code>).</p>
      <p>Necesitás Linux con <code>sudo</code>, Docker, containerlab, <code>git</code> y <code>tcpdump</code>. Si no tenés Linux, armá la misma topología en Packet Tracer con tres routers y los comandos IOS de la lección.</p>`,
    topologia: `            10.0.1.0/24
   r1 (1.1.1.1) ───────── r2 (2.2.2.2)
        │                      │
        │ 10.0.2.0/24          │ 10.0.3.0/24
        │                      │
        └──────── r3 (3.3.3.3) ┘
               lo 192.168.100.1/32`,
    pasos: [
      { titulo: 'Levantar el lab', html: `<pre>git clone https://github.com/ciscoittech/containerlab-free-labs
cd containerlab-free-labs/ospf-basics
cat configs/r1/frr.conf                <span class="c">mirá cómo está configurado r1</span>
sudo containerlab deploy -t topology.clab.yml</pre>
<p>El <code>topology.clab.yml</code> pide la imagen <code>frr-ssh:latest</code>, que el repo arma aparte. Si <code>deploy</code> no la encuentra, cambiala por <code>frrouting/frr:latest</code> (la que nombra su guía de problemas) y borrá los bloques <code>ports</code>. Vas a entrar con <code>docker exec</code>, no por SSH.</p>` },
      { titulo: 'Vecinos', html: `<pre>docker exec -it clab-ospf-basics-r1 vtysh
r1# show ip ospf neighbor</pre>
<p>Antes de mirar: ¿cuántos vecinos tiene que tener r1? ¿En qué estado? Cada enlace es un /24 sobre Ethernet virtual: ¿habrá DR?</p>` },
      { titulo: 'Rutas y base de datos', html: `<pre>r1# show ip route ospf
r1# show ip ospf database</pre>
<p>Buscá la ruta a <code>192.168.100.1/32</code> (el loopback de r3) y su costo. Y la de <code>10.0.3.0/24</code>, el enlace entre r2 y r3: ¿cuántos siguientes saltos tiene, y por qué? Contá los router-LSA de la base.</p>` },
      { titulo: 'Ver los Hello', html: `<pre>sudo ip netns exec clab-ospf-basics-r1 tcpdump -ni eth1 -v proto 89</pre>
<p>containerlab deja cada contenedor en un namespace con su nombre. Mirá el intervalo entre Hello, la dirección de destino, el TTL, el área y los temporizadores.</p>` },
      { titulo: 'Romper un vecino', html: `<pre>docker exec -it clab-ospf-basics-r2 vtysh
r2# configure terminal
r2(config)# interface eth1
r2(config-if)# ip ospf hello-interval 5
r2(config-if)# end</pre>
<p>Volvé a r1 y mirá <code>show ip ospf neighbor</code> durante un minuto. ¿Qué pasa con r2? ¿Y con la ruta a <code>10.0.3.0/24</code>? Después dejalo como estaba con <code>no ip ospf hello-interval</code>.</p>` },
      { titulo: 'Apagar', html: `<pre>sudo containerlab destroy -t topology.clab.yml</pre>` },
    ],
    verificacion: `<pre>r1# show ip ospf neighbor     <span class="c">dos vecinos (2.2.2.2 y 3.3.3.3), en Full</span>
r1# show ip route ospf        <span class="c">192.168.100.1/32 por r3; 10.0.3.0/24 por r2 y por r3</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> Dos vecinos en Full. Cada enlace es Ethernet con dos routers: OSPF lo trata como red de broadcast y elige DR y BDR igual, aunque sean solo dos. Si arrancaron a la vez, en cada enlace el DR suele ser el de router ID más alto; si no, el primero que llegó.</p>
<p><strong>Paso 3.</strong> A <code>192.168.100.1/32</code> se llega por r3 (un solo enlace). <code>10.0.3.0/24</code> tiene dos siguientes saltos, r2 y r3, con el mismo costo: r1 está a un salto de cada uno y los dos están conectados a esa red. Es un caso de caminos de igual costo (ECMP). La base tiene tres router-LSA y un network-LSA por cada enlace con DR.</p>
<p><strong>Paso 4.</strong> Un Hello cada 10 s a <code>224.0.0.5</code>, TTL 1, área 0.0.0.0, Hello 10 y Dead 40.</p>
<p><strong>Paso 5.</strong> r2 manda Hello cada 5 s y anuncia Hello 5; r1 lo descarta porque no coincide con su 10. Pasados hasta 40 s (el Dead de r1), r2 desaparece de los vecinos de r1. La ruta a <code>10.0.3.0/24</code> queda solo por r3, y r1 sigue llegando a todo: el triángulo tiene redundancia.</p>`,
    jeremy: [{ curso: 'CCNA', dia: 'Day 26', tema: 'OSPF parte 1' }, { curso: 'CCNA', dia: 'Day 27', tema: 'OSPF parte 2' }, { curso: 'CCNA', dia: 'Day 28', tema: 'OSPF parte 3' }],
  },
  quiz: [
    { q: 'Dos routers no pasan de Init. ¿Cuál de estas diferencias lo explica?', o: ['Distinto router ID', 'Distinto HelloInterval', 'Distinta prioridad', 'Distinto costo de interfaz'], a: 1,
      e: 'Área, máscara (en LAN), Hello y Dead tienen que coincidir. Router ID, prioridad y costo pueden ser distintos.' },
    { q: 'Un vecino queda trabado en ExStart o Exchange. ¿Qué revisás primero?', o: ['El área', 'El MTU de las interfaces', 'La prioridad', 'El router ID'], a: 1,
      e: 'El MTU viaja en los DBD; si el del vecino es más grande que el propio, el DBD se rechaza y la sincronización no avanza.' },
    { q: 'En una LAN hay un DR con prioridad 1. Llega un router con prioridad 200. ¿Qué pasa?', o: ['Se convierte en DR de inmediato', 'Acepta al DR existente: no hay desalojo', 'Se elige de nuevo por router ID', 'No puede formar vecindad'], a: 1,
      e: 'RFC 2328: si ya hay DR, se lo acepta sin importar la prioridad.' },
    { q: 'En <code>ospf.cap</code>, ¿a qué dirección manda sus LS Update el router que no es DR?', o: ['224.0.0.5', '224.0.0.6', '255.255.255.255', 'A la IP del DR'], a: 1,
      e: 'AllDRouters (224.0.0.6): solo DR y BDR escuchan ahí; el DR después reparte a 224.0.0.5.' },
    { q: 'El Hello del paquete 31 dice BDR 192.168.170.2 y vecino 192.168.170.3, y es el mismo router. ¿Por qué?', o: ['Es un error de la captura', 'DR y BDR van por IP de interfaz; los vecinos, por router ID', 'Tiene dos interfaces en la LAN', 'El .3 es un router distinto que todavía no habló'], a: 1,
      e: 'El router de la IP .2 usa router ID .3.' },
    { q: '¿Para qué sirve <code>ip ospf network point-to-point</code> en un enlace entre dos routers?', o: ['Para subir el costo', 'Para no elegir DR/BDR y formar la adyacencia más rápido', 'Para cifrar los Hello', 'Para cambiar de área'], a: 1,
      e: 'Con dos routers, el DR no ahorra nada.' },
    { q: 'Con la referencia de 100 Mbps de IOS, ¿qué costo tienen una interfaz de 1 Gbps y una de 10 Gbps?', o: ['1 y 1', '10 y 1', '100 y 10', '1 y 0,1'], a: 0,
      e: 'El costo mínimo es 1: OSPF no distingue entre ellas hasta que subís la referencia.' },
    { q: '¿Por qué conviene <code>passive-interface</code> en la interfaz de la LAN de usuarios?', o: ['Para que la red no se anuncie', 'Para seguir anunciando la red sin mandar Hello: nadie de esa LAN puede hacerse vecino', 'Para ahorrar ancho de banda de usuarios', 'Para que sea DR'], a: 1,
      e: 'La red se anuncia igual; lo que se apaga es la vecindad por esa interfaz.' },
  ],
  sources: [
    { title: 'RFC 2328, OSPF Version 2', ref: '30-rfc/rfc2328.txt', url: 'https://www.rfc-editor.org/rfc/rfc2328',
      points: ['Protocolo IP 89; AllSPFRouters 224.0.0.5 y AllDRouters 224.0.0.6.', '§9.4: elección de DR y BDR; prioridad 0 inelegible; aceptación del DR existente.', '§10.1: estados Down, Init, 2-Way, ExStart, Exchange, Loading y Full.', '§10.5: máscara, HelloInterval y RouterDeadInterval del Hello deben coincidir. §10.6: DBD rechazado si el MTU del vecino es mayor; el router ID más alto es maestro.', '§A.3.2: DR y BDR identificados por dirección de interfaz. Apéndice C: Hello 10 s en LAN.'] },
    { title: 'Captura ospf.cap (wiki de Wireshark)', ref: '40-trafico/muestras/ospf.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Ficha: 31 paquetes OSPF.', 'Decodificación propia con tshark -V: Hello y temporizadores, router ID .3 en la IP .2, banderas I/M/MS del primer DBD, destinos de los LS Update, router-LSA, network-LSA y seis externos tipo 2.'] },
    { title: 'containerlab-free-labs: ospf-basics', ref: '70-labs/containerlab-free-labs/ospf-basics/', url: 'https://github.com/ciscoittech/containerlab-free-labs',
      points: ['Topología de tres routers FRR, router IDs 1.1.1.1 a 3.3.3.3, loopback 192.168.100.1/32, comandos de vtysh. Licencia MIT.'] },
    { title: 'O. Bonaventure, CNP3, Routing in IP networks', ref: '10-libros/cnp3-bonaventure/protocols_routing.md', url: 'https://www.computer-networking.info/',
      points: ['Áreas y área 0; Designated Router en una LAN; caminos de igual costo. Licencia CC BY-SA 3.0.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['3.3 Configure single area OSPFv2: adyacencias, punto a punto, broadcast (DR/BDR) y router ID. Solo nombra los temas.'] },
  ],
};
