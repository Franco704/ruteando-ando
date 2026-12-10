// Unidad 9, lección 3. RFC 4271 (§5.1 atributos, §9.1.1 grado de preferencia, §9.1.2.1 NEXT_HOP no resoluble,
// §9.1.2.2 desempates a–g) resumida; CNP3 (protocols_bgp.md: local-pref para enlace principal y de respaldo, y por tipo de
// relación; CC BY-SA 3.0, adaptado). Captura bgp.pcap (wiki de Wireshark). El "weight" de Cisco no tiene fuente: no se usa.
export const mejorRuta = {
  id: 'mejor-ruta',
  unidad: 9,
  title: 'Atributos y selección de la mejor ruta',
  keywords: 'bgp atributos path attributes origin as_path as_set as_sequence next_hop local_pref local preference med multi_exit_disc communities proceso de decision mejor ruta desempate router id ebgp ibgp costo igp prepending enlace de respaldo trafico entrante saliente',
  tldr: 'Cada ruta BGP viaja con atributos: ORIGIN, AS_PATH, NEXT_HOP y, según el caso, LOCAL_PREF, MED y communities. Cuando hay varias rutas al mismo prefijo, BGP las compara en un orden fijo: NEXT_HOP alcanzable, LOCAL_PREF más alta, AS_PATH más corto, ORIGIN más bajo, MED más bajo (solo del mismo vecino), eBGP antes que iBGP, menor costo interno y menor router ID. LOCAL_PREF decide por dónde sale tu tráfico; para influir por dónde entra solo quedan herramientas más débiles.',
  goals: [
    'Nombrar los atributos principales y qué indica cada uno.',
    'Aplicar en orden el proceso de decisión de RFC 4271 a un conjunto de rutas.',
    'Usar LOCAL_PREF para elegir un enlace principal y uno de respaldo.',
    'Explicar por qué el tráfico entrante es más difícil de controlar que el saliente.',
  ],
  body: `
<h2>El problema</h2>
<p>Un AS con dos proveedores recibe la misma ruta a <code>203.0.113.0/24</code> por los dos, con caminos distintos. OSPF compararía un solo número, el costo. BGP no tiene un costo único: tiene una lista de atributos y una regla para compararlos en orden. Saber esa regla es saber predecir (y cambiar) por dónde sale tu tráfico.</p>

<h2>Cómo funciona</h2>
<h3>Los atributos</h3>
<div class="table-wrap"><table>
  <tr><th>Atributo</th><th>Qué dice</th><th>Tipo</th></tr>
  <tr><td><strong>ORIGIN</strong></td><td>Cómo entró la ruta a BGP: IGP (0, anunciada a propósito), EGP (1, del viejo protocolo EGP) o INCOMPLETE (2, por otro medio, típicamente redistribución).</td><td>Obligatorio</td></tr>
  <tr><td><strong>AS_PATH</strong></td><td>Los AS por los que pasó la ruta, el más reciente a la izquierda. Segmentos AS_SEQUENCE (en orden) o AS_SET (conjunto sin orden, al agregar).</td><td>Obligatorio</td></tr>
  <tr><td><strong>NEXT_HOP</strong></td><td>A qué dirección mandar los paquetes para usar esta ruta.</td><td>Obligatorio</td></tr>
  <tr><td><strong>LOCAL_PREF</strong></td><td>Preferencia dentro del AS: más alta, mejor. Solo viaja entre pares iBGP.</td><td>Discrecional</td></tr>
  <tr><td><strong>MED</strong> (MULTI_EXIT_DISC)</td><td>Pista que un AS vecino da sobre cuál de sus varias entradas prefiere: más bajo, mejor. No se pasa a un tercer AS.</td><td>Opcional</td></tr>
  <tr><td><strong>Communities</strong></td><td>Etiquetas <code>AS:valor</code> para aplicar políticas por grupo de rutas.</td><td>Opcional</td></tr>
</table></div>
<p>Obligatorio quiere decir que todo UPDATE con prefijos los lleva; los demás aparecen según el caso.</p>

<h3>El proceso de decisión</h3>
<p>Primero se calcula el grado de preferencia de cada ruta: para lo aprendido por iBGP es su LOCAL_PREF; para lo aprendido por eBGP lo decide la política local, y ese valor pasa a ser el LOCAL_PREF que se reparte por iBGP. Después, RFC 4271 (§9.1.2) compara así, y se detiene apenas queda una sola ruta:</p>
<ol>
  <li><strong>NEXT_HOP alcanzable</strong>: si no hay forma de llegar al siguiente salto, la ruta ni participa.</li>
  <li><strong>LOCAL_PREF más alta.</strong></li>
  <li><strong>AS_PATH más corto.</strong> Un AS_SET cuenta como 1, tenga los AS que tenga.</li>
  <li><strong>ORIGIN más bajo</strong>: IGP antes que EGP antes que INCOMPLETE.</li>
  <li><strong>MED más bajo, solo entre rutas del mismo AS vecino.</strong> Una ruta sin MED cuenta como 0. Rutas de vecinos distintos no se comparan por MED.</li>
  <li><strong>eBGP antes que iBGP.</strong></li>
  <li><strong>Menor costo interno</strong> (el del IGP) hasta el NEXT_HOP.</li>
  <li><strong>Menor BGP Identifier</strong> (router ID) del que la anunció, y por último <strong>menor dirección del vecino</strong>.</li>
</ol>
<div class="note verificar sin-fuente"><p>Los routers reales agregan pasos propios: Cisco, por ejemplo, tiene un “weight” local antes de LOCAL_PREF, y hay opciones para comparar MED entre AS distintos. Nada de eso está en la carpeta: el juego y la lección siguen solo el orden de RFC 4271. Comprobá el orden de tu equipo en su documentación.</p></div>

<h3>Salida: LOCAL_PREF</h3>
<p>El ejemplo de CNP3: AS1 tiene un enlace rápido y uno de respaldo con AS2. En el filtro de importación de su router marca las rutas recibidas por el enlace rápido con LOCAL_PREF 200 y las del respaldo con 100. Todo el AS1 sale por el rápido; si se cae, esas rutas desaparecen y se usa el respaldo, sin tocar nada. Con la misma herramienta se prefiere lo que da plata (cliente alto, par medio, proveedor bajo; lección 1). LOCAL_PREF decide <strong>solo el tráfico que sale</strong>.</p>

<h3>Entrada: lo que se puede pedir</h3>
<p>Por dónde entra el tráfico lo decide el otro AS con su propio LOCAL_PREF. Lo que queda es influirlo:</p>
<ul>
  <li><strong>Alargar el AS_PATH</strong> (<em>prepending</em>): anunciar por el enlace de respaldo con tu AS repetido (<code>64500 64500 64500</code>). RFC 4271 permite repetir el propio AS. Funciona si el otro decide por largo del camino, no si ya decidió por LOCAL_PREF.</li>
  <li><strong>MED</strong>: si tenés dos enlaces con el <em>mismo</em> vecino, indicarle cuál preferís. Él puede ignorarlo.</li>
  <li><strong>Prefijos más específicos</strong>: anunciar un /24 por un lado y el /23 que lo contiene por los dos. Los paquetes siguen la coincidencia más larga. Ensucia la tabla de todo Internet; la lección de políticas cuenta por qué muchos filtran lo más largo que /24.</li>
</ul>

<h2>La captura</h2>
<p>En <code>bgp.pcap</code> hay ejemplos de casi todos los atributos:</p>
<ul>
  <li>Paquete 16: <code>172.16.0.0/16</code> con ORIGIN <strong>INCOMPLETE</strong> y <code>192.168.4.0/22</code> con ORIGIN <strong>IGP</strong>. AS_PATH <code>{500,500} 65211</code>: un <strong>AS_SET</strong> y una secuencia. Para el desempate ese camino mide <strong>2</strong>, no 3. NEXT_HOP <code>192.168.0.15</code>, LOCAL_PREF 100 y tres communities.</li>
  <li>Paquete 17: <code>10.0.0.0/8</code> con ORIGIN <strong>EGP</strong>, MED 0 y LOCAL_PREF 100.</li>
</ul>
<p>Para verlos: en Wireshark, filtro <code>bgp.type == 2</code> (UPDATE) y abrí <em>Path attributes</em>. O con tshark:</p>
<pre>tshark -r bgp.pcap -Y 'bgp.type == 2' -T fields -e bgp.nlri_prefix \
  -e bgp.update.path_attribute.origin -e bgp.update.path_attribute.next_hop \
  -e bgp.update.path_attribute.local_pref
172.16.0.0,192.168.4.0   2,0   192.168.0.15,192.168.0.15   100,100
10.0.0.0                 1     192.168.0.33                100</pre>
<p>tshark muestra ORIGIN como número (0 IGP, 1 EGP, 2 INCOMPLETE). La primera línea son los dos UPDATE del paquete 16.</p>

<h2>Comandos</h2>
<pre>r1# show ip bgp 203.0.113.0/24          <span class="c">todas las rutas al prefijo; "best" marca la elegida</span>
r1# show ip bgp 203.0.113.0/24 bestpath <span class="c">solo la mejor</span>
<span class="c"># preferir un enlace (FRR): route-map en la importación</span>
r1(config)# route-map PRINCIPAL permit 10
r1(config-route-map)# set local-preference 200
r1(config)# router bgp 64500
r1(config-router)# address-family ipv4 unicast
r1(config-router-af)# neighbor 198.51.100.1 route-map PRINCIPAL in
<span class="c"># alargar el camino hacia el respaldo</span>
r1(config)# route-map RESPALDO permit 10
r1(config-route-map)# set as-path prepend 64500 64500
r1(config-router-af)# neighbor 198.51.100.9 route-map RESPALDO out</pre>
<div class="note verificar sin-fuente"><p>La sintaxis de <code>route-map</code> y <code>set as-path prepend</code> en FRR o IOS no tiene fuente en la carpeta (los labs de bgplab la usan, pero no se copian). Comprobala en el lab de la lección anterior o en Packet Tracer.</p></div>
<!--juegos-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>El más específico gana siempre.</strong> El proceso de decisión compara rutas al <em>mismo</em> prefijo; si alguien anuncia un prefijo más largo dentro del tuyo, ni compite: el tráfico se va por ahí. Es el mecanismo de los secuestros de prefijos, y por eso las lecciones de políticas y RPKI.</li>
  <li><strong>Un cambio de LOCAL_PREF mueve todo.</strong> Un error en un route-map puede mandar todo el tráfico saliente por el enlace caro o chico. Los cambios de política BGP se revisan como cambios de firewall.</li>
  <li><strong>Las communities se limpian en el borde.</strong> Si un proveedor aplica acciones según communities (bajar preferencia, no exportar), aceptarlas de cualquiera es dejar que otro decida por vos. RFC 7454 (§11) recomienda revisar las que se reciben.</li>
</ul>

<h2>RFC y repaso</h2>
<ul>
  <li><a href="https://www.rfc-editor.org/rfc/rfc4271" target="_blank" rel="noopener">RFC 4271</a>: §4.3 y §5.1 (atributos), §9.1.1 (grado de preferencia) y §9.1.2.2 (desempates a–g).</li>
  <li>CNP3, “BGP local-preference”: enlace principal y de respaldo, enlaces caros y baratos, y por qué los caminos quedan asimétricos.</li>
  <li>El juego <strong>Mejor ruta BGP</strong> genera conjuntos de rutas al azar para practicar el orden.</li>
</ul>
`,
  juegos: ['bgp-mejor-ruta'],
  quiz: [
    { q: '¿Qué se compara primero entre rutas con NEXT_HOP alcanzable?', o: ['El AS_PATH', 'La LOCAL_PREF: gana la más alta', 'El MED', 'El router ID'], a: 1,
      e: 'Grado de preferencia: es la política local.' },
    { q: 'AS_PATH <code>64501 {64496,64497,64499}</code>: ¿cuánto mide para el desempate?', o: ['4', '2: el AS_SET cuenta 1', '1', '3'], a: 1,
      e: 'RFC 4271 §9.1.2.2 a.' },
    { q: 'Dos rutas: una con MED 5 desde el AS 64501 y otra con MED 100 desde el AS 64502. ¿Decide el MED?', o: ['Sí, gana MED 5', 'No: el MED solo se compara entre rutas del mismo AS vecino', 'Sí, gana MED 100', 'El MED nunca se usa'], a: 1,
      e: 'Se sigue con eBGP/iBGP, costo interno, router ID…' },
    { q: 'ORIGIN IGP, EGP, INCOMPLETE: ¿cuál se prefiere?', o: ['INCOMPLETE', 'EGP', 'IGP', 'Da igual'], a: 2,
      e: 'Gana el valor más bajo: IGP = 0.' },
    { q: 'Todo igual hasta el MED; una ruta llegó por eBGP y otra por iBGP. ¿Cuál gana?', o: ['La de iBGP', 'La de eBGP', 'La de menor router ID', 'Ninguna'], a: 1,
      e: 'Paso d de §9.1.2.2, antes del costo interno.' },
    { q: 'Querés que tu AS salga por el enlace rápido y use el lento solo de respaldo. ¿Qué tocás?', o: ['El MED que anunciás', 'La LOCAL_PREF de las rutas que recibís por cada enlace', 'El ORIGIN', 'El Hold Time'], a: 1,
      e: 'El ejemplo de CNP3: 200 por el principal, 100 por el respaldo.' },
    { q: '¿Para qué se repite el propio AS al anunciar por un enlace (prepending)?', o: ['Para evitar lazos', 'Para que ese camino parezca más largo y otros AS prefieran entrar por el otro enlace', 'Para cifrar la sesión', 'Para cambiar el NEXT_HOP'], a: 1,
      e: 'Solo influye: si el otro AS decide por LOCAL_PREF, no sirve.' },
  ],
  sources: [
    { title: 'RFC 4271, A Border Gateway Protocol 4 (BGP-4)', ref: '30-rfc/rfc4271.txt', url: 'https://www.rfc-editor.org/rfc/rfc4271',
      points: ['§4.3 y §5.1: ORIGIN, AS_PATH (AS_SET y AS_SEQUENCE), NEXT_HOP, MULTI_EXIT_DISC, LOCAL_PREF; repetir el propio AS está permitido.', '§9.1.1: grado de preferencia. §9.1.2.1: NEXT_HOP no resoluble. §9.1.2.2: desempates a–g.'] },
    { title: 'O. Bonaventure, Computer Networking: Principles, Protocols and Practice', ref: '10-libros/cnp3-bonaventure/protocols_bgp.md', url: 'https://www.computer-networking.info/',
      points: ['“BGP local-preference”: enlace principal y de respaldo (200 y 100), preferencia por tipo de relación. Adaptado con atribución; CC BY-SA 3.0.'] },
    { title: 'Captura bgp.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/bgp.pcap.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['UPDATE de los paquetes 16 y 17: ORIGIN IGP, EGP e INCOMPLETE, AS_SET, MED, LOCAL_PREF y communities.'] },
    { title: 'RFC 7454, BGP Operations and Security', ref: '30-rfc/rfc7454.txt', url: 'https://www.rfc-editor.org/rfc/rfc7454',
      points: ['§11: revisar las communities recibidas.'] },
  ],
};
