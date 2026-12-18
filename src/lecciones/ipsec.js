// Unidad 6, lección 5 (cierra la unidad: lleva la tarea). RFC 4301 y RFC 7296 resumidas; NIST SP 800-41r1 §4.1.5 para
// las reglas de VPN; IKEv2, ESP y NAT-T de The Ultimate PCAP leídos con tshark. Comandos y salidas de la tarea a verificar.
export const ipsec = {
  id: 'ipsec',
  unidad: 6,
  title: 'IPsec y VPN: sitio a sitio y acceso remoto',
  keywords: 'ipsec vpn sitio a sitio site-to-site acceso remoto remote access esp ah protocolo 50 51 modo tunel modo transporte sa asociacion de seguridad spi spd sad ike ikev2 ike_sa_init ike_auth create_child_sa informational udp 500 4500 nat traversal nat-t tls vpn',
  tldr: 'IPsec protege el tráfico en la capa de red: cifra y autentica cada paquete con ESP. Entre dos sedes se usa en modo túnel, de router a router; para un empleado en su casa, de su equipo al concentrador. IKEv2 negocia las claves en cuatro mensajes por UDP 500, y si hay un NAT en el medio todo pasa a UDP 4500.',
  goals: [
    'Explicar qué decide IPsec con cada paquete: proteger, dejar pasar o descartar.',
    'Distinguir ESP de AH y el modo túnel del modo transporte.',
    'Seguir el arranque de IKEv2 y reconocer IKE y ESP en una captura.',
    'Comparar VPN de sitio a sitio y de acceso remoto, y escribir las reglas de firewall que necesitan.',
  ],
  body: `
<h2>El problema</h2>
<p>Dos sedes de la misma empresa se hablan a través de Internet. Todo lo que viaja entre ellas pasa por redes de terceros: cualquiera en el camino podría leerlo o cambiarlo. Alquilar un enlace privado es caro. La alternativa es una <strong>VPN</strong>: usar Internet, pero meter el tráfico en un túnel cifrado y autenticado, de modo que para las dos sedes sea como estar en la misma red privada.</p>

<h2>Cómo funciona</h2>
<h3>Una frontera con tres salidas</h3>
<p>RFC 4301 describe IPsec como una frontera entre un lado protegido y uno sin proteger. Cada paquete que la cruza tiene tres destinos posibles: <strong>PROTECT</strong> (pasa con IPsec), <strong>BYPASS</strong> (pasa sin IPsec) o <strong>DISCARD</strong> (se descarta). Esa decisión sale de la <strong>SPD</strong> (base de políticas de seguridad), que es, en el fondo, una lista de reglas como una ACL: “de 10.1.0.0/16 a 10.2.0.0/16, proteger”.</p>

<h3>Asociaciones de seguridad</h3>
<p>Proteger requiere acordar algoritmos y claves. Ese acuerdo es una <strong>SA</strong> (security association), y es de un solo sentido: una conversación usa dos, una de ida y otra de vuelta. Cada SA se identifica con un número, el <strong>SPI</strong>, que viaja en cada paquete para que el receptor sepa con qué clave abrirlo. Las SA activas viven en la <strong>SAD</strong>.</p>

<h3>ESP y AH</h3>
<ul>
  <li><strong>ESP</strong> (protocolo IP 50): cifra el contenido y lo autentica. Es el que se usa casi siempre.</li>
  <li><strong>AH</strong> (protocolo 51): solo autentica, sin cifrar, e incluye partes de la cabecera IP externa. Por eso no sobrevive a un NAT, que cambia esa cabecera.</li>
</ul>

<h3>Modo túnel y modo transporte</h3>
<ul>
  <li><strong>Transporte</strong>: protege el contenido del paquete y deja la cabecera IP original. Sirve entre dos equipos que hablan directo (de extremo a extremo).</li>
  <li><strong>Túnel</strong>: mete el paquete IP entero, cabecera incluida, adentro de otro paquete IP nuevo, entre los dos gateways. Afuera solo se ve “router de la sede A habla con router de la sede B”; las direcciones internas viajan cifradas. Es el modo de las VPN entre sedes.</li>
</ul>
<pre>Original:        [IP 10.1.1.5 → 10.2.2.9][TCP][datos]
Modo túnel:      [IP 203.0.113.2 → 198.51.100.7][ESP: SPI, n.º de secuencia][ IP 10.1.1.5 → 10.2.2.9 | TCP | datos ]cifrado</pre>

<h3>IKEv2: acordar las claves</h3>
<p>Las SA se pueden configurar a mano, pero lo normal es negociarlas con <strong>IKEv2</strong>, por <strong>UDP 500</strong>. El arranque son dos intercambios, cuatro mensajes:</p>
<ol>
  <li><strong>IKE_SA_INIT</strong> (pedido y respuesta): proponen algoritmos, intercambian valores Diffie-Hellman y números al azar. Al terminar, tienen una clave compartida que nadie más conoce, pero todavía no saben con quién hablan.</li>
  <li><strong>IKE_AUTH</strong> (pedido y respuesta), ya cifrado: cada lado prueba su identidad (con una clave precompartida o un certificado) y se crea la primera SA para el tráfico, la <em>Child SA</em>.</li>
</ol>
<p>Después, <strong>CREATE_CHILD_SA</strong> crea más SA o renueva claves, e <strong>INFORMATIONAL</strong> sirve para avisos, borrar SA y comprobar que el otro sigue vivo. Si IKE detecta un NAT entre los dos extremos, pasa a <strong>UDP 4500</strong> y también mete el ESP adentro de UDP 4500, porque un NAT no sabe traducir ESP (no tiene puertos).</p>

<h3>Sitio a sitio y acceso remoto</h3>
<ul>
  <li><strong>Sitio a sitio</strong>: dos gateways (routers o firewalls) en modo túnel. Los equipos de cada sede no saben que hay una VPN: mandan al gateway y listo.</li>
  <li><strong>Acceso remoto</strong>: el equipo del empleado tiene un cliente VPN y arma el túnel contra un concentrador de la empresa. Recibe una dirección interna y, según la política, todo su tráfico o solo el de la empresa va por el túnel.</li>
</ul>
<div class="note verificar sin-fuente"><p>Las VPN de acceso remoto basadas en TLS (las “SSL VPN”), que el temario CCNA también nombra, no tienen fuente en la carpeta. TLS se ve en la unidad 8.</p></div>

<h2>La captura</h2>
<p>The Ultimate PCAP (Johannes Weber) trae un túnel IKEv2 completo entre dos routers, por IPv6 (paquetes 6596 a 6606):</p>
<pre>6597  2003:51:6012::4 → ::2   UDP 500  IKE_SA_INIT  pedido
6598  ::2 → ::4               UDP 500  IKE_SA_INIT  respuesta
6599  ::4 → ::2               UDP 500  IKE_AUTH     pedido     <span class="c">ya cifrado</span>
6600  ::2 → ::4               UDP 500  IKE_AUTH     respuesta
6601  ::2 → ::4               ESP  SPI 0x3d713155  secuencia 1
6602  ::4 → ::2               ESP  SPI 0xf918698d  secuencia 2
6603  ::2 → ::4               ESP  SPI 0x3d713155  secuencia 2
6604  ::4 → ::2               ESP  SPI 0xf918698d  secuencia 3
6605  ::4 → ::2               UDP 500  CREATE_CHILD_SA pedido
6606  ::2 → ::4               UDP 500  CREATE_CHILD_SA respuesta</pre>
<ul>
  <li>Cuatro mensajes de IKE y el tráfico ya viaja en ESP: así de corto es el arranque de IKEv2.</li>
  <li>Dos SPI distintos, uno por sentido: las SA son de una sola vía. El número de secuencia de cada una sube de a uno (sirve contra la repetición de paquetes).</li>
  <li>Del ESP no se ve nada más: ni puertos ni protocolo interno.</li>
  <li>El paquete 6596, 32 segundos antes, es un IKE_SA_INIT del otro router que quedó sin respuesta: los dos intentaron arrancar el túnel.</li>
</ul>
<p>Y un caso con NAT (paquetes 47142 a 47148): un cliente con dirección <code>100.93.7.250</code> (el rango 100.64.0.0/10 de CGNAT que se vio en la unidad 1) arranca IKE_SA_INIT por el puerto 500 contra <code>194.247.4.10</code>; IKE detecta el NAT y desde IKE_AUTH todo pasa al puerto <strong>4500</strong>, incluido el ESP.</p>

<h2>Comandos</h2>
<pre><span class="c">IOS: ver el estado de una VPN</span>
R1# show crypto ikev2 sa              <span class="c">las SA de IKE: con quién, estado READY</span>
R1# show crypto ipsec sa              <span class="c">las Child SA: SPI, paquetes cifrados y descifrados</span>
R1# show crypto session

<span class="c">Linux con strongSwan</span>
sudo swanctl --list-sas
sudo tcpdump -n -i eth0 'udp port 500 or udp port 4500 or ip proto 50'</pre>
<div class="note verificar"><p>Comandos de IOS a verificar en Packet Tracer (que tiene IPsec en algunos routers). El temario CCNA pide describir IPsec, no configurarlo; <code>swanctl</code> y <code>tcpdump</code> no tienen fuente en la carpeta.</p></div>

<!--juegos-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Lo que deja ver una VPN.</strong> Afuera: quién habla con qué gateway, cuándo y cuánto. Adentro: nada. Por eso el control de lo que pasa por el túnel se hace en los extremos (con ACL o firewall después de descifrar).</li>
  <li><strong>El firewall y la VPN.</strong> NIST recomienda dejar pasar ESP y AH solo hacia los equipos autorizados como extremos de VPN: un túnel que arranca desde cualquier equipo interno es tráfico cifrado que nadie revisa.</li>
  <li><strong>El acceso remoto es una puerta.</strong> El concentrador VPN está expuesto a Internet y recibe intentos de login todo el día: autenticación fuerte (con un segundo factor, contra RADIUS), registros y parches al día.</li>
  <li><strong>Señales.</strong> IKE que arranca y falla una y otra vez (claves o algoritmos que no coinciden, o alguien probando), túneles hacia destinos que no están en el inventario, o un usuario conectado desde dos países a la vez.</li>
</ul>
<div class="note verificar sin-fuente"><p>Las prácticas de esta sección no tienen fuente en la carpeta, salvo la recomendación de NIST sobre ESP y AH.</p></div>

<h2>La RFC</h2>
<p>RFC 4301 es la arquitectura de IPsec: §3.1 la frontera con PROTECT, BYPASS y DISCARD; §4.1 las SA, de un solo sentido, el SPI y los modos túnel y transporte; §4.4 las bases de datos (SPD, SAD y PAD); §5 cómo se procesa cada paquete. RFC 7296 es IKEv2: §1.1 los escenarios (gateway a gateway en túnel, extremo a extremo en transporte, extremo a gateway); §1.2 los intercambios iniciales IKE_SA_INIT e IKE_AUTH; §1.3 CREATE_CHILD_SA; §1.4 INFORMATIONAL; §2 los puertos 500 y 4500 y §2.23 el paso por NAT.</p>
`,
  tarea: {
    titulo: 'La política de tres zonas (y la ACL que escribió el pasante)',
    escenario: `<p>La sede Central tiene un router R1 con tres redes internas, una salida a Internet y una VPN de sitio a sitio con la sede Norte:</p>
<pre>Usuarios     192.168.10.0/24   g0/0
Servidores   10.0.50.0/24      g0/1   web interna 10.0.50.10 (HTTPS), DNS 10.0.50.53, archivos 10.0.50.20 (SMB, TCP 445)
Invitados    192.168.50.0/24   g0/2   Wi-Fi de visitas
Internet                       g0/3   203.0.113.2; la VPN con Norte (198.51.100.7) también entra por acá
Norte (por la VPN)  10.2.0.0/16</pre>
<p>Lo que pidió la dirección:</p>
<ul>
  <li>Usuarios: a Internet sin restricciones; a los servidores, solo a la web interna, al DNS y a los archivos.</li>
  <li>Invitados: solo a Internet por web (HTTP y HTTPS) y DNS (pueden usar el DNS interno). Nada hacia Usuarios, Servidores ni Norte.</li>
  <li>Servidores: no inician conexiones hacia Usuarios ni Invitados. Pueden salir a Internet solo para actualizarse (HTTPS).</li>
  <li>Norte: llega por la VPN a la web interna y a los archivos.</li>
  <li>Desde Internet, solo entra la VPN de Norte. El ping de diagnóstico desde las redes internas tiene que andar.</li>
</ul>
<p>El pasante ya escribió esto para la interfaz de Invitados:</p>
<pre>ip access-list extended INVITADOS
 10 permit ip any any
 20 deny ip 192.168.50.0 0.0.0.255 10.0.50.0 0.0.0.255
 30 deny ip 192.168.50.0 0.0.0.255 192.168.10.0 0.0.0.255
 40 permit tcp 192.168.50.0 0.0.0.255 any eq 443
interface g0/2
 ip access-group INVITADOS out</pre>
<p>Y para la entrada desde Internet:</p>
<pre>access-list 120 permit udp host 198.51.100.7 host 203.0.113.2 eq 500
access-list 120 deny ip any any log
interface g0/3
 ip access-group 120 in</pre>
<div class="note verificar"><p>La sintaxis de las ACL es de IOS: a verificar en Packet Tracer.</p></div>`,
    entregables: [
      'Una matriz de zonas (origen × destino) con qué se permite entre cada par.',
      'Las ACL extendidas con nombre para Usuarios, Invitados, Servidores y la entrada desde Internet, con la interfaz y el sentido de cada una.',
      'El orden de las líneas de cada ACL, justificado línea por línea donde el orden importa.',
      'Qué está mal en las dos ACL del pasante y qué consecuencia tendría cada error.',
      'Qué registrarías (log) y cómo probarías la política antes de darla por buena.',
    ],
    criterios: [
      'La matriz cubre los cinco orígenes (Usuarios, Invitados, Servidores, Norte, Internet) contra los destinos, y lo que no figura queda bloqueado (deny by default).',
      'Las ACL van de entrada (in) en la interfaz de cada zona, cerca del origen, y son extendidas con nombre y remark.',
      'En cada ACL, los deny específicos van antes que los permit generales (por ejemplo, en Invitados: primero el DNS interno permitido, después los deny hacia las redes internas, después web y DNS a cualquier lado), y termina con un deny explícito con log.',
      'Como las ACL no tienen estado, contemplo el tráfico de vuelta: por ejemplo, en Servidores permito las respuestas (TCP established o los puertos de origen de los servicios) sin permitir conexiones nuevas hacia Usuarios.',
      'En Invitados, el error principal: la línea 10 permit ip any any deja pasar todo y las demás no se evalúan nunca; además está aplicada out en g0/2 (filtra lo que va hacia los invitados, no lo que sale de ellos) y falta el DNS y el HTTP.',
      'En la de Internet, falta UDP 4500 y ESP (protocolo 50) desde 198.51.100.7: el túnel no levanta o no pasa tráfico (y si Norte está detrás de NAT, todo va por 4500). También falta dejar volver las respuestas de lo que sale (o usar un firewall con estado) y el ICMP de diagnóstico.',
      'Propongo logs en los deny finales y en los permit de la VPN, y un plan de prueba desde cada zona hacia cada destino, con lo que se espera (pasa o no pasa) y show access-lists para ver los contadores.',
    ],
    solucion: `<p><strong>Matriz.</strong> Usuarios → Internet: todo; → Servidores: TCP 443 a .10, UDP y TCP 53 a .53, TCP 445 a .20, ICMP. Invitados → Internet: TCP 80 y 443, DNS; → DNS interno: UDP/TCP 53 a .53; → Usuarios, Servidores (salvo DNS) y Norte: nada. Servidores → Internet: TCP 443; → Usuarios e Invitados: solo respuestas. Norte (por VPN) → Servidores: 443 a .10 y 445 a .20. Internet → adentro: solo IKE (UDP 500 y 4500) y ESP desde 198.51.100.7, y las respuestas de lo que salió. Todo lo demás, denegado.</p>
<pre>ip access-list extended DESDE-USUARIOS          <span class="c">g0/0 in</span>
 remark usuarios: servidores solo web, DNS y archivos; Internet libre
 10 permit tcp 192.168.10.0 0.0.0.255 host 10.0.50.10 eq 443
 20 permit udp 192.168.10.0 0.0.0.255 host 10.0.50.53 eq 53
 30 permit tcp 192.168.10.0 0.0.0.255 host 10.0.50.53 eq 53
 40 permit tcp 192.168.10.0 0.0.0.255 host 10.0.50.20 eq 445
 50 permit icmp 192.168.10.0 0.0.0.255 10.0.50.0 0.0.0.255
 60 deny ip 192.168.10.0 0.0.0.255 10.0.50.0 0.0.0.255 log
 70 deny ip 192.168.10.0 0.0.0.255 192.168.50.0 0.0.0.255
 80 permit ip 192.168.10.0 0.0.0.255 any
 90 deny ip any any log

ip access-list extended DESDE-INVITADOS         <span class="c">g0/2 in</span>
 remark invitados: solo web y DNS hacia Internet, y el DNS interno
 10 permit udp 192.168.50.0 0.0.0.255 host 10.0.50.53 eq 53
 20 deny ip 192.168.50.0 0.0.0.255 10.0.0.0 0.255.255.255 log
 30 deny ip 192.168.50.0 0.0.0.255 192.168.0.0 0.0.255.255 log
 40 permit tcp 192.168.50.0 0.0.0.255 any eq 80
 50 permit tcp 192.168.50.0 0.0.0.255 any eq 443
 60 permit udp 192.168.50.0 0.0.0.255 any eq 53
 70 permit icmp 192.168.50.0 0.0.0.255 any echo
 80 deny ip any any log

ip access-list extended DESDE-SERVIDORES        <span class="c">g0/1 in</span>
 remark servidores: respuestas a las redes internas; afuera solo HTTPS
 10 permit tcp 10.0.50.0 0.0.0.255 any established
 20 permit udp host 10.0.50.53 eq 53 any
 30 permit icmp 10.0.50.0 0.0.0.255 any echo-reply
 40 permit tcp 10.0.50.0 0.0.0.255 any eq 443
 50 deny ip any any log

ip access-list extended DESDE-INTERNET          <span class="c">g0/3 in</span>
 remark solo la VPN de Norte y las respuestas
 10 permit udp host 198.51.100.7 host 203.0.113.2 eq 500
 20 permit udp host 198.51.100.7 host 203.0.113.2 eq 4500
 30 permit esp host 198.51.100.7 host 203.0.113.2
 40 permit tcp any any established
 50 permit udp any eq 53 any
 60 permit icmp any any echo-reply
 70 permit icmp any any unreachable
 80 deny ip any any log</pre>
<p><strong>El orden.</strong> En Usuarios, los permit de cada servicio de Servidores van antes del deny hacia Servidores (línea 60): si estuviera arriba, nadie llegaría a la web interna. El deny hacia Invitados (70) va antes del permit general (80), porque 192.168.50.0 también coincide con “any”. En Invitados, el DNS interno (10) va antes de los deny de 10.0.0.0/8 (20), y los deny de las redes internas antes de los permit hacia “any” (40 a 60), que también las incluyen: así los invitados navegan pero no llegan a Usuarios, Servidores ni Norte (10.2.0.0/16 cae en el 20). Cada ACL termina con un deny explícito con <code>log</code>: hace lo mismo que el implícito pero deja registro y contadores.</p>
<p><strong>Sin estado.</strong> Una ACL no sabe que un paquete es respuesta. <code>established</code> deja pasar TCP con ACK o RST (lo que no es el inicio de una conexión), y los permit de origen 53 y de ICMP echo-reply cubren las respuestas de UDP e ICMP. Es una aproximación: un atacante puede fabricar paquetes con ACK. Donde importa, va un firewall con estado (la primera lección de la unidad). El tráfico de Norte llega descifrado por el túnel y, según el equipo, puede pasar o no por la ACL de g0/3: se controla con una ACL sobre la interfaz del túnel o con la propia política de la VPN (la SPD).</p>
<p><strong>Los errores del pasante.</strong> En INVITADOS, la línea 10 <code>permit ip any any</code> coincide con todo: las líneas 20 a 40 no se evalúan nunca y los invitados llegan a todas partes. Además está aplicada <code>out</code> en g0/2: filtra lo que el router manda hacia los invitados, no lo que sale de ellos, así que los deny con origen 192.168.50.0 nunca coincidirían. Y sin DNS ni HTTP, aunque se arreglara el orden, los invitados no podrían resolver nombres. En la 120, solo se permite UDP 500: el IKE arranca, pero si hay NAT pasa a 4500 y se corta, y sin ESP los paquetes del túnel se descartan. También se descartan todas las respuestas de lo que sale desde adentro (navegación, DNS, ping): con esa ACL, la sede entera se queda sin Internet.</p>
<p><strong>Registro y prueba.</strong> <code>log</code> en los deny finales (y en los deny hacia redes internas, que son los que muestran intentos), sin loguear los permit de alto volumen. Prueba: desde una PC de cada zona, una lista de destinos y servicios con el resultado esperado (Invitados → 10.0.50.10:443: no pasa; Invitados → 10.0.50.53:53: pasa; Usuarios → 10.0.50.20:445: pasa…), comparando con <code>show access-lists</code> para ver qué línea sumó cada prueba. Y la VPN: <code>show crypto ikev2 sa</code> y <code>show crypto ipsec sa</code> con contadores que suben.</p>`,
  },
  juegos: ['ike-fase'],
  quiz: [
    { q: 'Entre dos sedes, ¿qué modo de IPsec oculta las direcciones internas?', o: ['Transporte', 'Túnel: el paquete original va entero, cifrado, dentro de uno nuevo entre los gateways', 'Los dos', 'Ninguno'], a: 1,
      e: 'Afuera solo se ven las direcciones de los gateways.' },
    { q: '¿Por qué AH no funciona a través de un NAT?', o: ['Porque cifra la cabecera', 'Porque autentica partes de la cabecera IP externa, que el NAT cambia', 'Porque usa TCP', 'Sí funciona'], a: 1,
      e: 'ESP no protege la cabecera externa, y con NAT-T va dentro de UDP 4500.' },
    { q: 'En la captura hay dos SPI distintos en el mismo túnel. ¿Por qué?', o: ['Son dos túneles', 'Cada SA es de un solo sentido: una para la ida y otra para la vuelta', 'Uno es IKE y otro ESP', 'Por el NAT'], a: 1,
      e: 'RFC 4301 §4.1.' },
    { q: '¿Cuántos mensajes de IKEv2 hacen falta para tener la primera SA de tráfico?', o: ['Dos', 'Cuatro: IKE_SA_INIT e IKE_AUTH, pedido y respuesta', 'Seis', 'Nueve'], a: 1,
      e: 'Como los paquetes 6597 a 6600 de la captura.' },
    { q: 'Un cliente VPN detrás de un NAT arranca IKE por el puerto 500. ¿Qué pasa después?', o: ['Se corta', 'IKE detecta el NAT y pasa a UDP 4500, con el ESP también dentro de UDP 4500', 'Pasa a TCP 443', 'Usa AH'], a: 1,
      e: 'RFC 7296 §2.23; en la captura, el cliente 100.93.7.250 (CGNAT).' },
    { q: 'Tu firewall solo permite UDP 500 hacia el gateway VPN. El túnel “levanta” pero no pasa tráfico. ¿Qué falta?', o: ['TCP 22', 'ESP (protocolo 50) y, si hay NAT, UDP 4500', 'ICMP', 'UDP 1812'], a: 1,
      e: 'IKE negocia; el tráfico va en ESP.' },
    { q: '¿Qué diferencia una VPN de sitio a sitio de una de acceso remoto?', o: ['La de sitio a sitio no cifra', 'Sitio a sitio une dos redes con gateways; acceso remoto une un equipo con un concentrador', 'Acceso remoto usa AH', 'No hay diferencia'], a: 1,
      e: 'En sitio a sitio, los equipos de cada sede no saben que hay VPN.' },
  ],
  sources: [
    { title: 'RFC 4301, Security Architecture for the Internet Protocol', ref: '30-rfc/rfc4301.txt', url: 'https://www.rfc-editor.org/rfc/rfc4301',
      points: ['§3.1: frontera con PROTECT, BYPASS y DISCARD; §4.1: SA de un sentido, SPI, modos túnel y transporte.', '§4.4: SPD, SAD y PAD; §5: procesamiento de cada paquete.'] },
    { title: 'RFC 7296, Internet Key Exchange Protocol Version 2 (IKEv2)', ref: '30-rfc/rfc7296.txt', url: 'https://www.rfc-editor.org/rfc/rfc7296',
      points: ['§1.1: escenarios; §1.2: IKE_SA_INIT e IKE_AUTH; §1.3: CREATE_CHILD_SA; §1.4: INFORMATIONAL.', '§2: puertos 500 y 4500; §2.23: paso por NAT.'] },
    { title: 'NIST SP 800-41 Rev. 1, Guidelines on Firewalls and Firewall Policy', ref: '50-seguridad/nist/nist-sp800-41r1-firewalls.md', url: 'https://csrc.nist.gov/pubs/sp/800/41/r1/final',
      points: ['§4.1: ESP (50) y AH (51); §4.1.5: dejarlos pasar solo hacia los extremos de VPN autorizados.'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Paquetes 6596 a 6606 (IKEv2 y ESP por IPv6) y 47142 a 47148 (NAT-T por UDP 4500), leídos con tshark.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['4.5 Describe IPsec remote access and site-to-site VPNs (protocols and transport modes). Solo nombra el tema.'] },
  ],
};
