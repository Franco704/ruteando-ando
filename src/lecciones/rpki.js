// Unidad 9, lección 5. RFC 6811 (BGP Prefix Origin Validation: VRP, Route Origin ASN, Covered, Matched, estados
// NotFound/Valid/Invalid, AS0, política local §3) resumida; RFC 7454 §6.1.2.2.2 (SIDR) y §9. Ejemplos propios con
// prefijos y ASN de documentación.
export const rpki = {
  id: 'rpki',
  unidad: 9,
  title: 'RPKI y validación de origen',
  keywords: 'rpki roa route origin authorization vrp validated roa payload validacion de origen origin validation valid invalid notfound maxlength longitud maxima as origen secuestro de prefijos hijack rtr cache certificado x.509 rir as0 aspa bgpsec',
  tldr: 'RPKI es una base de datos firmada donde el dueño de un bloque de direcciones dice qué AS puede originarlo y hasta qué largo de prefijo (un ROA). Cada router compara el AS de origen de las rutas que recibe con esa base: Valid si coincide, Invalid si el prefijo está cubierto pero ningún permiso coincide, NotFound si nadie publicó nada. Frena los anuncios con origen equivocado, no los caminos falsificados.',
  goals: [
    'Explicar qué es un ROA y qué datos tiene un VRP.',
    'Calcular el AS de origen de una ruta a partir de su AS_PATH.',
    'Clasificar una ruta como Valid, Invalid o NotFound.',
    'Decir qué ataques frena RPKI y cuáles no.',
  ],
  body: `
<h2>El problema</h2>
<p>En BGP, cualquier AS puede anunciar cualquier prefijo. Si alguien anuncia tu <code>203.0.113.0/24</code>, por error o a propósito, parte de Internet le manda tu tráfico (un <strong>secuestro de prefijo</strong>). Y si anuncia un /25 dentro de tu /24, todo Internet le manda esa mitad, porque gana la coincidencia más larga. Los filtros de la lección anterior ayudan con tus vecinos directos, pero no sirven para saber si un AS a cinco saltos tiene derecho a anunciar ese prefijo. Hace falta una fuente confiable de quién puede originar qué.</p>

<h2>Cómo funciona</h2>
<h3>La base firmada</h3>
<p>La <strong>RPKI</strong> (<em>Resource Public Key Infrastructure</em>) usa certificados X.509 extendidos para representar quién tiene qué direcciones y qué números de AS, siguiendo la cadena de asignaciones: IANA, los registros regionales (LACNIC en Latinoamérica), los proveedores. Con su certificado, el dueño de un bloque firma un <strong>ROA</strong> (<em>Route Origin Authorization</em>): “este bloque lo puede originar este AS”.</p>
<p>Los ROA se publican en repositorios distribuidos. Cada operador corre un <strong>validador</strong> (una caché) que los descarga, verifica las firmas y le pasa a sus routers el resultado ya procesado: los <strong>VRP</strong> (<em>Validated ROA Payload</em>). Un VRP tiene cuatro datos:</p>
<pre>prefijo          largo máximo   AS de origen
203.0.113.0/24   24             64500</pre>
<p>El <strong>largo máximo</strong> dice hasta qué tan específico se puede anunciar: con 24, un /25 dentro de ese bloque ya no está autorizado.</p>

<h3>El AS de origen de una ruta</h3>
<p>Es el AS que está más a la <strong>derecha</strong> del AS_PATH, el que anunció primero. RFC 6811 lo precisa:</p>
<ul>
  <li>Si el último segmento es una secuencia, el último AS de esa secuencia: en <code>64501 64502 64500</code>, el 64500.</li>
  <li>Si el AS_PATH está vacío (ruta originada en tu AS), tu propio AS.</li>
  <li>Si el último segmento es un AS_SET, no hay origen: vale <strong>NONE</strong>, que no coincide con ningún VRP.</li>
</ul>

<h3>Los tres estados</h3>
<p>Un VRP <strong>cubre</strong> una ruta si el prefijo de la ruta es igual o más específico que el del VRP. La <strong>coincide</strong> si además el largo de la ruta no pasa el largo máximo y el AS de origen es el del VRP. Con eso:</p>
<div class="table-wrap"><table>
  <tr><th>Estado</th><th>Cuándo</th></tr>
  <tr><td><strong>NotFound</strong></td><td>Ningún VRP cubre el prefijo: el dueño no publicó nada.</td></tr>
  <tr><td><strong>Valid</strong></td><td>Al menos un VRP coincide.</td></tr>
  <tr><td><strong>Invalid</strong></td><td>Algún VRP cubre el prefijo, pero ninguno coincide: AS equivocado o prefijo demasiado largo.</td></tr>
</table></div>
<p>Con el VRP de arriba:</p>
<div class="table-wrap"><table>
  <tr><th>Ruta</th><th>AS_PATH</th><th>Estado</th><th>Por qué</th></tr>
  <tr><td><code>203.0.113.0/24</code></td><td><code>64501 64500</code></td><td>Valid</td><td>Cubierta, /24 ≤ 24 y origen 64500</td></tr>
  <tr><td><code>203.0.113.0/24</code></td><td><code>64501 64666</code></td><td>Invalid</td><td>Cubierta, pero el origen es otro AS</td></tr>
  <tr><td><code>203.0.113.128/25</code></td><td><code>64501 64500</code></td><td>Invalid</td><td>Origen correcto, pero /25 pasa el largo máximo</td></tr>
  <tr><td><code>203.0.113.0/24</code></td><td><code>64501 {64500,64502}</code></td><td>Invalid</td><td>Termina en AS_SET: origen NONE</td></tr>
  <tr><td><code>198.51.100.0/24</code></td><td><code>64501 64502</code></td><td>NotFound</td><td>Ningún VRP lo cubre</td></tr>
</table></div>
<p>Un ROA con AS 0 sirve para decir “este bloque no lo debe originar nadie”: ninguna ruta puede coincidir con él, así que todo lo que cubra queda Invalid.</p>

<h3>Qué se hace con el estado</h3>
<p>RFC 6811 no obliga a nada: el estado es una propiedad más de la ruta, y la política local decide. La práctica que se fue imponiendo es <strong>descartar las Invalid</strong> y aceptar las otras dos; NotFound sigue siendo una parte grande de la tabla y no se puede descartar. RFC 7454 (§6.1.2.2.2) ya mencionaba la RPKI como fuente para armar filtros de prefijos.</p>
<div class="note verificar sin-fuente"><p>Que “descartar Invalid” sea la práctica extendida y la proporción de rutas con ROA no tienen fuente en la carpeta (RFC 6811 es de 2013). Tampoco RFC 6480, 6482 y 8210 (arquitectura, ROA y protocolo RTR entre validador y router), que RFC 6811 cita.</p></div>

<h3>Lo que no frena</h3>
<p>RFC 6811 lo dice: valida solo el origen, no el camino completo. Un atacante que anuncie tu prefijo poniendo tu AS al final (<code>64666 64500</code>) obtiene Valid. Su camino es más largo, así que atrae menos tráfico que un secuestro directo, pero alguno atrae. Validar el camino entero es otro problema (BGPsec, ASPA), fuera de esta lección. Tampoco frena las fugas de rutas: el origen es legítimo, lo que está mal es por dónde pasó.</p>
<div class="note verificar sin-fuente"><p>BGPsec y ASPA no tienen fuente en la carpeta.</p></div>

<h2>La captura</h2>
<p>RPKI no viaja dentro de BGP: el estado se calcula en cada router y no aparece en los UPDATE. En <code>bgp.pcap</code> se puede hacer el ejercicio a mano. El paquete 16 anuncia <code>192.168.4.0/22</code> con AS_PATH <code>{500,500} 65211</code>: el último segmento es una secuencia, así que el origen es 65211. El paquete 17 anuncia <code>10.0.0.0/8</code> con AS_PATH vacío: el origen es el propio AS del router. Como son prefijos privados, nadie puede tener un ROA para ellos en la RPKI pública: los dos quedarían NotFound (y los filtros de la lección anterior los descartarían antes).</p>

<h2>Comandos</h2>
<pre>r1# show rpki prefix-table                <span class="c">los VRP que recibió el router del validador</span>
r1# show rpki prefix 203.0.113.0/24       <span class="c">qué VRP cubren un prefijo</span>
r1# show ip bgp 203.0.113.0/24            <span class="c">la ruta, con su estado de validación</span></pre>
<div class="note verificar sin-fuente"><p>Los comandos de RPKI en FRR (módulo <code>bgpd_rpki</code>) y los validadores (Routinator, rpki-client y otros) no tienen fuente en la carpeta. Los de arriba son orientativos: comprobalos en la documentación de FRR antes de usarlos.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Publicá tus ROA.</strong> Es lo único que hace que tus prefijos dejen de ser NotFound y que un secuestro aparezca como Invalid en las redes que validan. Se hace en el portal del registro regional. Cuidado con el largo máximo: si anunciás /24 y ponés 24, no dejás espacio para que alguien anuncie un /25 con tu AS; si lo dejás más largo de lo que usás, sí.</li>
  <li><strong>Un ROA mal hecho te desconecta.</strong> Si cambiás de proveedor y el nuevo origina tu prefijo con su AS, o anunciás un /24 más específico para manejar el tráfico entrante, y el ROA no lo contempla, tus rutas pasan a Invalid y las redes que validan las descartan. Se actualiza el ROA <em>antes</em> del cambio.</li>
  <li><strong>Alertas de origen.</strong> Hay servicios que miran colectores públicos de rutas y avisan si alguien anuncia tus prefijos con otro origen. Para una organización con prefijos propios, es una alerta de seguridad más.</li>
</ul>
<div class="note verificar sin-fuente"><p>Los servicios de monitoreo de prefijos y los portales de los registros no tienen fuente en la carpeta.</p></div>

<h2>RFC y repaso</h2>
<ul>
  <li><a href="https://www.rfc-editor.org/rfc/rfc6811" target="_blank" rel="noopener">RFC 6811</a>, BGP Prefix Origin Validation: §1 (RPKI y alcance: solo el origen), §2 (VRP, origen, cubierta, coincide y los tres estados) y §3 (la política decide).</li>
  <li><a href="https://www.rfc-editor.org/rfc/rfc7454" target="_blank" rel="noopener">RFC 7454</a> §6.1.2.2.2: la RPKI como fuente para los filtros de prefijos.</li>
</ul>
`,
  quiz: [
    { q: '¿Qué dice un ROA?', o: ['La mejor ruta a un prefijo', 'Qué AS puede originar un bloque y hasta qué largo de prefijo', 'La clave de la sesión BGP', 'El camino completo autorizado'], a: 1,
      e: 'Firmado por el dueño del bloque con su certificado RPKI.' },
    { q: '¿Cuál es el AS de origen de <code>64501 64502 64500</code>?', o: ['64501', '64502', '64500: el de más a la derecha', 'Ninguno'], a: 2,
      e: 'El que anunció primero queda al final.' },
    { q: 'VRP <code>203.0.113.0/24</code>, largo máximo 24, AS 64500. Ruta <code>203.0.113.0/24</code> con origen 64500.', o: ['Valid', 'Invalid', 'NotFound', 'Depende del MED'], a: 0,
      e: 'Cubierta, largo dentro del máximo y mismo AS.' },
    { q: 'Mismo VRP. Ruta <code>203.0.113.128/25</code> con origen 64500.', o: ['Valid', 'Invalid: el /25 pasa el largo máximo', 'NotFound', 'Valid porque el AS coincide'], a: 1,
      e: 'Así se frena el anuncio de un prefijo más específico dentro del tuyo.' },
    { q: 'Mismo VRP. Ruta <code>198.51.100.0/24</code>.', o: ['Valid', 'Invalid', 'NotFound: ningún VRP la cubre', 'Se descarta siempre'], a: 2,
      e: 'NotFound no es Invalid: el dueño simplemente no publicó ROA.' },
    { q: 'Un atacante anuncia tu prefijo con AS_PATH <code>64666 64500</code> (tu AS al final). ¿Qué estado tiene?', o: ['Invalid', 'Valid: RPKI solo valida el origen', 'NotFound', 'Error'], a: 1,
      e: 'RFC 6811 deja fuera la validación del camino completo.' },
    { q: 'Vas a anunciar un /24 más específico para manejar el tráfico entrante, y tu ROA dice /23 con largo máximo 23. ¿Qué pasa?', o: ['Nada', 'El /24 queda Invalid y las redes que validan lo descartan: hay que actualizar el ROA antes', 'Mejora la validación', 'Pasa a NotFound'], a: 1,
      e: 'Cubierto por el VRP pero más largo que el máximo.' },
  ],
  sources: [
    { title: 'RFC 6811, BGP Prefix Origin Validation', ref: '30-rfc/rfc6811.txt', url: 'https://www.rfc-editor.org/rfc/rfc6811',
      points: ['§1: RPKI, ROA, cachés locales; valida solo el origen, no el camino. §2: VRP, Route Origin ASN (NONE con AS_SET final), Covered, Matched, NotFound/Valid/Invalid, AS0. §3: la política local decide.'] },
    { title: 'RFC 7454, BGP Operations and Security', ref: '30-rfc/rfc7454.txt', url: 'https://www.rfc-editor.org/rfc/rfc7454',
      points: ['§6.1.2.2.2: SIDR y RPKI como fuente de filtros de prefijos.'] },
    { title: 'Captura bgp.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/bgp.pcap.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['AS_PATH de los paquetes 16 y 17 para calcular el origen a mano.'] },
  ],
};
