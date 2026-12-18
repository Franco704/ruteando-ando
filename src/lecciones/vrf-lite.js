// Unidad 10, lección 4. RFC 4364 (§1.3 espacios de direcciones superpuestos, §3.1 VRF por circuito de acceso y tabla por
// defecto) resumida; Day One: MPLS for Enterprise Engineers (cap. 3: la VRF como partición lógica, subinterfaces en VRF
// distintas): solo resumido. Adaptado de Peterson y Davie (§3.3.9 y "Perspective: Virtual Networks All the Way Down": las
// VPN virtualizan direcciones y tablas; CC BY 4.0). Ejemplo de netlab-examples VRF/vrf-lite-routers (MIT) mencionado.
export const vrfLite = {
  id: 'vrf-lite',
  unidad: 10,
  title: 'VRF y VRF-lite',
  keywords: 'vrf virtual routing and forwarding vrf-lite tabla de ruteo separada direcciones superpuestas solapadas mismo direccionamiento subinterfaz 802.1q ce pe tabla por defecto global route leaking fuga de rutas segmentacion multitenant ip vrf linux vrf',
  tldr: 'Una VRF es una tabla de ruteo aparte dentro del mismo router: cada interfaz pertenece a una y los paquetes que entran por ella se buscan solo en esa tabla. Así dos clientes pueden usar 10.0.0.0/24 en el mismo equipo sin chocar. VRF-lite es usar VRF sin MPLS: entre router y router hace falta un enlace (o una subinterfaz VLAN) por VRF, lo que escala bien para tres o cuatro y mal para cien.',
  goals: [
    'Explicar qué es una VRF y cómo decide un router en qué tabla buscar.',
    'Mostrar cómo dos redes con las mismas direcciones conviven en un router.',
    'Describir VRF-lite entre dos routers y su límite de escala.',
    'Reconocer qué se ve (y qué no) de una VRF en una captura.',
  ],
  body: `
<h2>El problema</h2>
<p>Un router de borde atiende a dos áreas que no se deben ver: la red de las cajas registradoras (con datos de tarjetas) y la Wi-Fi de invitados. O un proveedor tiene en el mismo router a dos empresas que, como casi todas, numeraron su red con <code>10.0.0.0/24</code>. Con una sola tabla de ruteo es imposible: hay una sola ruta a <code>10.0.0.0/24</code>, y cualquier ruta que se agregue para una red la ve la otra. Hacen falta varias tablas en el mismo equipo.</p>

<h2>Cómo funciona</h2>
<h3>Una tabla por cliente</h3>
<p>Una <strong>VRF</strong> (<em>Virtual Routing and Forwarding</em>) es una partición lógica del router: sus propias interfaces, su propia tabla de ruteo y de reenvío, sus propios protocolos de ruteo, como si fuera otro router. Varias VRF pueden correr el mismo protocolo (dos OSPF, por ejemplo) sin mezclarse.</p>
<p>RFC 4364 (§3.1) dice cómo se decide en qué tabla buscar: cada interfaz hacia un cliente (un <em>circuito de acceso</em>) se asocia por configuración a una VRF, y el destino de todo paquete que entra por ella se busca <strong>solo en esa VRF</strong>. Lo que entra por una interfaz sin VRF se busca en la tabla por defecto, la “global”. El número IP de destino no alcanza para decidir: hace falta saber <em>por dónde entró</em>.</p>
<div class="table-wrap"><table>
  <tr><th>Interfaz</th><th>VRF</th><th>Ruta a 10.0.0.0/24</th></tr>
  <tr><td>eth1</td><td>CAJAS</td><td>por eth1, hacia el switch de cajas</td></tr>
  <tr><td>eth2</td><td>INVITADOS</td><td>por eth2, hacia el AP</td></tr>
  <tr><td>eth0</td><td>(global)</td><td>no existe: va por defecto a Internet</td></tr>
</table></div>
<p>Un paquete a <code>10.0.0.5</code> que entra por eth2 nunca puede salir por eth1: en la tabla INVITADOS esa interfaz no existe. Peterson y Davie lo resumen: las VPN virtualizan dos recursos, las <strong>direcciones</strong> y las <strong>tablas de ruteo</strong>.</p>

<h3>VRF-lite</h3>
<p>Las VRF nacieron para las VPN de MPLS de la próxima lección, pero se usan solas. <strong>VRF-lite</strong> es eso: varias VRF en varios routers, conectadas sin MPLS. El problema es entre router y router: para que la VRF CAJAS de R1 hable con la VRF CAJAS de R2, hace falta un enlace que pertenezca a CAJAS en los dos lados; y otro para INVITADOS. En la práctica, un solo cable con una <strong>subinterfaz 802.1Q por VRF</strong> (VLAN 10 para CAJAS, 20 para INVITADOS), cada una con su protocolo de ruteo.</p>
<pre>  R1                                      R2
  VRF CAJAS     eth3.10 ── VLAN 10 ── eth3.10  VRF CAJAS
  VRF INVITADOS eth3.20 ── VLAN 20 ── eth3.20  VRF INVITADOS</pre>
<p>Con tres routers y dos VRF son seis subinterfaces y seis procesos de ruteo. Con veinte routers y cincuenta clientes, inmanejable: cada VRF necesita su enlace en cada salto. Ahí entra la VPN de capa 3 con MPLS, donde los routers del medio no saben nada de las VRF.</p>

<h3>Y si hay que cruzar</h3>
<p>A veces dos VRF sí tienen que verse en algo puntual: las cajas y los invitados no, pero las dos necesitan el servidor DNS común. Pasar rutas de una VRF a otra a propósito se llama <em>route leaking</em>. Se hace ruta por ruta, porque cada una que se pasa es un agujero en la separación. En las VPN de MPLS se hace con los route targets de la próxima lección.</p>

<h2>La captura</h2>
<p>Una VRF no viaja en el paquete: es una decisión interna del router. En VRF-lite lo único que se ve en el cable es la etiqueta 802.1Q de la subinterfaz (la que viste en la unidad 2 con <code>vlan.cap</code>): la VLAN 10 es CAJAS solo porque así se configuró en los dos extremos. Si alguien conecta la subinterfaz equivocada, los paquetes caen en otra VRF sin que nada en la cabecera lo advierta. En la VPN de capa 3, en cambio, la VRF de destino sí va en el paquete: es la etiqueta VPN de abajo de la pila.</p>

<h2>Comandos</h2>
<pre><span class="c"># Linux: una VRF es una interfaz más, con su tabla</span>
ip link add CAJAS type vrf table 10
ip link set CAJAS up
ip link set eth1 master CAJAS
ip route show vrf CAJAS
ip vrf exec CAJAS ping 10.0.0.5

<span class="c"># IOS</span>
R1(config)# vrf definition CAJAS
R1(config-vrf)# address-family ipv4
R1(config)# interface GigabitEthernet0/1
R1(config-if)# vrf forwarding CAJAS
R1(config-if)# ip address 10.0.0.1 255.255.255.0
R1# show ip route vrf CAJAS
R1# ping vrf CAJAS 10.0.0.5</pre>
<div class="note verificar"><p>La sintaxis de VRF en IOS (y que <code>vrf forwarding</code> borre la IP que ya tenía la interfaz) no tiene fuente en la carpeta: comprobala en Packet Tracer o en el mazo Anki 038 (VRF-lite) del curso ENCOR de Jeremy’s IT Lab.</p></div>
<div class="note verificar sin-fuente"><p>Los comandos de VRF de Linux no tienen fuente en la carpeta.</p></div>

<!--juegos-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Segmentar es una VRF, no una ACL.</strong> Una ACL mal escrita deja pasar algo; una VRF sin ruta hacia la otra no tiene por dónde. Para separar redes de distinta sensibilidad (pagos, OT, invitados), la VRF da una garantía más fuerte, y el route leaking queda como la lista corta de excepciones a revisar.</li>
  <li><strong>La misma IP no es el mismo equipo.</strong> Con VRF, una alerta sobre <code>10.0.0.5</code> no dice nada sin la VRF. Los logs de un router con VRF tienen que registrarla, y el inventario del SOC también.</li>
  <li><strong>El error humano está en el borde.</strong> Una interfaz en la VRF equivocada, o una ruta filtrada de más, une lo que se quería separar. Los cambios de VRF y de route leaking se revisan como cambios de firewall.</li>
</ul>

<h2>RFC y repaso</h2>
<ul>
  <li><a href="https://www.rfc-editor.org/rfc/rfc4364" target="_blank" rel="noopener">RFC 4364</a>: §1.3 (direcciones superpuestas) y §3.1 (VRF por circuito de acceso y tabla por defecto).</li>
  <li>Juniper, <em>Day One: MPLS for Enterprise Engineers</em>, capítulo 3: la VRF como partición lógica del router.</li>
  <li>Para practicar con routers reales: <code>VRF/vrf-lite-routers</code> de <a href="https://github.com/ipspace/netlab-examples" target="_blank" rel="noopener">netlab-examples</a> (dos VRF con OSPF y BGP entre CE y PE).</li>
</ul>
`,
  juegos: ['vrf'],
  quiz: [
    { q: '¿Cómo decide un router con VRF en qué tabla buscar un paquete?', o: ['Por la IP de destino', 'Por la interfaz por la que entró: cada interfaz pertenece a una VRF', 'Por el puerto TCP', 'Al azar'], a: 1,
      e: 'RFC 4364 §3.1.' },
    { q: 'Dos clientes usan 10.0.0.0/24 en el mismo router con VRF. ¿Qué pasa?', o: ['Chocan', 'Conviven: cada ruta está en la tabla de su VRF', 'Hay que usar NAT siempre', 'Solo funciona con IPv6'], a: 1,
      e: 'Las VRF virtualizan las direcciones y las tablas.' },
    { q: '¿Qué es VRF-lite?', o: ['VRF con MPLS', 'Usar VRF sin MPLS, con un enlace o subinterfaz por VRF entre routers', 'Una VRF de solo lectura', 'Un protocolo'], a: 1,
      e: 'Las VRF se conectan salto a salto.' },
    { q: '¿Por qué VRF-lite escala mal?', o: ['Porque es lento', 'Porque cada VRF necesita su subinterfaz y su ruteo en cada enlace de cada router', 'Porque no soporta OSPF', 'Porque cifra'], a: 1,
      e: 'Con MPLS, los routers del medio no saben nada de las VRF.' },
    { q: 'En una captura de un enlace VRF-lite, ¿cómo sabés a qué VRF va un paquete?', o: ['Por un campo VRF en IP', 'Solo por la VLAN 802.1Q y la configuración de los extremos', 'Por el TTL', 'No se puede usar VRF en Ethernet'], a: 1,
      e: 'La VRF no viaja en el paquete.' },
    { q: 'Las cajas y los invitados necesitan el mismo DNS. ¿Qué se hace?', o: ['Juntar las VRF', 'Pasar solo la ruta del DNS de una VRF a otra (route leaking), como excepción', 'Poner el DNS en las dos con la misma IP siempre', 'Nada: no se puede'], a: 1,
      e: 'Cada ruta que cruza es un agujero a revisar.' },
  ],
  sources: [
    { title: 'RFC 4364, BGP/MPLS IP Virtual Private Networks (VPNs)', ref: '30-rfc/rfc4364.txt', url: 'https://www.rfc-editor.org/rfc/rfc4364',
      points: ['§1.3: VPN con direcciones superpuestas. §3.1: cada circuito de acceso asociado a una VRF; lo que no tiene VRF va a la tabla por defecto.'] },
    { title: 'D. O’Connor, Day One: MPLS for Enterprise Engineers (Juniper Networks Books)', ref: '60-semisenior/bgp-mpls/dayone-mpls-for-enterprise-engineers.md', url: 'https://www.juniper.net/dayone',
      points: ['Capítulo 3: la VRF como partición lógica con interfaces y rutas propias; subinterfaces en VRF distintas. Solo resumido.'] },
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/internetworking_trend.md', url: 'https://book.systemsapproach.org/internetworking/trend.html',
      points: ['“Virtual Networks All the Way Down”: las VPN virtualizan direcciones y tablas de ruteo. Adaptado con atribución; CC BY 4.0.'] },
    { title: 'I. Pepelnjak y otros, netlab-examples', ref: '70-labs/netlab-examples/VRF/', url: 'https://github.com/ipspace/netlab-examples',
      points: ['VRF/vrf-lite-routers: dos VRF entre PE y CE con OSPF y BGP. Licencia MIT; se recomienda, no se copia.'] },
  ],
};
