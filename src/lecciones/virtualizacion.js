// Unidad 0, lección 4. Texto propio sobre Systems Approach (perspectiva del cap. 3 y §3.5, CC BY 4.0), RFC 7348 y
// containerlab-free-labs (MIT). Datos de captura: tshark sobre The-Ultimate-PCAP.pcapng.gz, trama 34506.
export const virtualizacion = {
  id: 'virtualizacion',
  unidad: 0,
  title: 'Virtualización: máquinas, contenedores y redes',
  keywords: 'máquina virtual vm hipervisor contenedor docker namespace inquilino tenant switch virtual vlan vxlan vni overlay vtep 4789',
  tldr: 'Una máquina virtual es una computadora de mentira que se comporta como una de verdad; un contenedor es un proceso aislado que comparte el kernel. Las dos necesitan red, y esa red también es virtual: switches de software, VLAN y túneles como VXLAN.',
  goals: [
    'Explicar qué conserva una máquina virtual y por qué eso importa.',
    'Diferenciar una máquina virtual de un contenedor.',
    'Leer una trama VXLAN: cabeceras de afuera, VNI y trama de adentro.',
    'Entender por qué la virtualización crea puntos ciegos para el monitoreo.',
  ],
  body: `
<h2>El problema</h2>
<p>Un servidor físico por servicio desperdicia hardware: la mayoría pasa el día casi sin trabajar. Juntar muchos servicios en un mismo servidor ahorra, pero trae dos preguntas: cómo hacer que cada uno crea que tiene la máquina para él solo, y cómo conectarlos entre sí y con el resto de la red sin que un cliente vea el tráfico de otro.</p>

<h2>Cómo funciona</h2>
<h3>Máquinas virtuales</h3>
<p>Una <strong>máquina virtual</strong> (VM) ofrece todas las características de una máquina física: CPU, memoria, disco, interfaces de red. En un mismo servidor corren muchas, y el sistema operativo de cada una no sabe que está sobre recursos compartidos. La clave de la virtualización es que <strong>conserva las interfaces</strong> que existían antes: lo que funcionaba en una máquina física funciona igual en una virtual. Y los distintos usuarios, los <strong>inquilinos</strong>, no pueden interferirse entre sí.</p>
<div class="note verificar sin-fuente"><p>El programa que reparte el hardware entre las VM se llama <strong>hipervisor</strong>. Se suelen distinguir dos tipos: el de tipo 1 corre directo sobre el hardware (servidores) y el de tipo 2 corre como un programa más sobre un sistema operativo (VirtualBox en tu notebook). El CCNA lo nombra en el tema 1.2, pero no hay fuente en la carpeta.</p></div>

<h3>Contenedores</h3>
<p>Un <strong>contenedor</strong> no simula una máquina: es un grupo de procesos aislados que comparten el kernel del sistema. Su red es un <strong>namespace</strong> propio, como los del banco de trabajo, conectado al resto con pares <code>veth</code>. Por eso arranca en segundos y ocupa poco: según containerlab-free-labs, un router FRR en contenedor usa unos 50 MB contra más de 1 GB en una VM.</p>

<h3>La red también se virtualiza</h3>
<p>Las VM y los contenedores se conectan a <strong>switches virtuales</strong>, de software, dentro del servidor. Ya en 2012 había en Internet más puertos de switch virtuales que físicos.</p>
<ul>
  <li><strong>VLAN</strong> virtualiza una red de capa 2: varios grupos aislados sobre los mismos switches (unidad 2). El problema en una nube es el límite: el identificador de VLAN da para unas 4094 redes, y un proveedor puede tener muchos más clientes.</li>
  <li><strong>VXLAN</strong> (RFC 7348) mete una trama Ethernet entera dentro de un paquete UDP sobre IP. La red física solo ve UDP entre dos servidores; adentro viaja la red de capa 2 del cliente. Cada red virtual se identifica con un <strong>VNI</strong> de 24 bits: unos 16 millones de segmentos. Es una <em>red superpuesta</em> u <em>overlay</em>.</li>
</ul>
<p>Quien encapsula y desencapsula es el <strong>VTEP</strong>, normalmente dentro del hipervisor: la VM nunca ve la cabecera VXLAN. Y como el VNI separa el tráfico, dos clientes pueden usar las mismas direcciones MAC sin cruzarse.</p>

<h2>La captura: un ping en un túnel</h2>
<p><em>The Ultimate PCAP</em> tiene 84 tramas VXLAN. La 34506, de 148 bytes:</p>
<pre><span class="c">$ tshark -r The-Ultimate-PCAP.pcapng.gz -Y vxlan -T fields \\
    -e frame.number -e ip.src -e ip.dst -e udp.dstport -e vxlan.vni -e frame.protocols</span>
34506  <b>172.16.0.182</b>,192.168.10.1  <b>172.16.0.140</b>,192.168.10.197  <b>4789</b>  <b>7</b>
       eth:ethertype:ip:udp:vxlan:eth:ethertype:ip:icmp:data</pre>
<div class="table-wrap"><table>
  <thead><tr><th>Capa</th><th>Valor</th><th>Quién la ve</th></tr></thead>
  <tbody>
    <tr><td>IP de afuera</td><td>172.16.0.182 → 172.16.0.140</td><td>La red física: los dos VTEP</td></tr>
    <tr><td>UDP</td><td>puerto destino 4789</td><td>El VTEP de destino sabe que adentro viene VXLAN</td></tr>
    <tr><td>VXLAN</td><td>VNI 7</td><td>El VTEP, para saber a qué red virtual entregar</td></tr>
    <tr><td>Ethernet e IP de adentro</td><td>192.168.10.1 → 192.168.10.197</td><td>Las máquinas de la red virtual</td></tr>
    <tr><td>ICMP</td><td>un ping</td><td>Las máquinas de la red virtual</td></tr>
  </tbody>
</table></div>
<p>Como <code>tshark</code> muestra todos los campos <code>ip.src</code> de la trama, aparecen dos por columna: el de afuera y el de adentro. Que Wireshark decodifique lo de adentro depende de que reconozca el puerto 4789.</p>

<h2>Comandos</h2>
<pre>ip link show type veth                          <span class="c">pares veth del host (los de los contenedores)</span>
docker exec -it clab-netns-basics-host1 sh      <span class="c">entrar a un nodo de containerlab</span>
tshark -r captura.pcap -Y "vxlan.vni == 7"      <span class="c">solo una red virtual</span></pre>
<p>Los dos primeros salen de los labs de containerlab-free-labs. El filtro <code>vxlan.vni</code> es el nombre del campo que usa Wireshark.</p>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Tráfico este-oeste invisible.</strong> Dos VM o dos contenedores en el mismo servidor se hablan a través del switch virtual: ese tráfico nunca pasa por un cable ni por el sensor de la red física. Si no capturás dentro del servidor, no lo ves.</li>
  <li><strong>Overlays que esconden.</strong> Un sensor que no decodifica VXLAN ve UDP al 4789 entre dos servidores y nada más. Los túneles legítimos también sirven para sacar tráfico sin que se note.</li>
  <li><strong>El aislamiento es una configuración.</strong> Lo que separa a dos inquilinos es un VNI o una VLAN bien asignados. Un error ahí pone a dos clientes en la misma red.</li>
</ul>

<h2>La RFC</h2>
<p><strong>RFC 7348</strong> (2014), <em>Virtual eXtensible Local Area Network (VXLAN)</em>. Lo esencial, con palabras propias:</p>
<ul>
  <li><strong>El problema</strong>: en centros de datos con muchas VM y muchos inquilinos, el límite de 4094 VLAN no alcanza, y cada inquilino quiere su propia red de capa 2.</li>
  <li><strong>La solución</strong>: un overlay de capa 2 sobre una red de capa 3. Cada segmento VXLAN tiene un VNI de 24 bits, hasta unos 16 millones.</li>
  <li><strong>El túnel</strong>: lo arman los VTEP, típicamente en el hipervisor; la VM no ve la encapsulación. El tráfico de un VNI no se cruza con el de otro, aunque repitan MAC.</li>
  <li><strong>El puerto</strong>: la IANA asignó el puerto UDP 4789 para VXLAN.</li>
</ul>
`,
  quiz: [
    { q: '¿Qué significa que la virtualización “conserva las interfaces”?', o: ['Que las VM no tienen interfaces de red', 'Que el sistema y las aplicaciones de una VM funcionan igual que en una máquina física, sin cambios', 'Que todas las VM comparten la misma IP', 'Que hay que reescribir las aplicaciones'], a: 1,
      e: 'Una VM reproduce fielmente lo que se virtualiza: quien la usa no tiene que cambiar nada. Esa es la prueba de una buena virtualización.' },
    { q: '¿Cuál es la diferencia principal entre una VM y un contenedor?', o: ['El contenedor simula una máquina completa y la VM no', 'La VM simula una máquina completa con su sistema; el contenedor es un grupo de procesos aislados que comparte el kernel', 'No hay diferencia', 'El contenedor no puede tener red'], a: 1,
      e: 'Por compartir el kernel, el contenedor arranca más rápido y ocupa menos. Su red es un namespace propio conectado con veth.' },
    { q: '¿Por qué en una nube grande no alcanza con VLAN para separar clientes?', o: ['Porque las VLAN no aíslan', 'Porque el identificador de VLAN da para unas 4094 redes, y hay más inquilinos', 'Porque VLAN no funciona con VM', 'Porque VLAN es de capa 3'], a: 1,
      e: 'Es la motivación de la RFC 7348: el VNI de VXLAN tiene 24 bits y permite unos 16 millones de segmentos.' },
    { q: 'En la trama 34506 de The Ultimate PCAP, ¿qué IP ven los routers de la red física?', o: ['192.168.10.1 y 192.168.10.197', '172.16.0.182 y 172.16.0.140', 'Las cuatro', 'Ninguna: VXLAN no usa IP'], a: 1,
      e: 'La red física solo rutea la cabecera de afuera, la de los VTEP. Las direcciones 192.168.10.x viajan como carga útil.' },
    { q: '¿Para qué sirve el VNI?', o: ['Para cifrar la trama', 'Para identificar a qué red virtual pertenece la trama encapsulada', 'Para numerar los paquetes', 'Para elegir el camino en la red física'], a: 1,
      e: 'El VTEP de destino usa el VNI para entregar la trama en la red virtual correcta. En la captura, el VNI es 7.' },
    { q: 'Dos VM en el mismo servidor se comunican. ¿Por qué un sensor conectado al switch físico puede no ver ese tráfico?', o: ['Porque está cifrado siempre', 'Porque pasa por el switch virtual dentro del servidor y nunca sale al cable', 'Porque usa IPv6', 'Porque los sensores no ven UDP'], a: 1,
      e: 'Es el tráfico este-oeste: para verlo hay que capturar dentro del servidor o en el switch virtual.' },
  ],
  sources: [
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/internetworking_trend.md e internetworking_impl.md',
      url: 'https://book.systemsapproach.org/internetworking/trend.html',
      points: ['Perspectiva “Virtual Networks All the Way Down”: VM, conservación de interfaces, inquilinos, VLAN y su límite, VXLAN como overlay.', '§3.5 (implementación): switches virtuales y puertos virtuales por encima de los físicos desde 2012.', 'Licencia CC BY 4.0.'] },
    { title: 'RFC 7348, Virtual eXtensible Local Area Network (VXLAN)', ref: '30-rfc/rfc7348.txt', url: 'https://www.rfc-editor.org/rfc/rfc7348',
      points: ['Motivación (límite de 4094 VLAN), VNI de 24 bits y 16 M segmentos, VTEP en el hipervisor, puerto UDP 4789.', 'Resumido con palabras propias.'] },
    { title: 'containerlab-free-labs', ref: '70-labs/containerlab-free-labs/README.md', url: 'https://github.com/ciscoittech/containerlab-free-labs',
      points: ['Memoria de un router en contenedor contra una VM; <code>ip link show type veth</code> y <code>docker exec</code> (lab linux-network-namespaces). Licencia MIT.'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Trama 34506 extraída con tshark: IP externas, puerto 4789, VNI 7, ping interno. La captura no se redistribuye.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md', points: ['1.2: hipervisores, máquinas virtuales y contenedores. Solo nombra el tema.'] },
  ],
};
