// Unidad 8, lección 6. Texto propio sobre la documentación de Security Onion (CC BY 4.0): Introduction (2.1 a 2.3),
// First Time Users (instalación IMPORT y subida de pcap), Architecture (5.4: Import, Evaluation, Standalone, Distributed y
// tipos de nodo), Hardware (5.5.2 mínimos y 5.5.7 NIC), Console (6.2 Alerts, 6.3 Dashboards y OQL, 6.4 Hunt, 6.5 Cases,
// 6.7 PCAP), Full Packet Capture (8.4), Host Visibility (10.1 a 10.4) y so-import-pcap (19.7). Resumida y citada.
export const securityOnion = {
  id: 'security-onion',
  unidad: 8,
  title: 'Security Onion: la plataforma del SOC',
  keywords: 'security onion so soc consola alerts dashboards hunt cases pcap detections cyberchef oql groupby sortby import evaluation standalone distribuido manager search node sensor heavy node receiver idh elastic agent fleet osquery syslog logstash redis elasticsearch so-import-pcap nic de captura sniffing tap span',
  tldr: 'Security Onion junta en una sola instalación lo de esta unidad: Suricata para alertas, Zeek (o Suricata) para metadatos, captura completa de paquetes, análisis de archivos y logs de equipos. Todo termina en Elasticsearch y se mira desde una consola con pantallas para alertas, tableros, búsqueda, casos y paquetes. Se puede instalar en una sola máquina para probar o repartido en nodos: sensores que capturan, nodos que indexan y un manager que coordina.',
  goals: [
    'Ubicar cada herramienta de la unidad dentro de Security Onion y decir qué dato aporta.',
    'Elegir una arquitectura (Import, Evaluation, Standalone, Distribuida) según el uso.',
    'Explicar qué hace cada tipo de nodo y dónde quedan los paquetes y los logs.',
    'Recorrer una investigación con Alerts, Dashboards, Hunt, PCAP y Cases, y escribir consultas con groupby.',
  ],
  body: `
<h2>El problema</h2>
<p>Ya sabés correr Zeek sobre una captura, escribir una regla de Suricata y leer un flujo. En un SOC real eso tiene que andar solo, todos los días, sobre varios enlaces, guardando semanas de datos y con varios analistas mirando a la vez. Armarlo pieza por pieza (sensores, colas, base de datos, interfaz, gestión de reglas) es un proyecto entero. Security Onion es ese proyecto ya armado, libre y abierto.</p>

<h2>Cómo funciona</h2>
<h3>Qué junta</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Dato</th><th>Lo produce</th><th>Lección</th></tr></thead>
  <tbody>
    <tr><td>Alertas de firmas (NIDS)</td><td>Suricata</td><td><a href="#/suricata">Suricata</a></td></tr>
    <tr><td>Metadatos de protocolos (conexiones, DNS, HTTP, TLS…)</td><td>Zeek o Suricata, a elección</td><td><a href="#/zeek">Zeek</a></td></tr>
    <tr><td>Captura completa de paquetes</td><td>Suricata, en archivos pcap normales</td><td><a href="#/nsm">NSM</a></td></tr>
    <tr><td>Análisis de archivos que pasaron por la red</td><td>Zeek o Suricata los extraen, Strelka los analiza</td><td></td></tr>
    <tr><td>Logs de equipos</td><td>Elastic Agent (con Osquery para consultas en vivo); syslog para routers y firewalls</td><td><a href="#/syslog">Syslog</a></td></tr>
    <tr><td>Flujos y logs de firewall</td><td>Integraciones: NetFlow, pfSense, OPNsense, CEF…</td><td><a href="#/netflow">Flujos</a></td></tr>
    <tr><td>Honeypots de detección</td><td>Un nodo IDH que imita servicios: cualquier conexión es una alerta</td><td></td></tr>
  </tbody>
</table></div>
<p>Todos los logs terminan en <strong>Elasticsearch</strong>. Encima, la consola de Security Onion (SOC) y Kibana.</p>

<h3>Las pantallas de la consola</h3>
<ul>
  <li><strong>Alerts</strong>: las alertas de Suricata agrupadas, para revisar, reconocer y escalar.</li>
  <li><strong>Dashboards</strong>: tableros con todo (alertas, metadatos, otros logs) agrupado por campo.</li>
  <li><strong>Hunt</strong>: lo mismo que Dashboards, con consultas por defecto más finas, pensadas para cazar.</li>
  <li><strong>Cases</strong>: los casos, donde se juntan alertas y logs interesantes, observables y notas, entre varios analistas.</li>
  <li><strong>PCAP</strong>: baja del sensor los paquetes de una conversación. Se llega casi siempre desde un evento, con la acción PCAP.</li>
  <li><strong>Detections</strong>: activar, desactivar y ajustar reglas de Suricata, Sigma y YARA.</li>
  <li><strong>CyberChef</strong>: decodificar lo que encontraste (base64, compresión, hex) sin salir de la consola.</li>
</ul>

<h3>Consultas: OQL</h3>
<p>La barra de búsqueda usa OQL: una consulta Lucene normal, más segmentos después de una barra que dicen qué hacer con el resultado.</p>
<pre>destination.port:"53" | groupby source.ip                       <span class="c">quién hace DNS, una tabla</span>
event.dataset:conn | groupby destination.ip destination.port   <span class="c">una tabla con dos columnas</span>
event.dataset:conn | groupby destination.ip | groupby destination.port   <span class="c">dos tablas separadas</span>
* | groupby -pie event.dataset                                  <span class="c">torta: qué tipos de log hay</span>
* | groupby -sankey source.ip destination.ip                   <span class="c">diagrama de quién habla con quién</span>
event.dataset:dns | sortby @timestamp^                          <span class="c">^: orden ascendente</span></pre>
<div class="note verificar sin-fuente"><p>Los nombres <code>groupby</code>, <code>sortby</code>, <code>-pie</code>, <code>-bar</code>, <code>-sankey</code>, <code>source.ip</code>, <code>destination.ip</code>, <code>destination.port</code> y <code>event.dataset</code> salen de la documentación; las combinaciones de arriba son propias. Si un campo no aparece, abrí un evento y mirá cómo se llama en tu versión.</p></div>

<h3>Arquitecturas</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Tipo</th><th>Qué es</th><th>Para qué</th></tr></thead>
  <tbody>
    <tr><td><strong>Import</strong></td><td>Una máquina que solo importa archivos pcap o evtx</td><td>Aprender y analizar capturas. Mínimo: 2 núcleos, 4 GB, 100 GB, 1 placa</td></tr>
    <tr><td><strong>Evaluation</strong></td><td>Una máquina con una placa de captura en un tap o SPAN</td><td>Probar un rato con tráfico real, no para quedarse</td></tr>
    <tr><td><strong>Standalone</strong></td><td>Todo en una máquina, con cola (Logstash y Redis) como la distribuida</td><td>Labs, pruebas de concepto, redes con muy poco tráfico</td></tr>
    <tr><td><strong>Distribuida</strong></td><td>Un manager, uno o más sensores y uno o más nodos de búsqueda</td><td>Producción: se crece agregando nodos</td></tr>
  </tbody>
</table></div>

<h3>Los nodos de una instalación distribuida</h3>
<pre>  tap / SPAN ──▶ [ sensor: Zeek + Suricata ]  pcap queda acá
                          │ logs (Elastic Agent)
                          ▼
                 [ manager: consola, Kibana, Logstash, Redis ]  ◀── analista
                          │ cola
                          ▼
                 [ nodos de búsqueda: Logstash + Elasticsearch ]  parsean, indexan, responden</pre>
<ul>
  <li><strong>Sensor</strong>: corre Zeek y Suricata sobre la placa de captura y manda alertas y logs al manager. <strong>Los paquetes completos se quedan en el sensor</strong>: cuando pedís un PCAP desde la consola, se busca ahí.</li>
  <li><strong>Manager</strong>: la consola, Kibana, la cola (Redis) y las alertas programadas. Si es manager solo, necesita nodos de búsqueda; si no, los logs se apilan en su cola sin lugar donde guardarse. Con pocas máquinas existe el <em>manager search</em>, que hace las dos cosas y rinde menos.</li>
  <li><strong>Nodo de búsqueda</strong>: saca logs de la cola, los parsea, los indexa y contesta las búsquedas que le reenvía el manager.</li>
  <li><strong>Heavy node</strong>: sensor y nodo de búsqueda en una sola máquina, para sitios remotos. <strong>Receiver</strong>, <strong>Fleet</strong> e <strong>IDH</strong> son nodos para casos particulares: recibir logs, gestionar muchos agentes, honeypots.</li>
</ul>

<h3>Las placas de red</h3>
<p>Una placa para <strong>gestión</strong>, con IP fija y en lo posible en una red de gestión aparte. Y, si va a capturar, una o más placas de <strong>captura sin dirección IP</strong>, conectadas al tap o al SPAN. El instalador les apaga a esas placas las funciones de descarga (TSO, GSO, GRO): si quedaran prendidas, la placa juntaría paquetes antes de entregarlos y Zeek y Suricata verían algo distinto de lo que pasó por el cable.</p>

<h2>La captura</h2>
<p>Security Onion no tiene un formato propio: guarda pcap estándar, que se pueden copiar y abrir con cualquier herramienta. Lo que cambia es el camino. En lugar de abrir un archivo y buscar, partís de una alerta o de un tablero, y la consola te arma la búsqueda del flujo y te baja solo esa conversación del sensor. La herramienta <code>so-import-pcap</code> hace el camino inverso: toma un pcap, lo pasa por Suricata y Zeek, guarda alertas y metadatos <strong>con la hora original</strong> y deja el archivo donde la consola lo encuentre.</p>

<h2>Comandos</h2>
<p>Casi todo se hace desde la consola web. Desde la línea de comandos del equipo:</p>
<pre>sudo so-import-pcap /ruta/captura.pcap     <span class="c">importar a mano (la consola lo hace sola al subir un archivo)</span></pre>
<p>En una instalación Import, el botón de subida de la página <strong>Grid</strong> llama a <code>so-import-pcap</code> y al terminar muestra un enlace a Dashboards filtrado por esa importación. El tamaño máximo de subida por defecto ronda los 25 MB; para archivos más grandes, se cambia en la configuración o se importa a mano.</p>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Norte-sur y este-oeste.</strong> La documentación propone sensores en los dos lugares: el borde, para ver la entrada, el comando y control y la salida de datos; y adentro, para ver el movimiento lateral. Un solo sensor en el borde no ve a un equipo infectado atacando al de al lado.</li>
  <li><strong>El cifrado pide equipos.</strong> Cuanto más tráfico va cifrado, menos ve el sensor. Por eso la plataforma suma telemetría de los equipos (Elastic Agent, Sysmon): lo que la red ya no muestra, lo cuenta el sistema operativo.</li>
  <li><strong>La plataforma también es un blanco.</strong> El manager tiene acceso a todos los datos de la red y a los agentes de los equipos. Su red de gestión, sus cuentas y sus actualizaciones merecen el mismo cuidado que un controlador de dominio.</li>
  <li><strong>Sin ajuste, ruido.</strong> Una instalación recién hecha alerta mucho. El paso de Detections (bajar las reglas ruidosas) no es opcional: sin él, nadie mira Alerts a la semana.</li>
</ul>

<h2>Para leer más</h2>
<p>La documentación de Security Onion trae una guía para principiantes (“First Time Users”) que arranca con una instalación Import en una máquina virtual. Las secciones Architecture y Hardware explican cada tipo de nodo y cómo dimensionarlo; las de la consola (Alerts, Dashboards, Hunt, Cases, PCAP) tienen capturas de pantalla de cada pantalla.</p>
`,
  lab: {
    titulo: 'Una investigación en una instalación Import',
    herramienta: 'Security Onion (Import) en una máquina virtual',
    enunciado: `<p>Instalás Security Onion en modo <strong>Import</strong> en una máquina virtual, le subís capturas que ya conocés y las recorrés como lo haría un analista. Necesitás una máquina x86-64 con al menos 2 núcleos, 4 GB de RAM y 100 GB de disco para la máquina virtual, y la ISO de <a href="https://securityonion.net/" target="_blank" rel="noopener">securityonion.net</a>. Como capturas: <code>http.cap</code> de la <a href="https://wiki.wireshark.org/SampleCaptures" target="_blank" rel="noopener">wiki de Wireshark</a> y, si querés alertas, alguna traza de los laboratorios de Kurose y Ross o una captura propia del banco de trabajo.</p>`,
    pasos: [
      { titulo: 'Instalar', html: `<p>Arrancá la máquina virtual con la ISO y elegí <em>Install</em>. Al terminar, reiniciá: el asistente arranca solo. Como tipo de instalación elegí <strong>IMPORT</strong>, dale una IP fija a la placa de gestión y anotá la dirección de la consola y el usuario que te muestra al final.</p>
<p>Antes de seguir: ¿por qué Import alcanza con una sola placa de red y Evaluation pide dos?</p>` },
      { titulo: 'Subir la captura', html: `<p>Entrá a la consola, abrí <strong>Grid</strong>, desplegá el nodo y comprobá que los servicios estén arriba. Con el botón de subida del final de la página, subí <code>http.cap</code>. Al terminar aparece un mensaje con un enlace a Dashboards.</p>` },
      { titulo: 'Los tableros', html: `<p>Seguí el enlace. En la barra de búsqueda, después de la consulta que trae, agregá de a una:</p>
<pre>| groupby event.dataset
| groupby destination.ip destination.port
| groupby -sankey source.ip destination.ip</pre>
<p>Antes de mirar: la ficha de <code>http.cap</code> tiene tres conversaciones IP. ¿Qué tipos de log esperás (pensá en lo que escribe Zeek para una descarga web con un DNS en el medio)? ¿Cuántos destinos?</p>` },
      { titulo: 'Del log al paquete', html: `<p>Abrí un evento de la conexión HTTP grande (la del servidor 65.208.228.223). En su menú de acciones elegí <strong>PCAP</strong>. ¿Qué muestra la pantalla? Buscá el pedido <code>GET /download.html</code>.</p>
<p>Si importaste una traza con alertas, empezá por <strong>Alerts</strong> en lugar de Dashboards (quizás tengas que ampliar el rango de tiempo: la importación guarda la <em>hora original</em> de la captura).</p>` },
      { titulo: 'Abrir un caso', html: `<p>Desde el mismo evento, escalalo a <strong>Cases</strong>. En el caso, agregá como observables la IP del servidor y el nombre de dominio que aparece en el DNS. Escribí en dos líneas qué pasó en la captura y cerrá el caso.</p>` },
    ],
    verificacion: `<pre><span class="c">paso 3: conn, dns y http (y quizás files); tres destinos, uno de ellos el DNS 145.253.2.203</span>
<span class="c">paso 4: la conversación entera, con el GET y la respuesta 200 OK</span>
<span class="c">paso 5: un caso con dos observables y un resumen</span></pre>`,
    solucion: `<p><strong>Paso 1.</strong> Import no captura: solo lee archivos que le subís, así que alcanza con la placa de gestión. Evaluation escucha tráfico en vivo y necesita una segunda placa, sin IP, conectada al tap o al SPAN.</p>
<p><strong>Paso 3.</strong> Zeek escribe una línea de <code>conn</code> por conversación, más <code>dns</code> por la consulta a <code>pagead2.googlesyndication.com</code> y <code>http</code> por cada pedido (y <code>files</code> si extrajo lo que se bajó). Los destinos son tres: el servidor web 65.208.228.223, el de publicidad 216.239.59.99 y el DNS 145.253.2.203. El sankey dibuja un solo origen, 145.254.160.237, con tres flechas.</p>
<p><strong>Paso 4.</strong> La pantalla PCAP muestra la conversación entera reconstruida: el handshake, el <code>GET /download.html</code> de 145.254.160.237 y la respuesta <code>HTTP/1.1 200 OK</code> partida en segmentos de 1380 bytes. Es lo que viste en Wireshark con “Follow TCP Stream”, pero buscado desde el log. Si importaste con alertas: Alerts las agrupa por regla; desde una, Hunt muestra los demás logs de esas IP y PCAP la conversación.</p>
<p><strong>Paso 5.</strong> Un resumen posible: “145.254.160.237 bajó /download.html de 65.208.228.223 por HTTP sin cifrar; la página pidió publicidad a un servidor de Google después de resolver pagead2.googlesyndication.com”. Con los observables cargados, Hunt los puede buscar en otras importaciones: así se ve si el mismo destino aparece en otro equipo.</p>`,
  },
  quiz: [
    { q: 'En Security Onion, ¿quién genera las alertas de firmas?', o: ['Zeek', 'Suricata', 'Elasticsearch', 'Strelka'], a: 1,
      e: 'Suricata hace las alertas NIDS; los metadatos los da Zeek o Suricata, a elección; Strelka analiza archivos.' },
    { q: 'En una instalación distribuida, ¿dónde quedan los paquetes completos?', o: ['En el manager', 'En los nodos de búsqueda', 'En el sensor que los capturó', 'En Kibana'], a: 2,
      e: 'Los logs viajan al manager y se indexan en los nodos de búsqueda; los pcap se quedan en el sensor y la consola los pide ahí.' },
    { q: 'Instalaste un manager dedicado y ningún nodo de búsqueda. ¿Qué pasa?', o: ['Funciona igual', 'Los logs se apilan en la cola del manager sin lugar donde guardarse', 'El sensor deja de capturar', 'Se convierte en heavy node'], a: 1,
      e: 'Un manager dedicado necesita nodos de búsqueda. Con pocas máquinas, la opción es un manager search.' },
    { q: 'Querés analizar capturas en tu notebook, sin tráfico en vivo. ¿Qué instalación elegís?', o: ['Distribuida', 'Standalone', 'Import', 'Heavy node'], a: 2,
      e: 'Import solo lee pcap y evtx, pide una sola placa y es la que recomienda la guía para empezar.' },
    { q: '¿Por qué la placa de captura no tiene dirección IP y el instalador le apaga TSO, GSO y GRO?', o: ['Para ahorrar energía', 'Para que nadie le hable y para que Zeek y Suricata vean los paquetes como pasaron por el cable, no juntados por la placa', 'Porque IPv6 no lo soporta', 'Para cifrar el tráfico'], a: 1,
      e: 'La placa de captura solo escucha; con las descargas prendidas, entregaría paquetes más grandes que los reales.' },
    { q: '¿Qué hace <code>| groupby destination.ip | groupby destination.port</code> en Dashboards?', o: ['Una tabla con las dos columnas juntas', 'Dos tablas separadas, una por campo', 'Ordena por IP y después por puerto', 'Filtra solo esos campos'], a: 1,
      e: 'Cada segmento groupby es una tabla aparte; para una sola tabla con dos columnas, se ponen los dos campos en el mismo groupby.' },
    { q: 'Importaste una captura de 2004 y Alerts no muestra nada. ¿Qué es lo primero que revisás?', o: ['Que Suricata esté instalado', 'El rango de tiempo: la importación conserva la hora original de los paquetes', 'La placa de captura', 'Que la captura no esté cifrada'], a: 1,
      e: 'so-import-pcap guarda alertas y logs con la hora de la captura, no con la de hoy.' },
  ],
  sources: [
    { title: 'Documentación de Security Onion', ref: '50-seguridad/security-onion/securityonion-docs.md', url: 'https://docs.securityonion.net/',
      points: ['2 Introduction: visibilidad de red (2.1) y de equipos (2.2), herramientas de análisis (2.3), norte-sur y este-oeste.', '4 First Time Users: instalación IMPORT, subida de pcap en Grid, Dashboards, Alerts, Hunt, PCAP.',
        '5.4 Architecture: Import, Evaluation, Standalone, Distributed; tipos de nodo (manager, search, manager search, sensor, heavy, receiver, Fleet, IDH).', '5.5.2 Minimum Specs y 5.5.7 NIC: placa de gestión con IP fija, placas de captura sin IP, TSO/GSO/GRO.',
        '6.2 a 6.7: Alerts, Dashboards y OQL (groupby, sortby, -pie, -bar, -sankey), Hunt, Cases, PCAP; 6.8 Grid (tamaño de subida).', '8.4 Full Packet Capture; 10.1 a 10.4 Host Visibility (Elastic Agent, syslog, Sysmon); 19.7 so-import-pcap. Licencia CC BY 4.0, resumida con palabras propias.'] },
    { title: 'Captura http.cap (wiki de Wireshark)', ref: '40-trafico/muestras/http.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Conversaciones, el GET /download.html, el DNS de pagead2.googlesyndication.com y los segmentos de 1380 bytes, de la ficha.'] },
  ],
};
