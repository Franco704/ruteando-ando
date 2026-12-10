// Unidad 2, lección 7. Texto propio. EtherChannel y LACP no tienen fuente conceptual en la carpeta (el temario CCNA solo
// los nombra); los ejemplos LAG de netlab-examples (MIT) muestran LACP sobre un trunk. Todo el detalle va "a verificar".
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

<div class="note verificar"><p>Esta lección no tiene fuente conceptual en la carpeta: el temario CCNA (2.1.c y 2.2) solo nombra LACP y EtherChannel, y los ejemplos de netlab-examples son topologías, no explicaciones. Probá todo en Packet Tracer.</p></div>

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

<h2>En la práctica: el ejemplo de netlab</h2>
<p>El ejemplo <code>02-lag-vlan-trunk</code> de netlab-examples (MIT) describe en YAML exactamente este caso: dos switches unidos por dos cables agrupados con LACP, y el canal funcionando como trunk de dos VLAN:</p>
<pre>links:
- vlan.trunk: [v1, v2]
  lag:
    members: [dut-xs, dut-xs]     <span class="c">dos cables entre los mismos dos switches</span>
    lacp: slow                     <span class="c">LACP con el ritmo lento de mensajes</span></pre>
<p>No hay una captura de LACP en la carpeta. Si armás el lab, filtrá con <code>lacp</code> en Wireshark: vas a ver los mensajes que intercambian las dos puntas.</p>

<h2>Comandos</h2>
<pre>SW1(config)# interface range g0/1 - 2
SW1(config-if-range)# <b>channel-group 1 mode active</b>       <span class="c">LACP; crea Port-channel1</span>
SW1(config)# interface port-channel 1
SW1(config-if)# switchport mode trunk                    <span class="c">la configuración va en el port-channel</span>
SW1# <b>show etherchannel summary</b>                        <span class="c">canales, protocolo y estado de cada puerto (P = en el canal)</span>
SW1# show etherchannel load-balance
SW1(config)# port-channel load-balance src-dst-ip</pre>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Capacidad que se pierde en silencio.</strong> Si un cable del canal se cae, todo sigue andando con menos capacidad. Sin una alerta por puerto (Syslog o SNMP, unidad 5), nadie se entera hasta que el enlace se satura.</li>
  <li><strong>Capturar en un canal.</strong> Un puerto espejo de un solo cable del canal muestra solo las conversaciones que el hash mandó por ahí. Para ver todo, hay que espejar el port-channel o todos sus miembros.</li>
  <li><strong>El modo on es una trampa.</strong> Con on de un lado y nada del otro, uno de los dos switches cree que hay un canal y el otro ve dos enlaces: puede formarse un bucle. LACP detecta el desacuerdo.</li>
</ul>

<h2>Para leer más</h2>
<p>LACP es del estándar IEEE 802.1AX (antes 802.3ad), que no está en la carpeta. Los ejemplos de <code>70-labs/netlab-examples/LAG/</code> arman canales de capa 3, trunks sobre LAG, LACP pasivo y MLAG (un canal repartido entre dos switches) para practicar en containerlab.</p>
`,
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
  ],
  sources: [
    { title: 'ipSpace, netlab-examples: LAG', ref: '70-labs/netlab-examples/LAG/examples/02-lag-vlan-trunk.yml', url: 'https://github.com/ipspace/netlab-examples',
      points: ['Trunk de dos VLAN sobre un LAG de dos enlaces con LACP lento; otros ejemplos: capa 3, LACP pasivo, MLAG. Licencia MIT, © Ivan Pepelnjak (ipSpace.net AG) y colaboradores.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md', points: ['2.1.c Layer 2/Layer 3 LACP port-channel/EtherChannel.', '2.2: port channel y LACP en puertos hacia hosts. Solo nombra los temas: todo lo demás queda a verificar.'] },
  ],
};
