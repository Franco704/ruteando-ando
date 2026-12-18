// Unidad 2, lección 7. Texto propio. Concepto, hasta 8 puertos, MEC y protocolo dinámico contra "on": guía de diseño de campus
// de Cisco (resumida). LACP sobre un trunk: ejemplos LAG de netlab-examples (MIT). Tramas LACP: ficha de The Ultimate PCAP.
// lacp port-priority, max-bundle y fast-switchover: módulo ios_lacp_interfaces (cisco.ios, GPL v3). Modos y combinaciones: a verificar.
export const etherchannel = {
  id: 'etherchannel',
  unidad: 2,
  title: 'EtherChannel y LACP',
  keywords: 'etherchannel port-channel lag agregacion de enlaces lacp 802.3ad pagp modo active passive on desirable auto balanceo hash',
  tldr: 'EtherChannel junta varios cables entre dos equipos en un solo enlace lógico. STP lo ve como uno, así que no bloquea ninguno, y el tráfico se reparte entre todos. LACP es el protocolo estándar con el que las dos puntas acuerdan armarlo.',
  goals: [
    'Explicar qué problema de STP resuelve agrupar enlaces.',
    'Comparar LACP, PAgP y el modo estático, y qué combinaciones de modos forman el canal.',
    'Explicar por qué el reparto es por conversación y no por trama.',
    'Listar qué tiene que coincidir entre los puertos para que el canal se forme.',
  ],
  body: `
<h2>El problema</h2>
<p>Entre el switch de acceso y el de distribución pusiste dos cables de 1 Gbps para tener el doble de capacidad. STP ve un bucle (dos caminos entre los mismos switches) y bloquea uno: seguís teniendo 1 Gbps, y el segundo cable solo sirve de repuesto. Hace falta que los dos cables cuenten como <strong>uno solo</strong>.</p>

<div class="note verificar"><p>La guía de diseño de campus de Cisco explica qué es un EtherChannel y por qué conviene un protocolo dinámico; los modos de LACP y PAgP, sus combinaciones y el hash de reparto no tienen fuente en la carpeta. Probalos en Packet Tracer.</p></div>

<h2>Cómo funciona</h2>
<p>Un <strong>EtherChannel</strong> (o <em>port-channel</em>, o LAG) agrupa de 2 a 8 puertos físicos en una interfaz lógica. Para STP, para la tabla MAC y para la configuración hay un solo enlace; abajo, las tramas salen por cualquiera de los cables. Si uno se corta, el canal sigue con los demás, sin que STP tenga que recalcular nada.</p>

<h3>Cómo se reparte el tráfico</h3>
<p>Cada trama elige su cable con un <strong>hash</strong> de algunos de sus campos (MAC, IP o puertos de origen y destino). Todas las tramas de una misma conversación caen en el mismo cable, así no llegan desordenadas. La consecuencia: una sola descarga grande no pasa de la velocidad de un cable; el beneficio aparece con muchas conversaciones a la vez.</p>

<h3>Quién arma el canal</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Protocolo</th><th>Modos</th><th>Se forma con</th></tr></thead>
  <tbody>
    <tr><td><strong>LACP</strong> (estándar IEEE)</td><td><code>active</code> (propone) y <code>passive</code> (espera)</td><td>active–active o active–passive. Passive–passive no: nadie propone.</td></tr>
    <tr><td><strong>PAgP</strong> (de Cisco)</td><td><code>desirable</code> y <code>auto</code></td><td>desirable–desirable o desirable–auto.</td></tr>
    <tr><td>Estático</td><td><code>on</code></td><td>Solo on–on. Sin protocolo: si una punta está mal, no se entera nadie.</td></tr>
  </tbody>
</table></div>
<p>Para que los puertos entren al canal tienen que coincidir en <strong>velocidad, dúplex y modo</strong> (acceso en la misma VLAN, o trunk con la misma VLAN nativa y las mismas VLAN permitidas). Un puerto distinto queda afuera (suspendido).</p>
<p>También existe el EtherChannel de capa 3: el port-channel tiene una dirección IP, como una interfaz de router, y los cables de abajo no tienen VLAN.</p>
<p>¿Por qué no usar <code>on</code> y listo? La guía de campus de Cisco lo dice: un protocolo dinámico <strong>comprueba</strong> que los puertos que configuraste para el canal sean coherentes, y protege al switch de una configuración desigual. Con <code>on</code> nadie comprueba nada.</p>

<h3>Un canal hacia dos switches</h3>
<p>Un canal normal une dos equipos. Pero el switch de acceso quiere dos uplinks a <em>dos</em> switches de distribución distintos, para no depender de uno. Si los dos de distribución funcionan como uno solo (un <em>stack</em> o un par <strong>StackWise Virtual</strong>), el de acceso puede armar un solo canal con un cable a cada uno: es un <strong>EtherChannel multichasis</strong> (MEC). STP ve un enlace, no bloquea nada, y si se cae un switch de distribución el canal sigue con el otro. La guía de campus lo usa como base de su diseño simplificado: sin bloqueos de STP y sin FHRP, porque el gateway está en un único equipo lógico.</p>
<p>El límite: un canal junta como máximo <strong>8 puertos</strong>. Con 8 uplinks de 10 Gbps, son 80 Gbps; para más, la guía propone pasar a enlaces más rápidos en lugar de más cables.</p>

<h2>En la práctica: el ejemplo de netlab</h2>
<p>El ejemplo <code>02-lag-vlan-trunk</code> de netlab-examples (MIT) describe en YAML exactamente este caso: dos switches unidos por dos cables agrupados con LACP, y el canal funcionando como trunk de dos VLAN:</p>
<pre>links:
- vlan.trunk: [v1, v2]
  lag:
    members: [dut-xs, dut-xs]     <span class="c">dos cables entre los mismos dos switches</span>
    lacp: slow                     <span class="c">LACP con el ritmo lento de mensajes</span></pre>

<h2>La captura: LACP en The Ultimate PCAP</h2>
<p>La captura de J. Weber tiene <strong>23 tramas LACP</strong>. Wireshark las muestra debajo de <code>slow</code> (los <em>slow protocols</em> de Ethernet, la familia de LACP):</p>
<pre>eth
  slow / lacp      11 tramas, 1364 bytes    <span class="c">124 bytes cada una</span>
eth
  vlan
    slow / lacp    12 tramas, 1536 bytes    <span class="c">128 bytes cada una</span></pre>
<p>Las 12 de abajo miden 4 bytes más: es la etiqueta 802.1Q de la lección de VLAN. Que pocas tramas alcancen para mantener un canal tiene sentido: LACP solo manda un mensaje cada tanto para confirmar que el otro lado sigue de acuerdo; el modo <code>slow</code> del ejemplo de netlab es el ritmo más espaciado. Filtrá con <code>lacp</code> y abrí una: cada trama trae la información de su propio lado (actor) y lo que sabe del otro (partner).</p>
<div class="note verificar sin-fuente"><p>De la captura, la carpeta solo tiene la ficha (cuántas tramas y cuántos bytes). Los campos actor y partner y el ritmo de los mensajes son de IEEE 802.1AX, que no está en la carpeta: miralos en Wireshark.</p></div>

<h2>Comandos</h2>
<pre>SW1(config)# interface range g0/1 - 2
SW1(config-if-range)# <b>channel-group 1 mode active</b>       <span class="c">LACP; crea Port-channel1</span>
SW1(config)# interface port-channel 1
SW1(config-if)# switchport mode trunk                    <span class="c">la configuración va en el port-channel</span>
SW1# <b>show etherchannel summary</b>                        <span class="c">canales, protocolo y estado de cada puerto (P = en el canal)</span>
SW1# show etherchannel load-balance
SW1(config)# port-channel load-balance src-dst-ip
SW1(config)# interface g0/1
SW1(config-if)# lacp port-priority 10                     <span class="c">menor número, más prioridad para entrar</span>
SW1(config)# interface port-channel 1
SW1(config-if)# lacp max-bundle 2                         <span class="c">como mucho dos activos; los demás, de reserva</span>
SW1(config-if)# lacp fast-switchover</pre>
<p>Las tres últimas líneas son las que configura el módulo <code>ios_lacp_interfaces</code> de Ansible: prioridad por puerto, máximo de puertos activos en el canal y conmutación rápida. Con <code>max-bundle</code>, un canal de cuatro cables puede tener dos activos y dos esperando: si uno activo se cae, entra uno de reserva.</p>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Capacidad que se pierde en silencio.</strong> Si un cable del canal se cae, todo sigue andando con menos capacidad. Sin una alerta por puerto (Syslog o SNMP, unidad 5), nadie se entera hasta que el enlace se satura.</li>
  <li><strong>Capturar en un canal.</strong> Un puerto espejo de un solo cable del canal muestra solo las conversaciones que el hash mandó por ahí. Para ver todo, hay que espejar el port-channel o todos sus miembros.</li>
  <li><strong>El modo on es una trampa.</strong> Con on de un lado y nada del otro, uno de los dos switches cree que hay un canal y el otro ve dos enlaces: puede formarse un bucle. LACP detecta el desacuerdo.</li>
</ul>

<h2>Para leer más</h2>
<p>LACP es del estándar IEEE 802.1AX (antes 802.3ad, como lo nombra la guía de campus), que no está en la carpeta. La guía de diseño de campus de Cisco trata EtherChannel en sus secciones de diseño simplificado de distribución y de alta disponibilidad. Los ejemplos de <code>70-labs/netlab-examples/LAG/</code> arman canales de capa 3, trunks sobre LAG, LACP pasivo y MLAG (un canal repartido entre dos switches) para practicar en containerlab.</p>
`,
  lab: {
    titulo: 'Un canal LACP entre dos namespaces con bonding de Linux',
    herramienta: 'Linux (namespaces, bonding, tcpdump)',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Armás dos “switches” con namespaces, los unís con dos cables (<code>veth</code>) y los agrupás con el <em>bonding</em> de Linux en modo 802.3ad, que habla LACP. Después mirás los mensajes LACP, comprobás que una conversación va por un solo cable y cortás uno. Necesitás <code>iproute2</code>, <code>tcpdump</code> y el módulo <code>bonding</code> del kernel.</p>`,
    topologia: `[ s1: bond0 10.20.0.1 ] ══ a1–b1 ══ [ s2: bond0 10.20.0.2 ]
                       ══ a2–b2 ══`,
    pasos: [
      { titulo: 'Dos cables', html: `<pre>sudo ip netns add s1
sudo ip netns add s2
sudo ip link add a1 type veth peer name b1
sudo ip link add a2 type veth peer name b2
sudo ip link set a1 netns s1; sudo ip link set a2 netns s1
sudo ip link set b1 netns s2; sudo ip link set b2 netns s2</pre>` },
      { titulo: 'El canal', html: `<pre>for n in s1 s2; do
  sudo ip -n $n link add bond0 type bond mode 802.3ad lacp_rate slow xmit_hash_policy layer3+4
done
sudo ip -n s1 link set a1 master bond0; sudo ip -n s1 link set a2 master bond0
sudo ip -n s2 link set b1 master bond0; sudo ip -n s2 link set b2 master bond0
sudo ip -n s1 addr add 10.20.0.1/24 dev bond0
sudo ip -n s2 addr add 10.20.0.2/24 dev bond0
for n in s1 s2; do sudo ip -n $n link set bond0 up; done
sudo ip -n s1 link set a1 up; sudo ip -n s1 link set a2 up
sudo ip -n s2 link set b1 up; sudo ip -n s2 link set b2 up
sleep 5
sudo ip netns exec s1 cat /proc/net/bonding/bond0</pre>
<p>Antes de mirar: ¿cuántos “Slave Interface” esperás? ¿Con qué <em>Aggregator ID</em>? Si los <em>Churn State</em> dicen <code>monitoring</code>, esperá unos segundos más y volvé a mirar.</p>` },
      { titulo: 'Los mensajes LACP', html: `<pre>sudo ip netns exec s1 tcpdump -n -e -i a1 -c 2 ether proto 0x8809</pre>
<p>Con <code>lacp_rate slow</code> hay que esperar. ¿Cada cuánto aparece un mensaje? Si guardás la captura con <code>-w</code> y la abrís en Wireshark con el filtro <code>lacp</code>, vas a ver las partes actor y partner.</p>` },
      { titulo: 'Una conversación, un cable', html: `<pre>sudo ip netns exec s1 ping -c 200 -i 0.01 -q 10.20.0.2
sudo ip -n s1 -s link show a1
sudo ip -n s1 -s link show a2</pre>
<p>¿Por cuál de los dos cables salieron los pings? ¿Por qué no se reparten mitad y mitad?</p>` },
      { titulo: 'Cortar un cable', html: `<pre><span class="c"># terminal 1</span>
sudo ip netns exec s1 ping 10.20.0.2
<span class="c"># terminal 2: cortá el cable por el que van los pings (a1 o a2, según el paso anterior)</span>
sudo ip -n s1 link set a1 down
sudo ip netns exec s1 grep -A2 "Slave Interface" /proc/net/bonding/bond0</pre>
<p>¿Se corta el ping? Al terminar: <code>sudo ip netns del s1; sudo ip netns del s2</code>.</p>` },
    ],
    verificacion: `<pre><span class="c">paso 2: dos Slave Interface con el mismo Aggregator ID y Actor/Partner Churn State: none</span>
<span class="c">paso 3: ethertype Slow Protocols (0x8809), length 124: LACPv1, uno cada unos 30 segundos de cada lado</span>
<span class="c">paso 4: casi todos los pings por un solo cable</span>
<span class="c">paso 5: el ping sigue, a lo sumo pierde uno o dos</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> Dos miembros, <code>a1</code> y <code>a2</code>, con el mismo <em>Aggregator ID</em>: el canal se formó con los dos. <em>Churn State: none</em> dice que actor y partner se pusieron de acuerdo; si queda en <code>churned</code>, el otro lado no contesta LACP. Un miembro con otro Aggregator ID no entró al canal: es el “suspendido” de IOS.</p>
<p><strong>Paso 3.</strong> tcpdump muestra <code>ethertype Slow Protocols (0x8809), length 124: LACPv1</code> hacia la MAC multicast <code>01:80:c2:00:00:02</code>: 124 bytes, el mismo tamaño que las tramas sin etiqueta de The Ultimate PCAP. En modo lento cada lado manda una cada unos 30 segundos; con <code>lacp_rate fast</code>, una por segundo. Por eso alcanzan pocas tramas.</p>
<p><strong>Paso 4.</strong> Los pings son una sola conversación (mismas direcciones, mismo protocolo): el hash da siempre el mismo cable. Por el otro solo pasan los LACPDU. Es la razón por la que una descarga única no supera la velocidad de un cable.</p>
<p><strong>Paso 5.</strong> El bond saca al miembro caído y la conversación pasa al que queda, sin STP y sin que nadie reconfigure nada. Con <code>on</code> (el modo <code>balance-xor</code> de Linux, sin LACP) también pasaría si el cable se corta de verdad; LACP además detecta cuando el cable sigue “arriba” pero el otro lado dejó de hablar.</p>`,
  },
  quiz: [
    { q: 'Dos cables entre los mismos dos switches, sin EtherChannel. ¿Qué hace STP?', o: ['Usa los dos', 'Bloquea uno, porque forman un bucle', 'Apaga los dos', 'Los agrupa solo'], a: 1,
      e: 'Dos caminos entre los mismos switches son un bucle. Agrupados en un canal, STP ve un solo enlace.' },
    { q: 'Un canal de 4 × 1 Gbps. ¿A qué velocidad máxima va una única descarga de un archivo grande?', o: ['4 Gbps', '1 Gbps, porque una conversación va siempre por el mismo cable', '2 Gbps', '500 Mbps'], a: 1,
      e: 'El reparto es por hash de la conversación, para no desordenar tramas. El beneficio aparece con muchas conversaciones.' },
    { q: '¿Qué combinación de modos LACP no forma el canal?', o: ['active – active', 'active – passive', 'passive – passive', 'Todas lo forman'], a: 2,
      e: 'En passive nadie propone: los dos esperan.' },
    { q: '¿Cuál de estos protocolos es el estándar abierto?', o: ['PAgP', 'LACP', 'DTP', 'CDP'], a: 1,
      e: 'LACP es IEEE; PAgP, DTP y CDP son de Cisco.' },
    { q: 'Un puerto del grupo es trunk y otro es de acceso. ¿Qué pasa?', o: ['El canal se forma igual', 'El que no coincide queda fuera del canal', 'Se reinicia el switch', 'Se convierten los dos en trunk'], a: 1,
      e: 'Velocidad, dúplex y modo (y las VLAN) tienen que coincidir para entrar al canal.' },
    { q: 'Ponés un puerto espejo en uno solo de los cables del canal. ¿Qué vas a capturar?', o: ['Todo el tráfico del canal', 'Solo las conversaciones que el hash mandó por ese cable', 'Nada', 'Solo los mensajes LACP'], a: 1,
      e: 'Para ver todo hay que espejar el port-channel o todos sus miembros.' },
    { q: 'El switch de acceso tiene un cable a cada uno de dos switches de distribución que forman un par StackWise Virtual. ¿Qué puede armar?', o: ['Nada: un canal es entre dos equipos', 'Un EtherChannel multichasis: un solo canal con un cable a cada switch', 'Dos canales que STP bloquea', 'Un trunk sin LACP'], a: 1,
      e: 'El par funciona como un solo switch lógico, así que el canal puede repartirse entre los dos (MEC). STP ve un enlace.' },
    { q: 'En The Ultimate PCAP, unas tramas LACP miden 124 bytes y otras 128. ¿Por qué la diferencia?', o: ['Son versiones distintas de LACP', 'Las de 128 llevan la etiqueta 802.1Q de 4 bytes', 'Las de 128 están fragmentadas', 'Las de 124 están truncadas'], a: 1,
      e: 'Wireshark muestra las de 128 debajo de vlan: son 4 bytes más, el tamaño de la etiqueta.' },
  ],
  sources: [
    { title: 'ipSpace, netlab-examples: LAG', ref: '70-labs/netlab-examples/LAG/examples/02-lag-vlan-trunk.yml', url: 'https://github.com/ipspace/netlab-examples',
      points: ['Trunk de dos VLAN sobre un LAG de dos enlaces con LACP lento; otros ejemplos: capa 3, LACP pasivo, MLAG. Licencia MIT, © Ivan Pepelnjak (ipSpace.net AG) y colaboradores.'] },
    { title: 'Cisco, Campus LAN and Wireless LAN Design Guide', ref: '60-semisenior/diseno/cisco-campus-lan-wlan-design-guide.md',
      points: ['EtherChannel: hasta 8 puertos, reparto y redundancia, MEC y cross-stack EtherChannel.', 'Diseño simplificado de distribución: protocolo dinámico (PAgP o LACP, IEEE 802.3ad) mejor que on, sin bloqueos de STP.', '80 Gbps con 8 uplinks de 10 Gbps. © Cisco, resumida.'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Jerarquía de protocolos: 11 tramas slow/lacp (1364 bytes) y 12 dentro de vlan (1536 bytes).'] },
    { title: 'Colección Ansible cisco.ios: ios_lacp_interfaces', ref: '60-semisenior/automatizacion/cisco.ios-docs/cisco.ios.ios_lacp_interfaces_module.md', url: 'https://github.com/ansible-collections/cisco.ios',
      points: ['lacp port-priority, lacp max-bundle y lacp fast-switchover en los ejemplos. GPL v3, resumido.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md', points: ['2.1.c Layer 2/Layer 3 LACP port-channel/EtherChannel.', '2.2: port channel y LACP en puertos hacia hosts. Solo nombra los temas: todo lo demás queda a verificar.'] },
  ],
};
