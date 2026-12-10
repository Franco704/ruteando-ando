// Unidad 6, lección 2. Sin fuente conceptual para las ACL de IOS (solo el temario CCNA 4.6): todo lo de Cisco va con
// aviso. El orden y el "deny by default" se apoyan en NIST SP 800-41r1. Log de ACL de The Ultimate PCAP leído con tshark.
export const acl = {
  id: 'acl',
  unidad: 6,
  title: 'ACL: estándar, extendidas, numeradas y con nombre',
  keywords: 'acl access control list lista de control de acceso estandar extendida numerada con nombre wildcard mascara comodin host any deny implicito permit deny eq gt lt range established ip access-group in out access-class vty remark log numero de secuencia ubicacion',
  tldr: 'Una ACL es una lista de reglas permit y deny que el router revisa de arriba hacia abajo: la primera que coincide decide y, si ninguna coincide, el paquete se descarta. Las estándar miran solo el origen; las extendidas, protocolo, origen, destino y puertos. Se aplican a una interfaz y un sentido.',
  goals: [
    'Leer y escribir wildcards: host, any y bloques de direcciones.',
    'Escribir ACL estándar y extendidas, numeradas y con nombre.',
    'Decidir dónde y en qué sentido aplicar una ACL.',
    'Evaluar a mano qué hace una ACL con un paquete, incluido el deny implícito.',
  ],
  body: `
<h2>El problema</h2>
<p>Un router reenvía todo lo que sabe rutear. Pero no todo debería poder ir a todos lados: la red de invitados no tiene por qué llegar a los servidores, y nadie fuera de la red de gestión debería entrar por SSH a los routers. Las ACL son la forma más directa de filtrar en un router: un filtro de paquetes sin estado, como el que describe la lección anterior.</p>

<h2>Cómo funciona</h2>
<h3>Primera coincidencia y deny implícito</h3>
<p>El router compara el paquete con la primera línea; si coincide, aplica su acción (<code>permit</code> o <code>deny</code>) y <strong>no mira más</strong>. Si no, pasa a la siguiente. Al final de toda ACL hay un <strong>deny implícito</strong> que no se ve: si ninguna línea coincide, el paquete se descarta. Es el “deny by default” de NIST, puesto por el propio equipo. Dos consecuencias:</p>
<ul>
  <li>El <strong>orden</strong> es la mitad de la ACL: lo específico va antes que lo general. Un <code>permit ip any any</code> arriba de todo hace que nada de lo que sigue importe.</li>
  <li>Una ACL con solo líneas <code>deny</code> bloquea todo: hace falta al menos un <code>permit</code>.</li>
</ul>

<h3>Wildcards</h3>
<p>Las ACL de IOS no usan máscaras sino <strong>wildcards</strong>: los bits en 0 se comparan y los bits en 1 no importan. Es la máscara invertida:</p>
<div class="table-wrap"><table>
  <thead><tr><th>Escrito</th><th>Coincide con</th></tr></thead>
  <tbody>
    <tr><td><code>192.168.10.0 0.0.0.255</code></td><td>192.168.10.0 a 192.168.10.255 (un /24)</td></tr>
    <tr><td><code>192.168.10.16 0.0.0.15</code></td><td>192.168.10.16 a 192.168.10.31 (un /28)</td></tr>
    <tr><td><code>10.0.0.0 0.0.1.255</code></td><td>10.0.0.0 a 10.0.1.255 (un /23)</td></tr>
    <tr><td><code>host 10.0.50.10</code> = <code>10.0.50.10 0.0.0.0</code></td><td>esa dirección sola</td></tr>
    <tr><td><code>any</code> = <code>0.0.0.0 255.255.255.255</code></td><td>cualquier dirección</td></tr>
  </tbody>
</table></div>
<p>Para un prefijo, la wildcard es <code>255.255.255.255</code> menos la máscara: /27 es 255.255.255.224, así que la wildcard es 0.0.0.31.</p>

<h3>Estándar y extendidas</h3>
<ul>
  <li><strong>Estándar</strong> (números 1 a 99 y 1300 a 1999): miran <strong>solo el origen</strong>. <code>access-list 10 permit 192.168.10.0 0.0.0.255</code>.</li>
  <li><strong>Extendidas</strong> (100 a 199 y 2000 a 2699): protocolo, origen, destino y, para TCP y UDP, puertos con <code>eq</code>, <code>gt</code>, <code>lt</code>, <code>neq</code> o <code>range</code>. <code>access-list 110 permit tcp 192.168.10.0 0.0.0.255 host 10.0.50.10 eq 443</code>.</li>
  <li><strong>Con nombre</strong>: las mismas dos clases, con un nombre que explica qué hacen y líneas numeradas que se pueden insertar y borrar sueltas (<code>ip access-list extended INVITADOS</code>).</li>
</ul>

<h3>Dónde y en qué sentido</h3>
<p>Una ACL no hace nada hasta que se aplica a una interfaz, <strong>de entrada</strong> (<code>in</code>, antes de rutear) o <strong>de salida</strong> (<code>out</code>, después de decidir por dónde sale). Va una por interfaz, por sentido y por protocolo (IPv4 o IPv6). La regla práctica:</p>
<ul>
  <li><strong>Extendidas, cerca del origen</strong>: descartan el tráfico apenas entra, sin hacerlo viajar.</li>
  <li><strong>Estándar, cerca del destino</strong>: como solo miran el origen, puestas cerca del origen bloquearían ese tráfico hacia todos lados.</li>
</ul>
<p>El tráfico que genera el propio router (sus pings, sus actualizaciones) no pasa por las ACL de salida. Para proteger el acceso al router por SSH se usa una ACL en las líneas VTY (<code>access-class</code>), no en las interfaces.</p>
<div class="note verificar"><p>Las ACL de IOS no tienen fuente conceptual en la carpeta (solo el tema 4.6 del temario CCNA): rangos de números, operadores, la regla de ubicación, el tráfico propio del router y <code>access-class</code>, a verificar en Packet Tracer. El orden de revisión y el deny por defecto coinciden con lo que NIST SP 800-41r1 describe para los firewalls (§4 y §5.2.2).</p></div>

<h2>La captura</h2>
<p>En The Ultimate PCAP (Johannes Weber), un router manda por syslog lo que registra una ACL de IPv6 aplicada a sus líneas VTY, con la palabra <code>log</code> en la línea 10:</p>
<pre>63: Mar  3 20:02:09.464: %IPV6_ACL-6-ACCESSLOGP: list vty-access/10 permitted tcp
    2003:51:6012:110::B15:22(60892) -> ::(22), 1 packet</pre>
<ul>
  <li><code>vty-access</code> es una ACL con nombre; <code>/10</code> es el número de línea que coincidió.</li>
  <li>Dice qué protocolo, desde qué dirección y puerto, hacia qué puerto (22: SSH), y cuántos paquetes. Es el mismo acceso SSH que muestra la captura en la lección de transferencia de archivos (paquetes 5211 y 5213).</li>
  <li>La severidad es 6 (informativo): un <code>permit</code> con <code>log</code> sirve de registro de quién entró al equipo.</li>
</ul>

<h2>Comandos</h2>
<pre><span class="c">Estándar numerada: solo la red de gestión entra por SSH al router</span>
R1(config)# access-list 5 remark solo gestion a las VTY
R1(config)# access-list 5 permit 192.168.99.0 0.0.0.255
R1(config)# line vty 0 4
R1(config-line)# access-class 5 in

<span class="c">Extendida con nombre: invitados solo a Internet por web y DNS</span>
R1(config)# ip access-list extended INVITADOS
R1(config-ext-nacl)# remark nada hacia las redes internas
R1(config-ext-nacl)# 10 deny ip 192.168.50.0 0.0.0.255 10.0.0.0 0.255.255.255
R1(config-ext-nacl)# 20 permit udp 192.168.50.0 0.0.0.255 any eq 53
R1(config-ext-nacl)# 30 permit tcp 192.168.50.0 0.0.0.255 any eq 443
R1(config-ext-nacl)# 40 permit tcp 192.168.50.0 0.0.0.255 any eq 80
R1(config-ext-nacl)# 50 deny ip any any log            <span class="c">el implícito, pero que deje registro</span>
R1(config)# interface g0/2
R1(config-if)# ip access-group INVITADOS in

<span class="c">Editar: insertar una línea entre la 20 y la 30</span>
R1(config)# ip access-list extended INVITADOS
R1(config-ext-nacl)# 25 permit udp 192.168.50.0 0.0.0.255 any eq 123

R1# show access-lists                  <span class="c">las líneas con sus contadores de coincidencias</span>
R1# show ip interface g0/2             <span class="c">qué ACL tiene aplicada y en qué sentido</span></pre>
<div class="note verificar"><p>Comandos de IOS a verificar en Packet Tracer.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Los contadores cuentan una historia.</strong> <code>show access-lists</code> muestra cuántos paquetes coincidieron con cada línea: una línea de <code>deny</code> que de golpe suma miles puede ser un escaneo; una de <code>permit</code> que nunca coincide puede sobrar.</li>
  <li><strong>Sin estado.</strong> Una ACL no sabe de conexiones: para dejar volver las respuestas hay que abrir puertos de retorno, y un atacante puede aprovechar eso. Donde hace falta estado, va un firewall.</li>
  <li><strong>Un <code>log</code> en el lugar justo.</strong> Registrar todo satura el equipo; registrar los <code>deny</code> del final y los accesos de gestión da mucha información con poco costo.</li>
  <li><strong>Errores típicos.</strong> Una ACL aplicada en el sentido equivocado, una línea general antes que una específica, o un <code>permit</code> que falta y corta el DNS o el DHCP de toda una red.</li>
</ul>

<!--juegos-->

<h2>Para leer más</h2>
<p>Las ACL son una función de los equipos Cisco y no tienen RFC. El temario CCNA v2.0 las pide como tema 4.6 (estándar, extendidas, numeradas y con nombre). Para la idea general de política, orden y registro de reglas, NIST SP 800-41r1 §4 y §5.2.</p>
`,
  juegos: ['acl-pasa'],
  quiz: [
    { q: '¿Qué wildcard corresponde a un /26?', o: ['255.255.255.192', '0.0.0.63', '0.0.0.64', '0.0.0.255'], a: 1,
      e: '255.255.255.255 − 255.255.255.192 = 0.0.0.63.' },
    { q: 'Una ACL tiene <code>permit ip any any</code> en la línea 10 y <code>deny tcp any any eq 23</code> en la 20. ¿Qué pasa con un Telnet?', o: ['Se bloquea por la línea 20', 'Pasa: la línea 10 coincide primero y no se mira nada más', 'Se bloquea por el deny implícito', 'Depende del sentido'], a: 1,
      e: 'Lo específico va antes que lo general.' },
    { q: 'Una ACL tiene solo tres líneas, todas <code>deny</code>, para tres redes. ¿Qué pasa con el tráfico de una cuarta red?', o: ['Pasa', 'Se descarta por el deny implícito', 'Pasa solo si es TCP', 'Depende de la wildcard'], a: 1,
      e: 'Hace falta un permit al final.' },
    { q: '¿Qué mira una ACL estándar?', o: ['Origen y destino', 'Solo el origen', 'Protocolo y puertos', 'La MAC'], a: 1,
      e: 'Por eso se pone cerca del destino.' },
    { q: 'Querés que la red 192.168.50.0/24 no llegue al servidor 10.0.50.10 por SSH, pero sí a todo lo demás. ¿Qué ACL y dónde?', o: ['Estándar, en la interfaz del servidor', 'Extendida, en la interfaz por donde entra 192.168.50.0/24, de entrada: deny tcp de esa red a host 10.0.50.10 eq 22 y después permit ip any any', 'Estándar, cerca del origen', 'Extendida con solo el deny'], a: 1,
      e: 'Extendida cerca del origen, con su permit final.' },
    { q: '<code>access-list 10 permit 192.168.10.16 0.0.0.15</code>. ¿Coincide 192.168.10.33?', o: ['Sí', 'No: el bloque va de .16 a .31', 'Sí, porque el tercer octeto coincide', 'Depende de la máscara de la interfaz'], a: 1,
      e: 'Wildcard 0.0.0.15 = bloques de 16 direcciones.' },
    { q: '¿Cómo limitás desde qué red se puede entrar por SSH al router?', o: ['Con ip access-group en todas las interfaces', 'Con una ACL estándar aplicada a las líneas VTY con access-class', 'Con una ACL de salida', 'No se puede'], a: 1,
      e: 'Como la ACL vty-access de la captura.' },
    { q: 'En <code>%IPV6_ACL-6-ACCESSLOGP: list vty-access/10 permitted tcp ... (22)</code>, ¿qué es el 10?', o: ['La severidad', 'La línea de la ACL que coincidió', 'La cantidad de paquetes', 'El número de VTY'], a: 1,
      e: 'La severidad es el 6.' },
  ],
  sources: [
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['4.6 Configure IPv4 access control lists (standard, extended, numbered, and named ACLs). Solo nombra el tema.'] },
    { title: 'NIST SP 800-41 Rev. 1, Guidelines on Firewalls and Firewall Policy', ref: '50-seguridad/nist/nist-sp800-41r1-firewalls.md', url: 'https://csrc.nist.gov/pubs/sp/800/41/r1/final',
      points: ['§2.1.1: el filtro de paquetes sin estado; §4: deny by default; §5.2.2: reglas revisadas en orden hasta la primera coincidencia, comentarios.'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Paquete 5239: log de la ACL vty-access por syslog, leído con tshark.'] },
  ],
};
