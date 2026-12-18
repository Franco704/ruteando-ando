// Unidad 8, lección 5. Texto propio. Flujos según NIST SP 800-94 §6 (NBA: datos de flujo, retraso, alcance) y Security Onion
// (9.1 y 9.2: NetFlow como visibilidad extra); registro, exportador, muestreador y tiempos del ejemplo de ios_flow_monitor_global
// (cisco.ios, GPL v3, resumido); flow y netflow de eve.json en la documentación de Suricata. Datos de http.cap: su ficha.
export const netflow = {
  id: 'netflow',
  unidad: 8,
  title: 'Flujos: NetFlow, IPFIX y sFlow',
  keywords: 'netflow ipfix sflow flujo flow registro de flujo flow record exportador exporter colector collector flexible netflow cache timeout activo inactivo muestreo sampler 1 de 1000 udp 2055 nba network behavior analysis bidireccional unidireccional eve.json flow netflow community id conn.log',
  tldr: 'Un flujo es el resumen de una conversación: quién con quién, qué puertos, cuántos paquetes y bytes, cuándo empezó y terminó. Los routers, switches y firewalls ya ven todo el tráfico que pasa por ellos: con NetFlow (o IPFIX, o sFlow) lo resumen en flujos y se los mandan a un colector. No hay contenido, pero alcanza para ver escaneos, exfiltraciones y equipos que hablan con quien no deben, en lugares donde nunca vas a poner un sensor.',
  goals: [
    'Definir un flujo y listar los campos que trae un registro.',
    'Explicar el recorrido exportador → colector, los tiempos de exportación y el muestreo.',
    'Distinguir registros unidireccionales de bidireccionales y leer un evento flow de eve.json.',
    'Decidir cuándo alcanzan los flujos y cuándo hace falta la captura completa.',
  ],
  body: `
<h2>El problema</h2>
<p>La empresa tiene un sensor de Zeek y Suricata en el datacenter y 40 sucursales sin nada. Poner un sensor por sucursal es caro, y además no hay dónde colgar un tap. Pero cada sucursal tiene un router que ve <em>todo</em> lo que entra y sale. Si ese router pudiera contar “quién habló con quién, cuánto y cuándo”, tendrías visibilidad en las 40 sin instalar nada. Eso es NetFlow.</p>
<p>La documentación de Security Onion lo plantea igual: lo ideal es un sensor en cada segmento, y donde no se puede, los flujos que exportan firewalls, switches y routers son la visibilidad que queda.</p>

<h2>Cómo funciona</h2>
<h3>Qué es un flujo</h3>
<p>NIST SP 800-94 lo define como una sesión de comunicación entre dos equipos, y lista lo que interesa de cada una:</p>
<ul>
  <li>direcciones IP de origen y destino;</li>
  <li>puertos TCP o UDP de origen y destino, o tipo y código de ICMP;</li>
  <li>cantidad de paquetes y de bytes;</li>
  <li>la hora de inicio y la de fin.</li>
</ul>
<p>Es lo mismo que una línea de <code>conn.log</code> de Zeek o de la tabla de conversaciones de Wireshark, pero armado por un equipo de red y sin guardar ni un byte del contenido.</p>

<h3>El recorrido</h3>
<pre>  [ router: exportador ] ──UDP──▶ [ colector ] ──▶ [ análisis: búsquedas, tableros, alertas ]
     arma flujos en su caché         recibe y guarda</pre>
<ol>
  <li><strong>El exportador</strong> (router, switch o firewall) mira los paquetes de una interfaz y los agrupa en una <strong>caché</strong>. Los campos que definen a qué flujo pertenece un paquete son las <em>claves</em> (direcciones, puertos, protocolo, interfaz); los que se acumulan son los <em>contadores</em> (bytes, paquetes, primera y última vez, flags de TCP que aparecieron).</li>
  <li>Cuando un flujo <strong>termina o vence</strong>, lo saca de la caché y lo manda al colector en un datagrama UDP. Dos tiempos lo deciden: el <strong>inactivo</strong> (si no llega ningún paquete en, por ejemplo, 10 segundos, el flujo se da por cerrado) y el <strong>activo</strong> (una conversación larga se exporta en pedazos, por ejemplo cada 60 segundos, para no esperar a que termine).</li>
  <li><strong>El colector</strong> los recibe y los guarda para buscar. En Security Onion es una integración de Elastic (“NetFlow Records”) que escucha en un puerto UDP; hay que abrir ese puerto en su firewall para el exportador.</li>
</ol>

<h3>Muestreo</h3>
<p>En un enlace muy cargado, mirar cada paquete cuesta CPU. Un <strong>muestreador</strong> hace que el exportador mire, por ejemplo, 1 de cada 1000 paquetes al azar. Los totales se estiman bien (multiplicás por 1000), pero una conversación de 3 paquetes tiene muchas chances de no aparecer nunca. Para tableros de capacidad, alcanza; para buscar un equipo que mandó un solo paquete raro, no.</p>

<h3>NetFlow, IPFIX y sFlow</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Formato</th><th>Qué es</th></tr></thead>
  <tbody>
    <tr><td><strong>NetFlow v9</strong></td><td>El formato de Cisco que popularizó la idea. Usa <em>plantillas</em>: el exportador avisa primero qué campos trae cada registro y después manda los datos. NIST lo cita por su RFC, la 3954.</td></tr>
    <tr><td><strong>IPFIX</strong></td><td>La versión estándar del IETF, heredera de NetFlow v9, con la misma idea de plantillas. Wireshark la decodifica y hasta tiene un formato de archivo propio para guardarla.</td></tr>
    <tr><td><strong>sFlow</strong></td><td>Otra familia: en lugar de armar flujos en el equipo, manda muestras de paquetes y contadores, y el colector reconstruye.</td></tr>
  </tbody>
</table></div>
<div class="note verificar sin-fuente"><p>De NetFlow v9, IPFIX y sFlow la carpeta solo tiene menciones (NIST, la guía de Wireshark, el módulo de Ansible): las RFC 3954 y 7011 y la especificación de sFlow no están. Lo de plantillas y muestras de paquetes queda a verificar en esas fuentes.</p></div>

<h3>En una dirección o en las dos</h3>
<p>Un registro de NetFlow clásico es <strong>unidireccional</strong>: una conexión TCP son dos flujos, uno de ida y otro de vuelta. Zeek y los eventos <code>flow</code> de Suricata son <strong>bidireccionales</strong>: un registro por conversación, con contadores para cada sentido. La documentación de Suricata lo dice así: si activás sus registros <code>netflow</code>, vas a tener el doble que de <code>flow</code>. Al comparar herramientas, contá en la misma unidad.</p>

<h2>La captura: un flujo de Suricata</h2>
<p>La documentación de Suricata trae este evento <code>flow</code> de ejemplo (recortado):</p>
<pre>{ "event_type": "flow", "flow_id": 1332028388187153,
  "flow": { "pkts_toserver": 5, "pkts_toclient": 4,
            "bytes_toserver": 338, "bytes_toclient": 272,
            "start": "2003-12-16T13:21:44.891921+0000",
            "end":   "2003-12-16T13:21:45.346457+0000",
            "state": "closed", "reason": "shutdown", "alerted": true },
  "community_id": "1:LQU9qZlK+B5F3KDmev6m5PMibrg=" }</pre>
<ul>
  <li><strong>Nueve paquetes, 610 bytes, medio segundo</strong>: una conversación corta, con un poco más de ida que de vuelta.</li>
  <li><code>alerted: true</code>: en ese flujo hubo una alerta. El <code>flow_id</code> lleva a ella; el <code>community_id</code> es un hash de la conversación pensado para encontrarla en otras herramientas que lo calculen: la documentación pide usar la misma semilla en todas las que lo escriban.</li>
  <li>Un registro NetFlow de esta conversación serían dos: 5 paquetes y 338 bytes en un sentido, 4 y 272 en el otro.</li>
</ul>

<h2>Comandos</h2>
<p>En IOS, “Flexible NetFlow” se arma en cuatro piezas. Así lo configura el ejemplo del módulo <code>ios_flow_monitor_global</code> de Ansible (recortado):</p>
<pre>flow record REGISTRO-V4
 match ipv4 protocol
 match ipv4 source address
 match ipv4 destination address
 match transport source-port
 match transport destination-port       <span class="c">match: las claves del flujo</span>
 collect counter bytes
 collect counter packets
 collect timestamp sys-uptime first
 collect timestamp sys-uptime last
 collect transport tcp flags             <span class="c">collect: lo que se acumula</span>
flow exporter AL-COLECTOR
 destination 192.0.2.1
 source Loopback0
 transport udp 2055
sampler MUESTRA
 mode random 1 out-of 1000
flow monitor MONITOR
 exporter AL-COLECTOR
 record REGISTRO-V4
 cache timeout inactive 10
 cache timeout active 60
interface GigabitEthernet1
 ip flow monitor MONITOR sampler MUESTRA input</pre>
<div class="note verificar"><p>Los comandos salen de los ejemplos de los módulos <code>ios_flow_monitor_global</code> e <code>ios_flow_monitor_interfaces</code> de la colección <code>cisco.ios</code>. El mismo módulo avisa que un Catalyst 9300 rechaza algunos de estos <code>collect</code> y pide contadores largos y horas absolutas: comprobalos en tu equipo o en Packet Tracer.</p></div>
<p>En Suricata, los registros unidireccionales se prenden en la salida <code>eve-log</code> de <code>suricata.yaml</code>:</p>
<pre>- netflow:
    enabled: yes</pre>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Lo que se ve bien.</strong> NIST le da a este tipo de análisis (NBA, análisis del comportamiento de la red) ventaja para detectar escaneos, denegaciones de servicio y gusanos que se propagan, y para reconstruir desde qué equipo arrancó una infección: todo eso deja un dibujo raro en los flujos aunque el contenido esté cifrado.</li>
  <li><strong>Políticas.</strong> Un equipo de usuario que <em>recibe</em> conexiones como si fuera un servidor, una sucursal que habla con otra directamente o un servidor que manda gigas a un destino nuevo de Internet: son preguntas que se contestan con flujos sin abrir un paquete.</li>
  <li><strong>Lo que llega tarde.</strong> Los flujos se exportan en tandas, cada minuto o cada media hora según la configuración. NIST lo marca como el límite principal: un ataque rápido puede terminar antes de que veas su flujo.</li>
  <li><strong>Lo que no se ve.</strong> Un flujo no tiene contenido ni nombres: no sabés qué URL ni qué archivo. Con muestreo, además, lo chico desaparece. Para eso sigue haciendo falta el sensor con captura completa, que cubre pocas redes pero ve todo.</li>
  <li><strong>El exportador también es un dato.</strong> Los flujos viajan por UDP sin cifrar hacia el colector: quien los capture tiene el mapa de quién habla con quién. Mandalos por la red de gestión.</li>
</ul>

<h2>Para leer más</h2>
<p>NIST SP 800-94, sección 6 (componentes de NBA, datos de flujo, capacidades de detección y limitaciones). En la documentación de Security Onion, 9.1 (visibilidad de red adicional) y 9.2 (cómo recibir NetFlow), y el caso de uso “Minimal Netflow Collector” (5.3.4). En la de Suricata, la página de salida EVE JSON (registros <code>flow</code> y <code>netflow</code>).</p>
`,
  lab: {
    titulo: 'De paquetes a flujos con Suricata',
    herramienta: 'Suricata, jq',
    verificar: 'sin-fuente',
    enunciado: `<p>Corrés Suricata sobre <code>http.cap</code> (la captura de una descarga web de la <a href="https://wiki.wireshark.org/SampleCaptures" target="_blank" rel="noopener">wiki de Wireshark</a>) con los registros <code>flow</code> y <code>netflow</code> prendidos, y comparás lo que dan con la tabla de conversaciones de la captura. Necesitás <code>suricata</code> y <code>jq</code>.</p>`,
    pasos: [
      { titulo: 'Prender netflow', html: `<p>Copiá el <code>suricata.yaml</code> de tu instalación a una carpeta de trabajo y, dentro de la salida <code>eve-log</code>, cambiá <code>#- netflow</code> por:</p>
<pre>        - netflow:
            enabled: yes</pre>
<p>Dejá activo <code>- flow</code>, que viene prendido.</p>` },
      { titulo: 'Leer la captura', html: `<pre>mkdir salida
suricata -c suricata.yaml -r http.cap -l salida/
jq -r '.event_type' salida/eve.json | sort | uniq -c</pre>
<p>Antes de mirar: la ficha de <code>http.cap</code> tiene tres conversaciones IP (una descarga web grande, un pedido a un servidor de publicidad y un DNS). ¿Cuántos eventos <code>flow</code> esperás? ¿Y <code>netflow</code>?</p>` },
      { titulo: 'Los flujos', html: `<pre>jq -r 'select(.event_type == "flow") | [.proto, .src_ip, .dest_ip, .dest_port, .flow.pkts_toserver, .flow.pkts_toclient, .flow.bytes_toserver, .flow.bytes_toclient] | @tsv' salida/eve.json
jq -r 'select(.event_type == "netflow") | [.proto, .src_ip, .dest_ip, .netflow.pkts, .netflow.bytes] | @tsv' salida/eve.json</pre>
<p>Buscá el flujo de la descarga grande. ¿Hacia qué lado van casi todos los bytes? ¿Coincide con lo que dice la ficha (34 tramas, unos 20 kB, la mayoría hacia el cliente)?</p>` },
      { titulo: 'Unir flow y netflow', html: `<pre>jq -r 'select(.event_type == "flow" or .event_type == "netflow") | [.event_type, .flow_id, .src_ip, .dest_ip] | @tsv' salida/eve.json | sort -k2</pre>
<p>¿Cuántos registros netflow comparten el <code>flow_id</code> de cada flow? ¿En qué se diferencian sus direcciones?</p>` },
    ],
    verificacion: `<pre><span class="c">paso 2: unos 3 flow y el doble de netflow</span>
<span class="c">paso 3: en la descarga, la mayoría de paquetes y bytes van del servidor (65.208.228.223) al cliente</span>
<span class="c">paso 4: dos netflow por cada flow, con origen y destino invertidos</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> Un evento <code>flow</code> por conversación: tres, como la tabla de la ficha (las cuentas pueden variar en uno según la versión de Suricata, por ejemplo si separa un flujo que empezó antes de la captura). De <code>netflow</code> hay el doble, porque cada registro cuenta un solo sentido: lo dice la documentación de EVE.</p>
<p><strong>Paso 3.</strong> La ficha dice que 145.254.160.237 recibió 18 tramas y unos 19 kB de 65.208.228.223 y mandó 16 tramas y 1351 bytes: es una descarga. En el <code>flow</code> eso aparece como <code>bytes_toclient</code> mucho mayor que <code>bytes_toserver</code>, y en <code>netflow</code> como dos registros muy desparejos. Así se ve una exfiltración al revés: muchos bytes del cliente hacia afuera.</p>
<p><strong>Paso 4.</strong> Los dos <code>netflow</code> de una conversación llevan el mismo <code>flow_id</code> que su <code>flow</code>, con origen y destino invertidos entre sí. Si comparás flujos de un router (unidireccionales) con un sensor (bidireccional), contá conversaciones, no registros.</p>`,
  },
  quiz: [
    { q: '¿Qué trae un registro de flujo?', o: ['El contenido de los paquetes', 'Direcciones, puertos (o tipo de ICMP), paquetes, bytes y horas de inicio y fin', 'Solo las direcciones MAC', 'Los nombres de dominio pedidos'], a: 1,
      e: 'Es la lista de NIST SP 800-94: un resumen de la conversación, sin contenido.' },
    { q: 'Una conversación SSH dura dos horas. Con un tiempo activo de 60 s, ¿cuándo la ve el colector?', o: ['Recién al terminar', 'En pedazos, uno por minuto mientras dure', 'Nunca, porque es larga', 'Solo si hay muestreo'], a: 1,
      e: 'El tiempo activo exporta las conversaciones largas en tramos; el inactivo cierra las que dejaron de mandar.' },
    { q: 'Con un muestreo de 1 cada 1000 paquetes, ¿qué es lo más probable que no veas?', o: ['El total de tráfico de la interfaz', 'Las descargas grandes', 'Una conversación de 3 paquetes', 'El top de destinos'], a: 2,
      e: 'Los totales se estiman bien multiplicando; lo chico tiene muchas chances de no caer nunca en la muestra.' },
    { q: 'Un router exporta NetFlow y Suricata escribe eventos flow de la misma red. Ves el doble de registros del router. ¿Por qué?', o: ['El router duplica', 'NetFlow es unidireccional: un registro por sentido; flow de Suricata es bidireccional', 'Suricata pierde la mitad', 'Por el muestreo'], a: 1,
      e: 'La documentación de Suricata lo dice: netflow da el doble que flow.' },
    { q: 'En un evento flow de eve.json, ¿qué campo sirve para encontrar la misma conversación en los logs de otra herramienta?', o: ['flow_id', 'community_id', 'timestamp', 'event_type'], a: 1,
      e: 'flow_id es interno de Suricata; community_id es un hash pensado para compartirse entre herramientas, siempre que usen la misma semilla.' },
    { q: 'Según NIST, ¿cuál es la limitación principal de detectar con flujos de routers?', o: ['Que no ven el tráfico cifrado', 'El retraso: los flujos llegan en tandas y un ataque rápido puede terminar antes', 'Que solo funcionan con IPv6', 'Que no cuentan bytes'], a: 1,
      e: 'Los flujos se mandan cada minuto o cada media hora; el contenido cifrado no les cambia nada, porque nunca lo miran.' },
    { q: 'Querés saber qué archivo bajó un equipo comprometido. ¿Alcanzan los flujos?', o: ['Sí, traen el nombre', 'No: dicen con quién y cuántos bytes, pero no el contenido; hace falta captura o logs de aplicación', 'Sí, si no hay muestreo', 'Sí, con IPFIX'], a: 1,
      e: 'Los flujos son metadatos de la conversación. El archivo está en la captura completa o en los logs de Zeek.' },
  ],
  sources: [
    { title: 'NIST SP 800-94, Guide to Intrusion Detection and Prevention Systems', ref: '50-seguridad/nist/nist-sp800-94-idps.md', url: 'https://csrc.nist.gov/pubs/sp/800/94/final',
      points: ['§6.1.1: sensores que usan datos de flujo de routers; definición de flujo y sus campos; NetFlow (RFC 3954) y sFlow.', '§6.2: detección de DoS, escaneos y gusanos; retraso por los envíos en tandas; un sensor de flujos cubre muchas redes. Dominio público.'] },
    { title: 'Documentación de Security Onion', ref: '50-seguridad/security-onion/securityonion-docs.md', url: 'https://docs.securityonion.net/',
      points: ['9.1 Additional Network Visibility y 9.2 NetFlow: integración NetFlow Records, puerto UDP y regla de firewall.', '5.3.4 Minimal Netflow Collector. Licencia CC BY 4.0.'] },
    { title: 'Colección Ansible cisco.ios: ios_flow_monitor_global e ios_flow_monitor_interfaces', ref: '60-semisenior/automatizacion/cisco.ios-docs/', url: 'https://github.com/ansible-collections/cisco.ios',
      points: ['Ejemplos: flow record (match y collect), flow exporter por UDP 2055, sampler 1 de 1000, timeouts 10 y 60 s, ip flow monitor por interfaz; aviso del Catalyst 9300. GPL v3, resumido.'] },
    { title: 'Documentación de Suricata: EVE JSON Output', ref: '50-seguridad/suricata/md/output_eve_eve-json-output.md', url: 'https://docs.suricata.io/',
      points: ['output_eve_eve-json-output.md: registros netflow unidireccionales contra flow bidireccionales; evento flow de ejemplo; community_id y su semilla.', 'output_eve_eve-json-format.md: campos del evento netflow (pkts, bytes, start, end).'] },
    { title: 'Captura http.cap (wiki de Wireshark)', ref: '40-trafico/muestras/http.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Las tres conversaciones IP de la ficha.'] },
  ],
};
