// Unidad 11, lección 2. Adaptado de Peterson y Davie, §2.7 (bandas sin licencia, 802.11 a/b/g/n/ac/ax, tasas variables,
// CSMA/CA, nodo oculto y expuesto, RTS/CTS, ACK, AP y sistema de distribución, sondeo activo y pasivo, cuatro direcciones;
// CC BY 4.0). Cisco Campus LAN and WLAN Design Guide (2020): modelos centralizado/FlexConnect/embebido, RRM (TPC, DCA,
// CHDM), Band Select (5 GHz con hasta 8 veces más espectro, 2,4 GHz se oye 1,5 veces más lejos), DBS, CleanAir,
// WPA2/WPA3/OWE/PMF, invitados, AP intrusos y wIPS: solo resumida. Captura: traza
// carioca_Iphone_association_selected_packets_only de Kurose y Ross (se enlaza), leída con tshark. Canales 1/6/11 y las
// generaciones Wi-Fi 4/5/6 no tienen fuente en la carpeta.
export const wlan = {
  id: 'wlan',
  unidad: 11,
  title: 'Redes inalámbricas: RF, canales y seguridad',
  keywords: 'wifi wi-fi 802.11 wlan inalambrica ap access point controladora wlc capwap flexconnect ssid bssid beacon probe request probe response asociacion autenticacion 2.4 ghz 5 ghz canal canales superpuestos interferencia csma/ca nodo oculto rts cts rrm dca tpc band select wpa2 wpa3 sae psk 802.1x eap 4-way handshake eapol pmf owe invitados rogue ap evil twin deauth',
  tldr: 'Wi-Fi comparte el aire: todos los equipos de un canal hablan por turnos (CSMA/CA, con un ACK por trama porque no pueden detectar colisiones). Diseñar una WLAN es repartir canales para que los AP vecinos no se pisen, ajustar la potencia y preferir 5 GHz, que tiene mucho más espectro. Un cliente encuentra los AP por beacons o sondeos, se asocia y, con WPA2 o WPA3, arma las claves con el saludo de cuatro mensajes. En una empresa, la autenticación va por 802.1X contra un RADIUS.',
  goals: [
    'Explicar por qué 802.11 evita colisiones en vez de detectarlas, y el problema del nodo oculto.',
    'Comparar 2,4 GHz y 5 GHz y explicar por qué los AP vecinos usan canales distintos.',
    'Seguir en una captura cómo un teléfono encuentra un AP, se asocia y arma las claves.',
    'Elegir la seguridad de cada red: empleados, equipos sin usuario e invitados.',
  ],
  body: `
<h2>El problema</h2>
<p>En un cable cada equipo tiene su medio; en el aire, todos los de un mismo canal comparten uno, sin cables que marquen quién está en la red. Hay que decidir cuántos AP poner y dónde, en qué canal y con cuánta potencia cada uno, cómo un teléfono que camina por el edificio pasa de un AP a otro, y cómo se evita que el vecino, que recibe las mismas ondas, lea o inyecte tráfico.</p>

<h2>Cómo funciona</h2>
<h3>Bandas, canales y tasas</h3>
<p>Peterson y Davie lo resumen así: el espectro se reparte por frecuencia y por espacio. Wi-Fi usa bandas <strong>sin licencia</strong> (2,4 GHz y 5 GHz), donde cualquiera puede transmitir respetando un límite de potencia, y la potencia es lo que limita el alcance. Cada banda se divide en <strong>canales</strong>; cada AP trabaja en uno, normalmente distinto del de sus vecinos. Las versiones de 802.11 fueron subiendo la tasa: b (11 Mbps en 2,4 GHz), a (54 Mbps en 5 GHz con OFDM), g (54 Mbps en 2,4 GHz), n y ac (150 a 450 Mbps por equipo, con varias antenas, MIMO, y canales más anchos) y ax. Cada estándar admite también tasas más bajas: con ruido, el equipo baja la tasa para decodificar mejor.</p>
<p>La guía de Cisco compara las dos bandas: 5 GHz tiene hasta <strong>8 veces más espectro</strong> que 2,4 GHz, pero 2,4 GHz se oye hasta <strong>1,5 veces más lejos</strong> con la misma potencia. Por eso recomienda empujar a los clientes de doble banda hacia 5 GHz (<em>Band Select</em>: el AP tarda en contestar los sondeos de 2,4 GHz). La analogía de la guía para los canales es una autopista: cada canal es un carril y solo rinde si no se superpone con otro. Juntar canales (40, 80 o 160 MHz) da más velocidad a un cliente, pero deja menos carriles para los demás AP.</p>
<div class="note verificar sin-fuente"><p>Que en 2,4 GHz los canales que no se superponen sean solo el 1, el 6 y el 11 (con canales de 20 MHz en América), y los nombres comerciales Wi-Fi 4, 5 y 6 para n, ac y ax, no tienen fuente en la carpeta.</p></div>

<h3>Evitar colisiones</h3>
<p>Un equipo inalámbrico no puede escuchar mientras transmite (su propia señal tapa todo) y no siempre oye a los demás. En el ejemplo de Peterson y Davie, A y C llegan a B pero no se oyen entre sí: si los dos le transmiten a B a la vez, las tramas chocan en B y ninguno se entera. Son <strong>nodos ocultos</strong>. Por eso 802.11 usa <strong>CSMA/CA</strong>: escucha antes de transmitir, el receptor confirma <strong>cada trama con un ACK</strong> (sin ACK, se reintenta) y, opcionalmente, el emisor reserva el canal con un <strong>RTS</strong> corto que el receptor contesta con un <strong>CTS</strong>: los nodos ocultos no oyen el RTS, pero sí el CTS, y se callan por el tiempo que anuncia. Si dos RTS chocan, cada uno espera un tiempo al azar, como en Ethernet.</p>

<h3>AP, asociación y roaming</h3>
<p>Casi todas las WLAN tienen <strong>AP</strong> unidos por un <strong>sistema de distribución</strong> (normalmente, la LAN cableada). Cada cliente se asocia a un AP. Para encontrarlo hay dos formas: <strong>sondeo activo</strong> (el cliente manda un <em>Probe Request</em> y los AP al alcance contestan con un <em>Probe Response</em>) y <strong>pasivo</strong> (los AP mandan <em>beacons</em> periódicos con sus datos). Después vienen <em>Authentication</em> y <em>Association Request/Response</em>. Cuando el cliente se aleja y la señal cae, repite el proceso con otro AP: es el roaming. La trama 802.11 tiene hasta <strong>cuatro direcciones</strong>, porque el que transmite por el aire no siempre es el origen real.</p>

<h3>Cómo se arma una WLAN de empresa</h3>
<p>Con decenas de AP, nadie los configura uno por uno. La guía describe tres modelos:</p>
<ul>
  <li><strong>Centralizado (modo local)</strong>: los AP mandan todo el tráfico de los clientes por un túnel CAPWAP a una <strong>controladora</strong> (WLC). La VLAN de los clientes existe solo en la controladora y el roaming entre pisos o edificios es transparente. La guía lo recomienda para sitios grandes: con más de 100 AP, si hay centro de datos o capa de distribución, o si la controladora compartida queda a más de 100 ms.</li>
  <li><strong>FlexConnect</strong>: para sucursales chicas. La controladora está en la casa central y los AP sacan el tráfico localmente por un trunk 802.1Q; por el WAN viaja solo el control.</li>
  <li><strong>Controladora embebida</strong> en uno de los AP, para sitios chicos sin equipo aparte.</li>
</ul>
<p>La controladora además administra la radio (<strong>RRM</strong>): mide señal propia, interferencia de otras redes, ruido y carga, y reparte canales (<em>DCA</em>), baja o sube la potencia de cada AP (<em>TPC</em>) y avisa de huecos de cobertura. Lo que no es Wi-Fi también interfiere: microondas, auriculares Bluetooth, cámaras inalámbricas. Para el AP es solo ruido; equipos como CleanAir lo identifican y mueven al AP de canal.</p>

<h3>Seguridad</h3>
<div class="table-wrap"><table>
  <tr><th>Red</th><th>Qué usar según la guía</th></tr>
  <tr><td>Empleados</td><td><strong>WPA2 con AES-CCMP y 802.1X</strong> (WPA2-Enterprise), mejor <strong>WPA3</strong>. El cliente se autentica con EAP (PEAP con usuario y clave, EAP-TLS con certificado) contra un servidor RADIUS, que puede consultar el directorio de la empresa. Servidores AAA redundantes.</td></tr>
  <tr><td>Equipos sin usuario, casa</td><td>Clave compartida (PSK, WPA2-Personal). Si un equipo se pierde o alguien se va, hay que cambiarla en todos. WPA3-Personal usa SAE, que resiste el ataque de diccionario fuera de línea.</td></tr>
  <tr><td>Invitados</td><td>Una red aparte que termina <strong>fuera del firewall</strong>, solo con salida a Internet, muchas veces con portal cautivo. Si es abierta, OWE al menos cifra el aire sin pedir clave.</td></tr>
  <tr><td>Nunca</td><td>WEP ni WPA original: tienen vulnerabilidades conocidas.</td></tr>
</table></div>
<p>WPA2 no protege las tramas de administración (como las de desautenticación); <strong>PMF</strong> (<em>Protected Management Frames</em>) sí, si el cliente lo soporta.</p>

<h2>La captura</h2>
<p>La traza <code>carioca_Iphone_association_selected_packets_only</code> de Kurose y Ross se tomó en modo monitor, con la radio de la placa en el canal 40. Tiene 5001 tramas 802.11 y ninguna IP: en una red cifrada, sin la clave, todo lo que no es administración es <code>Data</code> opaco. Lo que se ve:</p>
<pre>Beacons de "carioca"   38:94:ed:4c:14:d7   canal 40 (5200 MHz)   −57 dBm   cada 104 TU
                       38:94:ed:48:b8:04   canal 40              −64 dBm   cada 100 TU
                       38:94:ed:4c:14:6b   canal 40              −81 dBm   cada 104 TU
RSN: AKM PSK, cifrado AES (CCM)        <span class="c">WPA2-Personal</span>

 775  10,695 s  iPhone → b8:04   Disassociate
 943  13,800 s  iPhone → todos   Probe Request, SSID="carioca"
 944–948        los tres AP      Probe Response
 951  13,815 s  iPhone → b8:04   Authentication (Open System)
 953            b8:04 → iPhone   Authentication
 955  13,819 s  iPhone → b8:04   Association Request
 958  13,821 s  b8:04 → iPhone   Association Response
 961–962        RTS / CTS
 963–971        EAPOL Key, mensajes 1 a 4 de 4     <span class="c">el saludo de cuatro mensajes</span>
 971  13,831 s  fin: el iPhone ya puede mandar datos cifrados</pre>
<ul>
  <li><strong>Tres AP, un SSID.</strong> Son los AP de una misma red (el SSID es el nombre de la red; el BSSID, la MAC de cada AP). Están los tres en el canal 40: se reparten el aire entre ellos.</li>
  <li><strong>Sondeo activo completo</strong>, del Probe Request al último EAPOL, en 31 ms. Cada trama unicast lleva su <code>Acknowledgement</code>: el ACK de CSMA/CA.</li>
  <li><strong>El iPhone eligió b8:04, no el de −57 dBm.</strong> La potencia de la tabla la midió la placa que capturó, no el iPhone: desde donde está el teléfono, el mejor puede ser otro.</li>
  <li><strong>Authentication no es la clave.</strong> Las dos tramas de <em>Authentication</em> dicen “Open System”: son un trámite abierto de 802.11; la autenticación de verdad, con PSK, es el saludo EAPOL. Con 802.1X, entre la asociación y el EAPOL aparecería el diálogo EAP con el RADIUS.</li>
</ul>

<h2>Comandos</h2>
<pre><span class="c"># Linux: qué redes se ven y en qué canal</span>
nmcli dev wifi list
iw dev wlan0 link                        <span class="c">AP actual, frecuencia, señal, tasa</span>
<span class="c"># Wireshark</span>
wlan.fc.type_subtype == 8                <span class="c">beacons</span>
wlan.fc.type_subtype in {0 1 4 5 11}     <span class="c">asociación, sondeo y autenticación</span>
eapol                                    <span class="c">el saludo de cuatro mensajes</span>
<span class="c"># Controladora Cisco 9800 (de la guía)</span>
ap dot11 5ghz rrm dca restart            <span class="c">recalcular los canales después de instalar los AP</span></pre>
<div class="note verificar sin-fuente"><p><code>nmcli</code> e <code>iw</code> no tienen fuente en la carpeta; el filtro de beacons sale del laboratorio 802.11 de Kurose y Ross y el comando de DCA, de la guía de Cisco.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>AP intrusos.</strong> La guía llama así a cualquier equipo que no es de la organización y usa su espectro. Los peligrosos: un AP con el mismo SSID que el de la empresa (un señuelo), un AP enchufado a la red cableada por un empleado, y redes ad hoc. Se detectan escaneando el aire y se confirman rastreando en qué puerto del switch está conectado.</li>
  <li><strong>Ataques que se ven en el aire.</strong> Las alarmas del wIPS que lista la guía son las de los ataques de negación de servicio con tramas de administración: inundación de autenticaciones, de asociaciones, de sondeos y de desautenticaciones, y EAPOL-Logoff falsos. Sin PMF, cualquiera puede mandar una desautenticación en nombre del AP.</li>
  <li><strong>El saludo de cuatro mensajes es material de ataque.</strong> Quien captura los mensajes 1 y 2 de una red WPA2-PSK, como en esta traza, puede probar claves fuera de línea, sin tocar la red. Por eso, claves largas, WPA3-SAE o 802.1X.</li>
  <li><strong>Invitados afuera.</strong> Una red de invitados que llega a la red interna es una puerta abierta: termina fuera del firewall.</li>
</ul>

<h2>Para leer más</h2>
<ul>
  <li>Peterson y Davie, §2.7 “Wireless Networks”.</li>
  <li>Cisco, <em>Campus LAN and Wireless LAN Design Guide</em>: “Wireless design models”, “Radio Resource Management”, “Band Select”, “Secure WLANs”, “Rogue device detection”.</li>
  <li>Laboratorio 802.11 de Kurose y Ross, con su traza para responder sin capturar (<a href="https://gaia.cs.umass.edu/kurose_ross/wireshark.php" target="_blank" rel="noopener">gaia.cs.umass.edu</a>).</li>
</ul>
`,
  quiz: [
    { q: '¿Por qué 802.11 confirma cada trama con un ACK?', o: ['Para medir la velocidad', 'Porque un equipo no puede detectar una colisión mientras transmite, y por los nodos ocultos', 'Para cifrar', 'Porque lo pide TCP'], a: 1,
      e: 'Si no llega el ACK, el emisor reintenta. CSMA/CA evita; no detecta.' },
    { q: 'A y C llegan a B pero no se oyen entre sí. ¿Qué ayuda a que no choquen en B?', o: ['Subir la potencia de B', 'RTS/CTS: C no oye el RTS de A, pero sí el CTS de B', 'Cambiar el SSID', 'WPA3'], a: 1,
      e: 'Es el problema del nodo oculto de Peterson y Davie.' },
    { q: 'Según la guía de Cisco, ¿por qué conviene llevar a los clientes a 5 GHz?', o: ['Porque llega más lejos', 'Porque tiene hasta 8 veces más espectro, con más canales que no se pisan', 'Porque no tiene interferencia', 'Porque no necesita AP'], a: 1,
      e: '2,4 GHz llega más lejos, pero hay pocos canales y mucha interferencia.' },
    { q: 'Juntar canales para un AP (80 MHz en vez de 20 MHz), ¿qué costo tiene?', o: ['Ninguno', 'Quedan menos canales independientes para los demás AP y crece la interferencia entre ellos', 'Baja la seguridad', 'Desactiva el roaming'], a: 1,
      e: 'Por eso la guía recomienda que el ancho lo elija la controladora según los clientes (DBS).' },
    { q: 'En la traza, ¿qué hace el iPhone justo después de la Association Response?', o: ['Manda DHCP', 'El saludo de cuatro mensajes EAPOL con el AP, para armar las claves de WPA2', 'Un Probe Request', 'Nada'], a: 1,
      e: 'Recién después del mensaje 4 puede mandar datos cifrados.' },
    { q: 'Una sucursal chica con tres AP y la controladora en la casa central. ¿Qué modelo propone la guía?', o: ['Centralizado con túnel de todo el tráfico', 'FlexConnect: los AP sacan el tráfico local y por el WAN viaja solo el control', 'Una controladora por AP', 'Sin controladora ni administración'], a: 1,
      e: 'El centralizado conviene en sitios grandes o con controladora local.' },
    { q: '¿Qué seguridad corresponde a la red de empleados de una empresa?', o: ['Red abierta', 'WEP', 'WPA2 o WPA3 con 802.1X contra un RADIUS', 'Una sola PSK para todos'], a: 2,
      e: 'Cada uno con su usuario o certificado; la PSK queda para equipos sin usuario.' },
    { q: 'Sin PMF, ¿qué puede hacer un atacante cerca del edificio?', o: ['Nada', 'Mandar desautenticaciones falsas en nombre del AP y desconectar clientes', 'Leer el tráfico WPA2 sin la clave', 'Cambiar el canal del AP'], a: 1,
      e: 'Las tramas de administración van sin protección en WPA2 si no hay PMF.' },
  ],
  sources: [
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/direct_wireless.md', url: 'https://book.systemsapproach.org/direct/wireless.html',
      points: ['§2.7.1: bandas sin licencia, potencia y alcance. §2.7.2: versiones de 802.11 y tasas, CSMA/CA, nodo oculto y expuesto, RTS/CTS, ACK, sistema de distribución, sondeo activo y pasivo, cuatro direcciones, seguridad. Adaptado con atribución; CC BY 4.0.'] },
    { title: 'Cisco, Campus LAN and Wireless LAN Design Guide (2020)', ref: '60-semisenior/diseno/cisco-campus-lan-wlan-design-guide.md', url: 'https://www.cisco.com/c/en/us/td/docs/solutions/CVD/Campus/cisco-campus-lan-wlan-design-guide.html',
      points: ['“Wireless design models”: centralizado, FlexConnect, embebido; criterios de 100 AP y 100 ms. “RRM”: TPC, DCA, CHDM. “Band Select”, “DBS”, “CleanAir”.', '“Secure WLANs”: WPA2-Enterprise, WPA3-SAE, OWE, PEAP y EAP-TLS, PMF, PSK, invitados fuera del firewall. “wIPS” y “Rogue device detection”. Solo resumido (© Cisco).'] },
    { title: 'J. Kurose y K. Ross, Wireshark Lab: 802.11 WiFi v9 y la traza carioca_Iphone_association_selected_packets_only', ref: '40-trafico/kurose-labs/trazas/carioca_Iphone_association_selected_packets_only.md', url: 'https://gaia.cs.umass.edu/kurose_ross/wireshark.php',
      points: ['Beacons (canal, intervalo, RSN), paquetes 775 y 943 a 971 leídos con tshark. El filtro de beacons sale del laboratorio. La traza se enlaza.'] },
  ],
};
