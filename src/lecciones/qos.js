// Unidad 11, lección 3. RFC 2474 (campo DS, DSCP de 6 bits, Default 000000, Class Selector xxx000 y precedencia IP, §7.1
// marcas en el borde) y RFC 2475 (dominio DS, nodos de borde e interiores, clasificadores BA y MF, perfil con token
// bucket, medidor, marcador, conformador y descartador, marcar cerca del origen) resumidas. Adaptado de Peterson y Davie
// §6.5 (aplicaciones elásticas y de tiempo real, IntServ frente a DiffServ, EF con límite de tasa en el borde, AF con
// RIO/WRED, WFQ con pesos: 1/(1+4) = 20 %; CC BY 4.0). Cisco Campus Design Guide: encolado en los uplinks
// sobresuscritos. Captura: llamadas VoIP de The Ultimate PCAP (paquetes 13040–19525), leídas con tshark.
// EF = 46 (RFC 3246), AFxy (RFC 2597) y la tabla de clases de RFC 4594 no están en la carpeta. Lab propio.
export const qos = {
  id: 'qos',
  unidad: 11,
  title: 'QoS: DiffServ y DSCP',
  keywords: 'qos calidad de servicio diffserv servicios diferenciados intserv rsvp dscp campo ds tos traffic class precedencia ip class selector cs6 ef expedited forwarding af assured forwarding phb per hop behavior clasificacion marcado cola prioridad llq cbwfq wfq wred red policing shaping token bucket frontera de confianza trust boundary voz rtp jitter retardo perdida class-map policy-map service-policy',
  tldr: 'QoS no agrega ancho de banda: decide quién espera y quién se descarta cuando un enlace se llena. Con DiffServ, el borde de la red clasifica cada paquete y le pone una marca de 6 bits en la cabecera IP (el DSCP); cada router mira solo esa marca y aplica un comportamiento: EF (46) para la voz, a una cola de prioridad con límite; AF para datos importantes, con ancho de banda reservado; el resto, best effort. Las marcas que vienen de afuera no se creen: se reescriben en el borde.',
  goals: [
    'Explicar qué problema resuelve QoS y cuándo actúa (solo con congestión).',
    'Leer el campo DS de una cabecera IP y pasar de DSCP a nombre y a la vieja precedencia.',
    'Ubicar clasificación, marcado, policing, shaping y encolado en un dominio DiffServ.',
    'Configurar en Packet Tracer una política que proteja la voz en un enlace lento.',
  ],
  body: `
<h2>El problema</h2>
<p>Una llamada de voz manda un paquete chico cada 20 ms y necesita que lleguen a tiempo; una copia de respaldo manda todo lo que puede y no le importa esperar. Cuando los dos comparten un uplink sobresuscrito o un enlace WAN lento, la cola de salida del router se llena: el respaldo no lo nota, pero la voz se corta. QoS no hace más ancho el enlace: decide <strong>quién pasa primero y quién se descarta</strong> cuando no entra todo. Sin congestión, no hace nada.</p>

<h2>Cómo funciona</h2>
<h3>Qué necesita cada aplicación</h3>
<p>Peterson y Davie separan las aplicaciones <strong>elásticas</strong> (web, correo, SSH, transferencias: funcionan aunque haya demora, solo que más lento) de las de <strong>tiempo real</strong>. Una aplicación de audio reproduce cada muestra en un momento fijo (el <em>punto de reproducción</em>) y guarda en un buffer lo que llega antes; lo que llega tarde no sirve. Por eso a la voz le importan el <strong>retardo</strong>, su <strong>variación</strong> (jitter, que obliga a agrandar el buffer) y la <strong>pérdida</strong>. Algunas aplicaciones de tiempo real toleran perder una muestra (la voz se interpola) y otras no (la orden de frenar a un robot).</p>

<h3>IntServ y DiffServ</h3>
<p>Hubo dos caminos. <strong>IntServ</strong> reserva recursos por flujo, con RSVP: cada router guarda estado de cada conversación y no escala. <strong>DiffServ</strong>, el que se usa, trabaja con pocas <strong>clases</strong>: el paquete lleva su clase escrita en la cabecera y cada router la mira y aplica un <strong>comportamiento por salto</strong> (PHB). Ningún router guarda estado por flujo.</p>

<h3>El campo DS</h3>
<p>RFC 2474 redefine el viejo byte ToS de IPv4 (y el Traffic Class de IPv6): los 6 bits altos son el <strong>DSCP</strong> y los 2 bajos quedan para ECN. Con 6 bits hay 64 valores. Los que más se ven:</p>
<div class="table-wrap"><table>
  <tr><th>Nombre</th><th>DSCP</th><th>Bits</th><th>Para qué</th></tr>
  <tr><td>Default (DF)</td><td>0</td><td>000000</td><td>Best effort. Lo que no tiene otra marca (RFC 2474 §4.1)</td></tr>
  <tr><td>CS1 a CS7</td><td>8 × n</td><td>xxx000</td><td>Class Selector: compatibles con la vieja precedencia IP. CS6 y CS7 deben salir antes que el tráfico común: es el tráfico de ruteo (§4.2.2.2)</td></tr>
  <tr><td>EF</td><td>46</td><td>101110</td><td>Expedited Forwarding: poco retardo y poca pérdida. La voz</td></tr>
  <tr><td>AFxy</td><td>8x + 2y</td><td>xxxyy0</td><td>Assured Forwarding: x = cola (1 a 4), y = precedencia de descarte (1 a 3). AF41 = 34, AF31 = 26, AF21 = 18</td></tr>
</table></div>
<p>Un equipo viejo que solo mira la precedencia (los 3 bits altos) ve en AF31 (011010) una precedencia 3, igual que en CS3 (011000): RFC 2474 lo pone como ejemplo de compatibilidad.</p>
<div class="note verificar sin-fuente"><p>EF = 46 (RFC 3246), los valores AF (RFC 2597) y la asignación de aplicaciones a clases (RFC 4594) no están en la carpeta. EF = 46 coincide con lo que decodifica Wireshark en la captura de abajo; Peterson y Davie describen AF como 12 valores: cuatro colas con tres precedencias de descarte.</p></div>

<h3>El dominio DiffServ: borde e interior</h3>
<p>RFC 2475 llama <strong>dominio DS</strong> a una red con una misma política. Los <strong>nodos de borde</strong> hacen el trabajo pesado; los <strong>interiores</strong> solo miran el DSCP:</p>
<pre>             ┌─ medidor ─┐
paquete → clasificador → marcador → conformador / descartador → sale con su DSCP</pre>
<ul>
  <li><strong>Clasificador</strong>: elige los paquetes. El <em>BA</em> mira solo el DSCP (lo que hace el interior); el <em>MF</em> mira varios campos: direcciones, protocolo, puertos, interfaz de entrada (lo que hace el borde).</li>
  <li><strong>Medidor</strong>: compara el tráfico con un <strong>perfil</strong>, por ejemplo un <em>token bucket</em> de tasa r y ráfaga b. Lo que entra en el perfil está “dentro”; lo que se pasa, “fuera”.</li>
  <li><strong>Marcador</strong>: escribe el DSCP. Si cambia uno que ya venía, <em>remarca</em>.</li>
  <li><strong>Conformador</strong> (<em>shaping</em>): demora lo que se pasa hasta que entra en el perfil. Suaviza, pero agrega retardo y necesita buffer.</li>
  <li><strong>Descartador</strong> (<em>policing</em>): tira lo que se pasa. Es un conformador sin buffer.</li>
</ul>
<p>Conviene marcar <strong>cerca del origen</strong>: el switch de acceso donde está el teléfono, o el propio teléfono. Y como cualquiera puede poner cualquier marca, en el límite donde se deja de confiar (la <strong>frontera de confianza</strong>) se reescribe lo que venga.</p>

<h3>Qué hace el router con cada clase</h3>
<ul>
  <li><strong>EF → cola de prioridad estricta, con límite.</strong> Peterson y Davie explican el truco: un router solo puede garantizar poco retardo a EF si lo que llega de EF es menos de lo que puede mandar, así que el borde limita la tasa de EF. Si la prioridad no tiene límite, una avalancha de EF deja sin salida a todo lo demás, incluido el ruteo.</li>
  <li><strong>AF → colas con ancho de banda reservado</strong>, repartido con pesos (WFQ). En el ejemplo del libro, una cola premium con peso 1 y una best effort con peso 4 le reservan a la premium 1 / (1 + 4) = 20 % del enlace; si la premium usa 10 %, vuela; si usa 30 %, está peor que la best effort. Lo que una clase no usa lo aprovechan las otras.</li>
  <li><strong>Descarte dentro de una clase AF → WRED.</strong> Antes de que la cola se llene, se descartan al azar primero los de precedencia alta (AF13 antes que AF11): es la idea de RIO, con una curva de descarte para lo “fuera del perfil” y otra para lo “dentro”. A TCP le sirve: baja su ventana antes de que se pierda todo junto.</li>
  <li><strong>Default → lo que queda</strong>, pero sin dejarlo morir de hambre (RFC 2474 §4.1).</li>
</ul>
<p>En el campus, la guía de Cisco recomienda encolar justamente en los uplinks sobresuscritos de la lección anterior: los buffers del switch son finitos y, en una ráfaga, la voz tiene que pasar primero.</p>

<h2>La captura</h2>
<p>The Ultimate PCAP tiene tres llamadas telefónicas por SIP entre una conexión hogareña (<code>84.146.135.221</code>, detrás de PPPoE) y el proveedor (<code>217.0.21.65</code> para SIP, <code>217.0.5.215</code> para la voz). El paquete 13052, de voz del proveedor hacia el cliente:</p>
<pre>Ethernet + 802.1Q + PPPoE + PPP                       226 bytes en total
IPv4      217.0.5.215 → 84.146.135.221
          Differentiated Services Field: 0xb8 (DSCP: EF, ECN: Not-ECT)
          1011 10.. = DSCP: Expedited Forwarding (46)
UDP       5690 → 7078, largo 180
RTP       Payload type: ITU-T G.711 PCMA (8)              <span class="c">160 bytes de voz cada 20 ms</span></pre>
<ul>
  <li><strong>0xb8 = 10111000</strong>: los 6 bits altos son 101110 = 46 (EF) y los 2 bajos, ECN en 0.</li>
  <li><strong>La marca va en un solo sentido.</strong> Todo lo que manda el proveedor (los 3215 paquetes de voz y los INVITE, ACK y BYE de SIP) va con EF. Lo que manda el cliente, voz incluida, va con DSCP 0: el equipo de la casa no marca. Si la red del proveedor quiere tratarlo como voz, tiene que clasificarlo en su borde con un clasificador MF (direcciones y puertos), no con la marca.</li>
  <li><strong>La cuenta de la voz</strong>: 160 bytes cada 20 ms son 64 kbit/s de audio, pero por el cable viajan 226 bytes cada 20 ms, unos 90 kbit/s: el 30 % son cabeceras. Es lo que hay que reservar por llamada.</li>
  <li><strong>Otras marcas en la misma captura</strong>: VRRP, GLBP y BFD van con 48 (CS6), y HSRPv2 sobre IPv6 con 56 (CS7). Es el tráfico de control que RFC 2474 pide no hacer esperar.</li>
</ul>

<h2>Comandos</h2>
<pre><span class="c"># IOS: QoS modular (clase → política → interfaz)</span>
class-map match-all VOZ
 match ip dscp ef
policy-map WAN-SALIDA
 class VOZ
  priority 256                       <span class="c">cola de prioridad con límite en kbit/s</span>
 class class-default
  fair-queue
interface s0/0/0
 service-policy output WAN-SALIDA
show policy-map interface s0/0/0     <span class="c">paquetes por clase, descartes, cola</span>
<span class="c"># Linux: marcar y mirar</span>
ping -Q 0xb8 10.0.0.1                <span class="c">ICMP con el byte DS en 0xb8 (EF)</span>
tcpdump -v -n 'ip[1] &amp; 0xfc == 0xb8'   <span class="c">solo lo marcado EF</span>
<span class="c"># Wireshark</span>
ip.dsfield.dscp == 46</pre>
<div class="note verificar"><p>Los comandos de IOS no tienen fuente en la carpeta: el lab de abajo los prueba en Packet Tracer. <code>ping -Q</code> y el filtro de <code>tcpdump</code> tampoco (comprobalos con <code>man</code>); el campo <code>ip.dsfield.dscp</code> es el que usa Wireshark en la captura.</p></div>

<!--lab-->

<!--juegos-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Robo de servicio.</strong> RFC 2474 (§7.1) lo plantea: si un equipo puede marcar su tráfico como EF y la red le cree, consigue un servicio mejor; si lo hace en volumen, deja sin servicio a los demás. La defensa es la frontera de confianza: los nodos de borde reescriben las marcas y limitan la tasa de cada clase. Una PC de usuario que manda EF es una anomalía para mirar.</li>
  <li><strong>La marca no está protegida.</strong> IPsec no incluye el campo DS en sus cálculos (RFC 2474 §7.2): se puede cambiar en el camino sin que nadie lo note. Un túnel copia la marca a la cabecera exterior, y con ella deja ver qué clase de tráfico va adentro aunque esté cifrado.</li>
  <li><strong>QoS también es defensa.</strong> Una política que garantiza el tráfico de ruteo (CS6) y de administración mantiene la red manejable durante un ataque de volumen; la clase best effort se lleva el golpe.</li>
</ul>

<h2>RFC y repaso</h2>
<ul>
  <li><a href="https://www.rfc-editor.org/rfc/rfc2474" target="_blank" rel="noopener">RFC 2474</a>, el campo DS: §3 (formato), §4 (Default y Class Selector), §6 (los 64 valores en tres grupos) y §7 (seguridad).</li>
  <li><a href="https://www.rfc-editor.org/rfc/rfc2475" target="_blank" rel="noopener">RFC 2475</a>, la arquitectura: §2.1 (dominio, borde e interior) y §2.3 (clasificadores, perfiles y acondicionadores).</li>
  <li>Peterson y Davie, §6.5 “Quality of Service”.</li>
</ul>
`,
  lab: {
    titulo: 'La voz primero en un enlace WAN lento (Packet Tracer)',
    herramienta: 'Packet Tracer',
    verificar: true,
    enunciado: `<p>Una sucursal sale a la casa central por un enlace serial lento. Por ahí pasan los “teléfonos” (simulados con una PC en la VLAN de voz) y los datos. Clasificás la voz en el borde por su red de origen, la marcás EF, y en la salida del enlace le das una cola de prioridad con límite. Después mirás los contadores de cada clase.</p>`,
    topologia: `PC-Voz (10.1.10.10)   PC-Datos (10.1.20.10)
        \\                 /
         SW1 (VLAN 10 voz, VLAN 20 datos)
          │ trunk
         R1  G0/0.10 10.1.10.1 · G0/0.20 10.1.20.1
          │ S0/0/0 10.0.0.1/30  (enlace lento)
         R2  S0/0/0 10.0.0.2/30
          │ G0/0 10.2.0.1/24
       Server (10.2.0.10)`,
    pasos: [
      { titulo: 'La red sin QoS', html: `<p>Armá las VLAN, el router-on-a-stick en R1, el enlace serial y rutas estáticas (o OSPF) para que PC-Voz y PC-Datos lleguen al Server. Comprobalo con ping. Bajale el ancho de banda declarado al serial para que las cuentas de la política sean chicas:</p>
<pre>R1(config)# interface s0/0/0
R1(config-if)# bandwidth 512</pre>` },
      { titulo: 'Clasificar y marcar en el borde', html: `<p>La voz se reconoce por su red de origen (clasificador MF) y se marca EF al entrar a R1. Todo lo demás se marca 0: lo que traiga una marca de afuera no se cree.</p>
<pre>R1(config)# ip access-list extended ES-VOZ
R1(config-ext-nacl)# permit ip 10.1.10.0 0.0.0.255 any
R1(config)# class-map match-all ENTRA-VOZ
R1(config-cmap)# match access-group name ES-VOZ
R1(config)# policy-map MARCAR
R1(config-pmap)# class ENTRA-VOZ
R1(config-pmap-c)# set ip dscp ef
R1(config-pmap)# class class-default
R1(config-pmap-c)# set ip dscp default
R1(config)# interface g0/0.10
R1(config-subif)# service-policy input MARCAR
R1(config)# interface g0/0.20
R1(config-subif)# service-policy input MARCAR</pre>
<p>¿Por qué se aplica en las subinterfaces de entrada y no en el serial?</p>` },
      { titulo: 'Encolar a la salida', html: `<p>En el serial, la voz va a una cola de prioridad limitada a 128 kbit/s y el resto se reparte:</p>
<pre>R1(config)# class-map match-all VOZ
R1(config-cmap)# match ip dscp ef
R1(config)# policy-map WAN-SALIDA
R1(config-pmap)# class VOZ
R1(config-pmap-c)# priority 128
R1(config-pmap)# class class-default
R1(config-pmap-c)# fair-queue
R1(config)# interface s0/0/0
R1(config-if)# service-policy output WAN-SALIDA</pre>
<p>Si Packet Tracer rechaza algún comando, anotá cuál: la versión de IOS del router importa.</p>` },
      { titulo: 'Mirar las marcas', html: `<p>Pasá a modo <strong>Simulation</strong>, filtrá ICMP y mandá un ping desde PC-Voz y otro desde PC-Datos al Server. Abrí el paquete antes y después de R1: en la capa 3, ¿qué valor tiene el campo DSCP (o TOS) en cada caso?</p>` },
      { titulo: 'Contadores', html: `<pre>R1# show policy-map interface g0/0.10
R1# show policy-map interface s0/0/0</pre>
<p>Repetí pings desde las dos PC. ¿Qué clase cuenta los paquetes de cada una en el serial? ¿Hay descartes en alguna?</p>` },
    ],
    verificacion: `<pre>R1# show policy-map interface g0/0.10   <span class="c">ENTRA-VOZ cuenta los paquetes de PC-Voz, con set dscp ef</span>
R1# show policy-map interface s0/0/0    <span class="c">VOZ (priority 128) con los de PC-Voz; class-default con los de PC-Datos</span>
Simulation: el ping de PC-Voz sale de R1 con DSCP 46 (TOS 0xB8); el de PC-Datos con 0</pre>`,
    solucion: `<p><strong>Paso 2.</strong> Se marca en la entrada porque ahí está la frontera de confianza: R1 es el primer equipo de la red que decide, y a partir de él todos pueden usar un clasificador simple (solo el DSCP). Si se clasificara recién a la salida, cada router del camino tendría que repetir la ACL. Marcar todo lo demás con <code>default</code> evita que una PC de datos que se marque EF sola se cuele en la cola de prioridad.</p>
<p><strong>Paso 3.</strong> <code>priority 128</code> le da a la voz una cola que sale siempre primero, pero con un tope: lo que pase de 128 kbit/s en congestión se descarta, para que la voz no deje sin salida al resto (el límite de EF que explican Peterson y Davie). Con 90 kbit/s por llamada, como en la captura, entra una sola llamada; para dos habría que subirlo.</p>
<p><strong>Paso 4.</strong> El paquete de PC-Voz entra a R1 con DSCP 0 y sale con 46; el de PC-Datos sale con 0. El Server responde con 0: la marca se pone en cada sentido por separado, como en la captura.</p>
<p><strong>Paso 5.</strong> Los paquetes de PC-Voz aparecen en la clase VOZ del serial y los de PC-Datos en <code>class-default</code>. Con pings no hay descartes: la política solo se nota cuando el enlace se llena. Para verla actuar, generá mucho tráfico desde PC-Datos (por ejemplo, varios PDU complejos repetidos) y mirá cómo crecen los descartes en <code>class-default</code> y no en VOZ.</p>`,
    jeremy: [{ curso: 'CCNA', dia: 'Day 47', tema: 'QoS' }, { curso: 'CCNA', dia: 'Day 46', tema: 'Voice VLANs' }],
  },
  juegos: ['qos-clase'],
  quiz: [
    { q: '¿Cuándo actúa una política de QoS?', o: ['Siempre, acelera todo', 'Cuando hay congestión: decide quién espera y quién se descarta', 'Solo de noche', 'Solo con IPv6'], a: 1,
      e: 'Sin cola, no hay nada que ordenar.' },
    { q: '¿Qué ocupa el DSCP dentro del byte DS?', o: ['Los 8 bits', 'Los 6 bits altos; los 2 bajos son para ECN', 'Los 3 bits altos', 'Los 2 bits bajos'], a: 1,
      e: 'RFC 2474 §3. Los 3 bits altos son la vieja precedencia.' },
    { q: 'Wireshark muestra “DS Field: 0xb8”. ¿Qué DSCP es?', o: ['184 (CS7)', '46 (EF)', '23', '0xb8 no es un DSCP válido'], a: 1,
      e: '0xb8 = 10111000; los 6 bits altos, 101110 = 46.' },
    { q: '¿Qué diferencia a un nodo de borde de uno interior en un dominio DiffServ?', o: ['Ninguna', 'El borde clasifica por varios campos, mide, marca y limita; el interior solo mira el DSCP', 'El interior marca y el borde no', 'El borde no usa colas'], a: 1,
      e: 'RFC 2475 §2.1 y §2.3. El interior confía en el trabajo del borde.' },
    { q: '¿Por qué la cola de prioridad de EF tiene que tener un límite?', o: ['Para ahorrar memoria', 'Porque sin límite una avalancha de EF deja sin salida a todo lo demás, incluido el ruteo', 'Porque EF no admite colas', 'Por la licencia'], a: 1,
      e: 'Por eso el borde limita la tasa de EF que entra al dominio.' },
    { q: '¿Cuál es la diferencia entre policing y shaping?', o: ['Son lo mismo', 'Policing descarta lo que excede el perfil; shaping lo demora en un buffer', 'Shaping descarta y policing demora', 'Policing solo existe en IPv6'], a: 1,
      e: 'RFC 2475 §2.3.3: un descartador es un conformador sin buffer.' },
    { q: 'En la captura, la voz del cliente hacia el proveedor va con DSCP 0. ¿Qué tiene que hacer el proveedor para priorizarla?', o: ['Nada, ya está priorizada', 'Clasificarla en su borde por direcciones y puertos y marcarla él', 'Pedirle al cliente que use IPv6', 'Bajarle el TTL'], a: 1,
      e: 'Un clasificador MF en el borde; además, no conviene creer marcas que vienen de afuera.' },
    { q: 'Según RFC 2474 §7.1, ¿qué riesgo hay si la red cree cualquier marca?', o: ['Ninguno', 'Robo de servicio y, en volumen, negación de servicio a los demás', 'Que se rompa el checksum', 'Que se fragmenten los paquetes'], a: 1,
      e: 'Los nodos de borde reescriben las marcas: son la frontera de confianza.' },
  ],
  sources: [
    { title: 'RFC 2474, Definition of the Differentiated Services Field (DS Field)', ref: '30-rfc/rfc2474.txt', url: 'https://www.rfc-editor.org/rfc/rfc2474',
      points: ['§3: DSCP de 6 bits y CU, valores desconocidos al Default. §4.1: Default 000000. §4.2.2: Class Selector xxx000, CS6/CS7 antes que Default, 011010 como 011000.', '§6: tres grupos de valores. §7.1: robo y negación de servicio, los bordes remarcan. §7.2: IPsec no cubre el campo DS.'] },
    { title: 'RFC 2475, An Architecture for Differentiated Services', ref: '30-rfc/rfc2475.txt', url: 'https://www.rfc-editor.org/rfc/rfc2475',
      points: ['§2.1: dominio DS, nodos de borde e interiores. §2.3: clasificadores BA y MF, perfiles con token bucket, medidor, marcador, conformador y descartador; marcar cerca del origen.'] },
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/congestion_qos.md', url: 'https://book.systemsapproach.org/congestion/qos.html',
      points: ['§6.5.1: aplicaciones elásticas y de tiempo real, punto de reproducción. §6.5.3: DiffServ, EF con límite en el borde, AF con RIO y WRED, WFQ con pesos (20 %), 12 valores AF. Adaptado con atribución; CC BY 4.0.'] },
    { title: 'Cisco, Campus LAN and Wireless LAN Design Guide (2020)', ref: '60-semisenior/diseno/cisco-campus-lan-wlan-design-guide.md', url: 'https://www.cisco.com/c/en/us/td/docs/solutions/CVD/Campus/cisco-campus-lan-wlan-design-guide.html',
      points: ['“Uplink queuing”: buffers finitos y encolado en los uplinks sobresuscritos para proteger la voz. Solo resumido (© Cisco).'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Paquetes 13040–19525: tres llamadas SIP/RTP (G.711 PCMA y G.722), EF solo desde el proveedor. Marcas CS6 de VRRP, GLBP y BFD y CS7 de HSRPv2. Leído con tshark.'] },
  ],
};
