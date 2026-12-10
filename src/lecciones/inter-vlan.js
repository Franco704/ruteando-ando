// Unidad 2, lección 5. Texto propio. La necesidad de un router entre VLAN sale de CNP3 (Virtual LANs) y de la decisión de
// entrega de Systems Approach §3.3.4; router-on-a-stick, de netlab-examples (MIT). Configuración de IOS sin fuente en la carpeta.
// Datos de captura: tshark sobre vlan.cap.gz.
export const interVlan = {
  id: 'inter-vlan',
  unidad: 2,
  title: 'Ruteo entre VLAN y SVI',
  keywords: 'inter vlan routing router on a stick subinterfaz encapsulation dot1q svi interface vlan switch capa 3 multicapa ip routing gateway por vlan',
  tldr: 'Cada VLAN es una subred IP y para pasar de una a otra hace falta un router. Puede ser un router con una subinterfaz por VLAN sobre un trunk (router-on-a-stick) o un switch de capa 3 con una interfaz virtual (SVI) por VLAN.',
  goals: [
    'Explicar por qué dos VLAN necesitan un router para hablar.',
    'Comparar router-on-a-stick y SVI en un switch de capa 3.',
    'Seguir en una captura un paquete que cambia de VLAN al pasar por el router.',
    'Reconocer un equipo con patas en dos VLAN que se saltea el router.',
  ],
  body: `
<h2>El problema</h2>
<p>Separaste Ventas (VLAN 10, 192.168.10.0/24) y Contabilidad (VLAN 20, 192.168.20.0/24). Ahora Ventas necesita imprimir en una impresora de Contabilidad. Una PC de Ventas hace el AND de la unidad 1, ve que el destino está en otra red y le manda la trama a su gateway. Pero ¿quién es el gateway, si el switch no rutea y las VLAN no se tocan?</p>

<h2>Cómo funciona</h2>
<p>Hace falta un equipo de capa 3 con <strong>una dirección IP en cada VLAN</strong>: el gateway de cada subred. Hay tres formas:</p>
<div class="table-wrap"><table>
  <thead><tr><th>Forma</th><th>Cómo</th><th>A favor</th><th>En contra</th></tr></thead>
  <tbody>
    <tr><td>Una interfaz por VLAN</td><td>Un cable de un puerto de acceso de cada VLAN a una interfaz del router</td><td>Simple</td><td>Una interfaz y un cable por VLAN: no escala</td></tr>
    <tr><td><strong>Router-on-a-stick</strong></td><td>Un solo trunk hacia el router; una <em>subinterfaz</em> por VLAN, cada una con su etiqueta y su IP</td><td>Un cable para todas las VLAN</td><td>Todo el tráfico entre VLAN sube y baja por el mismo enlace</td></tr>
    <tr><td><strong>SVI</strong> en un switch de capa 3</td><td>Una interfaz virtual <code>interface vlan N</code> por VLAN, dentro del propio switch</td><td>El ruteo se hace en el switch, sin cuello de botella</td><td>Hace falta un switch que rutee</td></tr>
  </tbody>
</table></div>
<p>En cualquiera de las tres, el recorrido es el mismo: la PC de Ventas manda la trama a la MAC del gateway en la VLAN 10; el router mira la IP de destino, baja el TTL y arma una trama nueva en la VLAN 20, con su propia MAC de origen y la MAC de la impresora como destino.</p>

<h2>La captura: un router en nueve VLAN</h2>
<p>En <code>vlan.cap.gz</code>, la misma MAC manda broadcasts en casi todas las VLAN, siempre desde la dirección .254 de cada una:</p>
<pre><span class="c">$ tshark -r vlan.cap.gz -Y "ip.dst==255.255.255.255" -T fields -e vlan.id -e ip.src -e eth.src</span>
5     131.151.5.254     <b>00:e0:f9:cc:18:00</b>
6     131.151.6.254     <b>00:e0:f9:cc:18:00</b>
7     131.151.1.254     <b>00:e0:f9:cc:18:00</b>
10    131.151.10.254    <b>00:e0:f9:cc:18:00</b>
…     <span class="c">(nueve VLAN en total; son anuncios de RIP, un protocolo de ruteo, al puerto UDP 520)</span></pre>
<p>Un solo equipo con una IP en cada VLAN y una única MAC: es el router entre VLAN de esta red, con una subinterfaz o una SVI por VLAN. Y se lo ve trabajar:</p>
<pre>58  VLAN 32  eth.src <b>00:e0:f9:cc:18:00</b> (router)   131.151.6.171  → 131.151.32.129  ICMP  <b>TTL 63</b>
59  VLAN 6   eth.src 00:40:05:40:ef:24          131.151.32.129 → 131.151.6.171   ICMP  TTL 255</pre>
<ul>
  <li><strong>La ida</strong> (58): 131.151.6.171 está en la VLAN 6 y le habla a 131.151.32.129, en la 32. El paquete aparece en la VLAN 32 con la MAC del router como origen y TTL 63: salió con 64 y pasó por un router.</li>
  <li><strong>La vuelta</strong> (59) no pasa por el router: 131.151.32.129 la manda <em>directo</em> en la VLAN 6, con su propia MAC. Ese equipo tiene una interfaz en la VLAN 32 y otra en la 6 (es, probablemente, donde se tomó la captura).</li>
</ul>
<p>Es un camino <strong>asimétrico</strong>: la ida cruza el router y la vuelta no. Funciona, pero un filtro que esté en el router solo ve la mitad de la conversación.</p>

<h2>Comandos</h2>
<div class="note verificar"><p>Los comandos de IOS no tienen fuente en la carpeta: probalos en Packet Tracer. netlab-examples trae una topología de router-on-a-stick para otros equipos.</p></div>
<pre><span class="c">Router-on-a-stick: el puerto del switch hacia R1 es trunk</span>
R1(config)# interface g0/0
R1(config-if)# no shutdown
R1(config)# interface <b>g0/0.10</b>
R1(config-subif)# <b>encapsulation dot1Q 10</b>
R1(config-subif)# ip address 192.168.10.1 255.255.255.0
R1(config)# interface g0/0.20
R1(config-subif)# encapsulation dot1Q 20
R1(config-subif)# ip address 192.168.20.1 255.255.255.0

<span class="c">SVI en un switch de capa 3</span>
SW1(config)# <b>ip routing</b>
SW1(config)# <b>interface vlan 10</b>
SW1(config-if)# ip address 192.168.10.1 255.255.255.0
SW1(config-if)# no shutdown
SW1# show ip interface brief                 <span class="c">las SVI y subinterfaces, con su estado</span>
SW1# show ip route connected</pre>
<p>Una SVI solo queda arriba si la VLAN existe y tiene al menos un puerto activo en ella (o un trunk que la lleve).</p>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>El router entre VLAN es el punto de control.</strong> Ahí van las ACL que deciden quién habla con quién (unidad 6). Sin ellas, separar en VLAN solo cortó el broadcast.</li>
  <li><strong>Equipos con dos patas.</strong> Un servidor o una PC con interfaces en dos VLAN (como 131.151.32.129) une las dos redes por su cuenta, sin pasar por el router ni por sus filtros. Si alguien lo compromete, tiene un puente entre las dos.</li>
  <li><strong>El TTL cuenta saltos.</strong> En una captura dentro de una VLAN, un paquete con TTL 63 o 127 viene de otra subred a través de un router; con 64 o 128, de un vecino directo. Sirve para saber si algo “interno” cruzó el router.</li>
</ul>

<h2>Para leer más</h2>
<p>No hay RFC: el ruteo entre VLAN es la decisión de entrega de IP (Systems Approach §3.3.4) aplicada a una VLAN por subred. El temario CCNA lo pide como tema 2.1.d (SVI). El ejemplo <code>vlan-router-on-a-stick</code> de netlab-examples arma dos VLAN repartidas en dos switches y terminadas en un router.</p>
`,
  quiz: [
    { q: 'Dos PC en VLAN distintas del mismo switch quieren hablar. ¿Qué hace falta?', o: ['Nada: están en el mismo switch', 'Un router o un switch de capa 3 con una IP en cada VLAN', 'Un hub', 'Un trunk entre las dos PC'], a: 1,
      e: 'Cada VLAN es una subred IP distinta: el tráfico entre ellas se rutea.' },
    { q: 'En router-on-a-stick, ¿cómo sabe el router de qué VLAN viene una trama?', o: ['Por la IP de origen', 'Por la etiqueta 802.1Q: cada subinterfaz atiende una VLAN', 'Por el puerto físico', 'No lo sabe'], a: 1,
      e: 'El enlace al switch es un trunk; cada subinterfaz se asocia a un número de VLAN con encapsulation dot1Q.' },
    { q: '¿Qué ventaja tiene una SVI en un switch de capa 3 sobre router-on-a-stick?', o: ['No necesita direcciones IP', 'El ruteo se hace dentro del switch, sin que todo el tráfico entre VLAN suba y baje por un solo enlace', 'No necesita VLAN', 'Es más segura por defecto'], a: 1,
      e: 'En router-on-a-stick todo pasa dos veces por el mismo trunk.' },
    { q: 'En vlan.cap, la misma MAC es el origen de broadcasts desde 131.151.5.254, 131.151.6.254 y 131.151.10.254, cada uno en su VLAN. ¿Qué es?', o: ['Tres equipos distintos', 'Un router con una interfaz (subinterfaz o SVI) en cada VLAN', 'Un ataque de ARP', 'Un hub'], a: 1,
      e: 'Una MAC, una IP por VLAN, siempre la .254: el gateway de todas esas subredes.' },
    { q: 'Un ping de 131.151.6.171 llega a la VLAN 32 con TTL 63 y con la MAC del router como origen. ¿Qué te dice?', o: ['Que no pasó por ningún router', 'Que salió con 64 y pasó por un router, que armó la trama nueva', 'Que está fragmentado', 'Que la VLAN 32 es la nativa'], a: 1,
      e: 'El router baja el TTL y pone su MAC como origen de la trama en la VLAN de salida.' },
    { q: 'La respuesta a ese ping vuelve directo por la VLAN 6, sin pasar por el router. ¿Qué riesgo trae?', o: ['Ninguno', 'Que un filtro en el router solo ve la mitad de la conversación, y que ese equipo une dos VLAN por fuera del router', 'Que se pierde el CRC', 'Que el TTL llega a cero'], a: 1,
      e: 'Un equipo con interfaces en dos VLAN es un camino alternativo que esquiva los controles del router.' },
  ],
  sources: [
    { title: 'O. Bonaventure, CNP3, Virtual LANs', ref: '10-libros/cnp3-bonaventure/protocols_ethernet.md', url: 'https://www.computer-networking.info/',
      points: ['Un equipo no puede intercambiar tramas fuera de su VLAN.', 'Licencia CC BY-SA 3.0.'] },
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/internetworking_basic-ip.md', url: 'https://book.systemsapproach.org/internetworking/basic-ip.html',
      points: ['§3.3.4: entrega directa o al router según la red del destino.', 'Licencia CC BY 4.0.'] },
    { title: 'ipSpace, netlab-examples: vlan-router-on-a-stick', ref: '70-labs/netlab-examples/VLAN/vlan-router-on-a-stick/README.md', url: 'https://github.com/ipspace/netlab-examples',
      points: ['Dos VLAN extendidas en dos switches y terminadas en un router. Licencia MIT, © Ivan Pepelnjak (ipSpace.net AG) y colaboradores.'] },
    { title: 'Captura vlan.cap.gz (wiki de Wireshark)', ref: '40-trafico/muestras/vlan.cap.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Broadcasts del gateway por VLAN (tshark: vlan.id, ip.src, eth.src, puerto 520).', 'Tramas 58 y 59: VLAN, MAC, IP y TTL de un ping entre la VLAN 6 y la 32.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md', points: ['2.1.d Switch virtual interface (SVI). Solo nombra el tema.'] },
  ],
};
