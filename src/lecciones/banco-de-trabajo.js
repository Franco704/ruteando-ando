// Unidad 0, lección 1. Texto propio. Herramientas: README de containerlab-free-labs (MIT) y su lab linux-network-namespaces.
export const bancoDeTrabajo = {
  id: 'banco-de-trabajo',
  unidad: 0,
  title: 'Tu banco de trabajo',
  keywords: 'packet tracer namespaces netns veth containerlab frr docker laboratorio vtysh',
  tldr: 'Redes se aprende rompiendo redes, y para eso hace falta un lugar donde romperlas sin miedo. Esta guía usa tres: Packet Tracer para la CLI de Cisco, namespaces de Linux para ver los protocolos desnudos y containerlab con FRR para ruteo de verdad.',
  goals: [
    'Elegir la herramienta adecuada para cada tipo de lab.',
    'Armar una red de dos LAN y un router con namespaces de Linux.',
    'Capturar el tráfico de tu propio lab para analizarlo después.',
    'Saber qué riesgos tiene un lab mal aislado.',
  ],
  body: `
<h2>El problema</h2>
<p>Para entender un protocolo hay que verlo funcionar, y para entender por qué existe hay que verlo fallar. Hacer eso con equipos reales es caro y lento, y hacerlo en la red de tu casa o de tu trabajo es mala idea: un bucle, una ruta mal puesta o un ARP falso afectan a gente que no tiene nada que ver.</p>
<p>La salida es un <strong>banco de trabajo</strong>: una red de mentira, aislada, que podés armar, romper y tirar en minutos.</p>

<h2>Cómo funciona: tres herramientas</h2>
<div class="table-wrap"><table>
  <thead><tr><th>Herramienta</th><th>Qué es</th><th>Para qué la usamos</th></tr></thead>
  <tbody>
    <tr><td><strong>Packet Tracer</strong></td><td>Simulador gratuito de Cisco: dibujás la topología y cada equipo tiene una CLI parecida a la de IOS.</td><td>Configuración de switches y routers Cisco, todo lo que en la guía lleva el aviso “a verificar en Packet Tracer”.</td></tr>
    <tr><td><strong>Namespaces de Linux</strong></td><td>Copias aisladas de la pila de red del kernel: cada una con sus interfaces, direcciones, rutas y tabla ARP. Se unen con cables virtuales <code>veth</code>.</td><td>Ver protocolos reales (ARP, IP, TCP) con <code>tcpdump</code>, sin instalar nada más que <code>iproute2</code>.</td></tr>
    <tr><td><strong>containerlab + FRR</strong></td><td>Levanta topologías enteras con contenedores Docker. FRR es un software de ruteo libre con CLI propia (<code>vtysh</code>).</td><td>OSPF, BGP y MPLS con implementaciones reales.</td></tr>
  </tbody>
</table></div>
<p>Los namespaces son la base de las otras dos herramientas de Linux: un contenedor de Docker tiene su propio namespace de red, y containerlab conecta esos namespaces con pares <code>veth</code>. Lo que aprendas armando namespaces a mano es lo que containerlab hace por vos.</p>
<p>Según el repositorio <em>containerlab-free-labs</em>, un router de FRR en un contenedor usa unos 50 MB de memoria y la topología arranca en unos 30 segundos, contra más de 1 GB por router y diez minutos o más en emuladores basados en máquinas virtuales. Por eso alcanza una notebook común.</p>
<div class="note tip"><p><strong>Qué necesitás:</strong> Packet Tracer en cualquier sistema; para lo demás, un Linux (o una máquina virtual con Linux) con <code>sudo</code>. containerlab necesita además Docker.</p></div>

<h2>La captura: la tuya</h2>
<p>La ventaja de un lab propio es que podés capturar todo, en cualquier punto, sin pedirle permiso a nadie. En namespaces, <code>tcpdump</code> corre dentro del namespace que quieras y guarda la captura para abrirla en Wireshark:</p>
<pre>sudo ip netns exec r tcpdump -n -i r-h2 -w banco.pcap   <span class="c">captura en una interfaz del router</span>
wireshark banco.pcap                                    <span class="c">después, sin sudo</span></pre>
<p>A lo largo de la guía las capturas de terceros se enlazan; las que generes vos en tu banco son tuyas y podés usarlas para practicar.</p>

<h2>Comandos</h2>
<h3>Namespaces</h3>
<div class="note verificar sin-fuente"><p>La sintaxis de <code>ip netns</code> e <code>ip -n</code> no tiene fuente en la carpeta: el lab del repositorio usa contenedores. Comprobala con <code>man ip-netns</code>.</p></div>
<pre>sudo ip netns add h1                         <span class="c">crea un namespace</span>
ip netns list                                <span class="c">los lista</span>
sudo ip link add a type veth peer name b     <span class="c">un cable virtual con dos puntas</span>
sudo ip link set a netns h1                  <span class="c">mete una punta en el namespace</span>
sudo ip -n h1 addr add 10.0.1.10/24 dev a    <span class="c">-n ejecuta ip dentro del namespace</span>
sudo ip netns exec h1 ping 10.0.1.1          <span class="c">cualquier programa, dentro del namespace</span>
sudo ip netns del h1                         <span class="c">lo borra con todo lo que tiene</span></pre>
<h3>containerlab</h3>
<pre>sudo containerlab deploy -t topology.clab.yml     <span class="c">levanta el lab descripto en el archivo</span>
docker exec -it clab-ospf-basics-r1 vtysh          <span class="c">CLI de FRR del router r1</span>
docker exec -it clab-ospf-basics-r1 bash           <span class="c">shell del contenedor</span>
sudo containerlab destroy -t topology.clab.yml    <span class="c">lo tira abajo</span></pre>
<p>Los nombres de los contenedores siguen el patrón <code>clab-&lt;nombre del lab&gt;-&lt;nodo&gt;</code>.</p>

<!--lab-->

<h2>Mirada SOC</h2>
<p>El banco de trabajo es también donde se entrena la detección: armás el ataque en tu red de mentira, capturás y después buscás la huella con las herramientas del analista. Tres cuidados:</p>
<ul>
  <li><strong>Aislamiento.</strong> Un namespace nuevo no tiene salida a tu red hasta que le conectes una interfaz que la tenga. No lo hagas en labs de ataques.</li>
  <li><strong>La red de gestión de containerlab.</strong> containerlab crea una red de gestión (en el lab de namespaces del repositorio, 172.20.21.0/24) para llegar a cada nodo desde tu máquina. Los nodos quedan alcanzables desde el host: no publiques sus puertos ni uses contraseñas reales.</li>
  <li><strong>Solo en lo tuyo.</strong> Escanear, envenenar o capturar en redes ajenas sin autorización es un problema legal y ético. Todo lo ofensivo de esta guía va en el banco.</li>
</ul>

<h2>Para leer más</h2>
<p>Esta unidad no tiene RFC. El repositorio <em>containerlab-free-labs</em> trae seis labs listos (namespaces, OSPF, BGP, firewall, VPN y Zero Trust) que vamos a usar en las unidades siguientes. Si querés repasar la física de la señal antes de seguir, <a href="https://franco704.github.io/modulando-ando/" target="_blank" rel="noopener">Modulando Ando</a> cubre la capa física en detalle.</p>
`,
  lab: {
    titulo: 'Dos LAN y un router con namespaces',
    herramienta: 'Linux: namespaces',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Armá dos redes, 10.0.1.0/24 y 10.0.2.0/24, unidas por un router hecho con un namespace. Comprobá que sin reenvío activado el router no rutea, activalo y capturá el tráfico que lo atraviesa.</p>
      <p>Es la misma idea que el lab <em>linux-network-namespaces</em> de containerlab-free-labs, pero a mano, para ver cada pieza.</p>`,
    topologia: `┌─ h1 ─────────┐          ┌─ r ──────────────────────┐          ┌─ h2 ─────────┐
│ 10.0.1.10/24 ├── veth ──┤ 10.0.1.1     10.0.2.1    ├── veth ──┤ 10.0.2.10/24 │
└──────────────┘          └──────────────────────────┘          └──────────────┘`,
    pasos: [
      { titulo: 'Crear los namespaces y los cables', html: `<pre>for n in h1 h2 r; do sudo ip netns add $n; done
sudo ip link add h1-r type veth peer name r-h1
sudo ip link add h2-r type veth peer name r-h2
sudo ip link set h1-r netns h1
sudo ip link set r-h1 netns r
sudo ip link set h2-r netns h2
sudo ip link set r-h2 netns r</pre>` },
      { titulo: 'Direcciones, interfaces arriba y rutas por defecto', html: `<pre>sudo ip -n h1 addr add 10.0.1.10/24 dev h1-r
sudo ip -n h2 addr add 10.0.2.10/24 dev h2-r
sudo ip -n r addr add 10.0.1.1/24 dev r-h1
sudo ip -n r addr add 10.0.2.1/24 dev r-h2
sudo ip -n h1 link set h1-r up
sudo ip -n h2 link set h2-r up
sudo ip -n r link set r-h1 up
sudo ip -n r link set r-h2 up
sudo ip -n h1 route add default via 10.0.1.1
sudo ip -n h2 route add default via 10.0.2.1</pre>` },
      { titulo: 'Probar sin reenvío', html: `<pre>sudo ip netns exec h1 ping -c 2 10.0.1.1     <span class="c">al router: ¿anda?</span>
sudo ip netns exec h1 ping -c 2 10.0.2.10    <span class="c">a la otra red: ¿anda?</span></pre>
<p>Antes de correrlo: ¿qué esperás de cada ping, y por qué?</p>` },
      { titulo: 'Activar el reenvío y capturar', html: `<pre><span class="c"># terminal 2: capturar del lado de h2</span>
sudo ip netns exec r tcpdump -n -i r-h2 -w banco.pcap

<span class="c"># terminal 1</span>
sudo ip netns exec r sysctl -w net.ipv4.ip_forward=1
sudo ip netns exec h1 ping -c 3 10.0.2.10</pre>
<p>Cortá tcpdump con Ctrl+C y abrí <code>banco.pcap</code> en Wireshark.</p>` },
      { titulo: 'Limpiar', html: `<pre>for n in h1 h2 r; do sudo ip netns del $n; done</pre>` },
    ],
    verificacion: `<pre>sudo ip -n r addr        <span class="c">r-h1 con 10.0.1.1/24 y r-h2 con 10.0.2.1/24, las dos UP</span>
sudo ip -n h1 route      <span class="c">default via 10.0.1.1 y la red 10.0.1.0/24 conectada</span>
sudo ip netns exec h1 ping -c 3 10.0.2.10   <span class="c">después del paso 4: 3 respuestas</span></pre>`,
    solucion: `<p><strong>Paso 3.</strong> El ping al router anda: es una IP del propio namespace <code>r</code>, en la misma red que h1. El ping a h2 no: <code>r</code> recibe el paquete pero, como cualquier Linux, por defecto no reenvía paquetes que no son para él. El repositorio de labs activa el reenvío en su router con la misma línea de <code>sysctl</code>.</p>
      <p><strong>Paso 4.</strong> Con el reenvío activo, el ping anda. En la captura, tomada del lado de h2, los paquetes tienen como origen 10.0.1.10 y como destino 10.0.2.10: el router cambia la trama (MAC de origen y destino), pero no las direcciones IP. El TTL que llega a h2 es uno menos que el que salió de h1, porque cada router lo descuenta (RFC 791).</p>
      <p>Para seguir: agregá una tercera red colgando de <code>r</code> y fijate qué tenés que tocar en cada namespace.</p>`,
    jeremy: [{ curso: 'CCNA', dia: 'Day 01', tema: 'Packet Tracer Introduction' }],
  },
  quiz: [
    { q: '¿Qué aísla un namespace de red de Linux?', o: ['Solo el sistema de archivos', 'La pila de red: interfaces, direcciones, rutas y tablas de vecinos', 'El uso de CPU', 'Nada: es solo un nombre para una interfaz'], a: 1,
      e: 'Cada namespace de red tiene su propia copia de la pila: sus interfaces, sus direcciones, su tabla de ruteo y su tabla ARP. Por eso se comporta como una máquina aparte.' },
    { q: '¿Qué es un par veth?', o: ['Un cable virtual con dos puntas: lo que entra por una sale por la otra', 'Un switch virtual de 24 puertos', 'Una VLAN de Linux', 'Un protocolo de ruteo'], a: 0,
      e: 'Un veth siempre se crea de a pares. Poniendo cada punta en un namespace distinto, los unís como si fueran dos máquinas conectadas con un cable.' },
    { q: 'Querés practicar la configuración de un switch Cisco: VLAN, trunk y port security. ¿Qué herramienta usás?', o: ['Namespaces de Linux', 'containerlab con FRR', 'Packet Tracer', 'Wireshark'], a: 2,
      e: 'Packet Tracer simula equipos Cisco con su CLI. FRR es software de ruteo y los namespaces no tienen la CLI de un switch Cisco.' },
    { q: 'En el lab, h1 llega al router pero no a h2. Todas las direcciones y rutas están bien. ¿Qué falta?', o: ['Una ruta en h1 hacia 10.0.1.0/24', 'Activar el reenvío de paquetes en el namespace del router', 'Un servidor DHCP', 'Reiniciar tcpdump'], a: 1,
      e: 'Linux no reenvía paquetes ajenos por defecto. Con <code>net.ipv4.ip_forward=1</code> el namespace pasa a comportarse como router.' },
    { q: '¿Por qué el repositorio de containerlab dice que alcanza una notebook común para sus labs?', o: ['Porque los routers son contenedores livianos, de unos 50 MB, en lugar de máquinas virtuales de más de 1 GB', 'Porque corre todo en la nube', 'Porque no simula ruteo real', 'Porque usa Packet Tracer por debajo'], a: 0,
      e: 'Cada router de FRR corre en un contenedor que comparte el kernel del host, y la topología arranca en unos 30 segundos.' },
    { q: 'Vas a probar un ataque ARP en tu banco. ¿Qué es lo más importante?', o: ['Usar la red Wi-Fi de tu casa para que sea realista', 'Que el lab no tenga ninguna interfaz conectada a una red real', 'Publicar los puertos de los contenedores', 'Hacerlo como root para que ande más rápido'], a: 1,
      e: 'Un lab aislado no afecta a nadie. Lo ofensivo se practica solo en redes propias y sin salida a redes reales.' },
  ],
  sources: [
    { title: 'containerlab-free-labs (README y lab linux-network-namespaces)', ref: '70-labs/containerlab-free-labs/README.md',
      url: 'https://github.com/ciscoittech/containerlab-free-labs',
      points: ['Comparación de memoria y tiempo de arranque contra emuladores con máquinas virtuales.', 'Comandos <code>containerlab deploy/destroy</code> y acceso con <code>docker exec … vtysh</code> (README de ospf-basics).', 'linux-network-namespaces: namespaces como base de containerlab y Docker, router con <code>net.ipv4.ip_forward=1</code> y red de gestión 172.20.21.0/24 (topology.clab.yml).', 'Licencia MIT. El lab de esta lección está escrito desde cero con la misma idea.'] },
    { title: 'RFC 791, Internet Protocol', ref: '30-rfc/rfc791.txt', url: 'https://www.rfc-editor.org/rfc/rfc791',
      points: ['Time to Live: cada módulo que procesa el datagrama lo descuenta.'] },
    { title: 'Modulando Ando (guía propia)', ref: 'externo', url: 'https://franco704.github.io/modulando-ando/', points: ['La capa física en detalle: señales, ruido, capacidad del canal.'] },
  ],
};
