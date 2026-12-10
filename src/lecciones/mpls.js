// Unidad 10, lección 2. Adaptado de L. Peterson y B. Davie, Computer Networks: A Systems Approach (§4.4 "Multiprotocol
// Label Switching"; CC BY 4.0): etiquetas como índices, LER y LSR, exact match, FEC, shim, ruteo explícito, pila.
// RFC 3031 (§3.10 NHLFE, §3.15 LSP, §3.16 PHP, §3.23 TTL) resumida. Day One: MPLS Up and Running y MPLS for Enterprise
// Engineers (Juniper): solo resumidos (cabecera de 32 bits, etiquetas reservadas, términos, TTL). Captura mpls-basic.cap
// (wiki de Wireshark) leída con tshark.
export const mpls = {
  id: 'mpls',
  unidad: 10,
  title: 'MPLS: etiquetas y LSP',
  keywords: 'mpls multiprotocol label switching etiqueta label lsp label switched path lsr ler pe p push swap pop php penultimate hop popping fec forwarding equivalence class shim 0x8847 exp tc bottom of stack ttl implicit null explicit null pila de etiquetas ruteo explicito traffic engineering rsvp-te fast reroute',
  tldr: 'MPLS pega una etiqueta corta delante del paquete IP. El router de entrada busca la IP una sola vez y pone la etiqueta (push); los del medio solo miran la etiqueta y la cambian por otra (swap); el último o el penúltimo la saca (pop). El camino de ida, un LSP, sigue normalmente el que eligió el IGP. Lo valioso no es la velocidad sino lo que permite: caminos explícitos, túneles cortos y VPN para muchos clientes sobre el mismo backbone.',
  goals: [
    'Describir la cabecera MPLS y la pila de etiquetas.',
    'Explicar push, swap y pop, y quién hace cada uno en un LSP.',
    'Explicar el penultimate hop popping y por qué existe.',
    'Leer en una captura una etiqueta, sus bits y su TTL.',
  ],
  body: `
<h2>El problema</h2>
<p>Un proveedor quiere tres cosas que el ruteo IP de la unidad 3 no da bien: mandar el tráfico de un cliente por un camino distinto del más corto, llevar a la vez el tráfico de cien empresas que usan las mismas direcciones privadas, y no tener que cargar la tabla completa de Internet en cada router del núcleo. Las tres tienen la misma solución de fondo: separar <em>cómo se decide</em> el camino de <em>cómo se reenvía</em> el paquete.</p>

<h2>Cómo funciona</h2>
<h3>Una etiqueta como índice</h3>
<p>El ejemplo de Peterson y Davie: cuando se activa MPLS, cada router asigna una etiqueta a cada prefijo de su tabla y se la anuncia a sus vecinos. R2 le dice a R1: “para <code>18.1.1/24</code>, mandame los paquetes con la etiqueta 15”. R3 le dice a R2: “para ese mismo prefijo, a mí con la 24”. Las etiquetas las elige cada router como quiere, como índices en su propia tabla.</p>
<p>Llega a R1 un paquete para <code>18.1.1.5</code>. R1 es un <strong>LER</strong> (<em>Label Edge Router</em>): hace la búsqueda IP completa, ve que corresponde a <code>18.1.1/24</code> y le pone la etiqueta 15 (<strong>push</strong>). R2 es un <strong>LSR</strong> (<em>Label Switching Router</em>): mira solo la etiqueta, encuentra en su tabla “15 → salir por la interfaz 1 con la 24”, la cambia (<strong>swap</strong>) y la manda. R2 nunca miró la dirección IP.</p>
<p>La búsqueda cambió de <strong>coincidencia más larga</strong> (la de la unidad 3) a <strong>coincidencia exacta</strong>: la etiqueta puede ser directamente el índice de un arreglo. Pero el camino es el mismo que habría elegido OSPF: solo cambió el reenvío, no el ruteo. Peterson y Davie lo aclaran: la mejora de rendimiento fue uno de los objetivos originales y hoy ya no es una razón para usar MPLS, porque los routers aprendieron a buscar prefijos muy rápido.</p>

<h3>FEC y LSP</h3>
<ul>
  <li>Una <strong>FEC</strong> (<em>Forwarding Equivalence Class</em>) es un conjunto de paquetes que reciben el mismo trato. En el ejemplo, cada prefijo es una FEC; pero una FEC puede ser “todo el tráfico del cliente A” o “lo que viene de R1 hacia R7”.</li>
  <li>Un <strong>LSP</strong> (<em>Label Switched Path</em>) es el camino que sigue una FEC por etiquetas, de un LER de entrada a uno de salida. Es <strong>unidireccional</strong>: la vuelta es otro LSP.</li>
  <li>En el vocabulario de los proveedores, los LER son <strong>PE</strong> (<em>Provider Edge</em>) y los LSR del núcleo son <strong>P</strong>.</li>
</ul>

<h3>Las tres operaciones</h3>
<p>RFC 3031 (§3.10) define lo que puede hacer un router con la pila: <strong>reemplazar</strong> la etiqueta de arriba (swap), <strong>sacarla</strong> (pop), o reemplazarla y <strong>agregar</strong> una o más encima (push). Las etiquetas se <strong>apilan</strong>: un paquete puede llevar varias, y cada router solo mira la de arriba.</p>

<h3>La cabecera</h3>
<p>En Ethernet, la etiqueta va como un “calce” (<em>shim</em>) de 32 bits entre la cabecera de capa 2 y la IP; el EtherType pasa a ser <code>0x8847</code>. Son cuatro campos:</p>
<div class="table-wrap"><table>
  <tr><th>Campo</th><th>Bits</th><th>Para qué</th></tr>
  <tr><td>Etiqueta</td><td>20</td><td>0 a 1 048 575. Del 0 al 15 son reservadas: 0 es <em>IPv4 explicit null</em>, 2 <em>IPv6 explicit null</em>, 3 <em>implicit null</em>.</td></tr>
  <tr><td>EXP (hoy TC)</td><td>3</td><td>Clase de servicio, para priorizar dentro del núcleo.</td></tr>
  <tr><td>S (fondo de pila)</td><td>1</td><td>1 en la última etiqueta: debajo viene el paquete.</td></tr>
  <tr><td>TTL</td><td>8</td><td>Igual que el de IP: baja 1 en cada salto.</td></tr>
</table></div>
<p>Una etiqueta pesa 4 bytes; un túnel GRE, 24. Peterson y Davie lo destacan como la ventaja práctica de MPLS para túneles.</p>
<div class="note verificar sin-fuente"><p>La codificación de la cabecera es de RFC 3032, que no está en la carpeta: el ancho de los campos y las etiquetas reservadas salen del libro Day One (tabla 1.1) y se comprueban en la captura. El nombre TC (<em>Traffic Class</em>) para los bits EXP es de RFC 5462, que tampoco está.</p></div>

<h3>Penultimate hop popping</h3>
<p>Si el último router del LSP recibe un paquete con etiqueta, tiene que hacer dos búsquedas: la etiqueta (para enterarse de que es el final) y después la IP. RFC 3031 (§3.16) permite que el <strong>penúltimo</strong> saque la etiqueta: él ya sabe que el siguiente es el final, así que la etiqueta no sirve más. Al último le llega el paquete IP y hace una sola búsqueda. Para pedirlo, el último anuncia la etiqueta <strong>3, implicit null</strong>: “a mí mandámelo sin etiqueta”.</p>

<h3>El TTL</h3>
<p>RFC 3031 (§3.23) pide que el paquete salga del LSP con el mismo TTL que habría tenido sin MPLS: el LER copia el TTL de IP a la etiqueta, cada LSR lo baja y al salir se copia de vuelta. Los libros de Juniper cuentan que muchos proveedores lo apagan a propósito (la etiqueta arranca en 255 y la IP no se toca hasta la salida) para que un <code>traceroute</code> de un cliente no muestre los routers del núcleo.</p>

<h3>Más que el camino corto</h3>
<p>Como el LER elige la etiqueta, puede mandar dos FEC al mismo destino por caminos distintos. Peterson y Davie lo llaman <strong>ruteo explícito</strong>: se arma un LSP por un camino elegido (a mano o con CSPF, un SPF con restricciones como “al menos 100 Mb/s libres”) y se señaliza con RSVP. Sirve para <strong>ingeniería de tráfico</strong> y para <strong>fast reroute</strong>: un camino de respaldo calculado de antemano que se usa apenas se cae un enlace, sin esperar al IGP.</p>

<h2>La captura</h2>
<p><code>mpls-basic.cap</code> (wiki de Wireshark) es un enlace entre dos routers Cisco, <code>10.1.2.1</code> y <code>10.1.2.2</code>, con EIGRP como IGP. Abrila con el filtro <code>mpls</code>:</p>
<pre>tshark -r mpls-basic.cap -Y mpls -T fields -e frame.number -e mpls.label -e mpls.exp \\
  -e mpls.bottom -e mpls.ttl -e ip.src -e ip.dst -e ip.ttl
9    29  0  1  255  10.1.2.1   10.34.0.1  255     <span class="c">ping</span>
32   29  6  1  255  10.1.2.1   10.34.0.1  255     <span class="c">telnet (SYN)</span>
44   29  0  1  254  10.31.0.1  10.34.0.1  254     <span class="c">RSVP PATH</span></pre>
<ul>
  <li><strong>Ida con etiqueta, vuelta sin.</strong> Los pings y el telnet de <code>10.1.2.1</code> a <code>10.34.0.1</code> salen con la etiqueta <strong>29</strong> (EtherType 0x8847, S = 1: una sola etiqueta). Las respuestas llegan como IP común (0x0800): <code>10.1.2.2</code> es el penúltimo salto del LSP de vuelta y le saca la etiqueta (PHP) antes de entregárselas a <code>10.1.2.1</code>, que es el final.</li>
  <li><strong>El TTL se copia.</strong> El ping lo origina el propio router con TTL 255 y la etiqueta arranca también en 255. El RSVP de <code>10.31.0.1</code> llega con 254 en las dos: ya pasó por un router.</li>
  <li><strong>La prioridad viaja.</strong> El telnet sale con DSCP 48 (CS6, tráfico de control) y la etiqueta lleva EXP <strong>6</strong>: el router copió los tres bits de precedencia de IP. El ping (DSCP 0) lleva EXP 0.</li>
  <li><strong>Las respuestas llegan con TTL 253</strong>: salieron de <code>10.34.0.1</code> con 255 y pasaron por dos routers.</li>
</ul>
<div class="note verificar sin-fuente"><p>Que el router copie la precedencia IP a EXP por defecto se deduce de la captura (DSCP 48 y EXP 6); no hay documentación de Cisco en la carpeta.</p></div>

<h2>Comandos</h2>
<pre><span class="c"># FRR (lo vas a usar en el lab de la VPN)</span>
r1# show mpls table                 <span class="c">etiqueta de entrada → acción, etiqueta de salida, siguiente salto</span>
r1# show mpls ldp binding           <span class="c">qué etiqueta anunció cada vecino para cada prefijo</span>
<span class="c"># Linux: el kernel puede reenviar por etiquetas (módulos mpls_router y mpls_iptunnel)</span>
ip -f mpls route show
<span class="c"># IOS</span>
R1# show mpls forwarding-table
R1# traceroute 10.34.0.1            <span class="c">en IOS muestra las etiquetas de cada salto</span></pre>
<div class="note verificar sin-fuente"><p>Ningún comando de FRR, Linux o IOS para MPLS tiene fuente en la carpeta (los libros de la carpeta usan Junos). Comprobalos en el lab de la VPN o en la documentación de cada equipo.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Un sensor tiene que entender etiquetas.</strong> Un IDS o un filtro de captura que espera IP después de Ethernet no ve nada en un enlace MPLS: Wireshark decodifica la pila, pero un filtro BPF como <code>host 10.34.0.1</code> no coincide con paquetes etiquetados (hace falta <code>mpls and host ...</code>).</li>
  <li><strong>El núcleo no se ve, pero existe.</strong> Con el TTL sin propagar, un traceroute salta el backbone entero. Para un análisis de latencia o de ruta, eso es un tramo ciego.</li>
  <li><strong>Las etiquetas no son seguridad.</strong> MPLS separa tráfico, no lo cifra ni lo autentica. Quien tiene acceso a un enlace del núcleo lee todo.</li>
</ul>
<div class="note verificar sin-fuente"><p>El comportamiento de los filtros BPF con <code>mpls</code> no tiene fuente en la carpeta.</p></div>

<h2>RFC y repaso</h2>
<ul>
  <li><a href="https://www.rfc-editor.org/rfc/rfc3031" target="_blank" rel="noopener">RFC 3031</a>, MPLS Architecture: §3.9 (pila), §3.10 (operaciones), §3.15 (LSP), §3.16 (PHP) y §3.23 (TTL).</li>
  <li>Peterson y Davie, §4.4 “Multiprotocol Label Switching”: reenvío por destino, ruteo explícito y VPN.</li>
  <li>Juniper, <em>Day One: MPLS Up and Running</em>, capítulo 1, y <em>Day One: MPLS for Enterprise Engineers</em>, capítulo 1.</li>
</ul>
`,
  quiz: [
    { q: '¿Qué mira un LSR del medio para reenviar un paquete etiquetado?', o: ['La dirección IP de destino', 'Solo la etiqueta de arriba de la pila', 'El puerto TCP', 'La MAC de origen'], a: 1,
      e: 'Coincidencia exacta sobre la etiqueta; la IP no se mira.' },
    { q: '¿Quién hace push en un LSP?', o: ['El LSR del medio', 'El LER de entrada, después de buscar la IP', 'El último router', 'Nadie'], a: 1,
      e: 'Push en la entrada, swap en el medio, pop al final (o en el penúltimo).' },
    { q: '¿Qué anuncia el último router de un LSP para pedir PHP?', o: ['La etiqueta 0', 'La etiqueta 3 (implicit null)', 'La etiqueta 1', 'Ninguna'], a: 1,
      e: 'El penúltimo saca la etiqueta y al último le llega IP.' },
    { q: 'En mpls-basic, las respuestas a <code>10.1.2.1</code> llegan sin etiqueta. ¿Por qué?', o: ['MPLS está roto', '10.1.2.2 es el penúltimo salto del LSP de vuelta y hace PHP', 'Los pings no usan MPLS', 'Por el TTL'], a: 1,
      e: 'El de ida lleva la 29; el de vuelta pierde la etiqueta un salto antes del final.' },
    { q: 'El telnet de la captura lleva EXP 6. ¿De dónde sale?', o: ['Al azar', 'De la precedencia IP del paquete (DSCP 48 = CS6)', 'Del TTL', 'De la etiqueta 29'], a: 1,
      e: 'Los tres bits de EXP sirven para la clase de servicio.' },
    { q: '¿Cuál es hoy la razón principal para usar MPLS?', o: ['Es más rápido que buscar IP', 'Caminos explícitos, túneles con cabecera chica y VPN para muchos clientes', 'Cifra el tráfico', 'Reemplaza a Ethernet'], a: 1,
      e: 'Peterson y Davie: el rendimiento ya no está en la lista.' },
    { q: 'Un LSP de PE1 a PE2 existe. ¿Sirve para la vuelta de PE2 a PE1?', o: ['Sí', 'No: los LSP son unidireccionales; la vuelta es otro LSP', 'Solo con PHP', 'Solo con RSVP'], a: 1,
      e: 'Por eso en la captura la ida y la vuelta se ven distintas.' },
  ],
  sources: [
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/scaling_mpls.md', url: 'https://book.systemsapproach.org/scaling/mpls.html',
      points: ['§4.4: etiquetas como índices (ejemplo de R1, R2 y R3 con 15 y 24), LER y LSR, coincidencia exacta, FEC, shim, ruteo explícito, CSPF, fast reroute, cabecera de 4 bytes frente a la de un túnel IP. Adaptado con atribución; CC BY 4.0.'] },
    { title: 'RFC 3031, Multiprotocol Label Switching Architecture', ref: '30-rfc/rfc3031.txt', url: 'https://www.rfc-editor.org/rfc/rfc3031',
      points: ['§3.10: reemplazar, sacar y agregar etiquetas. §3.15: LSP. §3.16: penultimate hop popping. §3.23: TTL.'] },
    { title: 'N. Kanoi, Day One: MPLS Up and Running with Junos (Juniper Networks Books)', ref: '60-semisenior/bgp-mpls/dayone-mpls-up-and-running.md', url: 'https://www.juniper.net/dayone',
      points: ['Capítulo 1: cabecera de 32 bits, etiquetas reservadas (tabla 1.1), términos LSP, LSR, LER, PE, P, push, swap, pop y PHP con implicit null. Solo resumido.'] },
    { title: 'D. O’Connor, Day One: MPLS for Enterprise Engineers (Juniper Networks Books)', ref: '60-semisenior/bgp-mpls/dayone-mpls-for-enterprise-engineers.md', url: 'https://www.juniper.net/dayone',
      points: ['Capítulo 1: TTL propagado o no, y ocultar el núcleo al traceroute de los clientes. Solo resumido.'] },
    { title: 'Captura mpls-basic.cap (wiki de Wireshark)', ref: '40-trafico/muestras/mpls-basic.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Etiqueta 29, EXP 0 y 6, S = 1, TTL copiado, respuestas sin etiqueta y RSVP PATH, leídos con tshark.'] },
  ],
};
