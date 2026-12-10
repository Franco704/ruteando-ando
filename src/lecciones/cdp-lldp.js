// Unidad 2, lección 8. Texto propio. Lo que dicen CDP y LLDP sale de las capturas cdp.pcap y lldp.minimal.pcap (tshark -V y -x);
// el funcionamiento general y los comandos no tienen fuente en la carpeta.
export const cdpLldp = {
  id: 'cdp-lldp',
  unidad: 2,
  title: 'CDP y LLDP: validar la documentación',
  keywords: 'cdp cisco discovery protocol lldp link layer discovery protocol vecinos neighbors tlv chassis id port id ttl documentacion diagrama 0x88cc 01:00:0c:cc:cc:cc',
  tldr: 'Cada switch y router puede anunciarle a su vecino directo quién es, qué modelo es y en qué puerto está. Con esos anuncios (CDP de Cisco o LLDP estándar) comprobás si el diagrama de la red dice la verdad. Y también se los lee cualquiera que esté enchufado.',
  goals: [
    'Explicar qué anuncian CDP y LLDP y hasta dónde llegan.',
    'Leer un anuncio CDP y uno LLDP en una captura.',
    'Usar la tabla de vecinos para validar un diagrama.',
    'Explicar qué información le regalan estos protocolos a un atacante.',
  ],
  body: `
<h2>El problema</h2>
<p>El diagrama dice que el puerto G0/24 de SW3 va al router de la sucursal. Nadie lo tocó en dos años… o eso dicen. Ir a mirar el cable no siempre es posible, y los diagramas envejecen rápido. Hace falta que los propios equipos digan <strong>quién está del otro lado de cada cable</strong>.</p>

<div class="note verificar sin-fuente"><p>El funcionamiento general de CDP y LLDP (cada cuánto anuncian, que no se reenvían, que vienen prendidos) no tiene fuente en la carpeta. Lo que sigue sobre los campos sale de las dos capturas.</p></div>

<h2>Cómo funciona</h2>
<p>Cada equipo manda periódicamente, por cada puerto, una trama con datos sobre sí mismo a una dirección multicast que los switches <strong>no reenvían</strong>: el anuncio solo llega al vecino del otro lado del cable. El vecino lo guarda durante el <strong>TTL</strong> que trae el anuncio; si deja de recibirlo, lo borra.</p>
<div class="table-wrap"><table>
  <thead><tr><th></th><th>CDP</th><th>LLDP</th></tr></thead>
  <tbody>
    <tr><td>Quién</td><td>Cisco (propietario)</td><td>Estándar de la IEEE, multifabricante</td></tr>
    <tr><td>Destino</td><td><code>01:00:0c:cc:cc:cc</code></td><td><code>01:80:c2:00:00:0e</code></td></tr>
    <tr><td>Encapsulado</td><td>802.3 con LLC/SNAP y el OUI de Cisco</td><td>DIX, EtherType <code>0x88cc</code></td></tr>
    <tr><td>Formato</td><td>Campos tipo-largo-valor</td><td>TLV: tipo-largo-valor; los tres primeros (chasis, puerto, TTL) son obligatorios</td></tr>
  </tbody>
</table></div>
<p>Como la información es del vecino <em>directo</em>, sirve para validar cada cable del diagrama: en cada puerto, ¿el vecino que anuncia es el que dice el plano?</p>

<h2>Las capturas</h2>
<h3>Un anuncio CDP</h3>
<p><code>cdp.pcap</code> (wiki de Wireshark) tiene una sola trama de 300 bytes. Decodificada:</p>
<pre>Destination: 01:00:0c:cc:cc:cc   (CDP/VTP/DTP/PAgP/UDLD)
Version: 1     TTL: <b>180 seconds</b>
Device ID:          <b>R1</b>
IP address:         <b>192.168.10.1</b>
Port ID:            <b>Ethernet0</b>
Capabilities:       Router: Yes   Switch: No
Software version:   <b>IOS (tm) 1600 Software (C1600-NY-L), Version 11.2(12)P</b>
                    Compiled Tue 03-Mar-98
Platform:           <b>cisco 1601</b></pre>
<p>Con una trama ya sabés el nombre del equipo, su IP de gestión, de qué puerto sale el cable, que es un router, el modelo exacto y la versión de software (de 1998). La misma dirección de destino la comparten otros protocolos de Cisco (VTP, DTP, PAgP).</p>

<h3>Un anuncio LLDP… con un error</h3>
<p><code>lldp.minimal.pcap</code> (64 bytes) muestra el formato TLV en crudo:</p>
<pre>01 80 c2 00 00 0e  00 04 96 1f a7 26  <b>88 cc</b>       <span class="c">destino, origen (Extreme Networks), EtherType LLDP</span>
<b>02 07</b> 04 00 04 96 1f a7 26                       <span class="c">TLV 1 chasis: subtipo MAC, 00:04:96:1f:a7:26</span>
<b>04 04</b> 05 31 2f 33                                <span class="c">TLV 2 puerto: subtipo nombre, "1/3"</span>
<b>06 02</b> 00 78                                      <span class="c">TLV 3 TTL: 120 segundos</span>
<b>06 02</b> 00 01   06 02 00 02   06 02 00 03          <span class="c">¡tres TTL más!</span>
00 00                                              <span class="c">fin del LLDPDU</span></pre>
<p>Cada TLV arranca con 2 bytes: 7 bits de tipo y 9 de largo. <code>02 07</code> es tipo 1 (0x02 &gt;&gt; 1) y largo 7. Wireshark marca el paquete como “Duplicate Time-To-Live TLV”: es una muestra hecha a propósito para probar cómo reacciona un analizador ante un anuncio mal formado. Un anuncio real tiene un solo TTL.</p>

<h2>Comandos</h2>
<div class="note verificar"><p>Los comandos de IOS no tienen fuente en la carpeta: probalos en Packet Tracer.</p></div>
<pre>SW1# <b>show cdp neighbors</b>              <span class="c">vecino, puerto local, capacidades, plataforma, puerto remoto</span>
SW1# show cdp neighbors detail       <span class="c">más: IP de gestión y versión de software</span>
SW1(config)# <b>lldp run</b>                  <span class="c">LLDP suele venir apagado en IOS</span>
SW1# <b>show lldp neighbors</b>
SW1(config)# interface g0/1
SW1(config-if)# no cdp enable          <span class="c">dejar de anunciar en ese puerto</span></pre>
<p>Filtros de Wireshark: <code>cdp</code>, <code>lldp</code>, <code>eth.dst == 01:00:0c:cc:cc:cc</code>.</p>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Un regalo para el reconocimiento.</strong> Cualquiera que enchufe una PC en un puerto de usuario y capture un minuto recibe el anuncio del switch: nombre, IP de gestión, modelo y versión exacta. Con la versión, busca vulnerabilidades conocidas. En puertos hacia usuarios o hacia Internet, CDP y LLDP van apagados.</li>
  <li><strong>Anuncios falsos.</strong> Nada autentica un anuncio. Un atacante puede hacerse pasar por un teléfono IP para que el switch lo ponga en la VLAN de voz, o llenar la tabla de vecinos con basura. Un TLV mal formado, como el de la captura, también puede romper un equipo con un analizador débil.</li>
  <li><strong>Inventario gratis.</strong> Del lado defensivo, la tabla de vecinos de todos los switches arma el mapa real de la red. Un vecino que no está en el inventario es un equipo para ir a buscar.</li>
</ul>
<div class="note verificar sin-fuente"><p>Los ataques de suplantación con CDP o LLDP no tienen fuente en la carpeta.</p></div>

<h2>Para leer más</h2>
<p>CDP es propietario de Cisco y LLDP es IEEE 802.1AB; ninguno de los dos está en la carpeta. El temario CCNA (2.3) los pide para validar la documentación de la red.</p>
`,
  quiz: [
    { q: '¿Hasta dónde llega un anuncio CDP o LLDP?', o: ['A toda la VLAN', 'Solo al vecino directo, del otro lado del cable', 'A toda la red', 'Hasta el router'], a: 1,
      e: 'Va a una dirección multicast que los switches no reenvían: por eso sirve para saber qué hay en cada cable.' },
    { q: 'En cdp.pcap, ¿qué tipo de equipo anuncia y en qué puerto?', o: ['Un switch, en G0/1', 'Un router (R1, cisco 1601), en Ethernet0', 'Un teléfono IP', 'Un AP'], a: 1,
      e: 'Capabilities: Router; Device ID R1; Port ID Ethernet0; Platform cisco 1601.' },
    { q: '¿Qué EtherType usa LLDP?', o: ['0x0800', '0x88cc', '0x8100', 'Ninguno: usa LLC'], a: 1,
      e: 'LLDP va en una trama DIX con 0x88cc. CDP, en cambio, va en 802.3 con LLC/SNAP.' },
    { q: 'Un TLV de LLDP empieza con <code>04 04</code>. ¿Qué es?', o: ['Tipo 4, largo 4', 'Tipo 2 (puerto), largo 4', 'Tipo 1 (chasis), largo 8', 'El TTL'], a: 1,
      e: 'Los primeros 7 bits son el tipo: 0x04 >> 1 = 2 (Port ID). Los 9 siguientes, el largo: 4.' },
    { q: 'El diagrama dice que G0/24 de SW3 va al router de la sucursal, y show cdp neighbors muestra en G0/24 un switch llamado SW-DEPOSITO. ¿Qué hacés?', o: ['Nada: el diagrama manda', 'Actualizar el diagrama o investigar el cambio: el vecino real es otro', 'Apagar CDP', 'Reiniciar SW3'], a: 1,
      e: 'Para eso sirve CDP en el temario: validar la documentación contra lo que los equipos ven.' },
    { q: '¿Por qué conviene apagar CDP en los puertos de usuario?', o: ['Porque consume mucho ancho de banda', 'Porque le da a cualquiera que capture el nombre, la IP de gestión, el modelo y la versión de software del switch', 'Porque rompe STP', 'Porque es incompatible con LLDP'], a: 1,
      e: 'Es información de reconocimiento lista para buscar vulnerabilidades.' },
  ],
  sources: [
    { title: 'Captura cdp.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/cdp.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Decodificación con tshark -V: destino, TTL 180, Device ID, dirección, puerto, capacidades, versión de software y plataforma.'] },
    { title: 'Captura lldp.minimal.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/lldp.minimal.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Bytes con tshark -x y decodificación con -V: TLV de chasis, puerto, TTL y los TTL duplicados.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md', points: ['2.3 Validate the accuracy of network documentation using CDP and LLDP. Solo nombra el tema.'] },
  ],
};
