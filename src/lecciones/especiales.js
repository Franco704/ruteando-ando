// Unidad 1, lección 4. Texto propio sobre RFC 1918 y RFC 6890 (resumidas). Direcciones de las capturas: fichas de ipv4frags y arp-storm.
export const especiales = {
  id: 'especiales',
  unidad: 1,
  title: 'Direcciones privadas y de uso especial',
  keywords: 'rfc 1918 privadas 10/8 172.16/12 192.168/16 publicas rfc 6890 loopback 127 link local 169.254 apipa 100.64 cgnat documentacion 192.0.2 test-net 0.0.0.0 255.255.255.255 bogon',
  tldr: 'No todas las direcciones IPv4 sirven para cualquier cosa. Tres bloques son privados y se repiten en millones de redes; otros están reservados para loopback, autoconfiguración, documentación o pruebas. Reconocerlos de un vistazo es la mitad del diagnóstico y del análisis de logs.',
  goals: [
    'Reconocer los tres bloques privados de la RFC 1918 y su tamaño.',
    'Identificar loopback, link local, espacio compartido, documentación, broadcast limitado y “esta red”.',
    'Explicar qué significan “reenviable” y “global” en el registro de la RFC 6890.',
    'Detectar en un log o una captura direcciones que no deberían aparecer en un enlace a Internet.',
  ],
  body: `
<h2>El problema</h2>
<p>Muchos equipos de una empresa nunca necesitan hablar directo con Internet: impresoras, cámaras, la base de datos. Darle a cada uno una dirección pública única gasta un recurso escaso. Por otro lado, inventarse direcciones “porque total son internas” tiene un riesgo: el día que esa red se conecta, sus direcciones chocan con las de alguien de afuera. Hacían falta bloques que <strong>cualquiera pueda usar adentro</strong> y que <strong>nadie use afuera</strong>.</p>

<h2>Cómo funciona</h2>
<h3>Privadas: RFC 1918</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Bloque</th><th>Rango</th><th>Tamaño</th><th>En clases</th></tr></thead>
  <tbody>
    <tr><td><code>10.0.0.0/8</code></td><td>10.0.0.0 – 10.255.255.255</td><td>16 777 216</td><td>una clase A</td></tr>
    <tr><td><code>172.16.0.0/12</code></td><td>172.16.0.0 – 172.31.255.255</td><td>1 048 576</td><td>16 clases B contiguas</td></tr>
    <tr><td><code>192.168.0.0/16</code></td><td>192.168.0.0 – 192.168.255.255</td><td>65 536</td><td>256 clases C contiguas</td></tr>
  </tbody>
</table></div>
<p>Ojo con el del medio: 172.16 a <strong>172.31</strong>. 172.32.0.1 es una dirección pública.</p>
<p>Las reglas que pone la RFC: cualquier organización puede usarlas sin pedirle nada a nadie; son únicas <em>dentro</em> de la empresa pero se repiten entre empresas; las rutas hacia ellas <strong>no se propagan</strong> fuera de la organización, y los routers de los proveedores deberían filtrarlas. Para que un equipo con dirección privada llegue a Internet hace falta algo en el medio que traduzca: NAT, en la unidad 5.</p>

<h3>El resto del registro: RFC 6890</h3>
<p>La RFC 6890 junta en un solo registro todos los bloques de uso especial y les pone atributos. Los dos que más importan: <strong>reenviable</strong> (si un router puede reenviar un paquete con destino en ese bloque) y <strong>global</strong> (si tiene sentido fuera de un dominio administrativo).</p>
<div class="table-wrap"><table>
  <thead><tr><th>Bloque</th><th>Nombre</th><th>Reenviable</th><th>Global</th><th>Dónde lo vas a ver</th></tr></thead>
  <tbody>
    <tr><td><code>0.0.0.0/8</code></td><td>Este host en esta red</td><td>no</td><td>no</td><td>Origen de un equipo que todavía no tiene dirección (DHCP, unidad 5)</td></tr>
    <tr><td><code>10/8</code>, <code>172.16/12</code>, <code>192.168/16</code></td><td>Privadas</td><td>sí</td><td>no</td><td>Casi cualquier LAN</td></tr>
    <tr><td><code>100.64.0.0/10</code></td><td>Espacio compartido</td><td>sí</td><td>no</td><td>Entre un cliente y su proveedor que hace NAT a gran escala</td></tr>
    <tr><td><code>127.0.0.0/8</code></td><td>Loopback</td><td>no</td><td>no</td><td>127.0.0.1: el propio equipo; nunca sale por un cable</td></tr>
    <tr><td><code>169.254.0.0/16</code></td><td>Link local</td><td>no</td><td>no</td><td>Un equipo que pidió DHCP y nadie le contestó</td></tr>
    <tr><td><code>192.0.2.0/24</code>, <code>198.51.100.0/24</code>, <code>203.0.113.0/24</code></td><td>Documentación (TEST-NET-1, 2 y 3)</td><td>no</td><td>no</td><td>Libros, manuales y ejemplos; nunca en una red real</td></tr>
    <tr><td><code>198.18.0.0/15</code></td><td>Pruebas de rendimiento</td><td>sí</td><td>no</td><td>Laboratorios de medición</td></tr>
    <tr><td><code>240.0.0.0/4</code></td><td>Reservado</td><td>no</td><td>no</td><td>La vieja clase E</td></tr>
    <tr><td><code>255.255.255.255/32</code></td><td>Broadcast limitado</td><td>no</td><td>no</td><td>“Todos en este segmento”; ningún router lo reenvía</td></tr>
  </tbody>
</table></div>
<div class="note verificar sin-fuente"><p>Que 100.64.0.0/10 se use para el NAT a gran escala de los proveedores viene de la RFC 6598, que no está en la carpeta: la RFC 6890 solo lo nombra como espacio compartido.</p></div>
<p>Afuera de este registro queda <code>224.0.0.0/4</code>, el multicast (la vieja clase D): no es una dirección de un host sino de un grupo.</p>

<h3>Multicast e IGMP</h3>
<p>Peterson y Davie lo explican así: una dirección multicast nombra a un <strong>grupo</strong>, no a un equipo. Quien manda, manda <em>una sola copia</em> a la dirección del grupo; los routers la duplican solo donde el camino se abre hacia varios miembros. Comparado con mandar una copia unicast a cada receptor, se ahorra tráfico repetido en los mismos enlaces, sobre todo cerca del emisor. Cualquiera puede mandar a un grupo, sea miembro o no.</p>
<ul>
  <li><strong>Entrar y salir.</strong> Un equipo le avisa a su router local que quiere recibir un grupo, o que ya no, con <strong>IGMP</strong> en IPv4 (en IPv6, MLD). Como un equipo puede colgarse sin avisar que se va, el router <strong>pregunta cada tanto</strong> quién sigue interesado. RFC 1122 ubica a IGMP como un protocolo entre los equipos y los routers de una misma red.</li>
  <li><strong>De IP a Ethernet.</strong> Una dirección multicast IPv4 tiene 28 bits propios; una MAC multicast de Ethernet, solo 23. Se copian los 23 bits de abajo y se pierden 5: <strong>32 grupos IP comparten cada MAC</strong>. Un equipo que se une a un grupo puede recibir tramas de otros 31 y tiene que mirar la cabecera IP para descartarlas. Algunos switches reconocen las tramas que nadie pidió en un puerto y no las mandan.</li>
  <li><strong>Desde una fuente.</strong> En el modelo original (ASM) cualquiera manda al grupo; en <strong>SSM</strong> el receptor pide un grupo <em>y</em> un emisor, y solo recibe lo de ese emisor. Una radio por Internet encaja en SSM.</li>
</ul>
<p>Los grupos de <code>224.0.0.0/24</code> son de la red local, y varias lecciones los usan: <code>224.0.0.5</code> son todos los routers OSPF (RFC 2328), <code>224.0.0.18</code> los de VRRP (RFC 5798) y <code>224.0.0.2</code> todos los routers del segmento, donde HSRP manda sus mensajes con TTL 1 (RFC 2281). En The Ultimate PCAP aparecen los tres entre las conversaciones, junto con 57 tramas IGMP.</p>
<div class="note verificar sin-fuente"><p>Los nombres IGMP snooping (el switch que escucha IGMP para saber en qué puertos hay miembros), PIM (el ruteo multicast entre routers) y los detalles de los mensajes de IGMP no tienen fuente en la carpeta más allá de Systems Approach §4.3, que describe PIM.</p></div>
<div class="note tip"><p><strong>Regla práctica para el diagnóstico:</strong> si un equipo tiene <code>169.254.x.x</code>, no es un problema de IP sino de DHCP. Si tiene <code>0.0.0.0</code>, todavía no consiguió nada. Si su gateway es una dirección pública y él tiene una privada, alguien escribió mal algo.</p></div>

<h2>La captura: ¿qué direcciones son?</h2>
<p>Las capturas de ejemplo que venimos usando dan para practicar la clasificación:</p>
<div class="table-wrap"><table>
  <thead><tr><th>Dirección</th><th>Captura</th><th>Qué es</th></tr></thead>
  <tbody>
    <tr><td>2.1.1.1 y 2.1.1.2</td><td>ipv4frags.pcap</td><td><strong>Pública</strong>. No está en ningún bloque especial: alguien armó un laboratorio con direcciones que pertenecen a otro. Para eso existen los bloques de documentación.</td></tr>
    <tr><td>24.166.172.1, 65.28.78.1, 69.76.216.1…</td><td>arp-storm.pcap</td><td>Públicas: interfaces de un router de proveedor que da servicio a clientes con direcciones públicas.</td></tr>
    <tr><td>192.168.86.61</td><td>traza del lab IP de Kurose</td><td>Privada: la PC de la casa del autor, detrás del router de su proveedor.</td></tr>
  </tbody>
</table></div>

<h2>Comandos</h2>
<div class="note verificar sin-fuente"><p>Los comandos de esta sección no tienen fuente en la carpeta: comprobalos con la ayuda del sistema.</p></div>
<pre>$ ping -c 1 127.0.0.1              <span class="c">responde aunque no haya cable: prueba la pila TCP/IP local</span>
$ ip -4 addr show | grep 169.254   <span class="c">¿alguna interfaz se autoconfiguró por falta de DHCP?</span>
&gt; ipconfig /all                    <span class="c">Windows: "Autoconfiguration IPv4 Address" indica 169.254</span></pre>
<p>Filtros de Wireshark para encontrar lo que no debería estar en un enlace hacia Internet:</p>
<pre>ip.addr == 10.0.0.0/8 || ip.addr == 172.16.0.0/12 || ip.addr == 192.168.0.0/16
ip.src == 169.254.0.0/16
ip.dst == 255.255.255.255
igmp                                  <span class="c">altas, bajas y preguntas de grupos</span>
ip.dst == 224.0.0.0/4                 <span class="c">todo el multicast IPv4</span></pre>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Privadas que salen.</strong> Un paquete con origen 10.x llegando a tu borde <em>desde Internet</em> no puede ser legítimo: nadie puede contestarle. Es falsificación o una mala configuración. La RFC pide filtrar estos bloques en los enlaces entre organizaciones.</li>
  <li><strong>Direcciones que no se reenvían.</strong> Un destino 127.x, 0.x o 240.x en un router de borde es basura o un intento de evadir controles. Conviene filtrar en el borde todos los bloques de la RFC 6890 que no son globales.</li>
  <li><strong>El contexto cambia todo.</strong> En un log interno, una IP privada es un equipo propio y hay que ir a buscarlo; una pública es alguien de afuera. 100.64.x.x en un log suele ser la dirección del lado del proveedor de un NAT a gran escala: muchas personas detrás.</li>
  <li><strong>Fugas en el DNS.</strong> La RFC pide que las referencias a direcciones privadas (registros DNS, por ejemplo) no salgan de la empresa: un servidor DNS público que contesta 10.20.30.40 para un nombre interno le está dibujando la red a cualquiera.</li>
</ul>

<h2>Las RFC</h2>
<p><strong>RFC 1918</strong> (1996), <em>Address Allocation for Private Internets</em>, BCP 5:</p>
<ul>
  <li><strong>Motivación</strong> (§2): divide los hosts de una empresa en tres categorías: los que no necesitan salir, los que salen a pocos servicios a través de intermediarios y los que necesitan acceso de red completo. Los dos primeros pueden usar direcciones privadas.</li>
  <li><strong>Los bloques</strong> (§3): 10/8, 172.16/12 y 192.168/16, con su equivalencia en clases.</li>
  <li><strong>Las reglas</strong> (§3): no propagar rutas privadas ni reenviar paquetes privados entre organizaciones; los proveedores deberían filtrarlos; las referencias indirectas, como el DNS, quedan adentro.</li>
  <li><strong>El costo</strong> (§4): pasar un equipo de privado a público implica cambiarle la dirección, y unir dos empresas con los mismos bloques obliga a renumerar.</li>
</ul>
<p><strong>RFC 6890</strong> (2013), <em>Special-Purpose IP Address Registries</em>, BCP 153: arma los registros de IANA para IPv4 e IPv6 con los atributos de cada bloque (origen y destino válidos, reenviable, global, reservado por protocolo) y la tabla de §2.2.2 que resumimos arriba.</p>
`,
  quiz: [
    { q: '¿Cuál de estas direcciones es privada según la RFC 1918?', o: ['172.32.0.1', '172.20.5.9', '192.169.1.1', '11.0.0.1'], a: 1,
      e: 'El bloque 172.16.0.0/12 va de 172.16 a 172.31. 172.32 queda afuera; 192.169 y 11 son públicas.' },
    { q: 'Una PC con Windows muestra la dirección 169.254.33.7. ¿Qué es lo más probable?', o: ['Tiene una dirección pública', 'Pidió una dirección por DHCP y nadie le contestó', 'Está haciendo loopback', 'Está en la red de documentación'], a: 1,
      e: '169.254.0.0/16 es link local: el equipo se autoconfiguró porque no consiguió dirección. Mirá el DHCP, no la IP.' },
    { q: '¿Qué significa que un bloque sea “no reenviable” en la RFC 6890?', o: ['Que no se puede usar como origen', 'Que un router no debe reenviar paquetes con destino en ese bloque', 'Que solo sirve en IPv6', 'Que es privado'], a: 1,
      e: 'Reenviable dice si un router puede reenviar un datagrama con destino en ese bloque. Loopback, link local y documentación no lo son.' },
    { q: 'Vas a escribir un manual con ejemplos de configuración. ¿Qué direcciones usás?', o: ['Las de tu empresa', '8.8.8.8 y 1.1.1.1', '192.0.2.0/24, 198.51.100.0/24 y 203.0.113.0/24', '127.0.0.0/8'], a: 2,
      e: 'Son los bloques de documentación (TEST-NET 1, 2 y 3): nunca aparecen en una red real, así que un copiar y pegar no rompe nada.' },
    { q: 'En el firewall de borde ves paquetes que llegan desde Internet con origen 10.4.4.4. ¿Qué concluís?', o: ['Es tráfico normal de un cliente', 'No pueden ser legítimos: un origen privado no es alcanzable desde afuera; es falsificación o una mala configuración', 'Es un servidor de DNS', 'Es multicast'], a: 1,
      e: 'La RFC 1918 pide no reenviar paquetes con origen o destino privado entre organizaciones. En el borde se filtran.' },
    { q: '¿Para qué está reservado 100.64.0.0/10?', o: ['Loopback', 'Espacio compartido entre clientes y un proveedor que hace NAT a gran escala', 'Multicast', 'Documentación'], a: 1,
      e: 'Es el “Shared Address Space” de la RFC 6890: reenviable pero no global, pensado para la red del proveedor detrás de su NAT.' },
    { q: 'La captura ipv4frags.pcap usa 2.1.1.1 y 2.1.1.2 en un laboratorio. ¿Qué problema tiene?', o: ['Ninguno: son privadas', 'Son direcciones públicas de otra organización; si ese laboratorio se conecta, choca con ellas', 'Son loopback', 'Son de broadcast'], a: 1,
      e: '2.0.0.0/8 no es un bloque especial. Para laboratorios y ejemplos están las privadas o las de documentación.' },
    { q: 'Un equipo se une al grupo 239.1.1.1. ¿Por qué puede recibir tramas de otros grupos?', o: ['Por un error de IGMP', 'Porque la MAC multicast solo lleva 23 de los 28 bits del grupo: 32 grupos IP comparten cada MAC', 'Porque el router no filtra', 'Porque es broadcast'], a: 1,
      e: 'La placa acepta la MAC del grupo, y la cabecera IP decide si de verdad era para ese grupo.' },
  ],
  sources: [
    { title: 'RFC 1918, Address Allocation for Private Internets', ref: '30-rfc/rfc1918.txt', url: 'https://www.rfc-editor.org/rfc/rfc1918',
      points: ['§2 Motivation: las tres categorías de hosts.', '§3 Private Address Space: los tres bloques y las reglas de no propagar, filtrar y no filtrar referencias.', '§4 Advantages and Disadvantages: el costo de renumerar.', 'Resumido con palabras propias.'] },
    { title: 'RFC 6890, Special-Purpose IP Address Registries', ref: '30-rfc/rfc6890.txt', url: 'https://www.rfc-editor.org/rfc/rfc6890',
      points: ['§2.2.1: definición de los atributos (reenviable, global).', '§2.2.2: tabla de bloques IPv4 de uso especial.', 'Resumido con palabras propias.'] },
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/scaling_multicast.md', url: 'https://book.systemsapproach.org/scaling/multicast.html',
      points: ['§4.3: grupos, una sola copia, IGMP y MLD, el router que pregunta, ASM y SSM.', '§4.3.1: 28 bits contra 23, 32 grupos por MAC, switches que descartan lo que nadie pidió. Licencia CC BY 4.0.'] },
    { title: 'RFC 1122, RFC 2328, RFC 5798 y RFC 2281', ref: '30-rfc/rfc1122.txt, rfc2328.txt, rfc5798.txt, rfc2281.txt', url: 'https://www.rfc-editor.org/',
      points: ['RFC 1122 §3.2.3: IGMP entre equipos y routers de una red.', 'Grupos 224.0.0.5 (OSPF), 224.0.0.18 (VRRP) y 224.0.0.2 (HSRP, TTL 1).'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Jerarquía de protocolos (25 + 32 tramas IGMP) y conversaciones IPv4 hacia 224.0.0.2, 224.0.0.5 y 224.0.0.18.'] },
    { title: 'Capturas ipv4frags.pcap y arp-storm.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/ipv4frags.md y arp-storm.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Direcciones de origen y destino de las fichas.'] },
    { title: 'J. Kurose y K. Ross, Wireshark Lab: IP v9', ref: '40-trafico/kurose-labs/Wireshark_IP_v9.md', url: 'https://gaia.cs.umass.edu/kurose_ross/wireshark.php',
      points: ['La dirección de la PC del autor en la traza ip-wireshark-trace1-1 (el lab la nombra en su filtro de visualización).'] },
  ],
};
