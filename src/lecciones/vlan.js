// Unidad 2, lección 4. Texto propio sobre CNP3, Virtual LANs (CC BY-SA 3.0). DTP, VTP y la configuración de IOS no tienen
// fuente en la carpeta. Datos de captura: tshark sobre vlan.cap.gz (ver Fuentes).
export const vlan = {
  id: 'vlan',
  unidad: 2,
  title: 'VLAN y trunks 802.1Q',
  keywords: 'vlan virtual lan 802.1q dot1q etiqueta tag tpid 0x8100 pcp vid trunk acceso access nativa native vlan dtp vtp dominio de broadcast vlan hopping',
  tldr: 'Una VLAN parte un switch (o varios) en LAN separadas: cada una tiene su propia tabla MAC y su propio broadcast. Entre switches, un trunk lleva varias VLAN por el mismo cable, marcando cada trama con una etiqueta 802.1Q de 4 bytes.',
  goals: [
    'Explicar qué separa una VLAN y qué no.',
    'Leer una etiqueta 802.1Q: TPID, prioridad y número de VLAN.',
    'Distinguir puertos de acceso y trunk, y qué es la VLAN nativa.',
    'Reconocer en una captura de un trunk cuántas VLAN pasan y cuáles van sin etiqueta.',
  ],
  body: `
<h2>El problema</h2>
<p>En un edificio, Ventas, Contabilidad y las cámaras comparten los mismos switches. Con un solo dominio de broadcast, el ARP de cada cámara llega a todas las PC, un envenenamiento ARP en Ventas alcanza a Contabilidad, y separar las redes con switches físicos distintos obliga a tirar cables nuevos cada vez que alguien se muda de escritorio.</p>

<h2>Cómo funciona</h2>
<p>Una <strong>VLAN</strong> es un conjunto de puertos, en uno o varios switches, que se comporta como una LAN aparte. El switch corre <strong>un aprendizaje por VLAN</strong>: una trama con destino desconocido o broadcast se inunda solo por los puertos de su VLAN, y una MAC aprendida en un puerto queda asociada a la VLAN de ese puerto. Dos equipos en VLAN distintas no se pueden mandar tramas: para hablar necesitan un router (próxima lección).</p>

<h3>Puertos de acceso y trunks</h3>
<ul>
  <li><strong>Acceso</strong>: pertenece a una sola VLAN. El equipo conectado manda y recibe tramas normales, sin saber que existe la VLAN.</li>
  <li><strong>Trunk</strong>: lleva varias VLAN entre switches (o hacia un router o un servidor). Cuando una trama pasa de un switch a otro, el que recibe tiene que saber de qué VLAN viene para usar la tabla correcta: por eso en el trunk cada trama lleva una <strong>etiqueta</strong>.</li>
</ul>

<h3>La etiqueta 802.1Q</h3>
<p>Son 4 bytes que se insertan <strong>después de la MAC de origen</strong>, justo donde iba el EtherType (que se corre 4 bytes). La trama máxima crece 4 bytes.</p>
<div class="table-wrap"><table>
  <thead><tr><th>Campo</th><th>Bits</th><th>Valor</th></tr></thead>
  <tbody>
    <tr><td>TPID</td><td>16</td><td><code>0x8100</code>: avisa que hay etiqueta (ocupa el lugar del EtherType)</td></tr>
    <tr><td>PCP</td><td>3</td><td>Prioridad, de 0 (la más baja) a 7</td></tr>
    <tr><td>C / DEI</td><td>1</td><td>Compatibilidad con Token Ring; hoy, elegible para descarte</td></tr>
    <tr><td>VID</td><td>12</td><td>Número de VLAN. 0 = sin VLAN y 0xFFF reservado: quedan 4094 VLAN usables</td></tr>
  </tbody>
</table></div>

<h3>VLAN nativa, DTP y VTP</h3>
<div class="note verificar"><p>Lo que sigue (VLAN nativa, DTP, VTP, VLAN 1 por defecto) es comportamiento de Cisco y no tiene fuente en la carpeta, salvo lo que se ve en la captura. Probalo en Packet Tracer.</p></div>
<ul>
  <li><strong>VLAN nativa</strong>: en un trunk 802.1Q, las tramas de una VLAN (la 1, si nadie la cambia) viajan <em>sin</em> etiqueta. Las dos puntas tienen que coincidir; si no, el tráfico sin etiqueta cae en VLAN distintas de cada lado.</li>
  <li><strong>DTP</strong>: protocolo de Cisco para que dos puertos negocien solos si forman un trunk. Conviene apagarlo y fijar a mano cada puerto como acceso o trunk.</li>
  <li><strong>VTP</strong>: protocolo de Cisco para propagar la lista de VLAN entre switches. Un switch con un número de revisión más alto puede borrar las VLAN de todo el dominio; muchas redes lo usan en modo transparente o apagado.</li>
</ul>

<h2>La captura: un trunk real</h2>
<p><code>vlan.cap.gz</code> (wiki de Wireshark) son 4,4 segundos de un trunk: 395 tramas, 389 con etiqueta. La primera, en hex:</p>
<pre>00 60 08 9f b1 f3 00 40 05 40 ef 24 <b>81 00</b> <b>00 20</b> <b>08 00</b> 45 00 …
<span class="c">destino           origen            TPID   PCP 0, VID 0x020 = 32   IPv4</span></pre>
<p>Contando por VLAN:</p>
<pre><span class="c">$ tshark -r vlan.cap.gz -T fields -e vlan.id | sort -n | uniq -c</span>
   6           <span class="c">← sin etiqueta</span>
  11 5    27 6    5 7    16 10    3 17    8 20
 221 32   69 104  17 108  12 112</pre>
<ul>
  <li><strong>Diez VLAN</strong> por un mismo cable. En cada una, la dirección IP del gateway termina en .254 y está en una red distinta: 131.151.5.0 en la 5, 131.151.32.0 en la 32, etcétera. Una VLAN es, casi siempre, una subred IP.</li>
  <li><strong>Prioridad 0 en todas</strong>: nadie marcó tráfico como prioritario.</li>
  <li>Además de IPv4 aparece mucho EtherType <code>0x8137</code> (IPX, un protocolo de red de Novell): la captura es vieja.</li>
  <li><strong>Las 6 tramas sin etiqueta</strong> son de los switches: BPDU de STP, otras hacia la dirección de PVST+ de Cisco (<code>01:00:0c:cc:cc:cd</code>) que declaran “Originating VLAN: 1”, y CGMP. Es la VLAN nativa: viaja sin etiqueta y, como dice la teoría, es la 1.</li>
</ul>

<h2>Comandos</h2>
<div class="note verificar"><p>Los comandos de IOS no tienen fuente en la carpeta: probalos en Packet Tracer.</p></div>
<pre>SW1(config)# vlan 10
SW1(config-vlan)# name VENTAS
SW1(config)# interface f0/1
SW1(config-if)# <b>switchport mode access</b>
SW1(config-if)# <b>switchport access vlan 10</b>
SW1(config)# interface g0/1
SW1(config-if)# <b>switchport mode trunk</b>
SW1(config-if)# switchport trunk allowed vlan 10,20
SW1(config-if)# switchport trunk native vlan 999
SW1(config-if)# switchport nonegotiate              <span class="c">sin DTP</span>
SW1# <b>show vlan brief</b>                               <span class="c">VLAN y sus puertos de acceso</span>
SW1# <b>show interfaces trunk</b>                         <span class="c">trunks, nativa y VLAN permitidas</span></pre>
<p>Filtros de Wireshark: <code>vlan</code>, <code>vlan.id == 32</code>, <code>!vlan</code> (lo que va sin etiqueta, o sea la nativa), <code>vlan.priority &gt; 0</code>.</p>

<!--juegos-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>La VLAN es un límite, no un firewall.</strong> Corta el broadcast y el ARP, pero el router que une las VLAN deja pasar todo lo que no se filtre. La segmentación vale lo que valgan las ACL del router (unidad 6).</li>
  <li><strong>Capturar en un trunk</strong> te da muchas redes a la vez, como en vlan.cap. Filtrá por <code>vlan.id</code> antes de sacar conclusiones: dos IP iguales en VLAN distintas pueden ser dos equipos distintos.</li>
  <li><strong>Saltar de VLAN.</strong> Si un puerto de usuario negocia un trunk por DTP, el equipo conectado recibe todas las VLAN. Y si la VLAN nativa es la de los usuarios, una trama con dos etiquetas puede llegar a otra VLAN. Por eso: puertos de usuario fijos en acceso, DTP apagado y una VLAN nativa que no use nadie.</li>
</ul>
<div class="note verificar sin-fuente"><p>Los ataques de salto de VLAN (DTP y doble etiqueta) no tienen fuente en la carpeta.</p></div>

<h2>Para leer más</h2>
<p>802.1Q es un estándar de la IEEE que no está en la carpeta. CNP3, en <em>Virtual LANs</em>, explica la VLAN como conjunto de puertos, el aprendizaje por VLAN y los campos de la etiqueta.</p>
`,
  juegos: ['vlan-tag'],
  quiz: [
    { q: 'Dos PC están en el mismo switch pero en VLAN distintas. ¿Le llega a una el broadcast ARP de la otra?', o: ['Sí, porque están en el mismo switch', 'No: el broadcast se inunda solo por los puertos de su VLAN', 'Solo si el switch tiene la tabla vacía', 'Solo por el trunk'], a: 1,
      e: 'Cada VLAN es su propio dominio de broadcast, con su propia tabla MAC.' },
    { q: '¿Dónde va la etiqueta 802.1Q dentro de la trama?', o: ['Antes de la MAC de destino', 'Después de la MAC de origen, donde iba el EtherType', 'Al final, después del CRC', 'Dentro del paquete IP'], a: 1,
      e: 'Se inserta tras la MAC de origen; el EtherType original queda 4 bytes más adelante.' },
    { q: 'Una trama tiene <code>81 00 00 20</code> después de la MAC de origen. ¿De qué VLAN es?', o: ['VLAN 20', 'VLAN 32', 'VLAN 8100', 'VLAN 0'], a: 1,
      e: '0x8100 es el TPID. 0x0020: los 3 bits de PCP y el DEI en 0, y los 12 de VID valen 0x020 = 32.' },
    { q: '¿Cuántas VLAN usables permite el campo VID de 802.1Q?', o: ['256', '1024', '4094', '4096'], a: 2,
      e: '12 bits dan 4096 valores; el 0 (sin VLAN) y el 0xFFF están reservados.' },
    { q: 'En una captura de un trunk aparecen tramas sin etiqueta. ¿Qué son?', o: ['Errores', 'Tráfico de la VLAN nativa', 'Tráfico de todas las VLAN', 'Tramas de un hub'], a: 1,
      e: 'En 802.1Q la VLAN nativa viaja sin etiqueta. En vlan.cap son BPDU y otros protocolos de los switches, en la VLAN 1.' },
    { q: '¿Qué tipo de puerto usarías para una PC de usuario?', o: ['Trunk, para que tenga todas las VLAN', 'Acceso, fijo en la VLAN de ese usuario', 'Dinámico, que negocie', 'Ninguno: las PC van a routers'], a: 1,
      e: 'La PC no entiende etiquetas. Un puerto de usuario que negocia trunk es una puerta para saltar de VLAN.' },
  ],
  sources: [
    { title: 'O. Bonaventure, CNP3, Virtual LANs', ref: '10-libros/cnp3-bonaventure/protocols_ethernet.md', url: 'https://www.computer-networking.info/',
      points: ['VLAN como conjunto de puertos, un aprendizaje por VLAN, inundación dentro de la VLAN.', 'Cabecera 802.1Q: TPID 0x8100, PCP, bit C, VID de 12 bits, 4094 VLAN, +4 bytes.', 'Licencia CC BY-SA 3.0.'] },
    { title: 'Captura vlan.cap.gz (wiki de Wireshark)', ref: '40-trafico/muestras/vlan.cap.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Ficha: jerarquía de protocolos y conversaciones IP.', 'Conteos propios con tshark: tramas por VLAN, prioridad, EtherType, tramas sin etiqueta (STP, PVST+ con VLAN de origen 1, CGMP).'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md', points: ['2.1.b Layer 2 802.1Q trunk interfaces. Solo nombra el tema.'] },
  ],
};
