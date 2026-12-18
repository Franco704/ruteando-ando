// Unidad 1, lección 3. Texto propio sobre Systems Approach §3.3.5 Classless Addressing e IP Forwarding Revisited (CC BY 4.0)
// y RFC 4632 (resumida).
export const cidr = {
  id: 'cidr',
  unidad: 1,
  title: 'CIDR y sumarización',
  keywords: 'cidr classless inter-domain routing superred supernetting sumarizacion agregacion prefijo comun longest prefix match coincidencia mas larga rir isp null0 descarte',
  tldr: 'CIDR tiró las clases: un prefijo puede medir cualquier cantidad de bits. Eso permite repartir bloques del tamaño justo y, sobre todo, resumir muchas redes contiguas en una sola entrada. Cuando dos entradas coinciden con un destino, gana la más específica.',
  goals: [
    'Explicar los dos problemas que resolvió CIDR: el desperdicio de direcciones y el tamaño de las tablas.',
    'Sumarizar un grupo de redes contiguas en el prefijo común más largo.',
    'Aplicar la regla de la coincidencia más larga sobre una tabla con prefijos superpuestos.',
    'Explicar por qué quien anuncia un resumen instala una ruta de descarte.',
  ],
  body: `
<h2>El problema</h2>
<p>Con clases, una empresa de 256 equipos no entraba en una clase C y recibía una clase B: 65 536 direcciones para usar 256, un 0,39 %. Las clases B se agotaban rápido. La alternativa, darle varias clases C, tenía otro costo: si un sitio recibe 16 redes C sueltas, cada router troncal de Internet necesita <strong>16 entradas</strong> para llegar a él, aunque las 16 vayan por el mismo camino. O se desperdiciaban direcciones, o se inflaban las tablas.</p>

<h2>Cómo funciona</h2>
<h3>Prefijos de cualquier largo</h3>
<p>CIDR (<em>Classless Inter-Domain Routing</em>) hace explícito cuántos bits son de red: el prefijo es la dirección, una barra y un número de 0 a 32. 172.16.0.0/16 es lo que antes era “la clase B 172.16”, pero ahora también existen /20, /21 o /27, y un bloque puede tener cualquier tamaño que sea potencia de dos.</p>
<p>Con eso el reparto se hace en cascada: la IANA entrega bloques /8 a los registros regionales (RIR), estos entregan a proveedores bloques según lo que necesiten (la RFC da de ejemplo un /15 para uno grande y un /21 para uno chico), y cada proveedor reparte a sus clientes.</p>

<h3>Sumarizar: el prefijo común</h3>
<p>El ejemplo de Systems Approach: un sitio recibe las 16 redes contiguas de 192.4.16.0/24 a 192.4.31.0/24. En binario, el tercer octeto va de 16 a 31:</p>
<pre>192.4.<b>0001</b>0000.0   <span class="c">16</span>
192.4.<b>0001</b>0001.0   <span class="c">17</span>
   …
192.4.<b>0001</b>1111.0   <span class="c">31</span>
      ^^^^ los primeros 4 bits del tercer octeto no cambian: 8 + 8 + 4 = 20 bits en común</pre>
<p>Las 16 redes se anuncian como <strong>192.4.16.0/20</strong>: una sola entrada en lugar de 16. El método:</p>
<ol class="steps">
  <li>Escribí en binario el octeto donde las redes difieren.</li>
  <li>Contá los bits iguales desde la izquierda en <em>todas</em>: ese es el prefijo.</li>
  <li>La red resumen es la primera dirección con esos bits y el resto en cero.</li>
  <li>Comprobá que el resumen no tape redes que no son tuyas: 192.168.1.0/24 y 192.168.2.0/24 se resumen en 192.168.0.0/22, que también incluye 192.168.0.0/24 y 192.168.3.0/24.</li>
</ol>
<p>La agregación se repite en cada nivel. Si un proveedor tiene ocho clientes con /24 contiguos que comparten 21 bits, anuncia un solo /21 al resto de Internet, aunque todavía no haya repartido todos.</p>

<h3>La coincidencia más larga</h3>
<p>Con prefijos de cualquier largo, una tabla puede tener entradas que se superponen: 171.69.0.0/16 y 171.69.10.0/24, por ejemplo. Un paquete para 171.69.10.5 coincide con las dos. La regla es <strong>longest prefix match</strong>: gana la entrada con el prefijo más largo, porque es la más específica.</p>
<div class="table-wrap"><table>
  <thead><tr><th>Destino</th><th>¿Coincide con 171.69.0.0/16?</th><th>¿Y con 171.69.10.0/24?</th><th>Usa</th></tr></thead>
  <tbody>
    <tr><td>171.69.10.5</td><td>sí</td><td>sí</td><td>/24</td></tr>
    <tr><td>171.69.20.5</td><td>sí</td><td>no</td><td>/16</td></tr>
    <tr><td>8.8.8.8</td><td>no</td><td>no</td><td>la ruta por defecto 0.0.0.0/0, si hay</td></tr>
  </tbody>
</table></div>
<p>La ruta por defecto es el caso extremo: /0 coincide con todo, pero es la menos específica, así que solo se usa cuando no hay otra. En la unidad 3 jugamos a esto con tablas completas.</p>

<h3>La ruta de descarte</h3>
<p>Un peligro de resumir: un proveedor recibe de arriba 192.168.0.0/16 y le asigna a un cliente 192.168.64.0/19. Si el cliente pierde internamente la red 192.168.65.0/24 y le llega un paquete para 192.168.65.1, su única coincidencia es la ruta hacia arriba… que lo devuelve al proveedor, que se lo vuelve a mandar. Un bucle. Por eso quien anuncia un resumen instala también una ruta de <strong>descarte</strong> (a <code>Null0</code>) para todo el bloque: lo que no tenga una ruta más específica adentro se tira, en lugar de salir de nuevo.</p>

<h2>Comandos</h2>
<div class="note verificar"><p>Los comandos de IOS de esta sección no tienen fuente en la carpeta: probalos en Packet Tracer.</p></div>
<pre>R1# <b>show ip route 171.69.10.5</b>                       <span class="c">qué entrada usa el router para ese destino</span>
R1(config)# ip route 192.4.16.0 255.255.240.0 Null0   <span class="c">ruta de descarte del resumen</span></pre>
<div class="note verificar sin-fuente"><p>El comando de Linux no tiene fuente en la carpeta: comprobalo con <code>man ip-route</code>.</p></div>
<pre>$ <b>ip route get 171.69.10.5</b>      <span class="c">Linux: qué ruta elige el kernel para ese destino</span></pre>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Las listas de bloqueo son prefijos.</strong> Las fuentes de inteligencia publican redes en CIDR. Antes de bloquear un /16 entero porque salió un ataque de una IP, pensá cuántos clientes legítimos viven en ese bloque.</li>
  <li><strong>Más específico gana, también para el atacante.</strong> Si alguien logra anunciar un prefijo más largo que el legítimo (un /24 dentro de tu /22), el tráfico hacia esa parte va con él. Es la base del secuestro de prefijos en BGP: lo vemos en la unidad 9, con RPKI.</li>
  <li><strong>Un resumen esconde.</strong> Un firewall o un sensor que solo ve el resumen no sabe qué subred interna está detrás. Para investigar necesitás el plan con las subredes reales.</li>
</ul>

<h2>La RFC</h2>
<p><strong>RFC 4632</strong> (2006), <em>Classless Inter-domain Routing (CIDR): The Internet Address Assignment and Aggregation Plan</em>. Reemplaza a la RFC 1519 de 1993. Lo esencial, con palabras propias:</p>
<ul>
  <li><strong>El problema</strong> (§2): a fines de los 80 la demanda de redes, sobre todo de clase B, crecía tan rápido que el esquema de clases no iba a escalar.</li>
  <li><strong>La notación</strong> (§3.1): prefijo/largo, con el largo de 0 a 32; cualquier bloque de tamaño potencia de dos.</li>
  <li><strong>El reparto</strong> (§3.1 y §4): IANA → RIR → proveedores → clientes, siguiendo la topología para que se pueda agregar.</li>
  <li><strong>Las reglas</strong> (§5.1 y §5.2): siempre se reenvía por la coincidencia más larga, y quien agrega no debe seguir una ruta menos específica para un destino dentro de su propio resumen, de ahí la ruta de descarte.</li>
  <li><strong>El límite</strong> (§4.1): un sitio con dos proveedores, o que cambia de proveedor sin renumerar, “agujerea” el resumen: su prefijo se anuncia aparte y gana por ser más específico. La RFC recomienda renumerar con el tiempo dentro del bloque del proveedor nuevo.</li>
</ul>
`,
  lab: {
    titulo: 'Resumir y descartar en un router de Linux',
    herramienta: 'Linux: namespaces',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>En un namespace cargás cuatro /24 contiguas, las cambiás por su resumen y comprobás qué cubre. Después reproducís el bucle de la ruta de descarte: un cliente con un /19 que perdió una de sus redes, y lo arreglás con una ruta <code>blackhole</code>. Necesitás <code>iproute2</code>.</p>`,
    pasos: [
      { titulo: 'El router', html: `<pre>sudo ip netns add r
sudo ip netns exec r bash          <span class="c">todo lo que sigue, dentro de este shell</span>
ip link add adentro type dummy; ip link add proveedor type dummy
ip addr add 10.0.12.1/30 dev adentro; ip addr add 203.0.113.2/30 dev proveedor
for i in lo adentro proveedor; do ip link set $i up; done
ip route add default via 203.0.113.1 dev proveedor
for n in 0 1 2 3; do ip route add 192.168.$n.0/24 via 10.0.12.2; done
ip route</pre>` },
      { titulo: 'El resumen', html: `<p>Antes de tipear: ¿cuál es el resumen de 192.168.0.0/24 a 192.168.3.0/24?</p>
<pre>for n in 0 1 2 3; do ip route del 192.168.$n.0/24; done
ip route add 192.168.0.0/22 via 10.0.12.2
ip route get 192.168.3.9 | head -1
ip route get 192.168.4.9 | head -1</pre>` },
      { titulo: 'El bucle', html: `<p>Ahora el router es el de un cliente que recibió 192.168.64.0/19. Adentro tiene la 192.168.66.0/24, pero perdió la 192.168.65.0/24:</p>
<pre>ip route add 192.168.66.0/24 via 10.0.12.2
ip route get 192.168.65.1 | head -1</pre>
<p>¿Por dónde saldría un paquete a 192.168.65.1? Pensá qué hace el proveedor cuando le llega.</p>` },
      { titulo: 'La ruta de descarte', html: `<pre>ip route add blackhole 192.168.64.0/19
ip route get 192.168.65.1
ip route get 192.168.66.1 | head -1
ping -c 1 192.168.65.1</pre>
<p>Al terminar: <code>exit</code> y <code>sudo ip netns del r</code>.</p>` },
    ],
    verificacion: `<pre><span class="c">paso 2: 192.168.0.0/22; 192.168.3.9 por adentro, 192.168.4.9 por el proveedor</span>
<span class="c">paso 3: 192.168.65.1 sale por el proveedor</span>
<span class="c">paso 4: 192.168.65.1 da "Invalid argument" (descartado); 192.168.66.1 sigue saliendo por adentro</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> El tercer octeto va de 0 a 3: <code>000000</code> en común en los seis primeros bits, 16 + 6 = 22. El resumen es 192.168.0.0/22, que cubre de 192.168.0.0 a 192.168.3.255: 192.168.3.9 entra, 192.168.4.9 no y se va por la default.</p>
<p><strong>Paso 3.</strong> 192.168.65.1 no coincide con ninguna ruta interna: la única que lo cubre es la default, hacia el proveedor. El proveedor tiene una ruta al /19 del cliente y se lo devuelve: el paquete rebota hasta que se le acaba el TTL.</p>
<p><strong>Paso 4.</strong> La ruta <code>blackhole</code> es el <code>Null0</code> de IOS: cubre todo el /19 y descarta. Lo que tiene una ruta más específica adentro (la /24 de 192.168.66.0) le gana por longest match y sigue andando; lo que no, se tira en el router del cliente en lugar de rebotar. El ping falla en el acto, sin mandar nada.</p>`,
  },
  quiz: [
    { q: '¿Qué dos problemas atacó CIDR?', o: ['La falta de seguridad y la velocidad de los enlaces', 'El desperdicio de direcciones de las clases y el crecimiento de las tablas de ruteo', 'La falta de IPv6 y de NAT', 'Las colisiones y los bucles de capa 2'], a: 1,
      e: 'Las clases obligaban a dar bloques demasiado grandes o demasiadas redes chicas; CIDR permite bloques del tamaño justo y resumirlos.' },
    { q: '¿Cuál es el resumen de 192.4.16.0/24 a 192.4.31.0/24?', o: ['192.4.0.0/16', '192.4.16.0/20', '192.4.16.0/21', '192.4.16.0/24'], a: 1,
      e: '16 a 31 comparten los 4 primeros bits del tercer octeto (0001xxxx): 16 + 4 = 20 bits.' },
    { q: 'Sumarizás 192.168.1.0/24 y 192.168.2.0/24 en un solo prefijo. ¿Cuál es el más largo posible y qué problema tiene?', o: ['192.168.0.0/23, sin problemas', '192.168.0.0/22, que también incluye 192.168.0.0/24 y 192.168.3.0/24', '192.168.1.0/23, exacto', '192.168.0.0/16, exacto'], a: 1,
      e: '1 = 00000001 y 2 = 00000010 comparten 6 bits: /22. Ese bloque va de 192.168.0.0 a 192.168.3.255, dos redes más que las pedidas.' },
    { q: 'Una tabla tiene 171.69.0.0/16 y 171.69.10.0/24. ¿Cuál usa un paquete para 171.69.10.5?', o: ['/16, porque está primera', '/24, porque es la coincidencia más larga', 'Las dos, balanceando', 'Ninguna'], a: 1,
      e: 'Coincide con las dos; gana la más específica.' },
    { q: 'Con la misma tabla, ¿y uno para 171.69.20.5?', o: ['/24', '/16', 'La ruta por defecto, aunque haya una coincidencia', 'Se descarta'], a: 1,
      e: '171.69.20.5 no está en 171.69.10.0/24. La única coincidencia es el /16.' },
    { q: '¿Para qué sirve la ruta a Null0 que se instala junto con un resumen?', o: ['Para acelerar el reenvío', 'Para que lo que no tiene una ruta más específica dentro del resumen se descarte en vez de volver por la ruta por defecto y formar un bucle', 'Para anunciar el resumen', 'Para cifrar el tráfico'], a: 1,
      e: 'Es la regla 2 de la RFC 4632 §5.2: no seguir una ruta menos específica para destinos que uno mismo resumió.' },
    { q: 'Un router tiene <code>blackhole 192.168.64.0/19</code> y <code>192.168.66.0/24 via 10.0.12.2</code>. ¿Qué pasa con un paquete a 192.168.66.1?', o: ['Se descarta', 'Sale por 10.0.12.2: la /24 es más específica que el /19 de descarte', 'Sale por la default', 'Rebota al proveedor'], a: 1,
      e: 'La ruta de descarte solo se lleva lo que no tiene una ruta más larga adentro del bloque.' },
  ],
  sources: [
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/internetworking_basic-ip.md',
      url: 'https://book.systemsapproach.org/internetworking/basic-ip.html',
      points: ['§3.3.5 Classless Addressing: la empresa de 256 hosts, las 16 redes C, el ejemplo 192.4.16/20 y la agregación del proveedor en un /21.', 'IP Forwarding Revisited: prefijos superpuestos y la coincidencia más larga (171.69 y 171.69.10).', 'Licencia CC BY 4.0.'] },
    { title: 'RFC 4632, Classless Inter-domain Routing (CIDR)', ref: '30-rfc/rfc4632.txt', url: 'https://www.rfc-editor.org/rfc/rfc4632',
      points: ['§2 History and Problem Description.', '§3.1 Basic Concept and Prefix Notation: notación y reparto IANA → RIR → proveedores (/15 y /21).', '§4.1 Aggregation Efficiency and Limitations.', '§5.1 y §5.2: reglas de anuncio, longest match y la ruta de descarte (ejemplo 192.168.64/19).', 'Resumido con palabras propias.'] },
  ],
};
