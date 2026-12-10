// Unidad 6, lección 4. RFC 2865 (RADIUS) y RFC 8907 (TACACS+) resumidas; RADIUS y TACACS+ de The Ultimate PCAP
// leídos con tshark. Comandos IOS a verificar.
export const aaa = {
  id: 'aaa',
  unidad: 6,
  title: 'AAA: usuarios locales, RADIUS y TACACS+',
  keywords: 'aaa autenticacion autorizacion accounting registro usuario local username secret login local aaa new-model radius 1812 1645 access-request access-accept access-reject access-challenge secreto compartido nas tacacs+ tcp 49 ofuscacion start reply continue autorizacion por comando administracion de dispositivos 802.1x',
  tldr: 'AAA separa tres preguntas: ¿quién sos? (autenticación), ¿qué podés hacer? (autorización) y ¿qué hiciste? (accounting). Con usuarios locales cada equipo tiene su lista; con un servidor RADIUS o TACACS+ la lista es una sola, se puede dar de baja a alguien en un lugar y queda registro de todo.',
  goals: [
    'Distinguir autenticación, autorización y accounting.',
    'Comparar usuarios locales con un servidor central.',
    'Comparar RADIUS y TACACS+: transporte, qué protegen y para qué se usa cada uno.',
    'Configurar un router como cliente AAA con respaldo local.',
  ],
  body: `
<h2>El problema</h2>
<p>Una red con cincuenta routers y switches y diez administradores. Con usuarios locales, cada equipo tiene su propia lista de usuarios y contraseñas: cuando alguien se va de la empresa, hay que entrar a los cincuenta a borrarlo (y siempre queda alguno). Nadie sabe quién cambió qué, porque todos entran con el mismo usuario <code>admin</code>. Hace falta una base de usuarios central, permisos por persona y un registro de lo que hizo cada una.</p>

<h2>Cómo funciona</h2>
<h3>Las tres A</h3>
<ul>
  <li><strong>Autenticación</strong>: ¿quién sos? Usuario y contraseña, certificado, token.</li>
  <li><strong>Autorización</strong>: ¿qué podés hacer? Entrar en modo privilegiado o solo mirar; qué comandos; a qué VLAN te manda el switch.</li>
  <li><strong>Accounting</strong> (registro): ¿qué hiciste? Cuándo entraste y saliste, qué comandos escribiste.</li>
</ul>
<p>El equipo al que te conectás (el router, el switch, el punto de acceso, el concentrador VPN) es el <strong>cliente</strong> AAA: no decide, le pregunta al <strong>servidor</strong>. Cliente y servidor comparten un <strong>secreto</strong>, y el servidor descarta los pedidos de clientes que no conoce.</p>

<h3>Usuarios locales</h3>
<p>La base es la configuración del propio equipo (<code>username ... secret ...</code>). Es simple y no depende de la red, así que siempre conviene dejar un usuario local de <strong>respaldo</strong> para cuando el servidor no responde. Para todo lo demás, escala mal.</p>

<h3>RADIUS</h3>
<ul>
  <li>Va sobre <strong>UDP al puerto 1812</strong> (las implementaciones viejas usaban el 1645). RFC 2865 explica por qué UDP: si el servidor principal no responde, el cliente prueba con otro, y eso lo maneja mejor la aplicación que TCP.</li>
  <li>El cliente manda un <strong>Access-Request</strong> con el usuario, la contraseña y datos de dónde viene; el servidor contesta <strong>Access-Accept</strong> (con atributos: qué servicio, qué VLAN, qué permisos), <strong>Access-Reject</strong> o <strong>Access-Challenge</strong> (pide algo más, como un código de un token).</li>
  <li>Autenticación y autorización van <strong>juntas</strong>: el Accept trae los permisos. El accounting es otro intercambio, definido aparte.</li>
  <li>Solo la <strong>contraseña</strong> va oculta: se combina, con un hash MD5 del secreto compartido y un valor al azar del pedido. El usuario y los demás atributos van en claro.</li>
</ul>
<p>RADIUS es lo habitual para dar acceso a la <strong>red</strong>: Wi-Fi corporativo, 802.1X en los puertos del switch, VPN.</p>

<h3>TACACS+</h3>
<ul>
  <li>Va sobre <strong>TCP al puerto 49</strong>.</li>
  <li>Separa las tres A en intercambios distintos. Eso permite, por ejemplo, autenticar con un sistema y autorizar <strong>comando por comando</strong>: el router le pregunta al servidor antes de ejecutar cada comando, y registra cada uno.</li>
  <li>Ofusca el <strong>cuerpo entero</strong> del paquete (con una secuencia derivada de MD5 y el secreto). Pero RFC 8907 es clara: eso es <strong>ofuscación, no cifrado</strong>; no da integridad ni privacidad reales, y quien pueda ver el tráfico debe suponerse capaz de leerlo y cambiarlo. Recomienda usarlo solo sobre una red de gestión separada o un transporte seguro.</li>
</ul>
<p>TACACS+ es lo habitual para la <strong>administración de equipos</strong>: quién entra a los routers y switches y qué comandos puede usar.</p>
<div class="table-wrap"><table>
  <thead><tr><th></th><th>RADIUS</th><th>TACACS+</th></tr></thead>
  <tbody>
    <tr><td>Transporte</td><td>UDP 1812</td><td>TCP 49</td></tr>
    <tr><td>Qué protege</td><td>Solo la contraseña</td><td>Ofusca todo el cuerpo (no es cifrado)</td></tr>
    <tr><td>Las tres A</td><td>Autenticación y autorización juntas</td><td>Separadas</td></tr>
    <tr><td>Uso típico</td><td>Acceso a la red: Wi-Fi, 802.1X, VPN</td><td>Administración de equipos, autorización por comando</td></tr>
  </tbody>
</table></div>

<h2>La captura</h2>
<p>The Ultimate PCAP (Johannes Weber) tiene los dos protocolos.</p>
<pre><span class="c">RADIUS: tres pruebas de login del usuario "bob" (paquetes 36871 a 36876)</span>
36871  194.247.5.25:35337 → 194.247.5.27:1812   Access-Request
         User-Name: bob                          <span class="c">en claro</span>
         User-Password: c990e2b9b418…            <span class="c">oculta: Wireshark solo ve bytes</span>
         NAS-IP-Address: 127.0.0.1   NAS-Port: 10
36872  194.247.5.27 → 194.247.5.25:35337         Access-Accept

<span class="c">TACACS+: un login a un router (paquetes 36799 a 36860)</span>
36799  192.168.0.1 → 192.0.2.49:49   Authentication seq 1 (START), flags 0x00: cuerpo ofuscado
36801  192.0.2.49 → 192.168.0.1       Authentication seq 2 (REPLY)
36803  192.168.0.1 → :49              Authentication seq 3 (CONTINUE)
36805  192.0.2.49 → 192.168.0.1       Authentication seq 4 (REPLY)
       … lo mismo dos veces más (36812 a 36831), cada vez en otra conexión TCP
36838  192.168.0.1 → :49              Authorization    <span class="c">¿qué puede hacer?</span>
36848  192.168.0.1 → :49              Accounting       <span class="c">registro de inicio</span>
36858  192.168.0.1 → :49              Accounting       <span class="c">registro de fin</span></pre>
<ul>
  <li>En RADIUS, cualquiera que capture sabe <strong>quién</strong> se autenticó, desde qué equipo y si lo aceptaron; la contraseña no se ve. El NAS-IP-Address 127.0.0.1 dice que el pedido lo armó una herramienta de prueba en el mismo equipo, no un router real.</li>
  <li>En TACACS+ ni siquiera se ve el usuario: el cuerpo va ofuscado. Sí se ven las tres A separadas, cada una en su propia conexión TCP al puerto 49 (la bandera de conexión única está apagada).</li>
  <li>Cada autenticación son dos idas y vueltas: el router arranca (START), el servidor contesta pidiendo algo más, el router sigue (CONTINUE) y el servidor da el resultado. Es como funciona el login “ASCII” de RFC 8907, donde el servidor pide los datos de a uno; qué pidió y qué contestó no se ve, porque va ofuscado.</li>
</ul>

<h2>Comandos</h2>
<pre><span class="c">Usuario local de respaldo y modelo AAA</span>
R1(config)# username respaldo privilege 15 secret Cl4ve-De-Emergencia
R1(config)# aaa new-model

<span class="c">TACACS+ para la administración, con respaldo local</span>
R1(config)# tacacs server TAC1
R1(config-server-tacacs)# address ipv4 192.168.99.10
R1(config-server-tacacs)# key Secreto-Compartido-Largo
R1(config)# aaa authentication login default group tacacs+ local
R1(config)# aaa authorization exec default group tacacs+ local
R1(config)# aaa accounting commands 15 default start-stop group tacacs+

<span class="c">RADIUS (por ejemplo, para 802.1X o VPN)</span>
R1(config)# radius server RAD1
R1(config-radius-server)# address ipv4 192.168.99.11 auth-port 1812 acct-port 1813
R1(config-radius-server)# key Otro-Secreto-Largo

R1(config)# line vty 0 4
R1(config-line)# login authentication default
R1(config-line)# transport input ssh
R1# test aaa group tacacs+ admin Clave legacy</pre>
<div class="note verificar"><p>Comandos de IOS a verificar en Packet Tracer (la sintaxis de servidores cambió entre versiones; la vieja es <code>tacacs-server host</code> y <code>radius-server host</code>). El puerto 1813 de accounting de RADIUS es de RFC 2866, que no está en la carpeta.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Un usuario por persona.</strong> Sin eso no hay accounting que sirva: “admin cambió la configuración” no dice nada.</li>
  <li><strong>Los rechazos son señales.</strong> Muchos Access-Reject seguidos para un usuario son fuerza bruta; un Accept a las 3 de la mañana desde una dirección rara, también se mira.</li>
  <li><strong>El accounting es la bitácora.</strong> Con autorización y registro por comando, después de un incidente se puede saber qué escribió cada administrador y cuándo.</li>
  <li><strong>El secreto compartido importa.</strong> Con un secreto corto, quien capture un intercambio puede probar claves sin conexión: RFC 8907 lo menciona para TACACS+, y en RADIUS el mismo secreto oculta las contraseñas.</li>
  <li><strong>El respaldo local, guardado.</strong> El usuario local de emergencia tiene que tener una clave fuerte y casi nunca usarse; un login con él es un evento a revisar.</li>
</ul>
<div class="note verificar sin-fuente"><p>802.1X, Wi-Fi corporativo y VPN como usos típicos de RADIUS, y las prácticas de esta sección, no tienen fuente en la carpeta (RFC 2865 habla de servidores de acceso por línea y PPP).</p></div>

<h2>La RFC</h2>
<p>RFC 2865 define RADIUS: §2 el funcionamiento (el cliente arma un Access-Request; el servidor descarta clientes sin secreto compartido), §2.4 por qué UDP, §3 el formato y el puerto 1812 (y por qué no 1645), §4 los cuatro tipos de paquete y §5.2 cómo se oculta la contraseña con MD5. RFC 8907 define TACACS+ para la administración de dispositivos: §3.4 la conexión TCP al puerto 49, §4.1 la cabecera y sus banderas, §4.5 la ofuscación del cuerpo, §5 la autenticación (con el login ASCII en §5.4.2.1), §6 la autorización y §7 el accounting. §10 dice sin vueltas que la protección del protocolo no alcanza para los requisitos de hoy.</p>
`,
  quiz: [
    { q: 'Un administrador entra al router y ejecuta <code>reload</code>. ¿Qué A registra que lo hizo?', o: ['Autenticación', 'Autorización', 'Accounting', 'Ninguna'], a: 2,
      e: 'Autenticación dice quién es, autorización si puede, accounting qué hizo.' },
    { q: '¿Qué protege RADIUS del Access-Request?', o: ['Todo el paquete', 'Solo la contraseña', 'Nada', 'El usuario y la contraseña'], a: 1,
      e: 'Como en la captura: “bob” se lee, la contraseña no.' },
    { q: '¿Qué dice RFC 8907 sobre la protección de TACACS+?', o: ['Que cifra con AES', 'Que es ofuscación, no cifrado: no da integridad ni privacidad reales', 'Que no protege nada', 'Que usa TLS'], a: 1,
      e: 'Por eso se usa sobre una red de gestión separada.' },
    { q: 'Querés autorizar comando por comando a los administradores de los routers. ¿Qué usás?', o: ['RADIUS', 'TACACS+', 'Usuarios locales', 'SNMP'], a: 1,
      e: 'TACACS+ separa la autorización y la consulta por cada comando.' },
    { q: '¿Por qué conviene <code>aaa authentication login default group tacacs+ local</code> y no solo <code>group tacacs+</code>?', o: ['Es más rápido', 'Si el servidor no responde, se puede entrar con el usuario local de respaldo', 'Porque TACACS+ no autentica', 'Para cifrar'], a: 1,
      e: 'Sin respaldo, una caída del servidor te deja afuera de todos los equipos.' },
    { q: '¿En qué puerto y transporte escucha un servidor RADIUS de autenticación?', o: ['TCP 49', 'UDP 1812', 'UDP 514', 'TCP 1812'], a: 1,
      e: 'Las implementaciones viejas usaban el 1645.' },
    { q: 'En la captura de TACACS+, cada autenticación tiene cuatro paquetes (START, REPLY, CONTINUE, REPLY). ¿Por qué no dos?', o: ['Se repitieron por pérdidas', 'El servidor puede pedir datos de a uno: contesta pidiendo algo más, el router lo manda en un CONTINUE y recién ahí llega el resultado', 'Uno es de autorización', 'Es accounting'], a: 1,
      e: 'RFC 8907 §5: START, REPLY y CONTINUE.' },
  ],
  sources: [
    { title: 'RFC 2865, Remote Authentication Dial In User Service (RADIUS)', ref: '30-rfc/rfc2865.txt', url: 'https://www.rfc-editor.org/rfc/rfc2865',
      points: ['§2: funcionamiento y secreto compartido; §2.4: por qué UDP; §3: formato y puerto 1812.', '§4: Access-Request, Accept, Reject y Challenge; §5.2: contraseña oculta con MD5.'] },
    { title: 'RFC 8907, The TACACS+ Protocol', ref: '30-rfc/rfc8907.txt', url: 'https://www.rfc-editor.org/rfc/rfc8907',
      points: ['§3.4: conexión TCP al puerto 49; §4.1 y §4.5: cabecera, banderas y ofuscación del cuerpo.', '§5 a §7: autenticación (login ASCII), autorización y accounting separados.', '§10: la protección no alcanza los requisitos actuales; secretos compartidos y redes separadas.'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Paquetes 36871 a 36876 (RADIUS) y 36799 a 36860 (TACACS+), leídos con tshark.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['4.1 Configure network devices with local usernames and as an AAA client (TACACS+ and RADIUS) for management. Solo nombra el tema.'] },
  ],
};
