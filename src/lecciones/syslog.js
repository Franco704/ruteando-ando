// Unidad 5, lección 5. RFC 5424 resumida (PRI, facility, severity, formato, timeQuality); syslog de IOS de
// The Ultimate PCAP leído con tshark. Formato de IOS y comandos a verificar.
export const syslog = {
  id: 'syslog',
  unidad: 5,
  title: 'Syslog: leer lo que cuentan los equipos',
  keywords: 'syslog log registro mensaje pri prival facility severity severidad emergency alert critical error warning notice informational debug local7 rfc 5424 udp 514 logging host logging trap logging buffered service timestamps sequence-numbers %link-3-updown siem',
  tldr: 'Syslog es la forma estándar de que un equipo mande sus mensajes a un servidor central. Cada mensaje lleva una prioridad que junta dos datos: de qué parte del sistema viene (facility) y qué tan grave es (severity, de 0 a 7). Leer bien esos dos números y la hora es la mitad del trabajo.',
  goals: [
    'Calcular y leer el PRI: facility y severity.',
    'Conocer las ocho severidades y elegir qué nivel mandar al servidor.',
    'Leer un mensaje de IOS: %FACILIDAD-SEVERIDAD-NEMÓNICO.',
    'Entender por qué los logs necesitan hora sincronizada y un servidor central.',
  ],
  body: `
<h2>El problema</h2>
<p>Cada equipo anota lo que le pasa: una interfaz que se cae, un usuario que entra, una regla que bloquea algo. Si esos mensajes quedan solo en la memoria del equipo, se pierden al reiniciarlo, nadie los mira a tiempo y, si alguien entra al equipo, puede borrarlos. Hace falta mandarlos a un lugar central, en un formato que cualquier programa entienda.</p>

<h2>Cómo funciona</h2>
<h3>Quién manda a quién</h3>
<p>Un <strong>originador</strong> (el router, el firewall, el servidor) genera el mensaje y lo manda a un <strong>colector</strong>, a veces pasando por <strong>relays</strong> que reenvían. El transporte más común es <strong>UDP al puerto 514</strong>: rápido y simple, pero sin confirmación. Si se pierde un paquete, se pierde el mensaje. Hay variantes sobre TCP y TLS.</p>

<h3>La prioridad: facility y severity en un número</h3>
<p>Cada mensaje empieza con <code>&lt;PRI&gt;</code>, un número entre 0 y 191 que se arma así:</p>
<pre>PRI = facility × 8 + severity</pre>
<div class="table-wrap"><table>
  <thead><tr><th>Severity</th><th>Nombre</th><th>Ejemplo</th></tr></thead>
  <tbody>
    <tr><td>0</td><td>Emergency</td><td>el sistema no se puede usar</td></tr>
    <tr><td>1</td><td>Alert</td><td>hay que actuar ya</td></tr>
    <tr><td>2</td><td>Critical</td><td>falla de hardware</td></tr>
    <tr><td>3</td><td>Error</td><td>una interfaz cambió de estado por una falla</td></tr>
    <tr><td>4</td><td>Warning</td><td>algo anda mal, todavía no es un error</td></tr>
    <tr><td>5</td><td>Notice</td><td>normal pero significativo: alguien cambió la configuración</td></tr>
    <tr><td>6</td><td>Informational</td><td>un paquete coincidió con una regla que registra</td></tr>
    <tr><td>7</td><td>Debug</td><td>detalle para depurar</td></tr>
  </tbody>
</table></div>
<p>Cuanto <strong>más bajo</strong> el número, <strong>más grave</strong>. La facility dice de dónde viene: 0 kernel, 1 usuario, 2 correo, 3 demonios del sistema, 4 seguridad y autorización, y del 16 al 23 <strong>local0</strong> a <strong>local7</strong>, libres para lo que cada uno quiera. Los equipos de red suelen usar local7.</p>
<p>Ejemplo: <code>&lt;189&gt;</code> = 23 × 8 + 5: facility 23 (local7), severity 5 (Notice). Para desarmarlo: 189 ÷ 8 = 23, resto 5.</p>
<p>Al configurar un equipo se elige un <strong>nivel</strong>: se mandan los mensajes de esa severidad y de todas las más graves. Nivel 4 manda de 0 a 4. Nivel 7 manda todo, y en un equipo cargado puede ser demasiado.</p>

<h3>El resto del mensaje</h3>
<p>RFC 5424 define el formato moderno: después del PRI van la versión, la <strong>hora</strong> (con año, fracciones de segundo y zona horaria), el nombre del equipo, la aplicación, el proceso, un identificador de tipo de mensaje, <strong>datos estructurados</strong> (pares nombre=valor entre corchetes) y el texto. Por ejemplo, un mensaje inventado:</p>
<pre>&lt;38&gt;1 2026-03-14T09:26:53.589-03:00 srv-web sshd 4121 - [timeQuality tzKnown="1" isSynced="1"] Login fallido para admin desde 203.0.113.50</pre>
<p><code>&lt;38&gt;</code> es 4 × 8 + 6: seguridad, informativo. El dato estructurado <code>timeQuality</code> dice si el equipo conoce su zona horaria y si estaba sincronizado (por NTP) cuando escribió el mensaje. Muchos equipos, incluido IOS, siguen usando el formato viejo, sin año ni zona.</p>

<h3>Los mensajes de IOS</h3>
<p>IOS escribe el texto con su propio formato:</p>
<pre>número: fecha hora: %FACILIDAD-SEVERIDAD-NEMÓNICO: texto
75: Mar  3 19:59:48.266: %LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/2, changed state to up</pre>
<p>Ojo: la “facilidad” de IOS (<code>LINEPROTO</code>, <code>LINK</code>, <code>SYS</code>) es la parte del software que habla, no la facility de syslog (que es local7). La severidad sí coincide con la del PRI.</p>

<h2>La captura</h2>
<p>En The Ultimate PCAP (Johannes Weber), un router de laboratorio, 192.168.121.10, manda sus mensajes al colector 192.168.120.10 por UDP 514. Los primeros bytes de cada paquete:</p>
<pre>2248  &lt;189&gt;72: Mar  3 19:57:17.371: %LINK-5-CHANGED: Interface GigabitEthernet0/2, changed state to administratively down
2249  &lt;189&gt;73: Mar  3 19:57:18.377: %LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/2, changed state to down
3760  &lt;187&gt;74: Mar  3 19:59:46.152: %LINK-3-UPDOWN: Interface GigabitEthernet0/2, changed state to up
3787  &lt;189&gt;75: Mar  3 19:59:48.266: %LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/2, changed state to up</pre>
<ul>
  <li><code>&lt;189&gt;</code> es local7 con severity 5, y coincide con el <code>-5-</code> del texto; <code>&lt;187&gt;</code> es local7 con 3, como <code>%LINK-3-UPDOWN</code>.</li>
  <li>“administratively down” quiere decir que alguien hizo <code>shutdown</code>: no es una falla. Dos minutos y medio después la levantaron.</li>
  <li>Los números 72 a 75 son una secuencia: si falta uno, un mensaje se perdió en el camino (UDP no avisa).</li>
  <li>La hora no tiene año ni zona. El router escribe 19:57:17,371 y la captura recibe el paquete a las 19:57:18,381 UTC: hay un segundo de diferencia, igual en todos los mensajes. Uno de los dos relojes está corrido y, sin NTP en los dos, no se puede saber cuál.</li>
  <li>Otro router, 192.168.121.2, registra una regla de una ACL IPv6 que deja pasar SSH: <code>&lt;190&gt;</code> y <code>%IPV6_ACL-6-ACCESSLOGP</code>, severity 6.</li>
</ul>

<h2>Comandos</h2>
<pre><span class="c">IOS</span>
R1(config)# logging host 192.168.99.30            <span class="c">el colector</span>
R1(config)# logging trap warnings                  <span class="c">nivel para el colector: 0 a 4</span>
R1(config)# logging buffered 16384 informational   <span class="c">copia en la memoria del equipo</span>
R1(config)# service timestamps log datetime msec localtime show-timezone
R1(config)# service sequence-numbers
R1(config)# logging source-interface Loopback0     <span class="c">siempre la misma IP de origen</span>
R1# show logging
R1(config)# line console 0
R1(config-line)# logging synchronous               <span class="c">que los mensajes no corten lo que escribís</span></pre>
<div class="note verificar"><p>Comandos de IOS y formato de sus mensajes a verificar en Packet Tracer.</p></div>
<pre><span class="c">Linux</span>
logger -p local7.notice "prueba desde la consola"   <span class="c">mandar un mensaje propio</span>
journalctl -p warning -S today                      <span class="c">de warning para arriba, desde hoy</span>
sudo tcpdump -n -A -i any udp port 514              <span class="c">ver los mensajes que llegan</span></pre>
<div class="note verificar sin-fuente"><p>Comandos de Linux sin fuente en la carpeta.</p></div>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Todo al SIEM, con hora buena.</strong> Los logs de los equipos de red se juntan con los de servidores y firewalls. Si los relojes no están sincronizados, la línea de tiempo miente (como el segundo de diferencia de la captura, pero a veces son horas).</li>
  <li><strong>Mensajes que importan.</strong> Cambios de configuración (<code>%SYS-5-CONFIG_I</code> en IOS), accesos fallidos, interfaces que suben y bajan, cambios de vecinos de ruteo, ARP inspeccionado que descarta paquetes. Severity 5 o 6 no quiere decir “sin importancia”: un cambio de configuración a las 3 de la mañana es notice.</li>
  <li><strong>Un log que se calla también dice algo.</strong> Un equipo que deja de mandar mensajes puede estar caído, aislado o con el logging apagado por un intruso. Los huecos en la secuencia muestran mensajes perdidos.</li>
  <li><strong>Sin autenticación.</strong> Por UDP cualquiera puede mandar mensajes falsos al colector con el origen de otro equipo, y cualquiera en el camino los lee.</li>
</ul>
<div class="note verificar sin-fuente"><p>El mensaje <code>%SYS-5-CONFIG_I</code> y las prácticas de SIEM no tienen fuente en la carpeta. RFC 5424 §8 trata la seguridad del protocolo.</p></div>

<h2>La RFC</h2>
<p>RFC 5424 define el protocolo syslog moderno. §3 define los papeles (originador, relay, colector) y §4 los escenarios típicos; §6 el formato del mensaje; §6.2.1 el PRI, con las tablas de facility (0 a 23) y severity (0 a 7) y la cuenta facility × 8 + severity; §6.2.3 la hora, que exige año y zona horaria; §6.3 los datos estructurados y §7.1 el elemento <code>timeQuality</code>, que dice si el equipo estaba sincronizado. §8 trata la seguridad. El transporte por UDP (RFC 5426) y el formato viejo que todavía usan muchos equipos (RFC 3164) no están en la carpeta.</p>
`,
  lab: {
    titulo: 'Mandar y leer mensajes syslog',
    herramienta: 'Linux (namespaces, logger, tcpdump)',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Un namespace hace de equipo y otro de servidor de logs. Mandás mensajes con <code>logger</code> en los dos formatos (RFC 5424 y el viejo de BSD), los capturás en el servidor y desarmás el PRI de cada uno. Necesitás <code>iproute2</code>, <code>logger</code> (de util-linux) y <code>tcpdump</code>.</p>`,
    topologia: `[ equipo 10.5.0.1 ] ── veth ── [ srv 10.5.0.2 : UDP 514 ]`,
    pasos: [
      { titulo: 'Los dos equipos', html: `<pre>sudo ip netns add equipo; sudo ip netns add srv
sudo ip link add e0 type veth peer name s0
sudo ip link set e0 netns equipo; sudo ip link set s0 netns srv
sudo ip -n equipo addr add 10.5.0.1/24 dev e0; sudo ip -n srv addr add 10.5.0.2/24 dev s0
sudo ip -n equipo link set e0 up; sudo ip -n srv link set s0 up</pre>` },
      { titulo: 'El servidor escucha', html: `<pre>sudo ip netns exec srv tcpdump -n -A -i s0 udp port 514</pre>
<p>tcpdump hace de servidor: no guarda nada, pero muestra cada mensaje tal como llega. Dejalo abierto.</p>` },
      { titulo: 'Mandar', html: `<pre>sudo ip netns exec equipo logger -n 10.5.0.2 -P 514 -d --rfc5424 -p local4.warning -t lab "puerto Gi0/1 caido"
sudo ip netns exec equipo logger -n 10.5.0.2 -P 514 -d --rfc3164 -p auth.err -t lab "falla de login de admin"
sudo ip netns exec equipo logger -n 10.5.0.2 -P 514 -d --rfc5424 -p local7.notice -t lab "configuracion cambiada"</pre>
<p>Antes de mirar: calculá el PRI que esperás en cada uno. local4 es la facility 20, auth la 4 y local7 la 23; warning es 4, err 3 y notice 5.</p>` },
      { titulo: 'Leer', html: `<p>En cada mensaje capturado, ubicá el PRI, la versión (si hay), la hora, el equipo, la aplicación y el texto. ¿Qué trae el formato de RFC 5424 que el de BSD no? Al terminar: <code>sudo ip netns del equipo; sudo ip netns del srv</code>.</p>` },
    ],
    verificacion: `<pre><span class="c">&lt;164&gt;1 2026-…T…-03:00 … lab - - [timeQuality …] puerto Gi0/1 caido</span>
<span class="c">&lt;35&gt;Dec 18 … lab: falla de login de admin</span>
<span class="c">&lt;189&gt;1 2026-… lab - - [timeQuality …] configuracion cambiada</span></pre>`,
    solucion: `<p><strong>PRI.</strong> local4.warning = 20 × 8 + 4 = <strong>164</strong>; auth.err = 4 × 8 + 3 = <strong>35</strong>; local7.notice = 23 × 8 + 5 = <strong>189</strong>, el mismo del ejemplo de la lección.</p>
<p><strong>Los dos formatos.</strong> El de RFC 5424 sigue al PRI con la versión (<code>1</code>), una hora completa con año, fracciones de segundo y zona horaria, el nombre del equipo, la aplicación, guiones para el proceso y el identificador de mensaje que no se mandaron, y datos estructurados: <code>logger</code> agrega <code>timeQuality</code>, que dice si el reloj del equipo sabe su zona y está sincronizado. El formato BSD solo trae mes, día y hora, sin año ni zona: en un servidor que junta equipos de varios lugares, no alcanza para ordenar los hechos. Por eso la unidad insiste con NTP.</p>
<p><strong>UDP.</strong> Los mensajes viajan en un datagrama cada uno, sin respuesta: si el servidor no estuviera escuchando, <code>logger</code> no se enteraría. Es lo que la Mirada SOC llama perder logs en silencio.</p>`,
  },
  quiz: [
    { q: 'Un mensaje empieza con <code>&lt;187&gt;</code>. ¿Qué facility y severity tiene?', o: ['Facility 18, severity 7', 'Facility 23 (local7), severity 3 (Error)', 'Facility 3, severity 23', 'Facility 7, severity 18'], a: 1,
      e: '187 ÷ 8 = 23, resto 3.' },
    { q: '¿Cuál es más grave?', o: ['Severity 6 (Informational)', 'Severity 2 (Critical)', 'Severity 4 (Warning)', 'Severity 7 (Debug)'], a: 1,
      e: 'Cuanto más bajo el número, más grave.' },
    { q: 'Configurás <code>logging trap warnings</code> (nivel 4). ¿Qué mensajes llegan al colector?', o: ['Solo los de severity 4', 'Los de severity 0 a 4', 'Los de severity 4 a 7', 'Todos'], a: 1,
      e: 'El nivel elegido y todos los más graves.' },
    { q: 'En <code>%LINEPROTO-5-UPDOWN</code>, ¿qué es el 5?', o: ['La facility de syslog', 'La severidad: Notice', 'El número de interfaz', 'La versión'], a: 1,
      e: 'LINEPROTO es la parte de IOS que habla; la facility de syslog va en el PRI.' },
    { q: 'Ves <code>%LINK-5-CHANGED: ... changed state to administratively down</code>. ¿Qué pasó?', o: ['Se cortó el cable', 'Alguien apagó la interfaz con shutdown', 'Falló el transceptor', 'El vecino se reinició'], a: 1,
      e: 'Una falla daría %LINK-3-UPDOWN con “down”, severity 3.' },
    { q: 'Los mensajes de un router llevan los números 41, 42, 44, 45. ¿Qué indica?', o: ['Que el router se reinició', 'Que el mensaje 43 se perdió en el camino o no llegó al colector', 'Nada', 'Que alguien borró el log del router'], a: 1,
      e: 'Con service sequence-numbers, los huecos muestran pérdidas. Por UDP nadie avisa.' },
    { q: 'En la captura, el router escribe 19:57:17,371 y el paquete llega a las 19:57:18,381 UTC, con la misma diferencia en todos los mensajes. ¿Qué conclusión es correcta?', o: ['El paquete tardó un segundo en la red', 'Uno de los dos relojes está corrido un segundo; sin NTP no se sabe cuál', 'El router está en otra zona horaria', 'El colector perdió mensajes'], a: 1,
      e: 'Una LAN no tarda un segundo, y una diferencia constante es un reloj, no la red.' },
    { q: '¿Qué agrega el elemento <code>timeQuality</code> de RFC 5424?', o: ['La zona horaria del colector', 'Si el originador conocía su zona horaria y estaba sincronizado al escribir el mensaje', 'El tiempo que tardó el paquete', 'La severidad'], a: 1,
      e: 'Sirve para saber cuánto confiar en la hora de un mensaje.' },
  ],
  sources: [
    { title: 'RFC 5424, The Syslog Protocol', ref: '30-rfc/rfc5424.txt', url: 'https://www.rfc-editor.org/rfc/rfc5424',
      points: ['§3: originador, relay y colector; §6: formato; §6.2.1: PRI, facility y severity; §6.2.3: hora con año y zona.', '§6.3: datos estructurados; §7.1: timeQuality; §8: seguridad.'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Paquetes 2248, 2249, 3760, 3787 y 5239: mensajes de IOS por UDP 514, PRI, secuencia y hora, leídos con tshark.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['5.6 Interpret syslog message content, severity levels, and facilities. Solo nombra el tema.'] },
  ],
};
