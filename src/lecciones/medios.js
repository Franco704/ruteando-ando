// Unidad 0, lección 3. Texto propio sobre Systems Approach §1.5, §2.1, §2.2 y §2.6 (CC BY 4.0) y CNP3 Ethernet (CC BY-SA 3.0).
// Datos de captura: arp-storm.pcap (capinfos y tshark, ver la lección de ARP).
export const medios = {
  id: 'medios',
  unidad: 0,
  title: 'Medios, señales y rendimiento',
  keywords: 'cobre par trenzado fibra coaxial inalámbrico codificación nrz nrzi manchester baudios ancho de banda throughput latencia propagación transmisión cola rtt hub colisión csma/cd dúplex',
  tldr: 'Antes de cualquier protocolo hay un medio: cobre, fibra o aire. Los bits viajan como señales codificadas, y cuánto tarda un paquete depende de tres cosas que conviene no mezclar: la distancia, el tamaño y el ancho de banda, y las colas.',
  goals: [
    'Comparar cobre, fibra e inalámbrico por cómo propagan la señal.',
    'Distinguir ancho de banda, throughput, latencia y RTT.',
    'Calcular la latencia como propagación + transmisión + cola.',
    'Explicar qué es un dominio de colisión y por qué un hub es un problema de seguridad.',
  ],
  body: `
<h2>El problema</h2>
<p>Una tarjeta de red quiere mandar bits, pero un cable solo transporta señales: voltajes en el cobre, potencia de luz en la fibra, amplitud de una onda de radio en el aire. Hay que traducir bits a señales y de vuelta, en medios muy distintos, y que las capas de arriba no tengan que enterarse de cuál se usó.</p>
<p>Y una vez que los bits viajan, aparece la pregunta que más se hace en soporte: <em>¿por qué anda lento?</em> Para contestarla hay que saber de qué está hecha la demora.</p>

<h2>Cómo funciona</h2>
<h3>Los medios</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Medio</th><th>Dónde se usa</th><th>Velocidad de la señal</th></tr></thead>
  <tbody>
    <tr><td>Cobre: par trenzado (por ejemplo, categoría 5) y coaxial</td><td>Ethernet de oficina, telefonía fija, cable</td><td>2,3 × 10⁸ m/s</td></tr>
    <tr><td>Fibra óptica</td><td>Fibra al hogar y troncales de Internet</td><td>2,0 × 10⁸ m/s</td></tr>
    <tr><td>Aire o vacío</td><td>Wi-Fi, celular, satélite</td><td>3,0 × 10⁸ m/s en el vacío</td></tr>
  </tbody>
</table></div>
<p>Ojo con la intuición: en la fibra la señal viaja <em>más lento</em> que en el cobre. La fibra gana por ancho de banda y por distancia, no por velocidad de propagación.</p>

<h3>De bits a señales</h3>
<p>La tarjeta de red tiene un componente que codifica bits en señales al enviar y las decodifica al recibir. La forma más obvia, <strong>NRZ</strong> (alto = 1, bajo = 0), tiene un problema: una racha larga de ceros o de unos es una señal plana, y el receptor pierde la cuenta de cuántos bits pasaron. <strong>NRZI</strong> cambia la señal en cada 1 (resuelve las rachas de unos, no las de ceros) y <strong>Manchester</strong> mete una transición en cada bit, a costa de duplicar la cantidad de cambios por segundo: la velocidad de bits queda en la mitad de la de símbolos (baudios). La Ethernet original usaba Manchester; las más rápidas usan 4B/5B u 8B/10B.</p>
<p>Si querés ir más hondo en señales, modulación y capacidad del canal, eso es <a href="https://franco704.github.io/modulando-ando/" target="_blank" rel="noopener">Modulando Ando</a>.</p>

<h3>Rendimiento</h3>
<ul>
  <li><strong>Ancho de banda</strong>: cuántos bits por segundo admite el enlace. 10 Mbps significa que cada bit “ocupa” 0,1 µs.</li>
  <li><strong>Throughput</strong>: lo que realmente se logra medir. Un enlace de 10 Mbps puede dar 2 Mbps por ineficiencias.</li>
  <li><strong>Latencia</strong>: cuánto tarda un mensaje de un extremo al otro. El <strong>RTT</strong> es ida y vuelta.</li>
</ul>
<pre>Latencia    = Propagación + Transmisión + Cola
Propagación = Distancia / Velocidad de la señal en el medio
Transmisión = Tamaño (en bits) / Ancho de banda</pre>
<p>Qué término manda depende de la aplicación. Un intercambio de 1 byte ida y vuelta depende casi solo de la distancia: entre 1 y 100 Mbps la transmisión pasa de 8 µs a 0,08 µs, nada al lado de un RTT de 100 ms. Una imagen de 25 MB a 10 Mbps tarda 20 segundos en transmitirse: ahí no importa si el RTT es de 1 o de 100 ms.</p>

<h3>Medio compartido: colisiones</h3>
<p>La Ethernet original era un coaxial compartido: lo que mandaba un equipo llegaba a todos. Los <strong>repetidores</strong> y <strong>hubs</strong> unen segmentos copiando la señal a todos los puertos, sin entender bits ni tramas. Todos los equipos conectados así compiten por el mismo medio: forman un <strong>dominio de colisión</strong>, y el acceso lo regula CSMA/CD. Una red de hubs además tiene que ser un árbol: un enlace redundante entre dos hubs corta la red entera.</p>
<p>Un switch, en cambio, reenvía cada trama solo por el puerto donde está el destino. Lo vemos en la unidad 2.</p>
<div class="note verificar sin-fuente"><p>Dúplex: en un enlace <em>full duplex</em> entre un equipo y un switch no hay colisiones, porque cada sentido tiene su propio par. Si un extremo queda en <em>half</em> y el otro en <em>full</em> (dúplex desparejo), aparecen colisiones tardías de un lado y errores de CRC del otro. Nada de esto tiene fuente en la carpeta; el CCNA lo nombra en el tema 1.1.</p></div>

<h2>La captura: el tiempo de un bit</h2>
<p>Cada trama de <code>arp-storm.pcap</code> (la de la lección de ARP) mide 60 bytes: 480 bits. Cuánto tarda en salir por la tarjeta depende solo del ancho de banda:</p>
<div class="table-wrap"><table>
  <thead><tr><th>Enlace</th><th>Transmisión de 480 bits</th></tr></thead>
  <tbody><tr><td>10 Mbps</td><td>48 µs</td></tr><tr><td>100 Mbps</td><td>4,8 µs</td></tr><tr><td>1 Gbps</td><td>0,48 µs</td></tr></tbody>
</table></div>
<p>Esa captura tiene 21 tramas por segundo de promedio: 21 × 480 ≈ 10 000 bits por segundo, que es exactamente lo que informa <code>capinfos</code> (“Data bit rate: 10 kbps”). Una tormenta ARP puede ser molesta para los equipos que la reciben, pero no llena el enlace.</p>

<h2>Comandos</h2>
<div class="note verificar sin-fuente"><p>Los comandos de esta sección no tienen fuente en la carpeta. Los de IOS, además, conviene probarlos en Packet Tracer.</p></div>
<pre>$ ip -s link show dev eth0        <span class="c">contadores de la interfaz: bytes, paquetes, errores, descartes</span>
$ ethtool eth0                    <span class="c">velocidad y dúplex negociados (Linux)</span>
R1# show interfaces g0/0          <span class="c">IOS: velocidad, dúplex, errores de entrada, CRC, colisiones</span>
$ ping -c 5 8.8.8.8               <span class="c">el tiempo de cada respuesta es un RTT</span></pre>

<!--juegos-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Un hub es una antena.</strong> Cualquier equipo conectado a un hub ve todas las tramas entre los demás, igual que en el coaxial original. Un hub (o un switch configurado para copiar tráfico) en un lugar inesperado es un punto de captura para un atacante.</li>
  <li><strong>Un switch no es invulnerable.</strong> Su tabla de direcciones MAC tiene un tamaño fijo; un equipo que manda miles de tramas con MAC de origen al azar puede llenarla. Lo vemos en la unidad 2.</li>
  <li><strong>La física deja rastros.</strong> Una interfaz con errores que suben, o que se cae y se levanta, puede ser un cable roto… o alguien conectando algo en el medio.</li>
  <li><strong>El RTT delata.</strong> Si el RTT a un servidor de la misma ciudad salta de 2 ms a 40 ms sin cambios en la red, el tráfico puede estar dando una vuelta que no debería.</li>
</ul>

<h2>Para leer más</h2>
<p>Esta unidad no tiene RFC. <em>Computer Networks: A Systems Approach</em>: §1.5 (rendimiento), §2.1 (los medios), §2.2 (codificación) y §2.6 (Ethernet como medio compartido). CNP3, en su capítulo de Ethernet, explica los hubs, los dominios de colisión y por qué una red de hubs no admite redundancia.</p>
`,
  juegos: ['latencia'],
  quiz: [
    { q: '¿En qué medio viaja más rápido la señal?', o: ['Fibra óptica', 'Cobre', 'Vacío', 'Todos igual'], a: 2,
      e: 'Según Systems Approach: 3,0 × 10⁸ m/s en el vacío, 2,3 × 10⁸ en cobre y 2,0 × 10⁸ en fibra. La fibra gana por ancho de banda, no por velocidad de propagación.' },
    { q: 'Un enlace de 100 Mbps da 60 Mbps cuando lo medís. ¿Cómo se llama cada número?', o: ['100 Mbps es throughput y 60 Mbps es ancho de banda', '100 Mbps es ancho de banda y 60 Mbps es throughput', 'Los dos son latencia', 'Los dos son RTT'], a: 1,
      e: 'Ancho de banda es lo que admite el enlace; throughput es lo que se mide en la práctica.' },
    { q: '¿Cuánto tarda en transmitirse una trama de 1500 bytes a 100 Mbps?', o: ['15 µs', '120 µs', '1,2 ms', '12 ms'], a: 1,
      e: '1500 × 8 = 12 000 bits; 12 000 / 100 000 000 = 0,00012 s = 120 µs. El error típico es olvidar el × 8 (da 15 µs).' },
    { q: 'Una aplicación hace miles de consultas chiquitas, una detrás de otra, a un servidor a 1200 km. ¿Qué la acelera más?', o: ['Pasar de 100 Mbps a 1 Gbps', 'Acercar el servidor (o reducir la cantidad de idas y vueltas)', 'Cambiar fibra por cobre', 'Usar tramas más grandes'], a: 1,
      e: 'Con mensajes chicos manda la propagación: el RTT. Más ancho de banda casi no cambia nada; menos distancia o menos idas y vueltas, sí.' },
    { q: '¿Por qué existe la codificación Manchester si NRZ es más simple?', o: ['Porque NRZ no puede representar el 1', 'Porque en NRZ una racha larga de bits iguales es una señal plana y el receptor pierde el sincronismo', 'Porque Manchester duplica la velocidad', 'Porque NRZ solo funciona en fibra'], a: 1,
      e: 'Manchester pone una transición en cada bit para que el receptor recupere el reloj. El precio es la mitad de eficiencia: dos cambios de señal por bit.' },
    { q: 'Diez PC conectadas a un hub. ¿Cuántos dominios de colisión hay?', o: ['Diez', 'Uno', 'Ninguno', 'Cinco'], a: 1,
      e: 'Un hub copia la señal a todos los puertos: todos los equipos compiten por el mismo medio y forman un solo dominio de colisión.' },
    { q: '¿Por qué un hub es un problema de seguridad?', o: ['Porque cifra mal', 'Porque cualquier equipo conectado ve las tramas que intercambian los demás', 'Porque bloquea ARP', 'Porque cambia las direcciones IP'], a: 1,
      e: 'El hub repite todo a todos los puertos: basta con capturar en cualquiera para ver el tráfico ajeno.' },
  ],
  sources: [
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/foundation_performance.md y direct_*.md',
      url: 'https://book.systemsapproach.org/foundation/performance.html',
      points: ['§1.5.1 Bandwidth and Latency: ancho de banda, throughput, RTT, la fórmula de latencia, las velocidades por medio y los ejemplos de 1 byte y 25 MB.', '§2.1 Technology Landscape: medios (par trenzado, coaxial, fibra, aire).', '§2.2 Encoding: NRZ, NRZI, Manchester, baudios y 4B/5B.', '§2.6.1 Physical Properties: Ethernet sobre coaxial, categoría 5, repetidores, hubs y dominio de colisión.', 'Licencia CC BY 4.0.'] },
    { title: 'O. Bonaventure, CNP3, Ethernet', ref: '10-libros/cnp3-bonaventure/protocols_ethernet.md', url: 'https://www.computer-networking.info/',
      points: ['Redes con hubs: topología en árbol, CSMA/CD y sin redundancia.', 'Nota de seguridad sobre hubs y switches y desborde de la tabla MAC.', 'Licencia CC BY-SA 3.0.'] },
    { title: 'Captura arp-storm.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/arp-storm.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Tramas de 60 bytes, 21 por segundo y 10 kbps según capinfos.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md', points: ['1.1: diagnóstico de interfaces y cables (colisiones, errores, dúplex desparejo, velocidad). Solo nombra el tema.'] },
  ],
};
