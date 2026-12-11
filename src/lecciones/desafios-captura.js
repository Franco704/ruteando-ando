// Fase 14: desafíos de captura (cierra la unidad de integradores, con la tarea). Capturas de la wiki de Wireshark
// (enlazadas); respuestas sacadas con tshark sobre las copias de 40-trafico/muestras. Las capturas propias de la tarea
// se generan con los comandos del TODO de PLAN.md (no probados acá). Wireshark User's Guide: Estadísticas
// (jerarquía de protocolos, conversaciones, puntos finales), filtros de visualización y tshark; solo resumida.
export const desafiosCaptura = {
  id: 'desafios-captura',
  unidad: 13,
  title: 'Desafíos de captura',
  keywords: 'desafios de captura ctf pcap wireshark tshark filtro de visualizacion campo estadisticas jerarquia de protocolos conversaciones puntos finales capinfos dhcp dns cdp http stp fragmentacion arp vlan bgp mpls ospf respuesta comprobable',
  tldr: 'Un desafío de captura es una pregunta con una respuesta que solo sale de abrir el archivo: una dirección, un número de puerto, una etiqueta. Se resuelve siempre igual: panorama, filtro, campo, y comprobar con un segundo camino. Acá hay dieciséis, de DHCP a OSPF, con capturas públicas de la wiki de Wireshark. La tarea es al revés: grabás tus propias capturas y escribís desafíos para otra persona.',
  goals: [
    'Resolver preguntas concretas sobre una captura con filtros y campos.',
    'Comprobar una respuesta por dos caminos (Wireshark y tshark).',
    'Escribir una pregunta de captura con una sola respuesta posible.',
    'Cuidar los datos personales al compartir una captura propia.',
  ],
  body: `
<h2>El problema</h2>
<p>Leer una captura “en general” se aprende mirando; responder una pregunta exacta obliga a saber dónde está cada dato. ¿Qué dirección ofreció el servidor DHCP? No es la de origen del OFFER: es el campo <code>yiaddr</code>. ¿En qué byte empieza el segundo fragmento? No es el número que muestra el campo: hay que multiplicarlo por 8. Los desafíos entrenan eso.</p>

<h2>Cómo se resuelve uno</h2>
<ol>
  <li><strong>Panorama</strong>: <em>Estadísticas → Jerarquía de protocolos</em> y <em>Conversaciones</em>. ¿Cuántos paquetes, qué protocolos, quién habla?</li>
  <li><strong>Filtro</strong>: dejá solo los paquetes que importan (<code>dhcp</code>, <code>stp</code>, <code>bgp.type == 1</code>).</li>
  <li><strong>Campo</strong>: en el detalle, el campo exacto. Clic derecho → <em>Aplicar como columna</em> para verlo en todos los paquetes; la barra de estado muestra su nombre para usarlo en filtros.</li>
  <li><strong>Comprobar</strong> por otro camino: <code>tshark -T fields -e &lt;campo&gt;</code>, o contar con <code>sort | uniq -c</code>. Si los dos caminos coinciden, la respuesta está.</li>
</ol>
<pre>capinfos archivo.pcap
tshark -r dhcp.pcap -Y dhcp -T fields -e frame.number -e dhcp.option.dhcp -e dhcp.ip.your
tshark -r arp-storm.pcap -Y 'arp.opcode == 1' -T fields -e arp.dst.proto_ipv4 | sort | uniq -c | sort -rn | head -3
tshark -r vlan.cap.gz -T fields -e vlan.id | sort | uniq -c</pre>

<h2>Las capturas</h2>
<p>Todas están en la página de <a href="https://wiki.wireshark.org/SampleCaptures" target="_blank" rel="noopener">capturas de ejemplo de la wiki de Wireshark</a>: <code>dhcp.pcap</code>, <code>dns.cap</code>, <code>cdp.pcap</code>, <code>http.cap</code>, <code>stp.pcap</code>, <code>ipv4frags.pcap</code>, <code>arp-storm.pcap</code>, <code>vlan.cap.gz</code>, <code>bgp.pcap.gz</code>, <code>mpls-basic.cap</code> y <code>ospf.cap</code>. Ya las viste en distintas lecciones; acá cada una tiene una pregunta exacta. Las respuestas se sacaron con tshark sobre esas mismas capturas.</p>

<!--juegos-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>En un incidente, cada respuesta es un desafío.</strong> “¿Qué IP pidió ese dominio?”, “¿cuántos bytes salieron?”. La disciplina de filtro, campo y segundo camino es la que hace que un informe aguante una revisión.</li>
  <li><strong>Los campos mienten si no sabés su unidad.</strong> El offset de fragmento en unidades de 8 bytes, la ventana de TCP sin escalar, los tiempos relativos a otro paquete. Antes de copiar un número, mirá qué mide.</li>
  <li><strong>Compartir una captura es compartir datos.</strong> Una captura de tu red tiene MAC, nombres de equipos, consultas DNS y a veces contenido. Para practicar, capturas de laboratorio; si no, anonimizar antes.</li>
</ul>

<h2>Para leer más</h2>
<ul>
  <li>Wireshark User’s Guide: estadísticas, filtros de visualización y tshark.</li>
  <li>Las lecciones de <a href="#/wireshark">Wireshark</a> y <a href="#/captura-grande">capturas grandes</a>.</li>
</ul>
`,
  juegos: ['desafios'],
  quiz: [
    { q: 'En un OFFER de DHCP, ¿dónde está la dirección ofrecida al cliente?', o: ['En la IP de origen', 'En el campo yiaddr', 'En la opción 54', 'En la MAC de destino'], a: 1,
      e: 'La IP de origen es la del servidor; la opción 54 también identifica al servidor.' },
    { q: 'El campo de offset de un fragmento dice 122. ¿Desde qué byte empieza?', o: ['122', '976', '1220', '244'], a: 1,
      e: 'El offset se mide en unidades de 8 bytes.' },
    { q: '¿Cuál es el primer paso con una captura nueva?', o: ['Filtrar por http', 'El panorama: jerarquía de protocolos y conversaciones', 'Exportar objetos', 'Mirar el último paquete'], a: 1,
      e: 'Después se filtra lo que importa.' },
    { q: '¿Para qué sirve comprobar una respuesta con tshark además de Wireshark?', o: ['Para que sea más rápido', 'Para tener un segundo camino: si coinciden, la respuesta está', 'Porque Wireshark se equivoca siempre', 'Para guardar la captura'], a: 1,
      e: 'Dos caminos independientes evitan leer mal un campo.' },
    { q: 'Querés saber qué IP es la más buscada en las peticiones ARP. ¿Qué hacés?', o: ['Mirar los primeros 10 paquetes', 'Filtrar arp.opcode == 1, sacar arp.dst.proto_ipv4 y contar con sort | uniq -c', 'Mirar la tabla ARP de tu PC', 'Filtrar icmp'], a: 1,
      e: 'O Estadísticas → Puntos finales sobre las peticiones.' },
    { q: 'Escribís un desafío: “¿Qué puerto usa el servidor?”, y en la captura hay dos servidores. ¿Qué problema tiene?', o: ['Ninguno', 'Tiene más de una respuesta posible: hay que decir de qué servidor o conversación', 'Es muy fácil', 'Le falta el filtro'], a: 1,
      e: 'Un buen desafío tiene una sola respuesta.' },
  ],
  tarea: {
    titulo: 'Tres desafíos con tus propias capturas',
    escenario: `<p>Tu equipo de estudio quiere practicar con capturas que no estén en Internet (las de la wiki ya tienen las respuestas publicadas en muchos lados). Te toca armar tres desafíos nuevos, cada uno con una captura grabada por vos en un laboratorio de namespaces:</p>
<ol>
  <li>un intercambio DHCP completo con <code>dnsmasq</code>;</li>
  <li>una conexión TCP normal y un escaneo SYN;</li>
  <li>un envenenamiento de ARP (podés reusar la captura del integrador N2).</li>
</ol>
<p>Los comandos para armar la red y grabar cada captura están en el integrador N2 y en la lección de <a href="#/dhcp">DHCP</a>. Otra persona del equipo va a resolver tus desafíos sin ayuda, así que cada uno tiene que funcionar solo.</p>`,
    entregables: [
      'Las tres capturas, con un nombre que diga qué contienen, y la red de laboratorio con la que las grabaste.',
      'Para cada una, una pregunta con una sola respuesta posible, escrita para alguien que no estuvo cuando grabaste.',
      'La respuesta, el filtro y el campo que la muestran, y cómo la comprobaste por un segundo camino.',
      'Una explicación de dos o tres líneas que enseñe algo, no solo que diga el valor.',
      'Qué revisaste para que las capturas no tengan datos personales.',
    ],
    criterios: [
      'Cada pregunta tiene una sola respuesta: si hay varios servidores, conversaciones o MAC, la pregunta dice cuál. La respuesta es un valor exacto (dirección, número, MAC) que se puede escribir en un campo de texto.',
      'La respuesta sale de la captura y no del enunciado: no se puede adivinar sin abrirla. Ejemplos razonables: la dirección ofrecida y el lease (DHCP), cuántos puertos escaneó el atacante y cuál encontró abierto (escaneo), la MAC que pasó a tener 10.0.0.1 y desde qué paquete (ARP).',
      'El filtro y el campo están y funcionan (por ejemplo dhcp.ip.your, tcp.flags.syn==1 && tcp.flags.ack==0, arp.src.hw_mac). La comprobación por un segundo camino es un comando de tshark u otra vista de Wireshark que da el mismo valor.',
      'La explicación enseña: por qué el campo está ahí, qué significaría otro valor, qué haría un analista con eso.',
      'Privacidad: las capturas son de namespaces (solo direcciones 10.0.0.x y MAC de veth); no hay tráfico de la red real del equipo. Si alguna se grabó en otra interfaz, se revisó o se volvió a grabar.',
    ],
    solucion: `<p>Un ejemplo de cada uno, con el armado de la red base (tres namespaces en un bridge) del integrador N2.</p>
<p><strong>1. DHCP.</strong> Captura con <code>port 67 or port 68</code> en el bridge mientras <code>a</code> pide dirección a un <code>dnsmasq</code> en <code>b</code> con rango 10.0.0.100–150 y lease de 1 h. Pregunta: “¿Qué dirección le asigna el servidor al cliente y por cuántos segundos?”. Respuesta: la de <code>yiaddr</code> del ACK (por ejemplo 10.0.0.1xx) y 3600. Filtro <code>dhcp.option.dhcp == 5</code>, campos <code>dhcp.ip.your</code> y <code>dhcp.option.ip_address_lease_time</code>. Segundo camino: <code>tshark -T fields</code> con esos campos. Explicación: el ACK confirma lo ofrecido; el cliente renovará a la mitad del lease. Como la respuesta tiene dos valores, mejor partirla en dos desafíos.</p>
<p><strong>2. Escaneo.</strong> La captura del integrador N2 o una nueva con <code>nc -l -k 8080</code> en b y <code>nmap -sS -p 1-1024</code> desde c. Pregunta: “¿Qué puerto TCP encontró abierto el escaneo?”. Respuesta: 8080 si lo incluiste en el rango; si no (1–1024), ninguno, y la pregunta no sirve: hay que incluir el 8080 o abrir un puerto bajo. Filtro <code>tcp.flags.syn == 1 &amp;&amp; tcp.flags.ack == 1</code>, campo <code>tcp.srcport</code>. Segundo camino: Estadísticas → Conversaciones TCP, la única con más de tres paquetes de esa IP.</p>
<p><strong>3. ARP.</strong> Pregunta: “¿Desde qué número de paquete 10.0.0.1 aparece con otra MAC, y cuál es esa MAC?”. Respuesta: el primer anuncio gratuito de c y la MAC de <code>vc</code>. Filtro <code>arp.src.proto_ipv4 == 10.0.0.1</code>, columnas <code>frame.number</code> y <code>arp.src.hw_mac</code>. Segundo camino: el aviso de dirección duplicada de Wireshark (Analizar → Información experta).</p>
<p><strong>Privacidad.</strong> En los namespaces no hay más tráfico que el del guion, pero si grabaste en <code>any</code> o en tu interfaz real, aparecen tu DNS, tus MAC y tus conexiones: se vuelve a grabar solo en <code>br0</code>. Antes de compartir, un repaso con Estadísticas → Puntos finales: todo tiene que ser 10.0.0.x.</p>`,
  },
  sources: [
    { title: 'Capturas de ejemplo de la wiki de Wireshark (SampleCaptures)', ref: '40-trafico/muestras/', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['dhcp.pcap, dns.cap, cdp.pcap, http.cap, stp.pcap, ipv4frags.pcap, arp-storm.pcap, vlan.cap.gz, bgp.pcap.gz, mpls-basic.cap y ospf.cap: enlazadas, no subidas. Las respuestas de los desafíos se sacaron con tshark sobre las copias de la carpeta.'] },
    { title: 'Wireshark User’s Guide', ref: '40-trafico/wireshark-users-guide.md', url: 'https://www.wireshark.org/docs/wsug_html_chunked/',
      points: ['Estadísticas (jerarquía de protocolos, conversaciones, puntos finales), aplicar un campo como columna, filtros de visualización y tshark. Solo resumida.'] },
  ],
};
