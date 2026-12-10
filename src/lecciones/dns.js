// Unidad 5, lección 2. Systems Approach §9.3.1 adaptado (CC BY 4.0); RFC 1034 y 1035 resumidas; dns.cap decodificada
// con tshark (solo campos). Comandos IOS a verificar; comandos de sistema sin fuente.
export const dns = {
  id: 'dns',
  unidad: 5,
  title: 'DNS y sus registros',
  keywords: 'dns domain name system nombre zona servidor autoritativo resolver recursivo iterativo stub cache ttl registro a aaaa cname mx ns ptr soa txt in-addr.arpa ip6.arpa nxdomain servfail rcode udp 53 tcp nslookup dig ip name-server ip domain-lookup',
  tldr: 'DNS traduce nombres a direcciones con una base de datos repartida en zonas. La PC le pregunta a un resolver, que va bajando desde la raíz, guarda lo que aprende por un tiempo (TTL) y le devuelve la respuesta. Cada dato es un registro: A, AAAA, CNAME, MX, NS, PTR.',
  goals: [
    'Explicar zonas, servidores autoritativos, resolvers y la caché con TTL.',
    'Seguir una resolución desde la raíz hasta la respuesta.',
    'Reconocer los registros A, AAAA, CNAME, MX, NS y PTR y para qué sirve cada uno.',
    'Diagnosticar problemas de nombres con nslookup y dig: NXDOMAIN, CNAME, registros que faltan.',
  ],
  body: `
<h2>El problema</h2>
<p>Las personas recuerdan nombres; los paquetes llevan direcciones. Al principio alcanzaba con un archivo con todos los nombres de la red, copiado en cada equipo. Con millones de equipos eso es imposible: nadie puede mantener la lista ni distribuirla a tiempo. DNS reparte esa base de datos: cada organización administra su parte y nadie tiene el todo.</p>

<h2>Cómo funciona</h2>
<h3>Zonas y servidores</h3>
<p>Los nombres forman un árbol que se lee de derecha a izquierda: la raíz, después <code>edu</code>, después <code>princeton.edu</code>, después <code>cs.princeton.edu</code>. El árbol se parte en <strong>zonas</strong>, y cada zona corresponde a quien la administra: la raíz y los dominios de primer nivel por un lado, la universidad por otro, y un departamento que quiera manejar sus nombres puede tener su propia zona. Cada zona vive en dos o más <strong>servidores autoritativos</strong>, por redundancia (Systems Approach §9.3.1).</p>
<p>Un servidor guarda <strong>registros</strong> (resource records) de cinco campos: nombre, TTL, tipo, clase y valor. La clase es casi siempre <code>IN</code> (Internet). El tipo dice cómo leer el valor:</p>
<div class="table-wrap"><table>
  <thead><tr><th>Tipo</th><th>Valor</th><th>Para qué</th></tr></thead>
  <tbody>
    <tr><td><strong>A</strong></td><td>una dirección IPv4</td><td>nombre → IPv4</td></tr>
    <tr><td><strong>AAAA</strong></td><td>una dirección IPv6</td><td>nombre → IPv6</td></tr>
    <tr><td><strong>CNAME</strong></td><td>otro nombre (el canónico)</td><td>un alias: <code>www</code> apunta al equipo que hoy atiende la web</td></tr>
    <tr><td><strong>MX</strong></td><td>preferencia + nombre de un servidor de correo</td><td>a dónde mandar el correo del dominio; gana la preferencia más baja</td></tr>
    <tr><td><strong>NS</strong></td><td>nombre de un servidor de la zona</td><td>quién es autoritativo para un dominio: así se delega</td></tr>
    <tr><td><strong>PTR</strong></td><td>un nombre</td><td>la búsqueda inversa: dirección → nombre</td></tr>
    <tr><td>SOA, TXT</td><td>datos de la zona; texto libre</td><td>administración de la zona; verificaciones y políticas</td></tr>
  </tbody>
</table></div>
<p>Los alias dan un nivel de indirección: si la web se muda a otro equipo, se cambia un registro y nadie cambia nada de su lado. Con MX pasa lo mismo con el correo. Un nombre con CNAME no puede tener otros registros: es solo un alias.</p>
<p>La búsqueda inversa usa un árbol especial: la dirección 66.192.9.104 se busca como <code>104.9.192.66.in-addr.arpa</code>, con los octetos al revés, porque en los nombres lo más general va a la derecha y en las direcciones a la izquierda.</p>

<h3>Una resolución, paso a paso</h3>
<p>La PC no recorre el árbol: tiene un <strong>stub resolver</strong> que le pregunta todo a un <strong>resolver recursivo</strong> (el que le dio el DHCP) y espera la respuesta final. Ese resolver hace el trabajo con consultas <strong>iterativas</strong>: cada servidor contesta lo que sabe y, si no sabe, dice a quién preguntarle. El ejemplo de Systems Approach, para <code>penguins.cs.princeton.edu</code>:</p>
<pre>1. a la raíz            → "no sé; edu lo tiene a3.nstld.com, 192.5.6.32"          (NS + A)
2. a 192.5.6.32 (edu)   → "princeton.edu lo tiene dns.princeton.edu, 128.112.129.15"
3. a 128.112.129.15     → "cs.princeton.edu lo tiene dns1.cs.princeton.edu, 128.112.136.10"
4. a 128.112.136.10     → "penguins.cs.princeton.edu A 128.112.155.166"</pre>
<p>¿Y cómo sabe el resolver dónde está la raíz? Las direcciones de los servidores raíz vienen configuradas: alguien tiene que arrancar la cadena.</p>

<h3>La caché y el TTL</h3>
<p>Si cada consulta empezara en la raíz, la raíz no daría abasto. El resolver guarda cada respuesta (y cada referencia) durante su <strong>TTL</strong>, en segundos. La próxima PC que pregunte por algo de <code>princeton.edu</code> ya no pasa por la raíz ni por <code>edu</code>. También se guardan, por un rato, las respuestas negativas (“ese nombre no existe”).</p>
<p>La contracara: si cambiás un registro, el cambio tarda en verse hasta que vencen los TTL de las cachés. Antes de una migración se baja el TTL.</p>

<h3>El mensaje</h3>
<p>Consultas y respuestas tienen el mismo formato: una cabecera con un identificador, las banderas <strong>QR</strong> (consulta o respuesta), <strong>AA</strong> (respuesta autoritativa), <strong>RD</strong> (la PC pide recursión), <strong>RA</strong> (el servidor la ofrece) y un <strong>RCODE</strong>: 0 sin error, 3 el nombre no existe (NXDOMAIN). Después, la pregunta, las respuestas, los servidores autoritativos y datos adicionales. Va por <strong>UDP al puerto 53</strong>; si la respuesta no entra (el DNS original fijó 512 bytes para UDP), se repite por TCP, que también se usa para copiar zonas enteras entre servidores.</p>

<h2>La captura</h2>
<p><code>dns.cap</code> (wiki de Wireshark) muestra una PC, 192.168.170.8, preguntándole de todo a su resolver, 192.168.170.20, desde el puerto 32795 al 53. Todas las consultas llevan RD y todas las respuestas, RA:</p>
<pre> 4  MX google.com            → seis MX, con preferencias 10 y 40, y la A de cada uno en "adicionales"
 8  PTR 104.9.192.66.in-addr.arpa → 66-192-9-104.gen.twtelecom.net
12  AAAA www.netbsd.org      → 2001:4f8:4:7:2e0:81ff:fe52:9a6b   TTL 86400, en 237 ms
14  AAAA www.netbsd.org      → la misma                           TTL 86340, en 0,4 ms
16  AAAA www.google.com      → solo un CNAME: www.l.google.com
18  AAAA www.l.google.com    → respuesta vacía, sin error
22  AAAA www.example.notginh → RCODE 3: No such name (NXDOMAIN)</pre>
<ul>
  <li><strong>La caché en vivo.</strong> Entre el paquete 12 y el 14 pasaron 60 segundos: el TTL bajó de 86400 a 86340 y la respuesta tardó 0,4 ms en lugar de 237. El resolver no salió a buscarla.</li>
  <li><strong>El MX trae los datos que vas a necesitar.</strong> Junto con los servidores de correo vienen sus direcciones, para ahorrarse otra consulta.</li>
  <li><strong>CNAME sin AAAA.</strong> <code>www.google.com</code> era un alias, y el nombre canónico no tenía IPv6 en ese momento: “no hay registro de ese tipo” no es lo mismo que “el nombre no existe”. El RCODE de la 18 es 0; el de la 22 es 3.</li>
  <li><strong>Un nombre interno afuera.</strong> Otra PC, 192.168.170.56, le pregunta a un servidor externo (217.13.4.24) por registros SRV de <code>utelsystems.local</code>, un dominio de Active Directory. Recibe NXDOMAIN una y otra vez: tiene mal configurado el DNS y está contándole a un tercero los nombres internos de la red.</li>
</ul>

<h2>Comandos</h2>
<pre><span class="c">Windows, macOS y Linux</span>
nslookup www.ejemplo.com                 <span class="c">pregunta al DNS configurado</span>
nslookup -type=MX ejemplo.com
nslookup www.ejemplo.com 9.9.9.9         <span class="c">pregunta a otro servidor: compara</span>

<span class="c">Linux y macOS</span>
dig www.ejemplo.com AAAA                 <span class="c">muestra banderas, RCODE, TTL y tiempo</span>
dig -x 192.0.2.10                        <span class="c">búsqueda inversa (PTR)</span>
dig +trace www.ejemplo.com               <span class="c">hace la resolución iterativa desde la raíz</span>
resolvectl status                        <span class="c">qué DNS usa el sistema (systemd)</span>

<span class="c">Windows</span>
ipconfig /displaydns                     <span class="c">la caché local</span>
ipconfig /flushdns</pre>
<div class="note verificar sin-fuente"><p>Opciones de <code>nslookup</code>, <code>dig</code>, <code>resolvectl</code> e <code>ipconfig</code> sin fuente en la carpeta (el lab de DNS de Kurose y Ross usa <code>nslookup</code>).</p></div>
<pre><span class="c">IOS</span>
R1(config)# ip name-server 192.168.10.5       <span class="c">a quién le pregunta el router</span>
R1(config)# ip domain-name ejemplo.lab
R1(config)# ip host impresora 192.168.10.30   <span class="c">un nombre local, sin DNS</span>
R1(config)# no ip domain-lookup                <span class="c">que un comando mal escrito no se tome como nombre a resolver</span>
R1# show hosts</pre>
<div class="note verificar"><p>Comandos de IOS a verificar en Packet Tracer.</p></div>

<h3>Diagnóstico por síntoma</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Síntoma</th><th>Qué mirar</th></tr></thead>
  <tbody>
    <tr><td>Anda por IP y no por nombre</td><td>El DNS del cliente (<code>ipconfig /all</code>): ¿lo dio el DHCP?, ¿responde? Probá el mismo nombre contra otro servidor.</td></tr>
    <tr><td>NXDOMAIN</td><td>El nombre está mal escrito o falta el registro en la zona. Si el nombre es interno, ¿el cliente le está preguntando al DNS interno?</td></tr>
    <tr><td>Responde, pero sin la dirección que esperás</td><td>Un CNAME que apunta a otro lado, falta el AAAA o el A, o una caché con el dato viejo (mirá el TTL).</td></tr>
    <tr><td>No llega el correo</td><td>Los MX del dominio y que cada uno tenga su A o AAAA.</td></tr>
    <tr><td>Un log muestra un nombre feo o ninguno</td><td>El PTR: lo administra el dueño de la dirección, no el del nombre.</td></tr>
  </tbody>
</table></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>El DNS cuenta todo.</strong> Casi toda conexión empieza con una consulta: los logs del resolver dicen qué equipo quiso hablar con qué dominio, aunque después el tráfico vaya cifrado.</li>
  <li><strong>Ráfagas de NXDOMAIN.</strong> Un equipo que consulta cientos de nombres al azar que no existen suele ser malware buscando a su servidor de control.</li>
  <li><strong>Datos escondidos en nombres.</strong> Consultas larguísimas y únicas a un mismo dominio pueden ser un túnel: los datos viajan en las etiquetas del nombre y en las respuestas TXT.</li>
  <li><strong>Nombres internos que se escapan.</strong> Como en <code>dns.cap</code>: un cliente que le pregunta a un DNS de afuera por nombres de la red interna revela su estructura.</li>
  <li><strong>Envenenar la caché.</strong> Quien logre que el resolver guarde una respuesta falsa desvía a todos sus clientes mientras dure el TTL. Por eso importan los identificadores y puertos de origen al azar, y DNSSEC (RFC 4033, en la carpeta para más adelante).</li>
</ul>
<div class="note verificar sin-fuente"><p>Los usos de DNS para control de malware y túneles, y la defensa con puertos de origen al azar, no tienen fuente en la carpeta. DNS cifrado (DoT y DoH) se ve en la unidad 8.</p></div>

<!--juegos-->

<h2>La RFC</h2>
<p>RFC 1034 da los conceptos: el espacio de nombres y las zonas (§3 y §4.2), los alias y la regla de que un nombre con CNAME no tiene otros datos (§3.6.2), las consultas recursivas e iterativas y los bits RD y RA (§4.3.1), la caché negativa (§4.3.4) y los resolvers, con el stub que delega todo en un recursivo (§5.3.1). RFC 1035 da la implementación: los tipos de registro (§3.2.2), MX, NS y PTR (§3.3), A (§3.4.1), el árbol <code>in-addr.arpa</code> (§3.5), la cabecera con sus banderas y RCODE (§4.1.1) y el transporte: puerto 53, UDP hasta 512 bytes y TCP para lo que no entra (§4.2). AAAA no está en ninguna de las dos: lo agrega RFC 3596.</p>
`,
  juegos: ['dns-resolucion'],
  quiz: [
    { q: 'Una PC quiere la dirección de <code>www.ejemplo.com</code>. ¿A quién le pregunta?', o: ['A la raíz', 'A su resolver recursivo, que hace las consultas por ella', 'Al servidor de .com', 'A todos los servidores del dominio'], a: 1,
      e: 'El stub resolver de la PC pide recursión (RD); el resolver hace la cadena iterativa.' },
    { q: 'Querés que <code>www.ejemplo.com</code> apunte al equipo <code>web3.ejemplo.com</code> y poder cambiarlo sin tocar nada más. ¿Qué registro usás?', o: ['MX', 'PTR', 'CNAME', 'NS'], a: 2,
      e: 'Un alias al nombre canónico.' },
    { q: 'En <code>dns.cap</code>, la misma consulta AAAA responde con TTL 86400 y, 60 s después, con TTL 86340 en 0,4 ms. ¿Qué pasó?', o: ['El servidor cambió el registro', 'La segunda respuesta salió de la caché del resolver', 'Se perdió un paquete', 'El TTL es aleatorio'], a: 1,
      e: 'El TTL baja con el tiempo que el dato lleva guardado.' },
    { q: 'Una consulta devuelve RCODE 3. ¿Qué significa?', o: ['El nombre existe pero no tiene ese tipo de registro', 'El nombre no existe (NXDOMAIN)', 'El servidor está caído', 'Hay que repetir por TCP'], a: 1,
      e: 'Sin el tipo pedido, la respuesta es vacía con RCODE 0, como el paquete 18 de dns.cap.' },
    { q: 'Un dominio tiene MX 10 mail1 y MX 40 mail2. ¿A cuál se manda el correo primero?', o: ['A mail2: mayor preferencia', 'A mail1: el número más bajo gana', 'A los dos a la vez', 'Al que responda el ping'], a: 1,
      e: 'mail2 queda de respaldo.' },
    { q: '¿Qué nombre se consulta para saber el PTR de 66.192.9.104?', o: ['66.192.9.104.in-addr.arpa', '104.9.192.66.in-addr.arpa', 'ptr.66.192.9.104', '66-192-9-104.arpa'], a: 1,
      e: 'Los octetos van al revés: lo general a la derecha.' },
    { q: 'Una aplicación anda con <code>http://10.1.1.20</code> y no con <code>http://intranet</code>. ¿Qué revisás primero?', o: ['El cable', 'La configuración de DNS del cliente y si existe el registro A de intranet', 'La máscara', 'El MX'], a: 1,
      e: 'Si por IP anda, la red llega: el problema está en el nombre.' },
    { q: 'En <code>dns.cap</code>, una PC le pregunta a un servidor de Internet por nombres de <code>utelsystems.local</code>. ¿Por qué importa?', o: ['No importa', 'Revela nombres internos de la red a un tercero y además no funciona: el DNS del equipo está mal configurado', 'Es la forma correcta de usar Active Directory', 'Porque .local es un TLD público'], a: 1,
      e: 'En los primeros 40 paquetes recibe NXDOMAIN cinco veces.' },
  ],
  sources: [
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach, §9.3.1 Name Service (DNS)', ref: '10-libros/systems-approach/applications_infrastructure.md', url: 'https://book.systemsapproach.org/applications/infrastructure.html',
      points: ['Zonas, servidores, registros de cinco campos, NS, CNAME, MX; el ejemplo de penguins.cs.princeton.edu; resolución y arranque en la raíz.', 'Licencia CC BY 4.0: adaptado.'] },
    { title: 'RFC 1034, Domain Names: Concepts and Facilities', ref: '30-rfc/rfc1034.txt', url: 'https://www.rfc-editor.org/rfc/rfc1034',
      points: ['§3.6.2: alias; §4.3.1: recursivo e iterativo, RD y RA; §4.3.4: caché negativa; §5.3.1: stub resolver.'] },
    { title: 'RFC 1035, Domain Names: Implementation and Specification', ref: '30-rfc/rfc1035.txt', url: 'https://www.rfc-editor.org/rfc/rfc1035',
      points: ['§3.2.2: tipos; §3.3 y §3.4.1: MX, NS, PTR, A; §3.5: in-addr.arpa.', '§4.1.1: cabecera, banderas y RCODE; §4.2: UDP y TCP al puerto 53, 512 bytes.'] },
    { title: 'J. Kurose y K. Ross, Wireshark Lab: DNS v9', ref: '40-trafico/kurose-labs/Wireshark_DNS_v9.md', url: 'https://gaia.cs.umass.edu/kurose_ross/wireshark.php',
      points: ['Práctica con nslookup y trazas propias. Se enlaza; no se copian sus consignas.'] },
    { title: 'Captura dns.cap (wiki de Wireshark)', ref: '40-trafico/muestras/dns.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Lista de paquetes de la ficha y banderas, RCODE y TTL leídos con tshark.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['4.4 Diagnose issues with DNS records (A, AAAA, CNAME, MX, NS, and PTR). Solo nombra el tema.'] },
  ],
};
