// Unidad 2, lección de prueba del molde: problema → funcionamiento → captura → comandos → lab → mirada SOC → RFC y repaso.
// Texto propio. Datos de la captura: ficha 40-trafico/muestras/arp-storm.md y tshark sobre arp-storm.pcap (ver Fuentes).
export const arp = {
  id: 'arp',
  unidad: 2,
  title: 'ARP: de la IP a la MAC',
  keywords: 'address resolution protocol cache tabla vecinos broadcast who has gratuitous spoofing envenenamiento DAI rfc 826',
  tldr: 'IP sabe a qué dirección quiere llegar, pero la placa Ethernet solo entiende MAC. ARP pregunta a todo el segmento “¿quién tiene esta IP?” y guarda la respuesta en una tabla. Es simple, rápido y no verifica nada: por eso es también un clásico del ataque y la detección.',
  goals: [
    'Explicar por qué hace falta ARP y cuándo un host lo usa (y cuándo no).',
    'Leer una petición y una respuesta ARP campo por campo, en hex y en Wireshark.',
    'Ver y limpiar la tabla ARP en Cisco IOS, Linux y Windows.',
    'Reconocer en una captura una tormenta ARP, un barrido y un envenenamiento.',
  ],
  body: `
<h2>El problema</h2>
<p>Un host quiere mandar un paquete IP a <code>192.168.1.1</code>. Para que el paquete salga por el cable tiene que ir dentro de una trama Ethernet, y la trama necesita una <strong>MAC de destino</strong> de 48 bits. La dirección IP no dice nada de esa MAC: son dos espacios de direcciones independientes, uno lógico (lo asigna el administrador o DHCP) y otro físico (viene grabado en la placa, o lo elige el sistema).</p>
<p>Las salidas obvias no escalan: meter la MAC dentro de la IP no entra (48 bits contra 32), y mantener a mano una tabla IP→MAC en cada equipo se rompe en cuanto alguien cambia una placa. Hace falta que cada equipo <strong>aprenda solo</strong> la correspondencia, y que la olvide si deja de valer.</p>
<div class="note tip"><p><strong>Cuándo se usa:</strong> solo para el <em>siguiente salto</em> dentro del mismo segmento. Si el destino está en otra red, el host no pregunta por el destino sino por la MAC de su <strong>gateway</strong>. ARP nunca cruza un router.</p></div>

<h2>Cómo funciona</h2>
<ol class="flow">
  <li>Buscar en la tabla</li>
  <li>Si no está: petición en broadcast</li>
  <li>El dueño de la IP responde en unicast</li>
  <li>Los dos guardan el par IP→MAC</li>
</ol>
<ol class="steps">
  <li>El emisor busca la IP del siguiente salto en su <strong>tabla ARP</strong> (también llamada caché o tabla de vecinos). Si está, arma la trama y listo.</li>
  <li>Si no está, manda una <strong>petición</strong> (opcode 1) a <code>ff:ff:ff:ff:ff:ff</code>: “¿quién tiene 192.168.1.1? Avisale a 192.168.1.10”. Adentro van su propia IP y su propia MAC; el campo de MAC destino va en ceros porque es justo lo que no sabe.</li>
  <li>Todos los equipos del segmento la reciben. Solo el que tiene esa IP contesta con una <strong>respuesta</strong> (opcode 2), en unicast, directo a la MAC que preguntó.</li>
  <li>El que respondió ya anotó la IP y MAC de quien preguntó (si alguien te pregunta algo, es muy probable que después te hable). El que preguntó anota la respuesta. Las entradas vencen con el tiempo y se vuelven a resolver.</li>
</ol>

<h3>El formato, sobre Ethernet</h3>
<p>ARP no va dentro de IP: va directo en la trama, con EtherType <code>0x0806</code>. El mensaje es genérico (sirve para otros hardware y otros protocolos), por eso declara el tipo y el largo de cada dirección. Sobre Ethernet e IPv4 son 28 bytes; como una trama Ethernet no puede pesar menos de 60 bytes (sin FCS), el resto se rellena.</p>
<div class="table-wrap"><table>
  <thead><tr><th>Bytes</th><th>Campo</th><th>Valor típico</th></tr></thead>
  <tbody>
    <tr><td>0–5</td><td>MAC destino (Ethernet)</td><td><code>ff:ff:ff:ff:ff:ff</code> en la petición</td></tr>
    <tr><td>6–11</td><td>MAC origen (Ethernet)</td><td>la del que pregunta</td></tr>
    <tr><td>12–13</td><td>EtherType</td><td><code>0x0806</code> = ARP</td></tr>
    <tr><td>14–15</td><td>Tipo de hardware</td><td><code>1</code> = Ethernet</td></tr>
    <tr><td>16–17</td><td>Tipo de protocolo</td><td><code>0x0800</code> = IPv4</td></tr>
    <tr><td>18</td><td>Largo de dirección de hardware</td><td><code>6</code></td></tr>
    <tr><td>19</td><td>Largo de dirección de protocolo</td><td><code>4</code></td></tr>
    <tr><td>20–21</td><td>Opcode</td><td><code>1</code> petición, <code>2</code> respuesta</td></tr>
    <tr><td>22–27</td><td>MAC del emisor</td><td></td></tr>
    <tr><td>28–31</td><td>IP del emisor</td><td></td></tr>
    <tr><td>32–37</td><td>MAC buscada</td><td>ceros en la petición</td></tr>
    <tr><td>38–41</td><td>IP buscada</td><td></td></tr>
    <tr><td>42–59</td><td>Relleno</td><td>hasta los 60 bytes mínimos</td></tr>
  </tbody>
</table></div>

<h3>Casos especiales que vas a ver</h3>
<ul>
  <li><strong>ARP gratuito</strong>: un equipo anuncia su propia IP sin que nadie pregunte (IP buscada = IP del emisor). Sirve para detectar IP duplicadas al arrancar y para actualizar las tablas de los demás cuando cambia la MAC, por ejemplo en un failover de gateway.</li>
  <li><strong>Sin respuesta</strong>: si nadie tiene esa IP, no vuelve nada. El emisor reintenta unas veces y descarta el paquete que quería mandar.</li>
  <li><strong>Proxy ARP</strong>: un router contesta en nombre de una IP que está detrás de él. Existe, pero suele indicar una máscara mal configurada.</li>
</ul>

<h2>La captura: una tormenta ARP</h2>
<p>La muestra <code>arp-storm.pcap</code> de la wiki de Wireshark tiene <strong>622 tramas en 29 segundos y todas son peticiones ARP</strong>. No hay una sola respuesta. Esto es lo que sale al analizarla:</p>
<pre><span class="c">$ capinfos arp-storm.pcap</span>
Number of packets:   622
Capture duration:    28,969106 seconds
Average packet rate: 21 packets/s

<span class="c">$ tshark -r arp-storm.pcap -T fields -e arp.opcode | sort | uniq -c</span>
    622 <b>1</b>                       <span class="c">← solo peticiones, ninguna respuesta (2)</span>

<span class="c">$ tshark -r arp-storm.pcap -T fields -e eth.src | sort -u</span>
<b>00:07:0d:af:f4:54</b>              <span class="c">← una sola MAC origen (OUI de Cisco)</span></pre>
<p>Las primeras tramas se ven así en Wireshark:</p>
<pre>1  0.000000 Cisco_af:f4:54 → Broadcast ARP 60 Who has 24.166.173.159? Tell <b>24.166.172.1</b>
2  0.098594 Cisco_af:f4:54 → Broadcast ARP 60 Who has 24.166.172.141? Tell <b>24.166.172.1</b>
4  0.211791 Cisco_af:f4:54 → Broadcast ARP 60 Who has 65.28.78.76? Tell <b>65.28.78.1</b>
9  0.455104 Cisco_af:f4:54 → Broadcast ARP 60 Who has 69.76.220.131? Tell <b>69.76.216.1</b></pre>
<p>Y la trama 1 en hexadecimal, para ubicar cada campo de la tabla de arriba:</p>
<pre><b>ff ff ff ff ff ff</b> 00 07 0d af f4 54 <b>08 06</b>  <span class="c">destino broadcast, origen, EtherType ARP</span>
00 01 08 00 06 04 <b>00 01</b>                    <span class="c">Ethernet, IPv4, 6, 4, opcode 1</span>
00 07 0d af f4 54 18 a6 ac 01              <span class="c">MAC e IP del emisor (24.166.172.1)</span>
00 00 00 00 00 00 18 a6 ad 9f              <span class="c">MAC buscada en ceros, IP buscada (24.166.173.159)</span>
06 01 04 00 00 00 00 02 01 00 03 02 ...    <span class="c">18 bytes de relleno</span></pre>

<h3>Qué cuentan los números</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Dato</th><th>Valor</th><th>Lectura</th></tr></thead>
  <tbody>
    <tr><td>MAC de origen distintas</td><td>1</td><td>Todo sale de una sola interfaz de router.</td></tr>
    <tr><td>IP de emisor distintas</td><td>9 (24.166.172.1, 69.76.216.1, 65.26.92.1…)</td><td>La misma interfaz es gateway <code>.1</code> de nueve redes: tiene direcciones secundarias.</td></tr>
    <tr><td>IP buscadas distintas</td><td>303</td><td>No pregunta por pocos vecinos: pregunta por cientos.</td></tr>
    <tr><td>Reintentos por IP</td><td>hasta 10 (69.76.222.157)</td><td>Las mismas IP se repiten porque nadie contesta.</td></tr>
    <tr><td>Ritmo</td><td>21 por segundo de media, pico de 33 en un segundo</td><td>Constante durante toda la captura: no es un arranque puntual.</td></tr>
  </tbody>
</table></div>
<p>Un router hace ARP cuando tiene que entregar un paquete a una IP de una red directamente conectada y no conoce su MAC. Que lo haga para cientos de IP, sin respuesta y sin parar, sugiere que le está llegando tráfico hacia direcciones donde no hay nadie, por ejemplo un escaneo desde Internet sobre esos rangos. La captura sola no lo prueba (no tiene el tráfico IP que lo dispara), así que tomalo como <strong>hipótesis</strong>, no como conclusión.</p>
<div class="note"><p>Que no haya respuestas tiene dos explicaciones posibles, y conviene pensar siempre en las dos: o esas IP no existen, o <strong>el punto de captura no las ve</strong>. Las respuestas ARP van en unicast al router; un equipo conectado a otro puerto del switch solo recibe los broadcast.</p></div>
<p>Detalle fino: Wireshark marca en cada trama “Didn't find padding of zeros”. El relleno de esta placa no son ceros sino restos de memoria. No afecta a ARP, pero es la clase de cosa que a veces delata qué equipo generó una trama.</p>

<h2>Comandos</h2>
<h3>Cisco IOS</h3>
<div class="note verificar"><p>Los comandos de IOS de esta sección, sus salidas y los valores por defecto (como los 4 h de <code>arp timeout</code>) no tienen fuente en la carpeta de material: probalos en Packet Tracer antes de darlos por buenos.</p></div>
<pre>R1# <b>show ip arp</b>                       <span class="c">tabla ARP: IP, edad en minutos, MAC, interfaz</span>
R1# show ip arp 192.168.1.10           <span class="c">una sola entrada</span>
R1# <b>clear ip arp 192.168.1.10</b>          <span class="c">borra una entrada</span>
R1# clear arp-cache                    <span class="c">borra todas las dinámicas</span>
R1(config-if)# arp timeout 14400       <span class="c">vencimiento en segundos (4 h es el valor por defecto)</span>
SW1# show mac address-table dynamic    <span class="c">en el switch: qué MAC aprendió en qué puerto</span></pre>
<p>En la salida de <code>show ip arp</code>, una edad de <code>-</code> indica una IP del propio router. Para seguir una MAC de punta a punta: la tabla ARP del router te da la MAC de una IP y la tabla MAC del switch te dice en qué puerto está.</p>
<h3>Linux</h3>
<pre>$ <b>ip neigh show</b>                        <span class="c">tabla de vecinos: REACHABLE, STALE, FAILED…</span>
$ sudo ip neigh flush dev eth0         <span class="c">vacía la tabla de esa interfaz</span>
$ arping -I eth0 -c 3 192.168.1.1      <span class="c">pregunta por ARP, sin pasar por IP</span>
$ sudo tcpdump -n -e -i eth0 arp       <span class="c">-e muestra las MAC de la trama</span></pre>
<h3>Windows</h3>
<pre>&gt; arp -a                               <span class="c">tabla ARP por interfaz</span>
&gt; arp -d *                             <span class="c">vacía la tabla (consola como administrador)</span>
&gt; Get-NetNeighbor -AddressFamily IPv4  <span class="c">lo mismo en PowerShell</span></pre>
<h3>Filtros de Wireshark</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Filtro</th><th>Muestra</th></tr></thead>
  <tbody>
    <tr><td><code>arp</code></td><td>todo ARP</td></tr>
    <tr><td><code>arp.opcode == 1</code> / <code>arp.opcode == 2</code></td><td>solo peticiones / solo respuestas</td></tr>
    <tr><td><code>arp.isgratuitous</code></td><td>ARP gratuitos</td></tr>
    <tr><td><code>arp.duplicate-address-detected</code></td><td>la misma IP vista con dos MAC distintas</td></tr>
    <tr><td><code>arp.src.proto_ipv4 == 24.166.172.1</code></td><td>todo lo que dice ser de esa IP</td></tr>
  </tbody>
</table></div>

<!--lab-->

<h2>Mirada SOC</h2>
<p>ARP no tiene autenticación: cualquier equipo del segmento puede decir “esa IP soy yo”, y los demás lo anotan. Además, según la RFC, quien recibe un mensaje ARP actualiza la entrada que ya tenía del emisor <strong>antes</strong> de mirar si es petición o respuesta, y la MAC nueva pisa a la vieja. Eso, pensado para que todo se arregle solo cuando se cambia una placa, es exactamente lo que aprovecha el envenenamiento.</p>
<h3>Qué buscar</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Señal</th><th>Qué puede ser</th><th>Cómo verlo</th></tr></thead>
  <tbody>
    <tr><td>La IP del gateway aparece con dos MAC</td><td>Envenenamiento ARP para hacer man-in-the-middle</td><td><code>arp.duplicate-address-detected</code>; comparar la MAC del gateway con la conocida</td></tr>
    <tr><td>Muchas respuestas o gratuitos sin petición previa</td><td>Alguien empuja entradas falsas en las tablas</td><td><code>arp.opcode == 2</code> o <code>arp.isgratuitous</code> desde una MAC que no es de un router</td></tr>
    <tr><td>Un host común pregunta por toda la red en orden</td><td>Barrido de descubrimiento (escaneo ARP) desde un equipo comprometido</td><td>Una IP origen con cientos de IP buscadas consecutivas</td></tr>
    <tr><td>Un router pregunta por cientos de IP sin respuesta</td><td>Tráfico hacia direcciones vacías: escaneo desde afuera o una ruta mal hecha (el caso de <code>arp-storm.pcap</code>)</td><td>Petición tras petición desde la IP del gateway; correlacionar con el tráfico IP entrante</td></tr>
    <tr><td>Broadcast ARP que no para y crece</td><td>Bucle de capa 2 o tormenta</td><td>Gráfico de E/S de Wireshark; contadores de broadcast en el switch</td></tr>
  </tbody>
</table></div>
<h3>Qué mitiga</h3>
<div class="note verificar"><p>Lo que sigue sobre DAI (qué descarta, puertos confiables, límite de ARP por segundo) y la configuración del switch no tienen fuente en la carpeta de material: el CCNA solo lo nombra como tema. Probalo en Packet Tracer.</p></div>
<ul>
  <li><strong>Dynamic ARP Inspection (DAI)</strong> en el switch: descarta mensajes ARP cuyo par IP→MAC no coincide con lo que aprendió DHCP snooping. Los puertos hacia routers y otros switches se marcan como confiables. También limita cuántos ARP por segundo acepta en cada puerto no confiable.</li>
  <li><strong>Entradas estáticas</strong> para equipos críticos, donde sea manejable.</li>
  <li><strong>Segmentar en VLAN</strong>: el alcance de un ataque o de una tormenta ARP termina en el dominio de broadcast.</li>
  <li><strong>Storm control</strong> en los puertos de acceso, para que un broadcast desbocado no tumbe al resto.</li>
</ul>
<pre>SW1(config)# ip dhcp snooping
SW1(config)# ip dhcp snooping vlan 10
SW1(config)# <b>ip arp inspection vlan 10</b>
SW1(config)# interface g0/1
SW1(config-if)# ip dhcp snooping trust
SW1(config-if)# <b>ip arp inspection trust</b>       <span class="c">uplink hacia el router</span>
SW1# show ip arp inspection statistics</pre>
<div class="note warn"><p>En un IDS, ARP casi no aparece: las herramientas de red como Zeek y Suricata trabajan sobre IP para arriba. Para ARP, la fuente de verdad suele ser el switch (DAI, logs de seguridad de puerto) o un sensor que vea el broadcast del segmento.</p></div>

<!--juegos-->

<h2>Caso para resolver: Internet anda lento en una sola PC</h2>
<p>En la red 192.168.10.0/24, la usuaria de PC-A (192.168.10.21) dice que todo le anda lento y a veces se le corta. PC-B (192.168.10.22) anda bien. El router R1 es el gateway, 192.168.10.1, con MAC <code>00:1a:2b:10:00:01</code>. Te pasan estas tablas:</p>
<pre><span class="c">PC-A&gt; arp -a</span>
192.168.10.1     00-50-56-3c-7e-99   dinámico
192.168.10.23    00-50-56-3c-7e-99   dinámico

<span class="c">PC-B&gt; arp -a</span>
192.168.10.1     00-1a-2b-10-00-01   dinámico

<span class="c">R1# show ip arp</span>
Internet  192.168.10.1    -   001a.2b10.0001  ARPA  Gi0/0
Internet  192.168.10.21   3   0050.563c.7e99  ARPA  Gi0/0
Internet  192.168.10.22   7   00aa.bb00.0022  ARPA  Gi0/0
Internet  192.168.10.23   3   0050.563c.7e99  ARPA  Gi0/0</pre>
<div class="note verificar"><p>El formato de la salida de <code>show ip arp</code> no tiene fuente en la carpeta de material: comparalo con el de Packet Tracer.</p></div>
<p><strong>Pensalo antes de abrir la solución:</strong></p>
<ol><li>Qué equipo es el atacante y en qué dato te basás.</li><li>Qué tráfico está interceptando y en qué sentido.</li><li>Cómo lo confirmarías con una captura: dónde capturás y qué filtro de Wireshark usás.</li><li>Qué hacés ahora para cortarlo y qué cambiarías en la red para que no vuelva a pasar.</li></ol>
<details class="solution"><summary>Ver una solución posible</summary><div class="sol-body"><div class="sol-explain"><p><strong>Atacante:</strong> 192.168.10.23. En PC-A, la IP del gateway tiene la MAC 00:50:56:3c:7e:99, que es la misma de .23; la MAC real del router es 00:1a:2b:10:00:01.</p>
<p><strong>Qué intercepta:</strong> todo lo que PC-A manda hacia afuera de la red pasa por .23, y R1 también le manda a .23 lo que va para PC-A. Es un man-in-the-middle en los dos sentidos; la lentitud y los cortes son el reenvío del atacante. PC-B tiene la MAC correcta del gateway: no fue envenenada (todavía).</p>
<p><strong>Confirmación:</strong> capturar en el segmento (un puerto espejo en el switch o en PC-A) con <code>arp.src.proto_ipv4 == 192.168.10.1 &amp;&amp; eth.src != 00:1a:2b:10:00:01</code>: deberían aparecer respuestas o gratuitos que dicen ser el gateway desde la MAC del atacante, repetidos cada pocos segundos para que las tablas no vuelvan a la normalidad.</p>
<p><strong>Contención:</strong> buscar en qué puerto del switch está esa MAC (tabla de direcciones MAC), apagar o aislar ese puerto y limpiar las tablas ARP de PC-A y de R1. <strong>Mitigación:</strong> DHCP snooping y DAI en la VLAN de usuarios, para que el switch descarte ARP con pares IP→MAC que no aprendió por DHCP, y segmentar para achicar el dominio de broadcast.</p></div></div></details>

<h2>La RFC</h2>
<p><strong>RFC 826</strong> (David C. Plummer, 1982), <em>An Ethernet Address Resolution Protocol</em>. Es corta y se lee en un rato. Lo esencial, con palabras propias:</p>
<ul>
  <li><strong>El problema</strong>: Ethernet permite que varios protocolos compartan el cable gracias al campo de tipo, pero cada uno tiene sus propias direcciones, de largo distinto y sin relación con los 48 bits de la placa. Hacía falta una forma estándar de vincularlas.</li>
  <li><strong>El formato</strong>: el mensaje declara tipo y largo de hardware y de protocolo, así sirve para más que Ethernet e IPv4. Define dos opcodes: 1 petición y 2 respuesta.</li>
  <li><strong>La generación</strong>: si la dirección no está en la tabla, el paquete que se quería mandar se descarta (se asume que la capa de arriba reintentará) y se emite la petición en broadcast.</li>
  <li><strong>La recepción</strong>: si ya hay entrada para el emisor, se actualiza; si el mensaje es para mí, agrego al emisor; recién después miro el opcode, y si es una petición respondo intercambiando los campos.</li>
  <li><strong>La filosofía</strong>: nada de anuncios periódicos. La información viaja cuando hace falta, y casi siempre una sola vez.</li>
</ul>
`,
  juegos: ['arp-falso'],
  lab: {
    titulo: 'ARP entre dos namespaces de Linux',
    herramienta: 'Linux: namespaces',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Armá dos “máquinas” en el mismo segmento con dos <em>network namespaces</em> unidos por un cable virtual (<code>veth</code>). Observá una resolución ARP completa y después engañá a una tabla con un ARP gratuito.</p>
      <p>Necesitás Linux con <code>sudo</code>, <code>iproute2</code>, <code>tcpdump</code> y <code>arping</code> (paquete <code>iputils</code>). Si no tenés Linux, el lab de Ethernet y ARP de Kurose y Ross hace la misma observación sobre tu placa y trae una traza para analizar (enlace en Fuentes).</p>`,
    topologia: `┌──── namespace a ────┐            ┌──── namespace b ────┐
│ va   10.0.0.1/24    ├─── veth ───┤ vb   10.0.0.2/24    │
└─────────────────────┘            └─────────────────────┘`,
    pasos: [
      { titulo: 'Armar la red', html: `<pre>sudo ip netns add a
sudo ip netns add b
sudo ip link add va type veth peer name vb
sudo ip link set va netns a
sudo ip link set vb netns b
sudo ip -n a addr add 10.0.0.1/24 dev va
sudo ip -n b addr add 10.0.0.2/24 dev vb
sudo ip -n a link set va up
sudo ip -n b link set vb up</pre>` },
      { titulo: 'Ver una resolución', html: `<pre><span class="c"># terminal 2: escuchar en b</span>
sudo ip netns exec b tcpdump -n -e -i vb arp

<span class="c"># terminal 1: la tabla de a está vacía; después, un ping</span>
sudo ip -n a neigh
sudo ip netns exec a ping -c 1 10.0.0.2</pre>
<p>Antes de mirar tcpdump: ¿cuántas tramas ARP esperás? ¿A qué MAC va cada una? ¿Va a aprender <code>b</code> la MAC de <code>a</code> sin haber preguntado?</p>` },
      { titulo: 'Engañar a la tabla', html: `<pre><span class="c"># b cambia su MAC y lo anuncia con un ARP gratuito</span>
sudo ip -n b link set vb address 02:00:00:00:00:99
sudo ip netns exec b arping -U -I vb -c 1 10.0.0.2</pre>
<p>Antes de mirar: ¿qué MAC va a tener <code>a</code> para 10.0.0.2?</p>` },
      { titulo: 'Limpiar', html: `<pre>sudo ip netns del a
sudo ip netns del b</pre>` },
    ],
    verificacion: `<pre>sudo ip -n a neigh     <span class="c">después del paso 2: 10.0.0.2 con la MAC de vb</span>
sudo ip -n b neigh     <span class="c">después del paso 2: 10.0.0.1 con la MAC de va</span>
sudo ip -n a neigh     <span class="c">después del paso 3: 10.0.0.2 con 02:00:00:00:00:99</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> tcpdump muestra dos tramas: la petición, de la MAC de <code>va</code> a <code>ff:ff:ff:ff:ff:ff</code> (“who-has 10.0.0.2 tell 10.0.0.1”), y la respuesta, en unicast a la MAC de <code>va</code> (“10.0.0.2 is-at …”). <code>b</code> sí aprende a <code>a</code> sin preguntar: era el destino de la petición y, como dice la RFC 826, el destino agrega al emisor.</p>
      <p><strong>Paso 3.</strong> <code>a</code> pasa a tener 02:00:00:00:00:99 para 10.0.0.2. Ya tenía una entrada para esa IP, y el ARP gratuito la actualizó sin ninguna verificación: es el mecanismo que usa un envenenamiento. Si la tabla no cambia, esperá un par de segundos y repetí el <code>arping</code>: Linux ignora actualizaciones muy seguidas sobre la misma entrada.</p>`,
    jeremy: [{ curso: 'CCNA', dia: 'Day 12', tema: 'Life of a Packet' }, { curso: 'ENCOR', dia: 'lab 003', tema: 'ARP' }],
  },
  quiz: [
    { q: 'Un host 192.168.1.10/24 quiere mandar un paquete a 8.8.8.8. ¿Por qué IP pregunta en ARP?', o: ['Por 8.8.8.8', 'Por su gateway por defecto, por ejemplo 192.168.1.1', 'Por 192.168.1.255', 'Por ninguna: para destinos de Internet no hace falta ARP'], a: 1,
      e: '8.8.8.8 está en otra red. El paquete IP lleva 8.8.8.8 como destino, pero la trama Ethernet va a la MAC del siguiente salto, que es el gateway. ARP solo resuelve dentro del segmento.' },
    { q: '¿Por qué la petición ARP va en broadcast y la respuesta en unicast?', o: ['Porque el que pregunta no sabe la MAC destino, y el que responde ya recibió la MAC del emisor dentro de la petición', 'Porque los switches no reenvían respuestas en broadcast', 'Porque la RFC prohíbe dos broadcast seguidos', 'Porque la respuesta va cifrada'], a: 0,
      e: 'Quien pregunta solo puede dirigirse a todos. Quien responde ya tiene la MAC del emisor en el campo de MAC del emisor de la petición, así que contesta directo.' },
    { q: '¿Qué EtherType lleva una trama que transporta ARP?', o: ['0x0800', '0x0806', '0x86DD', '0x8100'], a: 1,
      e: 'ARP va directo sobre Ethernet con EtherType 0x0806, no dentro de IP. 0x0800 es IPv4; en la captura se ve en el campo de tipo de protocolo dentro del mensaje ARP.' },
    { q: 'Contando desde el byte 0 de la trama Ethernet, ¿dónde empieza el opcode de ARP?', o: ['En el byte 12', 'En el byte 14', 'En el byte 20', 'En el byte 22'], a: 2,
      e: '14 bytes de cabecera Ethernet, más 2 de tipo de hardware, 2 de tipo de protocolo y 1 + 1 de largos: el opcode ocupa los bytes 20 y 21.' },
    { q: 'En arp-storm.pcap, ¿qué dato muestra que todas las peticiones salen de un único equipo?', o: ['Que hay 303 IP buscadas distintas', 'Que hay una sola MAC de origen', 'Que hay 9 IP de emisor distintas', 'Que el ritmo medio es de 21 por segundo'], a: 1,
      e: 'Las 622 tramas tienen la misma MAC origen (OUI de Cisco). Las 9 IP de emisor distintas no contradicen eso: son direcciones de una misma interfaz que es gateway de varias redes.' },
    { q: 'Tu equipo es 10.0.0.10. Recibe una petición ARP de 10.0.0.5, que no está en tu tabla, preguntando por 10.0.0.9. ¿Qué hace tu tabla?', o: ['Agrega 10.0.0.5', 'Agrega 10.0.0.9', 'Nada: el emisor no estaba y la petición no es para vos', 'Borra todas las entradas'], a: 2,
      e: 'Según la RFC 826 solo se actualiza un emisor que ya estaba, o se agrega si el mensaje es para vos. Ninguna de las dos cosas pasa acá.' },
    { q: '¿Qué regla de la RFC 826 aprovecha un envenenamiento ARP?', o: ['Que una respuesta se acepta solo si antes hubo una petición', 'Que si el emisor ya está en la tabla se actualiza su MAC sin verificar nada, sea petición o respuesta', 'Que las entradas de la tabla no vencen nunca', 'Que las respuestas se mandan en broadcast'], a: 1,
      e: 'La actualización se hace antes de mirar el opcode y sin autenticación: alcanza con mandar un mensaje con la IP del gateway y la MAC propia para que la víctima cambie su entrada.' },
    { q: '¿Qué caracteriza a un ARP gratuito?', o: ['La IP buscada es la misma que la IP del emisor', 'Usa el opcode 3', 'Va siempre en unicast al gateway', 'No lleva MAC del emisor'], a: 0,
      e: 'El equipo anuncia su propia IP sin que nadie pregunte. Sirve para detectar IP duplicadas y para actualizar tablas cuando cambia una MAC; también lo usa un atacante.' },
  ],
  sources: [
    { title: 'RFC 826, An Ethernet Address Resolution Protocol', ref: '30-rfc/rfc826.txt',
      url: 'https://www.rfc-editor.org/rfc/rfc826',
      points: ['The Problem y Motivation: por qué hace falta ARP.', 'Packet format: campos y opcodes.', 'Packet Generation y Packet Reception: el algoritmo de envío y recepción, y la actualización antes de mirar el opcode.', 'Why is it done this way??: por qué no hay anuncios periódicos.', 'Resumido con palabras propias (licencia IETF Trust).'] },
    { title: 'Captura arp-storm.pcap (wiki de Wireshark, SampleCaptures)', ref: '40-trafico/muestras/arp-storm.md',
      url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Ficha: jerarquía de protocolos y primeros 40 paquetes.', 'Conteos propios con capinfos y tshark sobre arp-storm.pcap: opcodes, MAC e IP de origen, IP buscadas, reintentos y ritmo por segundo.', 'La captura no se redistribuye: se descarga de la wiki.'] },
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/internetworking_basic-ip.md',
      url: 'https://book.systemsapproach.org/internetworking/basic-ip.html',
      points: ['§3.3.6 Address Translation (ARP): por qué no sirve codificar la MAC en la IP, la caché que vence, la petición en broadcast y quién agrega o refresca entradas.', 'Licencia CC BY 4.0.'] },
    { title: 'J. Kurose y K. Ross, Wireshark Lab: Ethernet and ARP v9', ref: '40-trafico/kurose-labs/Wireshark_Ethernet_ARP_v9.md',
      url: 'https://gaia.cs.umass.edu/kurose_ross/wireshark.php',
      points: ['§2 The Address Resolution Protocol: vaciar la caché y observar petición y respuesta.', 'Traza alternativa: ethernet-wireshark-trace1 en wireshark-traces-9e.zip.', 'Solo se resume y se enlaza.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['4.7.b Dynamic ARP inspection: el tema de la mirada SOC que entra en el CCNA.', 'Solo nombra el tema: los comandos de IOS y el detalle de DAI quedan a verificar en Packet Tracer.'] },
  ],
};
