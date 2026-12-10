// Unidad 9, lección 4. RFC 7454 (BGP OPSEC: §4 ACL al 179, §5.1 MD5/TCP-AO, §5.2 GTSM, §6 filtros de prefijos,
// §6.3 redes hoja, §7 dampening, §8 máximo de prefijos, §9 filtros de AS_PATH, §11 communities) resumida; CNP3
// (protocols_bgp.md: filtros de importación y exportación, bogons, originar estáticamente; ejercicios de políticas;
// CC BY-SA 3.0, adaptado).
export const politicas = {
  id: 'politicas',
  unidad: 9,
  title: 'Políticas y filtros BGP',
  keywords: 'bgp politica filtro importacion exportacion prefix-list route-map bogon prefijos especiales demasiado especifico /24 /48 maximo de prefijos max-prefix as path filtro asn privado gtsm ttl 255 md5 tcp-ao acl 179 dampening communities red hoja leaf stub multihomed rfc 7454 bgp opsec fuga de rutas',
  tldr: 'BGP acepta y anuncia lo que la política le diga, así que la seguridad está en los filtros. RFC 7454 resume las prácticas: proteger el puerto 179 (ACL, GTSM, TCP-AO), no aceptar prefijos especiales, demasiado específicos ni los propios, poner un máximo de prefijos por vecino, filtrar el AS_PATH y anunciar solo lo propio. Una red hoja como una PyME necesita poco: aceptar lo que pidió y anunciar solo sus prefijos.',
  goals: [
    'Proteger una sesión BGP con ACL al puerto 179, GTSM y autenticación de TCP.',
    'Armar los filtros de importación y exportación de una red hoja.',
    'Explicar para qué sirven el máximo de prefijos y los filtros de AS_PATH.',
    'Relacionar cada filtro con el incidente que evita.',
  ],
  body: `
<h2>El problema</h2>
<p>BGP confía: si un vecino anuncia un prefijo, el router lo acepta y lo reparte, salvo que un filtro diga otra cosa. Muchos de los incidentes conocidos de Internet (prefijos ajenos anunciados por error, tablas completas filtradas por un cliente, rutas privadas escapadas) se habrían frenado con un filtro en el borde. RFC 7454, “BGP Operations and Security”, junta lo que la comunidad de operadores recomienda.</p>

<h2>Cómo funciona</h2>
<h3>Proteger la sesión</h3>
<ul>
  <li><strong>ACL al puerto 179</strong> (§4): descartar todo lo que llegue al 179 desde direcciones que no sean vecinos configurados. Sin eso, alcanza con inundar de pedidos de conexión.</li>
  <li><strong>Autenticar TCP</strong> (§5.1): un RST falso tira la sesión. MD5 (RFC 2385) fue lo primero; TCP-AO (RFC 5925) lo reemplaza y es más fuerte. RFC 7454 dice preferir TCP-AO donde exista, aunque MD5 siga siendo lo más usado.</li>
  <li><strong>GTSM</strong> (§5.2): los dos routers mandan con TTL 255 y el receptor exige TTL 255. Como cada router resta 1, un paquete que vino de más de un salto llega con menos: queda descartado cualquier atacante que no esté en el mismo enlace.</li>
</ul>

<h3>Qué no aceptar</h3>
<div class="table-wrap"><table>
  <tr><th>Filtro</th><th>Qué descarta</th><th>RFC 7454</th></tr>
  <tr><td>Prefijos especiales</td><td>Los que el registro de IANA marca como no globales: privados (10/8, 192.168/16), documentación, loopback, <code>2001:db8::/32</code>…</td><td>§6.1.1</td></tr>
  <tr><td>Sin asignar</td><td>Bloques que nadie recibió todavía (los “bogons” de CNP3).</td><td>§6.1.2</td></tr>
  <tr><td>Demasiado específicos</td><td>Por costumbre, más largos que /24 en IPv4 y que /48 en IPv6.</td><td>§6.1.3</td></tr>
  <tr><td>Los propios</td><td>Tus prefijos (y los de tus clientes) anunciados de vuelta por otro.</td><td>§6.1.4</td></tr>
  <tr><td>Ruta por defecto</td><td>Salvo que la hayas pedido.</td><td>§6.1.6</td></tr>
  <tr><td>Máximo de prefijos</td><td>Corta la sesión si un vecino manda más de lo esperado: a un par, menos que la tabla de Internet; a un proveedor con tabla completa, algo más. Muchos equipos tienen un primer umbral que solo avisa.</td><td>§8</td></tr>
  <tr><td>AS_PATH</td><td>De un cliente, solo caminos con sus AS; nada con AS privados salvo de clientes; el primer AS tiene que ser el del vecino (salvo un route server de IXP); nunca tu propio AS.</td><td>§9</td></tr>
</table></div>

<h3>Qué anunciar</h3>
<p>La regla de la lección 1 llevada a filtros. Una <strong>red hoja</strong> (un stub, aunque tenga dos proveedores) anuncia <strong>solo sus prefijos</strong> (§6.3.2). CNP3 recomienda además originarlos de forma estática (como hace la UCLouvain con su /48 hacia Belnet) en lugar de redistribuir el IGP en BGP: si redistribuís, cualquier ruta interna nueva sale a Internet. Un proveedor, en cambio, anuncia a sus pares y proveedores lo propio y lo de sus clientes, y a sus clientes todo.</p>

<h3>Una red hoja multihomed</h3>
<p>Para una PyME con dos proveedores, RFC 7454 (§6.3.1) y CNP3 dejan algo así:</p>
<ol>
  <li><strong>Entrada</strong>: si pediste solo la ruta por defecto, aceptá solo <code>0.0.0.0/0</code>. Si pediste la tabla completa: sin especiales, sin demasiado específicos, sin tus propios prefijos, con un máximo de prefijos.</li>
  <li><strong>Salida</strong>: una lista explícita con tus prefijos y nada más, igual hacia los dos proveedores. Así es imposible volverse tránsito entre ellos.</li>
  <li><strong>Preferencia</strong>: LOCAL_PREF más alta para el enlace principal (salida); prepending o un prefijo más específico por el principal para influir la entrada.</li>
  <li><strong>Sesión</strong>: ACL al 179, GTSM y TCP-AO o MD5 si el proveedor lo acepta.</li>
</ol>

<h3>Lo que conviene revisar</h3>
<ul>
  <li><strong>Dampening</strong> (§7): castigar rutas que aparecen y desaparecen todo el tiempo. Durante años se desaconsejó porque hacía más mal que bien; RFC 7454 lo recomienda solo con los umbrales ajustados más nuevos.</li>
  <li><strong>Communities</strong> (§11): las que activan acciones en tu red no se aceptan de cualquiera; se limpian o se validan en el borde.</li>
</ul>

<h2>La captura</h2>
<p><code>bgp.pcap</code> sirve como ejercicio de filtros. El paquete 16 anuncia <code>172.16.0.0/16</code>, y el 17, <code>10.0.0.0/8</code>: los dos son espacio privado (RFC 1918). En esa captura no importa porque es una sesión iBGP dentro de un AS de laboratorio (65033 es un ASN privado). Pero si esos UPDATE llegaran por una sesión eBGP con Internet, el filtro de prefijos especiales los descartaría, y el filtro de AS_PATH haría lo mismo con <code>65211</code>, un AS privado en un camino que no viene de un cliente.</p>

<h2>Comandos</h2>
<pre><span class="c"># FRR: aceptar solo la ruta por defecto del proveedor y anunciar solo lo propio</span>
r1(config)# ip prefix-list DEL-PROVEEDOR seq 5 permit 0.0.0.0/0
r1(config)# ip prefix-list MIOS seq 5 permit 203.0.113.0/24
r1(config)# router bgp 64500
r1(config-router)# neighbor 198.51.100.1 remote-as 64501
r1(config-router)# neighbor 198.51.100.1 ttl-security hops 1
r1(config-router)# neighbor 198.51.100.1 password UnaClaveLarga
r1(config-router)# address-family ipv4 unicast
r1(config-router-af)# network 203.0.113.0/24
r1(config-router-af)# neighbor 198.51.100.1 prefix-list DEL-PROVEEDOR in
r1(config-router-af)# neighbor 198.51.100.1 prefix-list MIOS out
r1(config-router-af)# neighbor 198.51.100.1 maximum-prefix 10
r1# show ip bgp neighbors 198.51.100.1 advertised-routes  <span class="c">qué le anunciás de verdad</span></pre>
<div class="note verificar sin-fuente"><p>RFC 7454 dice qué filtrar, no cómo se escribe en cada equipo. La sintaxis de <code>prefix-list</code>, <code>ttl-security</code>, <code>password</code> y <code>maximum-prefix</code> en FRR o IOS no tiene fuente en la carpeta; los labs <code>basic/6-protect</code>, <code>basic/b-max-prefix</code> y <code>policy/3-prefix</code> de bgplab la practican. Comprobala ahí o en Packet Tracer.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Tu filtro de salida protege a los demás.</strong> Una fuga de rutas o un prefijo ajeno anunciado por error salen de un borde sin filtro de exportación. La lista explícita de prefijos propios es el control más barato que existe.</li>
  <li><strong>Los logs del borde importan.</strong> Que salte el primer umbral del máximo de prefijos, que se cierre una sesión por superarlo o que falle la autenticación de TCP son eventos para alertar.</li>
  <li><strong>Los filtros envejecen.</strong> Los bloques sin asignar se asignan, los clientes cambian de prefijos. RFC 7454 insiste en revisarlos (y en armarlos desde registros como los IRR o RPKI, que viene en la próxima lección).</li>
</ul>
<div class="note verificar sin-fuente"><p>Los incidentes conocidos de Internet que se mencionan en general (prefijos ajenos, tablas filtradas por clientes) no tienen un informe en la carpeta.</p></div>

<h2>RFC y repaso</h2>
<ul>
  <li><a href="https://www.rfc-editor.org/rfc/rfc7454" target="_blank" rel="noopener">RFC 7454</a>, BGP Operations and Security: §4, §5, §6 (en especial §6.3, redes hoja), §8, §9 y §11.</li>
  <li>CNP3, “The Border Gateway Protocol”: filtros de importación y exportación, bogons y por qué originar estáticamente. Los ejercicios “Inter-domain routing” del mismo libro piden escribir filtros para topologías chicas.</li>
  <li>Para practicar con routers de verdad: <a href="https://bgplabs.net/" target="_blank" rel="noopener">bgplab</a> tiene labs de protección de sesiones, máximo de prefijos, filtros de tránsito y de prefijos.</li>
</ul>
`,
  quiz: [
    { q: '¿Qué hace GTSM?', o: ['Cifra la sesión', 'Exige TTL 255 en los paquetes del vecino: solo pasa lo que viene del mismo enlace', 'Limita los prefijos', 'Comprime los UPDATE'], a: 1,
      e: 'Cada router resta 1 al TTL: un atacante a más de un salto no puede llegar con 255.' },
    { q: 'Según RFC 7454, ¿qué conviene usar para autenticar TCP?', o: ['Telnet', 'TCP-AO, o MD5 donde no exista', 'Nada', 'IPsec siempre'], a: 1,
      e: 'TCP-AO reemplaza a MD5 y es más fuerte; MD5 sigue siendo lo más usado.' },
    { q: 'Un proveedor te anuncia <code>203.0.113.128/25</code>. ¿Qué filtro lo frena?', o: ['Prefijos especiales', 'Demasiado específico: más largo que /24', 'AS_PATH', 'Ruta por defecto'], a: 1,
      e: 'Por costumbre no se acepta más largo que /24 en IPv4 ni que /48 en IPv6.' },
    { q: '¿Para qué sirve el máximo de prefijos con un par?', o: ['Para acelerar la convergencia', 'Para cortar la sesión si de golpe manda mucho más de lo esperado (por ejemplo, la tabla completa)', 'Para elegir la mejor ruta', 'Para cifrar'], a: 1,
      e: 'RFC 7454 §8: con pares, menos que la tabla de Internet.' },
    { q: 'Una PyME con dos proveedores: ¿qué le anuncia a cada uno?', o: ['Todo lo que aprendió', 'Solo sus propios prefijos', 'Las rutas del otro proveedor', 'La ruta por defecto'], a: 1,
      e: 'RFC 7454 §6.3.2: una red hoja anuncia solo sus rutas locales.' },
    { q: 'Llega de un vecino eBGP un camino cuyo primer AS no es el del vecino (y no es un route server). ¿Qué recomienda RFC 7454?', o: ['Aceptarlo', 'No aceptarlo', 'Bajarle el MED', 'Duplicarlo'], a: 1,
      e: '§9. La excepción es un route server de IXP que no agrega su AS.' },
    { q: '¿Por qué CNP3 recomienda originar los prefijos de forma estática y no redistribuir el IGP?', o: ['Es más rápido', 'Para que una ruta interna nueva no salga a Internet sin querer', 'Porque BGP no acepta OSPF', 'Por el Hold Time'], a: 1,
      e: 'Lo que se anuncia afuera tiene que ser una decisión explícita.' },
  ],
  sources: [
    { title: 'RFC 7454, BGP Operations and Security', ref: '30-rfc/rfc7454.txt', url: 'https://www.rfc-editor.org/rfc/rfc7454',
      points: ['§4 ACL al 179; §5.1 MD5 y TCP-AO; §5.2 GTSM; §6 filtros de prefijos (especiales, sin asignar, demasiado específicos, propios, por defecto); §6.3 redes hoja.', '§7 dampening; §8 máximo de prefijos; §9 filtros de AS_PATH; §11 communities.'] },
    { title: 'O. Bonaventure, Computer Networking: Principles, Protocols and Practice', ref: '10-libros/cnp3-bonaventure/protocols_bgp.md', url: 'https://www.computer-networking.info/',
      points: ['Filtros de importación y exportación, bogons, originar estáticamente (UCLouvain y Belnet). Adaptado con atribución; CC BY-SA 3.0.'] },
    { title: 'O. Bonaventure, CNP3: ejercicios “Inter-domain routing”', ref: '10-libros/cnp3-bonaventure/exercises_routing-policies.md', url: 'https://www.computer-networking.info/',
      points: ['Ejercicios de filtros para topologías con relaciones cliente-proveedor y de costo compartido.'] },
    { title: 'I. Pepelnjak, bgplab', ref: '70-labs/bgplab/', url: 'https://bgplabs.net/',
      points: ['Labs basic/6-protect, basic/b-max-prefix, policy/2-stop-transit y policy/3-prefix. Licencia MIT; se recomiendan, no se copian.'] },
    { title: 'Captura bgp.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/bgp.pcap.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Prefijos privados y AS privados en los UPDATE de una sesión iBGP de laboratorio.'] },
  ],
};
