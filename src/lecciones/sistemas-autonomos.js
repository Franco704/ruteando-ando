// Unidad 9, lección 1. Adaptado de O. Bonaventure, Computer Networking: Principles, Protocols and Practice
// (protocols_bgp.md, "Interdomain routing"; CC BY-SA 3.0): dominios de tránsito y stub, IXP, relaciones cliente-proveedor
// y de costo compartido, filtros de exportación y LOCAL_PREF por relación. RFC 4271 §1.1 (definición de AS).
export const sistemasAutonomos = {
  id: 'sistemas-autonomos',
  unidad: 9,
  title: 'Sistemas autónomos y routing entre dominios',
  keywords: 'sistema autonomo as asn dominio transito stub single-homed multihomed ixp punto de intercambio peering privado cliente proveedor customer provider shared-cost peer costo compartido politica de exportacion caminos asimetricos internet economia bgp interdominio',
  tldr: 'Internet es una red de decenas de miles de redes independientes (sistemas autónomos). Entre ellas no se elige el camino más corto sino el que conviene económicamente: a un cliente se le anuncia todo, a un proveedor o a un par solo lo propio y lo de los clientes. De esas reglas salen los caminos de Internet, que muchas veces no son simétricos.',
  goals: [
    'Distinguir dominios de tránsito y stub, y stub con un proveedor (single-homed) o con varios (multihomed).',
    'Explicar las relaciones cliente-proveedor y de costo compartido, y qué rutas se anuncian en cada una.',
    'Decir por qué entre dominios importa más el costo que la calidad técnica del camino.',
    'Deducir el camino entre dos AS a partir de sus relaciones.',
  ],
  body: `
<h2>El problema</h2>
<p>Dentro de una red, OSPF busca el camino de menor costo porque todos los routers son del mismo dueño y quieren lo mismo. Internet no es así: son más de 45 000 redes (así lo cuenta CNP3), cada una con su dueño, sus contratos y sus intereses. Un proveedor no quiere llevar gratis el tráfico de otro, aunque sea el camino más corto. El routing entre dominios tiene que traducir contratos en rutas.</p>

<h2>Cómo funciona</h2>
<h3>Dominios y sistemas autónomos</h3>
<p>Un <strong>dominio</strong> es un conjunto de routers y equipos administrados por la misma organización: una universidad, una empresa, un proveedor de Internet. Para BGP, cada dominio es un <strong>sistema autónomo</strong> (AS) identificado con un número (ASN). RFC 4271 lo define como un conjunto de routers con una administración técnica común y una política de routing coherente hacia afuera.</p>
<ul>
  <li>Un dominio <strong>stub</strong> solo manda y recibe tráfico propio: origen o destino es uno de sus equipos. CNP3 calcula que son la gran mayoría (alrededor del 85 %).</li>
  <li>Un dominio de <strong>tránsito</strong> lleva tráfico de otros: paquetes que ni salen ni llegan a él.</li>
  <li>Un stub conectado a un solo proveedor es <strong>single-homed</strong>; con dos o más proveedores, <strong>multihomed</strong>.</li>
</ul>

<h3>Cómo se conectan</h3>
<p>Dos dominios se unen con un enlace directo entre un router de cada uno (<strong>peering privado</strong>), o en un <strong>punto de intercambio</strong> (IXP): un centro de datos con una LAN a la que cada dominio conecta un router. Ahí, cualquier par de participantes que se pongan de acuerdo intercambia tráfico por esa LAN, sin tender un cable para cada vecino.</p>

<h3>Las relaciones: quién le paga a quién</h3>
<div class="table-wrap"><table>
  <tr><th>Relación</th><th>Quién paga</th><th>Qué se anuncia</th></tr>
  <tr><td><strong>Cliente → proveedor</strong></td><td>El cliente paga al proveedor por llegar a todo Internet</td><td>El cliente anuncia sus prefijos y los de sus propios clientes. El proveedor le anuncia <strong>todas</strong> las rutas que conoce.</td></tr>
  <tr><td><strong>Costo compartido</strong> (<em>peering</em>)</td><td>Nadie, o casi: dos dominios parecidos intercambian su tráfico para no pagarle a un proveedor</td><td>Cada uno anuncia solo sus prefijos y los de sus clientes. Nunca lo que aprendió de un proveedor o de otro par.</td></tr>
</table></div>
<p>La regla del costo compartido es económica: si AS3 le anunciara a su par AS4 las rutas que aprende de su proveedor, AS4 mandaría por AS3 tráfico hacia todo Internet, y AS3 le pagaría al proveedor por llevar tráfico de otro sin cobrar nada. Lo mismo si anunciara las rutas de un par a otro par.</p>

<h3>Preferir lo que da plata</h3>
<p>Para elegir entre varias rutas al mismo destino, los dominios suelen marcar las rutas al recibirlas con una preferencia local (LOCAL_PREF, en la lección “Atributos y selección de la mejor ruta”):</p>
<ol>
  <li><strong>Alta</strong> para lo aprendido de un cliente: mandarle tráfico es cobrarle.</li>
  <li><strong>Media</strong> para lo aprendido de un par: no cuesta nada.</li>
  <li><strong>Baja</strong> para lo aprendido de un proveedor: hay que pagarle.</li>
</ol>
<p>Consecuencia: los caminos de Internet suelen ser <strong>asimétricos</strong>. El ejemplo de CNP3: AS1 conoce tres caminos hacia AS5 y elige el que aprendió de su cliente AS4, aunque sea el más largo (AS4 AS6 AS7 AS5). AS5, que tiene tres proveedores, elige la vuelta según cuál le convenga a él. Ida y vuelta pueden no tocar ni un mismo AS intermedio.</p>

<h2>La captura</h2>
<p>Lo que viaja entre dominios lo verás en la próxima lección, con <code>bgp.pcap</code> de la wiki de Wireshark. Por ahora, un dato de esa captura sirve para esta: las rutas llevan marcas llamadas <em>communities</em> con forma <code>AS:valor</code> (<code>65215:1</code>, <code>790:4</code>, <code>340:250</code>). Muchos proveedores las usan justamente para etiquetar de qué tipo de vecino vino una ruta (cliente, par, proveedor) y aplicar las reglas de esta lección sin mirar cada prefijo.</p>
<div class="note verificar sin-fuente"><p>El uso de communities para marcar el tipo de vecino es una práctica de operadores; RFC 1997 (communities) no está en la carpeta.</p></div>

<h2>Comandos</h2>
<pre>whois -h whois.radb.net AS64500        <span class="c">datos de registro de un AS (en Internet, con ASN reales)</span>
traceroute -A ejemplo.com               <span class="c">el AS de cada salto, en algunas versiones</span>
r1# show ip bgp                         <span class="c">en FRR o IOS: las rutas con su AS_PATH</span></pre>
<div class="note verificar sin-fuente"><p>Ni <code>whois</code> contra un registro de rutas ni <code>traceroute -A</code> tienen fuente en la carpeta. Los números de AS de la lección y del juego (64496 a 64511) son de documentación (RFC 5398, tampoco en la carpeta): no existen en Internet.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Una fuga de rutas</strong> (<em>route leak</em>) es romper estas reglas: un cliente multihomed que le anuncia a un proveedor las rutas que aprendió del otro se vuelve, sin quererlo, tránsito entre dos proveedores grandes. El tráfico de medio Internet puede pasar por un enlace chico y caerse. Pasa por errores de configuración más que por ataques.</li>
  <li><strong>Saber por dónde entra y sale tu tráfico.</strong> Con caminos asimétricos, un firewall con estado que ve solo la ida (o solo la vuelta) descarta conexiones legítimas. Es un clásico al agregar un segundo proveedor.</li>
  <li><strong>El AS es una pista.</strong> Que una IP sea de un proveedor de nube, de un hosting barato o de una red residencial cambia cómo se lee una alerta. Las fuentes públicas de “a qué AS pertenece esta IP” se usan todo el tiempo en el SOC.</li>
</ul>
<div class="note verificar sin-fuente"><p>Las fugas de rutas como incidente, el problema del firewall con estado ante caminos asimétricos y las fuentes públicas de IP a AS no tienen fuente en la carpeta.</p></div>

<h2>RFC y repaso</h2>
<ul>
  <li><a href="https://www.rfc-editor.org/rfc/rfc4271" target="_blank" rel="noopener">RFC 4271</a>, BGP-4: §1.1 (definición de sistema autónomo) y §3 (resumen del protocolo).</li>
  <li>CNP3, capítulo “Interdomain routing”: dominios, IXP, relaciones y filtros. Para practicar, los ejercicios “Inter-domain routing” del mismo libro (deducir caminos a partir de las relaciones).</li>
</ul>
`,
  quiz: [
    { q: '¿Qué es un dominio stub?', o: ['Uno que lleva tráfico de otros', 'Uno que solo manda y recibe tráfico propio', 'Uno sin BGP', 'Un IXP'], a: 1,
      e: 'El de tránsito es el que lleva tráfico de otros.' },
    { q: 'Una empresa con dos proveedores de Internet es…', o: ['Single-homed', 'Un stub multihomed', 'Un dominio de tránsito', 'Un IXP'], a: 1,
      e: 'Multihomed: dos o más proveedores. Mientras no lleve tráfico de otros, sigue siendo stub.' },
    { q: 'Sobre una relación de costo compartido, AS3 le anuncia a AS4…', o: ['Todo lo que conoce', 'Solo sus prefijos y los de sus clientes', 'Solo lo de sus proveedores', 'Nada'], a: 1,
      e: 'Anunciar lo del proveedor sería pagarle por llevar tráfico de AS4 sin cobrar nada.' },
    { q: 'Un proveedor, ¿qué le anuncia a su cliente?', o: ['Nada', 'Solo sus propios prefijos', 'Todas las rutas que conoce', 'Solo la ruta por defecto, siempre'], a: 2,
      e: 'El cliente paga para llegar a todo Internet (a veces pide solo la ruta por defecto, pero esa es otra decisión).' },
    { q: '¿Qué LOCAL_PREF suele darse a las rutas aprendidas de un cliente?', o: ['La más baja', 'La más alta: mandarle tráfico es cobrarle', 'La misma que a un proveedor', 'Ninguna'], a: 1,
      e: 'Cliente alta, par media, proveedor baja.' },
    { q: '¿Por qué los caminos de Internet suelen ser asimétricos?', o: ['Por un error de BGP', 'Porque cada AS elige con su propia política (y su conveniencia) el camino de ida, y el otro elige el de vuelta', 'Por el TTL', 'Por NAT'], a: 1,
      e: 'El ejemplo de AS1 y AS5 de CNP3.' },
    { q: 'Una PyME multihomed anuncia a su proveedor A las rutas que aprendió del proveedor B. ¿Qué pasa?', o: ['Nada', 'Se vuelve tránsito entre A y B: una fuga de rutas que puede llenarle el enlace', 'Mejora su redundancia', 'Se cae su sesión con B'], a: 1,
      e: 'Un stub solo anuncia lo propio.' },
  ],
  sources: [
    { title: 'O. Bonaventure, Computer Networking: Principles, Protocols and Practice', ref: '10-libros/cnp3-bonaventure/protocols_bgp.md', url: 'https://www.computer-networking.info/',
      points: ['“Interdomain routing”: dominios de tránsito y stub, peering privado e IXP, relaciones cliente-proveedor y de costo compartido, reglas de exportación, LOCAL_PREF por relación y caminos asimétricos (ejemplo de AS1 y AS5).', 'Adaptado con atribución; CC BY-SA 3.0.'] },
    { title: 'O. Bonaventure, CNP3: ejercicios “Inter-domain routing”', ref: '10-libros/cnp3-bonaventure/exercises_routing-policies.md', url: 'https://www.computer-networking.info/',
      points: ['Ejercicios para deducir caminos y tablas a partir de las relaciones entre AS.'] },
    { title: 'RFC 4271, A Border Gateway Protocol 4 (BGP-4)', ref: '30-rfc/rfc4271.txt', url: 'https://www.rfc-editor.org/rfc/rfc4271',
      points: ['§1.1: definición de sistema autónomo.'] },
    { title: 'Captura bgp.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/bgp.pcap.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Communities del paquete 16, leídas con tshark.'] },
  ],
};
