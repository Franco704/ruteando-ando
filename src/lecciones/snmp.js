// Unidad 5, lección 4. Systems Approach §9.3.2 adaptado (CC BY 4.0); RFC 3411 resumida (arquitectura SNMPv3,
// clases de PDU, amenazas, securityLevel); SNMP de The Ultimate PCAP leído con tshark. Comandos IOS a verificar.
export const snmp = {
  id: 'snmp',
  unidad: 5,
  title: 'SNMP: preguntarle a la red cómo está',
  keywords: 'snmp simple network management protocol gestion monitoreo manager agente mib mib-ii oid asn.1 ber get getnext getbulk set response trap inform notificacion 161 162 community public private v1 v2c v3 usm noauthnopriv authnopriv authpriv engineid snmp-server',
  tldr: 'SNMP es una consulta y respuesta muy simple: un gestor le pide a un agente el valor de una variable (contadores de interfaz, CPU, estado) y el agente avisa solo cuando pasa algo (trap). Las variables tienen un número único en el árbol de la MIB. Las versiones 1 y 2c viajan con la “contraseña” en claro; la 3 agrega autenticación y cifrado.',
  goals: [
    'Explicar los papeles de gestor y agente, y las operaciones GET, GETNEXT, SET y las notificaciones.',
    'Leer un OID y entender qué es la MIB.',
    'Distinguir SNMPv1/v2c (community) de SNMPv3 y sus tres niveles de seguridad.',
    'Reconocer los riesgos de SNMP mal configurado.',
  ],
  body: `
<h2>El problema</h2>
<p>Una red tiene decenas o miles de equipos, y cada uno sabe cosas útiles: cuántos bytes pasaron por cada interfaz, cuántos paquetes descartó, cuánta memoria le queda, si un ventilador falló. Entrar a cada equipo a mirar no escala. Hace falta una forma estándar de preguntárselo a todos desde un solo lugar, con un programa que haga gráficos y avise cuando algo se rompe.</p>

<h2>Cómo funciona</h2>
<h3>Gestor, agente y MIB</h3>
<p>SNMP es, en el fondo, un protocolo de pedido y respuesta especializado (Systems Approach §9.3.2). Un <strong>gestor</strong> (el programa de monitoreo) le hace pedidos a un <strong>agente</strong> (un proceso que corre en el router, el switch o el servidor). Va sobre UDP.</p>
<p>¿Cómo dice el gestor qué dato quiere, y cómo sabe el agente qué variable leer? Con la <strong>MIB</strong> (management information base): la definición de las variables que se pueden consultar. MIB-II las agrupa por tema: el sistema (nombre, ubicación, cuánto hace que está prendido), las interfaces (dirección física, paquetes enviados y recibidos), la traducción de direcciones (la tabla ARP), IP (tabla de ruteo, datagramas reenviados y descartados), TCP, UDP, ICMP y el propio SNMP.</p>
<p>Cada variable tiene un identificador único, el <strong>OID</strong>, escrito con puntos como un nombre de dominio pero de izquierda a derecha y con números. Por ejemplo, <code>1.3.6.1.2.1.4.3</code> es <code>ipInReceives</code>, el contador de datagramas IP recibidos: el prefijo <code>1.3.6.1.2.1</code> es la MIB-II y el <code>4</code> es el grupo IP. Los valores viajan codificados con ASN.1/BER.</p>

<h3>Operaciones</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Clase</th><th>Operaciones</th><th>Para qué</th></tr></thead>
  <tbody>
    <tr><td>Lectura</td><td>GetRequest, GetNextRequest, GetBulkRequest</td><td>Leer variables. GETNEXT pide “la que sigue” y permite recorrer una tabla sin saber cuántas filas tiene.</td></tr>
    <tr><td>Escritura</td><td>SetRequest</td><td>Cambiar una variable: apagar una interfaz, cambiar un valor.</td></tr>
    <tr><td>Respuesta</td><td>Response, Report</td><td>La respuesta del agente (o un aviso de error de seguridad, en v3).</td></tr>
    <tr><td>Notificación</td><td>Trap, InformRequest</td><td>El agente avisa solo, sin que le pregunten: una interfaz se cayó. El Inform pide confirmación; el Trap no.</td></tr>
  </tbody>
</table></div>
<p>Las consultas van al agente en el puerto UDP <strong>161</strong>; las notificaciones, al gestor en el <strong>162</strong>.</p>

<h3>Versiones y seguridad</h3>
<ul>
  <li><strong>SNMPv1 y v2c</strong> se “autentican” con una <strong>community</strong>: una cadena de texto que viaja en claro en cada paquete. Quien la ve, la tiene. Suele haber una de solo lectura y otra de lectura y escritura, y muchos equipos traían <code>public</code> y <code>private</code> de fábrica.</li>
  <li><strong>SNMPv3</strong> agrega usuarios y un modelo de seguridad (USM) con tres niveles: <strong>noAuthNoPriv</strong> (sin autenticar ni cifrar), <strong>authNoPriv</strong> (autentica pero no cifra) y <strong>authPriv</strong> (autentica y cifra). Cada agente tiene un identificador propio, el <strong>engineID</strong>.</li>
</ul>
<p>RFC 3411 dice contra qué tiene que proteger un modelo de seguridad: que alguien modifique un mensaje en el camino, que se haga pasar por otro, que reordene o repita mensajes, y que lea lo que viaja. No le pide protegerse de un ataque de denegación de servicio ni del análisis de tráfico.</p>

<h2>La captura</h2>
<p>The Ultimate PCAP (Johannes Weber) tiene las tres versiones. Las communities se muestran recortadas:</p>
<pre><span class="c">v2c: un monitoreo pide los contadores de una interfaz de un router, por IPv6</span>
4073  2003:51:6012:120::13 → 2003:51:6012:121::2 :161   get-request, community "n5rA…"
        1.3.6.1.2.1.31.1.1.1.1.2   1.3.6.1.2.1.31.1.1.1.6.2   1.3.6.1.2.1.31.1.1.1.10.2
4074  respuesta en 3 ms: "Fa0/1", 3674543850, 3684015371   <span class="c">nombre y bytes de entrada y salida</span>

<span class="c">v1: alguien le pregunta el estado a una impresora</span>
21546 10.82.185.11 → 192.168.11.10 :161   get-request, community "public"
21547 respuesta: 3, 1, " "

<span class="c">v2c: un firewall manda un trap al gestor</span>
32597 192.168.3.2 → 192.168.3.85 :162     trap, community "pass…", decenas de variables

<span class="c">v3: descubrimiento del engineID y después pedidos cifrados</span>
36955 194.247.5.20 → 194.247.5.12 :161    get-request sin usuario, sin autenticar ni cifrar
36956 respuesta: report usmStatsUnknownEngineIDs     <span class="c">"no me conocés: mi engineID es este"</span>
36957 get-request, usuario "checkmk", flags auth + priv    <span class="c">el contenido ya no se lee</span></pre>
<ul>
  <li>En v1 y v2c se lee todo: la community, los OID y los valores. Con la community del paquete 4073 cualquiera puede leer lo mismo que el monitoreo (y si fuera de escritura, cambiarlo).</li>
  <li>La community del trap empieza con “pass” y tiene números: alguien eligió una contraseña de verdad para algo que viaja en claro.</li>
  <li>En v3 el primer intercambio es para descubrir el engineID del agente; desde el tercer paquete, con authPriv, Wireshark ya no puede mostrar qué se pide.</li>
  <li>Los contadores del paquete 4074 son de 64 bits (Counter64): un contador de 32 bits en una interfaz rápida se da vuelta en pocos minutos.</li>
</ul>
<div class="note verificar sin-fuente"><p>Los nombres de los OID de la captura (ifName, ifHCInOctets e ifHCOutOctets de IF-MIB, y las variables de impresora de HOST-RESOURCES-MIB) salen de la decodificación de Wireshark; esas MIB no están en la carpeta. Tampoco están las RFC de los puertos 161 y 162 ni de las communities: los puertos se ven en la captura.</p></div>

<h2>Comandos</h2>
<pre><span class="c">IOS: v2c de solo lectura, limitado a la red de monitoreo</span>
R1(config)# access-list 10 permit 192.168.99.0 0.0.0.255
R1(config)# snmp-server community Xq7…larga RO 10
R1(config)# snmp-server location Sala de racks, piso 2
R1(config)# snmp-server host 192.168.99.20 version 2c Xq7…larga   <span class="c">a quién mandarle los traps</span>
R1(config)# snmp-server enable traps

<span class="c">IOS: v3 con authPriv</span>
R1(config)# snmp-server group MONITOREO v3 priv
R1(config)# snmp-server user nagios MONITOREO v3 auth sha ClaveAuth priv aes 128 ClavePriv</pre>
<div class="note verificar"><p>Comandos de IOS a verificar en Packet Tracer (la versión del programa puede no tener SNMPv3).</p></div>
<pre><span class="c">Linux (net-snmp)</span>
snmpget -v2c -c COMMUNITY 192.0.2.1 1.3.6.1.2.1.1.5.0          <span class="c">sysName</span>
snmpwalk -v3 -l authPriv -u nagios -a SHA -A ClaveAuth -x AES -X ClavePriv 192.0.2.1 1.3.6.1.2.1.2</pre>
<div class="note verificar sin-fuente"><p>Opciones de <code>snmpget</code> y <code>snmpwalk</code> sin fuente en la carpeta.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Community por defecto o adivinable.</strong> <code>public</code> abre la configuración del equipo a cualquiera que llegue al puerto 161: tablas de ruteo, ARP, interfaces. Con una community de escritura, además se puede cambiar.</li>
  <li><strong>Reconocimiento.</strong> Barridos al puerto UDP 161 probando communities comunes son un paso típico después de entrar a una red.</li>
  <li><strong>Las notificaciones son alertas.</strong> Un trap de “interfaz caída” o de “autenticación fallida” (alguien probó una community incorrecta) tiene que llegar al SIEM, no quedar solo en el programa de monitoreo.</li>
  <li><strong>Qué pedir.</strong> SNMPv3 con authPriv, solo lectura salvo que haga falta, una ACL con las IP de los gestores y SNMP apagado en los equipos que no se monitorean.</li>
</ul>
<div class="note verificar sin-fuente"><p>Las prácticas de esta sección no tienen fuente en la carpeta, salvo lo que dice RFC 3411 sobre amenazas.</p></div>

<h2>La RFC</h2>
<p>RFC 3411 describe la arquitectura de SNMP versión 3. §1.4 enumera las amenazas: modificación de la información y suplantación (principales), modificación del flujo de mensajes y lectura (secundarias), y deja fuera la denegación de servicio y el análisis de tráfico. §2.8 define las clases de PDU (lectura, escritura, respuesta, notificación). §3.1.1 describe el motor SNMP y su engineID. §3.4.3 define los tres niveles de seguridad, de noAuthNoPriv a authPriv. Las operaciones en sí (RFC 3416) y el transporte (RFC 3417) no están en la carpeta.</p>
`,
  quiz: [
    { q: '¿Qué hace un agente SNMP?', o: ['Recolecta los datos de todos los equipos', 'Corre en el equipo gestionado, responde los pedidos del gestor y manda notificaciones', 'Es la base de datos de OID', 'Cifra los mensajes'], a: 1,
      e: 'El gestor pregunta; el agente responde y avisa.' },
    { q: '¿Para qué sirve GETNEXT?', o: ['Para escribir una variable', 'Para pedir la variable que sigue y así recorrer una tabla sin conocer sus filas', 'Para mandar un trap', 'Para descubrir el engineID'], a: 1,
      e: 'Es lo que usa un snmpwalk.' },
    { q: 'Un router avisa por SNMP que se cayó una interfaz, sin que nadie le pregunte. ¿Qué operación es y a qué puerto va?', o: ['GetResponse, 161', 'Trap o Inform, al puerto 162 del gestor', 'SetRequest, 162', 'Report, 161'], a: 1,
      e: 'Las notificaciones van al gestor, al 162.' },
    { q: '¿Qué problema tienen SNMPv1 y v2c?', o: ['No tienen MIB', 'La community viaja en claro en cada paquete', 'No funcionan sobre UDP', 'No permiten leer contadores'], a: 1,
      e: 'Como se ve en el paquete 4073 de The Ultimate PCAP.' },
    { q: '¿Qué nivel de seguridad de SNMPv3 autentica y cifra?', o: ['noAuthNoPriv', 'authNoPriv', 'authPriv', 'community'], a: 2,
      e: 'authNoPriv autentica pero deja el contenido a la vista.' },
    { q: 'En el OID <code>1.3.6.1.2.1.4.3</code>, ¿qué indica el <code>1.3.6.1.2.1</code>?', o: ['La IP del agente', 'La MIB-II; el 4 es el grupo IP y el 3 la variable ipInReceives', 'El puerto', 'La versión de SNMP'], a: 1,
      e: 'Ejemplo de Systems Approach §9.3.2.' },
    { q: 'En un barrido ves cientos de paquetes al puerto UDP 161 de distintos equipos, cada uno con communities distintas. ¿Qué es?', o: ['Monitoreo normal', 'Alguien probando communities para leer (o cambiar) la configuración de los equipos', 'Sincronización de hora', 'Tráfico de DHCP'], a: 1,
      e: 'Reconocimiento: buscar el equipo que todavía tiene “public”.' },
  ],
  sources: [
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach, §9.3.2 Network Management (SNMP)', ref: '10-libros/systems-approach/applications_infrastructure.md', url: 'https://book.systemsapproach.org/applications/infrastructure.html',
      points: ['SNMP como pedido y respuesta sobre UDP; GET, SET y GET-NEXT; MIB-II y sus grupos; OID y ASN.1/BER; el ejemplo de ipInReceives.', 'Licencia CC BY 4.0: adaptado.'] },
    { title: 'RFC 3411, An Architecture for Describing SNMP Management Frameworks', ref: '30-rfc/rfc3411.txt', url: 'https://www.rfc-editor.org/rfc/rfc3411',
      points: ['§1.4: amenazas; §2.8: clases de PDU; §3.1.1: motor y engineID; §3.4.3: securityLevel.'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Paquetes 4073 y 4074 (v2c por IPv6), 21546 y 21547 (v1), 32597 (trap v2c) y 36955 a 36957 (v3), leídos con tshark. Communities recortadas.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['5.4 Describe the function of SNMP in network operations. Solo nombra el tema.'] },
  ],
};
