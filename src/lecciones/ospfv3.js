// Unidad 3, lección 5. Texto propio. RFC 5340 resumida; OSPFv3 de The Ultimate PCAP decodificado con tshark.
export const ospfv3 = {
  id: 'ospfv3',
  unidad: 3,
  title: 'OSPFv3 para IPv6',
  keywords: 'ospfv3 ospf ipv6 rfc 5340 link-local ff02::5 ff02::6 instance id router id link-lsa intra-area-prefix-lsa ipv6 router ospf ipv6 ospf area address family',
  tldr: 'OSPFv3 es el mismo OSPF (Hello, DBD, LSA, DR, Dijkstra) adaptado a IPv6: corre por enlace y no por subred, habla con direcciones link-local, identifica todo por router ID y separa la topología de los prefijos en LSA distintos.',
  goals: [
    'Nombrar qué cambia de OSPFv2 a OSPFv3 y qué queda igual.',
    'Explicar por qué OSPFv3 necesita un router ID de 32 bits aunque la red sea solo IPv6.',
    'Reconocer OSPFv3 en una captura: link-local, FF02::5, Instance ID, link-LSA.',
    'Configurar OSPFv3 de área única en IOS.',
  ],
  body: `
<h2>El problema</h2>
<p>OSPFv2 tiene IPv4 metido en todos lados: el Hello lleva una máscara, el DR se identifica por su IP, los LSA traen direcciones y máscaras. Para IPv6 había que sacar las direcciones del corazón del protocolo, sin tirar todo lo que funcionaba.</p>

<h2>Cómo funciona</h2>
<p><strong>Lo que no cambia</strong>: los cinco tipos de mensaje, los estados de vecino de Down a Full, la elección de DR y BDR por prioridad, la inundación confiable, las áreas y Dijkstra. Lo de la lección anterior sigue valiendo.</p>
<p><strong>Lo que cambia</strong>, según RFC 5340 §2:</p>
<ul>
  <li><strong>Por enlace, no por subred.</strong> Dos routers en el mismo enlace se hacen vecinos aunque tengan prefijos IPv6 distintos. En OSPFv2 la máscara del Hello tenía que coincidir; en OSPFv3 el Hello ya no lleva máscara.</li>
  <li><strong>Link-local.</strong> Los paquetes salen con la dirección link-local de la interfaz (<code>fe80::</code>) como origen. El siguiente salto de las rutas OSPFv3 es la link-local del vecino.</li>
  <li><strong>Multicast IPv6.</strong> <code>FF02::5</code> (todos los routers OSPF) y <code>FF02::6</code> (DR y BDR), con hop limit 1. Sigue siendo protocolo 89, ahora en el campo Next Header de IPv6.</li>
  <li><strong>Router ID de 32 bits.</strong> Router ID, área y Link State ID siguen siendo números de 32 bits escritos como IPv4, y no pueden ser direcciones IPv6. Vecinos, DR y BDR se identifican siempre por router ID. En un router sin ninguna dirección IPv4 hay que configurarlo a mano.</li>
  <li><strong>Topología y prefijos separados.</strong> El router-LSA y el network-LSA solo dicen quién está conectado con quién; los prefijos van en LSA nuevos: el <strong>intra-area-prefix-LSA</strong> y el <strong>link-LSA</strong>, que no sale del enlace y le cuenta a los vecinos la link-local y los prefijos del router.</li>
  <li><strong>Instance ID.</strong> Un campo de la cabecera permite varias instancias de OSPF en el mismo enlace sin que se mezclen.</li>
  <li><strong>Sin autenticación propia.</strong> OSPFv3 sacó los campos de autenticación y delega en IPsec (AH y ESP) de IPv6.</li>
</ul>
<div class="table-wrap"><table>
  <thead><tr><th></th><th>OSPFv2</th><th>OSPFv3</th></tr></thead>
  <tbody>
    <tr><td>Transporta</td><td>IPv4</td><td>IPv6 (y, con extensiones, también IPv4)</td></tr>
    <tr><td>Destinos</td><td>224.0.0.5 y 224.0.0.6</td><td>FF02::5 y FF02::6</td></tr>
    <tr><td>Origen de los paquetes</td><td>IP de la interfaz</td><td>Link-local de la interfaz</td></tr>
    <tr><td>DR y BDR en el Hello</td><td>IP de la interfaz</td><td>Router ID</td></tr>
    <tr><td>Prefijos</td><td>En router-LSA y network-LSA</td><td>En intra-area-prefix-LSA y link-LSA</td></tr>
    <tr><td>Autenticación</td><td>En la cabecera OSPF</td><td>IPsec de IPv6</td></tr>
  </tbody>
</table></div>
<div class="note verificar sin-fuente"><p>Que OSPFv3 pueda llevar también IPv4 (familias de direcciones) es de una RFC posterior que no está en la carpeta.</p></div>

<h2>La captura</h2>
<p>The Ultimate PCAP (de Johannes Weber) tiene 417 paquetes OSPFv3. Un Hello cualquiera:</p>
<pre>IPv6: fe80::a5b:eff:fe3c:115d → ff02::5   Next Header: 89 (OSPF)   Hop Limit: <b>64</b>
OSPF versión 3, Hello
  Router ID (Source OSPF Router): 172.16.1.6
  Area ID: 0.0.0.0 (backbone)          Instance ID: 0
  Interface ID: 6                      Priority: 1
  Hello 10 s, Dead 40 s
  DR: 172.16.1.2     BDR: 172.16.1.5   <span class="c">router ID, no direcciones</span>
  Vecinos: 172.16.1.1, 172.16.1.2, 172.16.1.3, 172.16.1.5</pre>
<p>Origen link-local, router IDs que parecen IPv4 pero son solo nombres de 32 bits, y DR y BDR por router ID (en OSPFv2 iban por IP de interfaz). Los LS Update traen 58 router-LSA, 15 network-LSA, 72 intra-area-prefix-LSA, 30 link-LSA y 7 externos: los prefijos viajan casi todos en los LSA nuevos.</p>
<p>No todo es de libro: RFC 5340 recomienda hop limit 1 hacia FF02::5 y FF02::6, y 361 de los 417 paquetes lo cumplen. Este router (172.16.1.6) manda todo con 64, y otro (10.0.0.103) también en 4 paquetes. No rompe nada, porque las direcciones FF02:: no salen del enlace, pero es la clase de detalle que distingue una implementación de otra.</p>

<h2>Comandos</h2>
<pre>R1(config)# ipv6 unicast-routing
R1(config)# ipv6 router ospf 1
R1(config-rtr)# router-id 1.1.1.1                 <span class="c">obligatorio si no hay IPv4</span>
R1(config-rtr)# passive-interface g0/2
R1(config)# interface g0/1
R1(config-if)# ipv6 ospf 1 area 0                  <span class="c">no hay "network": se activa por interfaz</span>

R1# show ipv6 ospf neighbor
R1# show ipv6 ospf interface brief
R1# show ipv6 route ospf                          <span class="c">siguiente salto: una fe80::</span></pre>
<div class="note verificar"><p>Sintaxis de OSPFv3 en IOS a verificar en Packet Tracer.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>IPv6 que nadie mira.</strong> En muchas redes los routers hablan OSPFv3 aunque los controles (ACL, monitoreo) solo miren IPv4. Si hay IPv6 activo, tiene que estar en el mismo plano de vigilancia.</li>
  <li><strong>Sin autenticación por defecto.</strong> Como OSPFv3 delega en IPsec y casi nadie lo configura, los Hello suelen ir sin protección: interfaces pasivas hacia usuarios, igual que en OSPFv2.</li>
  <li><strong>Las link-local delatan.</strong> En la captura, varias link-local tienen <code>ff:fe</code> en el medio: están derivadas de la MAC (EUI-64, unidad 4) y revelan el fabricante del equipo.</li>
</ul>
<div class="note verificar sin-fuente"><p>La práctica de no configurar IPsec en OSPFv3 no tiene fuente en la carpeta.</p></div>

<h2>La RFC</h2>
<p>RFC 5340 (OSPF for IPv6) §2 enumera las diferencias con OSPFv2: procesamiento por enlace (§2.1), quitar la semántica de direcciones (§2.2), alcance de inundación (§2.3), varias instancias por enlace con el Instance ID (§2.4), link-local (§2.5), autenticación delegada en IPv6 (§2.6) y vecinos identificados por router ID (§2.11). §A.1 fija FF02::5 y FF02::6, el hop limit 1 hacia ellas y el protocolo 89.</p>
`,
  quiz: [
    { q: 'Dos routers en el mismo enlace tienen prefijos IPv6 distintos. ¿Pueden ser vecinos OSPFv3?', o: ['No, como en OSPFv2', 'Sí: OSPFv3 trabaja por enlace, no por subred', 'Solo si tienen el mismo router ID', 'Solo con un DR'], a: 1,
      e: 'El Hello de OSPFv3 no lleva máscara ni prefijo.' },
    { q: '¿Qué dirección de origen usan los paquetes OSPFv3?', o: ['La global de la interfaz', 'La link-local de la interfaz', 'El router ID', 'FF02::5'], a: 1,
      e: 'Por eso el siguiente salto de las rutas OSPFv3 es una fe80::.' },
    { q: 'Un router solo tiene direcciones IPv6. ¿Qué pasa con el router ID?', o: ['Usa su dirección IPv6', 'Hay que configurarlo a mano: es un número de 32 bits', 'OSPFv3 no usa router ID', 'Se calcula de la MAC'], a: 1,
      e: 'El router ID sigue siendo de 32 bits y no puede ser una IPv6.' },
    { q: 'En el Hello OSPFv3 de la captura, el DR aparece como <code>172.16.1.2</code>. ¿Qué es ese número?', o: ['La IPv4 de la interfaz del DR', 'El router ID del DR', 'Una dirección IPv6 abreviada', 'El área'], a: 1,
      e: 'En OSPFv3, DR y BDR se identifican por router ID.' },
    { q: '¿Qué LSA nuevo lleva los prefijos de un router hacia toda el área?', o: ['Router-LSA', 'Link-LSA', 'Intra-area-prefix-LSA', 'Network-LSA'], a: 2,
      e: 'El link-LSA no sale del enlace; el intra-area-prefix-LSA se inunda en el área.' },
    { q: '¿Cómo se autentica OSPFv3?', o: ['Con una clave en la cabecera, como OSPFv2', 'Con IPsec (AH o ESP) de IPv6', 'Con el Instance ID', 'No se puede'], a: 1,
      e: 'RFC 5340 sacó la autenticación del protocolo y la delega en IPv6.' },
  ],
  sources: [
    { title: 'RFC 5340, OSPF for IPv6', ref: '30-rfc/rfc5340.txt', url: 'https://www.rfc-editor.org/rfc/rfc5340',
      points: ['§2: diferencias con OSPFv2 (por enlace, sin semántica de direcciones, alcance de inundación, Instance ID, link-local, autenticación, router ID).', 'Link-LSA e intra-area-prefix-LSA.', '§A.1: FF02::5, FF02::6 y protocolo 89.'] },
    { title: 'The Ultimate PCAP (Johannes Weber)', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Decodificación propia con tshark: Hello OSPFv3 de 172.16.1.6 (hop limit 64), tipos de LSA en los LS Update y hop limit de los 417 paquetes (361 con 1).'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['3.3 Configure single area OSPFv2 for IPv4 and OSPFv3 for IPv6. Solo nombra los temas.'] },
  ],
};
