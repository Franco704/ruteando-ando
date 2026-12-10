// Unidad 3, lección 2. Texto propio. Sintaxis IOS sin fuente en la carpeta; la lógica sale de RFC 1812 (longest match).
export const estaticas = {
  id: 'estaticas',
  unidad: 3,
  title: 'Rutas estáticas: default, de red, de host y flotantes',
  keywords: 'ruta estatica static route ip route ipv6 route default 0.0.0.0/0 ::/0 ruta de host /32 /128 flotante floating static distancia administrativa siguiente salto interfaz de salida ip route add',
  tldr: 'Una ruta estática es una línea escrita a mano: “para tal prefijo, mandá a tal siguiente salto”. Sirve para redes chicas, salidas a Internet y respaldos; la flotante es una estática con distancia administrativa alta que solo aparece si se cae la ruta principal.',
  goals: [
    'Configurar rutas estáticas de red, de host y por defecto, en IPv4 e IPv6.',
    'Elegir entre siguiente salto, interfaz de salida o ambos.',
    'Armar una ruta flotante de respaldo y explicar cuándo entra.',
    'Diagnosticar una estática que no aparece en la tabla o que manda al lugar equivocado.',
  ],
  body: `
<h2>El problema</h2>
<p>Una sucursal tiene un router con dos salidas: una fibra al proveedor y un enlace 4G de respaldo. No hay otro router con quien hablar un protocolo de ruteo. Hay que decirle a mano a dónde mandar todo, y que si se cae la fibra use el 4G solo.</p>

<h2>Cómo funciona</h2>
<p>Una estática tiene tres partes: el <strong>prefijo</strong> de destino, el <strong>siguiente salto</strong> (o la interfaz de salida) y, opcional, la <strong>distancia administrativa</strong>. Entra a la tabla como cualquier otra ruta y compite con longest prefix match.</p>
<div class="table-wrap"><table>
  <thead><tr><th>Tipo</th><th>Prefijo</th><th>Para qué</th></tr></thead>
  <tbody>
    <tr><td>Por defecto</td><td><code>0.0.0.0/0</code> o <code>::/0</code></td><td>“Todo lo que no conozco, por acá”: la salida a Internet de una sucursal.</td></tr>
    <tr><td>De red</td><td>Un prefijo, como <code>10.20.0.0/16</code></td><td>Llegar a una red detrás de otro router.</td></tr>
    <tr><td>De host</td><td><code>/32</code> o <code>/128</code></td><td>Un solo equipo por un camino especial (un servidor, el loopback de otro router).</td></tr>
    <tr><td>Flotante</td><td>Cualquiera, con distancia alta</td><td>Respaldo: se instala solo cuando desaparece la ruta de menor distancia.</td></tr>
  </tbody>
</table></div>

<h3>Siguiente salto o interfaz</h3>
<ul>
  <li><strong>Siguiente salto</strong> (<code>via 203.0.113.1</code>): el router busca cómo llegar a esa dirección en su propia tabla (una búsqueda recursiva) y resuelve su MAC con ARP. Es lo habitual en Ethernet.</li>
  <li><strong>Solo interfaz</strong>: en un enlace punto a punto alcanza. En Ethernet, el router no sabe a quién mandarle la trama y tiene que hacer ARP por cada destino; depende de que el router del otro lado conteste por ellos (proxy ARP).</li>
  <li><strong>Interfaz y siguiente salto</strong>: lo más explícito; además la ruta se cae si se cae esa interfaz.</li>
</ul>

<h3>La flotante</h3>
<p>Una estática normal tiene distancia 1 en IOS: le gana a OSPF (110). Si le ponés distancia 200, pierde contra OSPF y contra otra estática: queda “flotando” fuera de la tabla. Cuando la ruta principal desaparece, la flotante es la mejor que queda y entra. Dos errores típicos:</p>
<ul>
  <li><strong>Distancia demasiado baja.</strong> Una flotante con distancia 100 detrás de una ruta OSPF (110) no flota: gana siempre, y todo el tráfico se va por el respaldo.</li>
  <li><strong>La principal nunca desaparece.</strong> Si la ruta principal apunta a un siguiente salto en una interfaz que sigue “up” aunque el proveedor esté caído, la ruta no se borra y la flotante nunca entra. Hace falta que algo detecte la caída: OSPF con el vecino, o un seguimiento con sondas.</li>
</ul>
<div class="note verificar"><p>Las distancias por defecto (estática 1, OSPF 110) el seguimiento con sondas (IP SLA) y lo que pasa con una estática que nombra solo la interfaz (la búsqueda recursiva, el proxy ARP) son de IOS y no tienen fuente en la carpeta.</p></div>

<h2>Comandos</h2>
<pre><span class="c">IPv4</span>
R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1              <span class="c">default por la fibra</span>
R1(config)# ip route 0.0.0.0 0.0.0.0 198.51.100.1 <b>200</b>          <span class="c">flotante por el 4G</span>
R1(config)# ip route 10.20.0.0 255.255.0.0 10.0.12.2           <span class="c">de red</span>
R1(config)# ip route 10.99.0.5 255.255.255.255 g0/2 10.0.13.2   <span class="c">de host, interfaz y salto</span>

<span class="c">IPv6</span>
R1(config)# ipv6 unicast-routing
R1(config)# ipv6 route ::/0 2001:db8:ffff::1
R1(config)# ipv6 route 2001:db8:20::/48 g0/1 fe80::2            <span class="c">salto link-local: hay que decir la interfaz</span>

R1# show ip route static
R1# show ipv6 route static</pre>
<div class="note verificar"><p>Sintaxis de <code>ip route</code> e <code>ipv6 route</code> a verificar en Packet Tracer.</p></div>
<p>En Linux: <code>ip route add 10.20.0.0/16 via 10.0.12.2</code>, <code>ip route add default via 203.0.113.1</code> y, para la flotante, <code>metric</code> (menor gana): <code>ip route add default via 198.51.100.1 metric 200</code>.</p>
<div class="note verificar sin-fuente"><p>Los comandos de Linux no tienen fuente en la carpeta.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Estáticas viejas.</strong> Una estática a una red que ya no existe, o a un servidor dado de baja, es tráfico que va a un lugar que nadie mira. Si alguien levanta un equipo con esa dirección, lo recibe.</li>
  <li><strong>El respaldo como puerta.</strong> El enlace 4G suele tener menos controles que la fibra. Un tráfico de salida que de golpe se va por el respaldo es una alerta, haya o no caída.</li>
  <li><strong>Sin protocolo, sin aviso.</strong> Una estática no avisa si el camino se rompió: sigue mandando. En una investigación, “el tráfico desapareció” muchas veces es una estática apuntando a un salto muerto.</li>
</ul>

<h2>Para leer más</h2>
<p>RFC 1812 (§5.2.4.3) define la elección por prefijo más largo con la que compite toda estática. El temario CCNA v2.0 (3.2) pide diagnosticar estáticas IPv4 e IPv6: default, de red, de host y flotantes. El lab de la unidad (en OSPFv2) y la tarea (en FHRP) usan flotantes.</p>
`,
  quiz: [
    { q: 'Tenés OSPF (distancia 110) aprendiendo la default y querés una estática de respaldo. ¿Qué distancia le ponés?', o: ['1', '100', 'Más que 110, por ejemplo 200', '0'], a: 2,
      e: 'Tiene que perder contra OSPF mientras OSPF tenga la ruta. Con 100 le ganaría siempre.' },
    { q: '<code>ip route 10.99.0.5 255.255.255.255 10.0.13.2</code> es una ruta…', o: ['Por defecto', 'De red', 'De host', 'Flotante'], a: 2,
      e: 'Máscara /32: un solo destino.' },
    { q: 'La fibra se cayó del lado del proveedor, pero la interfaz del router sigue up. La flotante por 4G no entra. ¿Por qué?', o: ['Porque la flotante tiene distancia 200', 'Porque la ruta principal no desapareció de la tabla: nada detectó la caída', 'Porque las flotantes solo sirven en IPv6', 'Porque falta ip routing'], a: 1,
      e: 'Una estática solo se borra si se cae su interfaz o deja de resolverse su salto. Hace falta un protocolo o una sonda que detecte la caída.' },
    { q: 'En IPv6, ¿por qué una estática con siguiente salto <code>fe80::2</code> necesita la interfaz?', o: ['Porque IPv6 no tiene ARP', 'Porque una link-local vale en cualquier enlace: sin interfaz es ambigua', 'Porque fe80 es multicast', 'No la necesita'], a: 1,
      e: 'La misma fe80::2 puede existir en cada enlace del router.' },
    { q: '¿Qué ventaja tiene la ruta con siguiente salto sobre la que nombra solo la interfaz, en Ethernet?', o: ['Ninguna', 'El router resuelve la MAC de un solo salto en lugar de hacer ARP por cada destino', 'Es más segura contra spoofing', 'No necesita ARP'], a: 1,
      e: 'Con solo la interfaz, cada destino se trata como si estuviera en el enlace.' },
  ],
  sources: [
    { title: 'RFC 1812, Requirements for IP Version 4 Routers', ref: '30-rfc/rfc1812.txt', url: 'https://www.rfc-editor.org/rfc/rfc1812',
      points: ['§5.2.4.3: elección por prefijo más largo y ruta por defecto como prefijo de largo cero.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['3.2 Troubleshoot IPv4 and IPv6 static routing: default, de red, de host y flotante. Solo nombra los temas.'] },
  ],
};
