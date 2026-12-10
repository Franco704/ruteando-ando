// Unidad 10, lección 3. RFC 3031 (§3.2 upstream/downstream, §3.7 distribución no solicitada o a pedido, §3.8 retención
// liberal o conservadora) resumida. Adaptado de Peterson y Davie (§4.4.1, distribución de etiquetas por prefijo; CC BY
// 4.0). Day One: MPLS Up and Running (cap. 2: LDP sigue al IGP, FEC, bases de etiquetas de entrada y salida, LDP
// synchronization; RSVP como alternativa): solo resumido. Captura: The Ultimate PCAP, paquetes 5–8 y 960–986 con tshark.
// RFC 5036 (LDP) no está en la carpeta.
export const ldp = {
  id: 'ldp',
  unidad: 10,
  title: 'LDP: quién reparte las etiquetas',
  keywords: 'ldp label distribution protocol plano de control hello udp 646 tcp 646 224.0.0.2 sesion initialization keepalive address label mapping fec prefijo implicit null etiqueta 3 upstream downstream distribucion no solicitada a pedido retencion liberal conservadora ldp synchronization igp rsvp-te lfib lib',
  tldr: 'LDP es el protocolo con el que cada router le dice a sus vecinos “para este prefijo, mandame los paquetes con esta etiqueta”. Descubre vecinos con Hello por UDP 646, abre una sesión TCP 646 y manda un Label Mapping por cada prefijo. Los LSP que arma siguen exactamente el camino que eligió el IGP: si OSPF cambia, el LSP cambia. Para caminos distintos del IGP se usa RSVP-TE.',
  goals: [
    'Explicar qué intercambian dos routers LDP y en qué orden.',
    'Distinguir el router de arriba (upstream) y el de abajo (downstream) de una etiqueta.',
    'Leer un Label Mapping en una captura y encontrar el implicit null.',
    'Seguir la pila de etiquetas salto a salto en un LSP.',
  ],
  body: `
<h2>El problema</h2>
<p>En la lección anterior cada router “anunciaba” sus etiquetas a los vecinos. Alguien tiene que hacer ese anuncio: descubrir a los vecinos, mantener una sesión con cada uno, mandar una etiqueta por cada prefijo y avisar cuando algo cambia. Hacerlo a mano en un backbone de cien routers con miles de prefijos es imposible. Ese es el plano de control de MPLS.</p>

<h2>Cómo funciona</h2>
<h3>De abajo hacia arriba</h3>
<p>RFC 3031 (§3.2) llama <strong>downstream</strong> al router que asigna la etiqueta y <strong>upstream</strong> al que la usa para mandarle paquetes. La etiqueta viaja al revés que los datos: el router de abajo la elige y se la anuncia al de arriba. En el ejemplo de Peterson y Davie, R2 elige 15 para <code>18.1.1/24</code> y se la dice a R1, que la guarda como “etiqueta remota” para ese prefijo.</p>
<p>LDP lo hace con <strong>distribución no solicitada</strong> (§3.7): cada router anuncia sus etiquetas a todos los vecinos sin que se las pidan. La alternativa, <strong>a pedido</strong>, también existe en la arquitectura. Y como un router recibe etiquetas de todos sus vecinos, no solo del que es su siguiente salto, puede quedarse con todas (<strong>retención liberal</strong>: si el IGP cambia de camino, ya tiene la etiqueta nueva) o solo con la del siguiente salto (<strong>conservadora</strong>: menos memoria, más demora) (§3.8).</p>

<h3>Una sesión LDP, paso a paso</h3>
<ol>
  <li><strong>Hello</strong> por UDP 646 a <code>224.0.0.2</code> (todos los routers del enlace), con TTL 1: “hablo LDP”.</li>
  <li>Los dos que se descubren abren una <strong>conexión TCP al puerto 646</strong>.</li>
  <li><strong>Initialization</strong>: versión, tiempo de keepalive y otros parámetros. Si los dos aceptan, un <strong>KeepAlive</strong> confirma.</li>
  <li><strong>Address</strong>: cada uno dice qué direcciones tiene (para relacionar etiquetas con siguientes saltos del IGP).</li>
  <li><strong>Label Mapping</strong>: una etiqueta por cada FEC (por cada prefijo de su tabla). Para los prefijos que son suyos manda <strong>3, implicit null</strong>: así el vecino hace PHP.</li>
</ol>
<p>Se parece a BGP de la unidad anterior (sesión TCP, mensaje de apertura, keepalive), con un descubrimiento automático que BGP no tiene.</p>

<h3>LDP sigue al IGP</h3>
<p>El libro Day One lo dice sin vueltas: LDP corre encima de un IGP (OSPF o IS-IS) y arma el LSP por el camino que eligió el IGP. Para mover un LSP hay que cambiar costos del IGP. Eso tiene una trampa: si el IGP empieza a usar un enlace nuevo antes de que la sesión LDP por ese enlace termine de intercambiar etiquetas, los paquetes etiquetados se pierden. <strong>LDP synchronization</strong> lo evita: mientras LDP no esté listo, el IGP anuncia ese enlace con costo máximo y nadie lo usa como tránsito.</p>
<p>Cuando hace falta un camino distinto del que eligió el IGP (ingeniería de tráfico, fast reroute), las etiquetas las reparte <strong>RSVP-TE</strong>: se manda un mensaje por el camino explícito y cada router instala la etiqueta a medida que pasa. En <code>mpls-basic.cap</code> hay un RSVP PATH viajando por un LSP.</p>

<h2>La captura</h2>
<p>The Ultimate PCAP tiene una sesión LDP completa entre <code>10.200.200.101</code> y <code>10.200.200.102</code>:</p>
<pre>5–8      10.0.0.1 / 10.0.0.2 → 224.0.0.2   UDP 646  TTL 1   Hello
961–965  .102:54252 → .101:646              TCP              handshake
967      .102 → .101                                         Initialization (keepalive 180 s)
971      .101 → .102                                         Initialization + KeepAlive
975      .102 → .101                                         KeepAlive
979      .101 → .102                                         Address + 7 Label Mapping
983      .102 → .101                                         Address + 7 Label Mapping</pre>
<p>Lo que anuncia <code>.101</code> en el paquete 979:</p>
<div class="table-wrap"><table>
  <tr><th>Prefijo (FEC)</th><th>Etiqueta</th><th>Por qué</th></tr>
  <tr><td>10.0.0.0/24, 10.0.1.0/24</td><td>3</td><td>Redes conectadas a <code>.101</code>: implicit null</td></tr>
  <tr><td>10.200.200.101/32</td><td>3</td><td>Su propio loopback</td></tr>
  <tr><td>10.0.2.0/24</td><td>16</td><td>Red de otro router: la reenvía él</td></tr>
  <tr><td>10.200.200.102/32</td><td>17</td><td>El loopback del vecino</td></tr>
  <tr><td>10.200.200.201/32, .202/32</td><td>18, 19</td><td>Loopbacks más lejanos</td></tr>
</table></div>
<p>El 983 es el espejo: <code>.102</code> pone 3 en lo suyo y 16 a 19 en lo demás. Los dos eligieron 16 como primer número libre: las etiquetas son locales a cada router y que coincidan no significa nada. Cada paquete aparece dos veces en la captura (Wireshark marca el segundo como retransmisión): es un efecto de cómo se capturó, no de LDP.</p>
<div class="note verificar sin-fuente"><p>RFC 5036 (LDP) no está en la carpeta: el puerto 646, <code>224.0.0.2</code>, el TTL 1 y el orden de los mensajes salen de la captura. Por qué abre la sesión <code>.102</code> (la regla de la dirección de transporte más alta) no está comprobado.</p></div>

<h2>Comandos</h2>
<pre><span class="c"># FRR</span>
r1# show mpls ldp neighbor          <span class="c">vecinos y estado de la sesión</span>
r1# show mpls ldp binding           <span class="c">por prefijo: etiqueta local y las que anunció cada vecino</span>
r1# show mpls table                 <span class="c">lo que quedó instalado para reenviar</span>
<span class="c"># IOS</span>
R1# show mpls ldp neighbor
R1# show mpls ldp bindings
R1# show mpls forwarding-table</pre>
<div class="note verificar sin-fuente"><p>Los comandos de FRR e IOS para LDP no tienen fuente en la carpeta. Los de FRR se prueban en el lab de la lección de VPN de capa 3.</p></div>
<!--juegos-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>LDP confía en el enlace.</strong> Cualquiera que pueda mandar Hello a <code>224.0.0.2</code> en un enlace del núcleo puede intentar armar una sesión e inyectar etiquetas. Por eso LDP se habilita solo en interfaces internas y se autentica la sesión TCP (el libro Day One de empresas muestra la autenticación).</li>
  <li><strong>Un LSP roto es un agujero negro silencioso.</strong> Si falta una etiqueta en un salto, el IGP dice que hay camino y el ping IP entre routers anda, pero el tráfico etiquetado (las VPN de los clientes) se pierde. Para diagnosticar hay que mirar etiquetas, no solo rutas.</li>
  <li><strong>Los cambios de sesión se registran.</strong> Una sesión LDP que se cae y se levanta seguido es un síntoma de un enlace inestable o de un problema de MTU en el núcleo; sus logs van al SIEM como los de BGP.</li>
</ul>

<h2>RFC y repaso</h2>
<ul>
  <li><a href="https://www.rfc-editor.org/rfc/rfc3031" target="_blank" rel="noopener">RFC 3031</a>: §3.2 (upstream y downstream), §3.7 (distribución) y §3.8 (retención).</li>
  <li>RFC 5036 (LDP) no está en la carpeta: <a href="https://www.rfc-editor.org/rfc/rfc5036" target="_blank" rel="noopener">rfc-editor.org/rfc/rfc5036</a>.</li>
  <li>Juniper, <em>Day One: MPLS Up and Running</em>, capítulo 2 (LDP, sincronización con el IGP y RSVP).</li>
  <li>El juego <strong>Seguí el paquete por el LSP</strong> usa tablas de etiquetas como las de la captura.</li>
</ul>
`,
  juegos: ['lsp'],
  quiz: [
    { q: '¿Quién elige la etiqueta que usa R1 para mandarle paquetes a R2?', o: ['R1', 'R2, el router de abajo (downstream), y se la anuncia a R1', 'El LER de entrada', 'El IGP'], a: 1,
      e: 'La etiqueta viaja al revés que los datos.' },
    { q: '¿Cómo descubre LDP a sus vecinos?', o: ['Por configuración manual', 'Con Hello por UDP 646 a 224.0.0.2', 'Por TCP 179', 'Con ARP'], a: 1,
      e: 'Después abre una sesión TCP al 646.' },
    { q: 'En la captura, <code>.101</code> anuncia la etiqueta 3 para 10.0.0.0/24. ¿Qué pide?', o: ['Que se use la etiqueta 3', 'Que el vecino le mande esos paquetes sin etiqueta (implicit null, PHP)', 'Que descarte el prefijo', 'Nada'], a: 1,
      e: 'Es una red conectada a él: con la IP le alcanza.' },
    { q: 'Los dos routers de la captura usan la etiqueta 16, para prefijos distintos. ¿Es un problema?', o: ['Sí, chocan', 'No: las etiquetas son locales a cada router', 'Sí, hay que cambiar una', 'Solo con PHP'], a: 1,
      e: 'Cada una tiene sentido solo en la tabla de quien la eligió.' },
    { q: '¿Por qué camino arma LDP los LSP?', o: ['Por uno explícito', 'Por el que eligió el IGP', 'Por el más largo', 'Al azar'], a: 1,
      e: 'Para otro camino se usa RSVP-TE.' },
    { q: '¿Qué evita LDP synchronization?', o: ['Que se cifre la sesión', 'Que el IGP use un enlace antes de que LDP haya intercambiado etiquetas por él', 'Los Hello duplicados', 'El PHP'], a: 1,
      e: 'Mientras tanto el IGP anuncia el enlace con costo máximo.' },
    { q: 'Retención liberal de etiquetas: ¿qué ventaja tiene?', o: ['Usa menos memoria', 'Si el IGP cambia de siguiente salto, ya tiene la etiqueta de ese vecino', 'Cifra las etiquetas', 'Evita el PHP'], a: 1,
      e: 'RFC 3031 §3.8: la conservadora ahorra memoria pero tarda más.' },
  ],
  sources: [
    { title: 'RFC 3031, Multiprotocol Label Switching Architecture', ref: '30-rfc/rfc3031.txt', url: 'https://www.rfc-editor.org/rfc/rfc3031',
      points: ['§3.2: upstream y downstream. §3.7: distribución no solicitada y a pedido. §3.8: retención liberal y conservadora.'] },
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/scaling_mpls.md', url: 'https://book.systemsapproach.org/scaling/mpls.html',
      points: ['§4.4.1: cada router asigna una etiqueta por prefijo y se la anuncia a los vecinos con LDP; etiqueta remota. Adaptado con atribución; CC BY 4.0.'] },
    { title: 'N. Kanoi, Day One: MPLS Up and Running with Junos (Juniper Networks Books)', ref: '60-semisenior/bgp-mpls/dayone-mpls-up-and-running.md', url: 'https://www.juniper.net/dayone',
      points: ['Capítulo 2: LDP sigue al IGP, FEC, bases de etiquetas de entrada y salida, LDP synchronization y RSVP. Solo resumido.'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Paquetes 5–8 (Hello) y 960–986 (sesión LDP: Initialization, KeepAlive, Address y Label Mapping con etiquetas 3 y 16–19), leídos con tshark.'] },
  ],
};
