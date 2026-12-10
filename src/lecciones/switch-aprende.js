// Unidad 2, lección 2. Texto propio sobre CNP3, Ethernet Switches (O. Bonaventure, CC BY-SA 3.0), incluido el algoritmo
// de aprendizaje y la nota de seguridad sobre la tabla MAC. Datos de captura: arp-storm.pcap (ver la lección de ARP).
export const switchAprende = {
  id: 'switch-aprende',
  unidad: 2,
  title: 'Cómo aprende y reenvía un switch',
  keywords: 'switch conmutador puente bridge tabla mac cam aprendizaje inundacion flooding unicast desconocido broadcast envejecimiento aging bucle tormenta mac flooding dominio de colision',
  tldr: 'Un switch mira la MAC de origen de cada trama para aprender en qué puerto está cada equipo, y la de destino para mandarla solo por ese puerto. Si no sabe dónde está el destino, la manda por todos. Funciona solo, sin configurar nada, mientras la red no tenga bucles.',
  goals: [
    'Explicar el algoritmo de aprendizaje: qué aprende, cuándo reenvía a un puerto y cuándo inunda.',
    'Predecir por qué puertos sale una trama a partir de la tabla MAC.',
    'Explicar por qué un bucle de switches no se apaga solo.',
    'Reconocer el ataque de desborde de la tabla MAC y qué ve un atacante.',
  ],
  body: `
<h2>El problema</h2>
<p>Un hub copia todo a todos: cada equipo ve el tráfico de los demás y todos comparten un solo dominio de colisión (unidad 0). Hace falta un equipo que entienda las tramas y mande cada una <strong>solo hacia donde está su destino</strong>. Pero si hubiera que cargarle a mano qué MAC está en qué puerto, Ethernet dejaría de ser plug and play.</p>

<h2>Cómo funciona</h2>
<p>Cada switch tiene una <strong>tabla de direcciones MAC</strong>: para cada MAC, el puerto por donde se llega a ella. La llena solo, mirando el tráfico. Cuando una trama entra por un puerto:</p>
<ol class="flow">
  <li>Aprender: origen → puerto de entrada</li>
  <li>¿Destino unicast y en la tabla?</li>
  <li>Sí: sale solo por ese puerto</li>
  <li>No (o broadcast, multicast): sale por todos menos el de entrada</li>
</ol>
<p>El mismo algoritmo, en el pseudocódigo de CNP3 traducido:</p>
<pre><span class="c"># llega la trama F por el puerto P</span>
tabla[F.origen] = P                         <span class="c"># el origen se escuchó en P</span>
si F.destino es unicast y está en la tabla:
    reenviar F por tabla[F.destino]
si no:                                      <span class="c"># desconocido, broadcast o multicast</span>
    reenviar F por todos los puertos menos P</pre>
<ul>
  <li>Un equipo aparece en la tabla recién cuando <strong>manda</strong> algo. Hasta entonces, lo que va hacia él se inunda (<em>unicast desconocido</em>). Esas copias de más duran hasta su primera trama.</li>
  <li>Cada entrada guarda cuándo se usó por última vez y se borra si pasa un tiempo sin actividad. Así la tabla no crece sin límite y un equipo puede cambiar de puerto.</li>
  <li>Cada puerto de un switch es su propio dominio de colisión. El dominio de <strong>broadcast</strong>, en cambio, sigue siendo todo el switch (y los switches conectados a él): eso lo corta una VLAN o un router.</li>
</ul>

<h3>El problema de los bucles</h3>
<p>Para tener redundancia, uno conecta los switches en anillo. Y ahí el algoritmo se rompe: con tres switches en triángulo y las tablas vacías, A manda una trama a C. Switch1 no conoce a C e inunda hacia Switch2 y Switch3; cada uno la vuelve a inundar hacia el otro, y las copias empiezan a dar vueltas en los dos sentidos. Ethernet <strong>no tiene TTL</strong>: nada las descarta. En poco tiempo ocupan todo el ancho de banda. La solución es STP, en la lección de STP.</p>

<h2>La captura: lo que ve un puerto</h2>
<p>En la lección de ARP, <code>arp-storm.pcap</code> tenía 622 peticiones y ninguna respuesta. Ahora sabemos por qué eso es lo esperable desde un puerto cualquiera del switch:</p>
<ul>
  <li>Las peticiones van a <code>ff:ff:ff:ff:ff:ff</code>: el switch las inunda, llegan a <strong>todos</strong> los puertos, incluido el del equipo que captura.</li>
  <li>Las respuestas, si existen, van en unicast a la MAC del router <code>00:07:0d:af:f4:54</code>, que el switch ya aprendió (el router manda tramas todo el tiempo): salen <strong>solo</strong> por el puerto del router.</li>
</ul>
<p>Para ver las dos mitades de una conversación hay que capturar en el puerto de uno de los extremos o pedirle al switch una copia del tráfico (un puerto espejo). Esta es la primera pregunta de cualquier análisis: <em>¿desde dónde se capturó?</em></p>

<h2>Comandos</h2>
<div class="note verificar"><p>Los comandos de IOS no tienen fuente en la carpeta, ni el tiempo de envejecimiento por defecto: probalos en Packet Tracer.</p></div>
<pre>SW1# <b>show mac address-table</b>                 <span class="c">VLAN, MAC, tipo (dinámica o estática) y puerto</span>
SW1# show mac address-table interface g0/1   <span class="c">qué aprendió en ese puerto</span>
SW1# show mac address-table aging-time
SW1# clear mac address-table dynamic</pre>
<div class="note verificar sin-fuente"><p>El comando de Linux no tiene fuente en la carpeta: comprobalo con <code>man bridge</code>.</p></div>
<pre>$ bridge fdb show br br0              <span class="c">la tabla MAC de un bridge de Linux (el del banco de trabajo)</span></pre>

<!--juegos-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Desborde de la tabla MAC.</strong> La tabla tiene un tamaño fijo, de unas decenas de entradas en switches baratos a decenas de miles en los grandes. Un equipo que manda miles de tramas con MAC de origen al azar la llena; desde ahí, el switch no puede aprender a nadie nuevo e inunda lo que va hacia ellos. El atacante empieza a recibir tráfico ajeno: el switch se porta como un hub.</li>
  <li><strong>Cómo se ve.</strong> En el switch, una cantidad de MAC aprendidas en un solo puerto que no tiene sentido. En una captura, miles de MAC de origen distintas desde un mismo puerto, y de repente unicast ajeno llegando a equipos que no deberían verlo.</li>
  <li><strong>Una MAC que salta.</strong> Si la misma MAC aparece alternando entre dos puertos, hay un bucle (las copias vuelven por otro lado) o alguien está usando la MAC de otro.</li>
  <li><strong>Qué mitiga.</strong> Limitar cuántas MAC puede aprender cada puerto (port security, unidad 6). La defensa existe, pero no viene puesta: hay que configurarla.</li>
</ul>

<h2>Para leer más</h2>
<p>No hay RFC: el aprendizaje de los switches es del estándar IEEE 802.1D, que no está en la carpeta. CNP3, en <em>Ethernet Switches</em>, da el algoritmo en Python, el ejemplo del bucle de tres switches y la nota de seguridad sobre hubs, switches y la tabla MAC.</p>
`,
  juegos: ['switch-aprende'],
  quiz: [
    { q: '¿Qué dirección mira el switch para aprender?', o: ['La MAC de destino', 'La MAC de origen', 'La IP de origen', 'La IP de destino'], a: 1,
      e: 'Aprende que la MAC de origen está en el puerto por donde entró la trama.' },
    { q: 'Llega una trama para una MAC que no está en la tabla. ¿Qué hace el switch?', o: ['La descarta', 'La manda por todos los puertos menos por el que entró', 'Pregunta por ARP', 'La manda solo al puerto 1'], a: 1,
      e: 'Unicast desconocido: se inunda. Cuando el destino conteste, el switch lo aprende y deja de inundar.' },
    { q: 'Un switch recién encendido recibe A→B por el puerto 1 y después B→A por el puerto 2. ¿Por dónde sale la segunda?', o: ['Por todos menos el 2', 'Solo por el 1', 'Por el 1 y el 2', 'Por ninguno'], a: 1,
      e: 'Con la primera trama aprendió que A está en el 1. La segunda va solo por ahí (y de paso aprende que B está en el 2).' },
    { q: '¿Por qué una trama en un bucle de switches no se apaga sola?', o: ['Porque los switches la duplican a propósito', 'Porque Ethernet no tiene TTL: nada la descarta', 'Porque el CRC falla', 'Porque ARP la reenvía'], a: 1,
      e: 'IP tiene TTL; Ethernet no. Las copias inundadas dan vueltas sin fin.' },
    { q: 'Capturás en un puerto cualquiera de un switch. ¿Qué vas a ver de una conversación unicast entre otros dos equipos ya aprendidos?', o: ['Todo', 'Nada, salvo broadcast, multicast o unicast desconocido', 'Solo las respuestas', 'Solo los errores'], a: 1,
      e: 'El switch manda ese tráfico solo a los puertos de los extremos. Por eso en arp-storm.pcap hay peticiones y no respuestas.' },
    { q: '¿Qué logra un atacante que desborda la tabla MAC?', o: ['Apagar el switch', 'Que el switch inunde el tráfico hacia equipos que no puede aprender, y recibir tráfico ajeno', 'Cambiar las VLAN', 'Romper el CRC'], a: 1,
      e: 'Con la tabla llena el switch se comporta como un hub para lo nuevo.' },
  ],
  sources: [
    { title: 'O. Bonaventure, CNP3, Ethernet Switches', ref: '10-libros/cnp3-bonaventure/protocols_ethernet.md', url: 'https://www.computer-networking.info/',
      points: ['Tabla MAC, aprendizaje, marca de tiempo y vencimiento de entradas.', 'Algoritmo de llegada de una trama (pseudocódigo en Python).', 'Bucle de tres switches sin TTL.', 'Nota de seguridad: hubs, switches y desborde de la tabla MAC.', 'Licencia CC BY-SA 3.0.'] },
    { title: 'Captura arp-storm.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/arp-storm.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Peticiones en broadcast sin respuestas visibles, y la MAC del router.'] },
  ],
};
