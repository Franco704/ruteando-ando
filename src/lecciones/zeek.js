// Unidad 8, lección 2. Documentación de Zeek (CC BY 4.0) resumida: About, Quick Start, conn.log, dns.log, http.log,
// ssl.log, weird.log y notice.log, y la lista de conn_state e history de base/protocols/conn/main.zeek. Los ejemplos de
// "La captura" son los de esa documentación. Lab propio sobre la traza tls-wireshark-trace1 de Kurose y Ross: Zeek no se
// corrió acá (no está instalado); lo esperado se dedujo con tshark sobre la traza.
export const zeek = {
  id: 'zeek',
  unidad: 8,
  title: 'Zeek y sus logs',
  keywords: 'zeek bro conn.log dns.log http.log ssl.log x509 weird.log notice.log uid pivotear conn_state history s0 s1 sf rej rsto rstr oth orig_bytes resp_bytes jq zeek-cut json tsv metadatos de red transacciones',
  tldr: 'Zeek mira el tráfico (en vivo o desde un pcap) y escribe un log por protocolo: conn.log con una línea por conexión, y dns.log, http.log, ssl.log y otros con los detalles de cada pedido. Todas las líneas de una misma conexión comparten un uid, que es la llave para saltar de un log a otro.',
  goals: [
    'Leer una línea de conn.log: quién, a quién, cuánto, cómo terminó (conn_state) y qué pasó (history).',
    'Usar el uid para pasar de conn.log a dns.log, http.log o ssl.log.',
    'Saber qué muestra ssl.log con TLS 1.2, con TLS 1.3 y con el nombre del servidor cifrado.',
    'Correr Zeek sobre una captura y responder preguntas con jq.',
  ],
  body: `
<h2>El problema</h2>
<p>Con Wireshark se puede contestar casi cualquier pregunta sobre una captura de mil paquetes. Con un mes de tráfico de una empresa, no: abrir los paquetes es imposible y la mayoría ni siquiera se guardó. Hace falta algo que mire el tráfico al pasar y deje por escrito, en pocas líneas, lo que pasó: quién se conectó con quién, qué nombre resolvió, qué página pidió, con qué servidor cifró. Eso es Zeek.</p>

<h2>Cómo funciona</h2>
<p>Zeek es un analizador de tráfico pasivo y de código abierto. No bloquea nada y no guarda paquetes: los interpreta y escribe <strong>logs</strong>, en texto separado por tabuladores o en JSON. Todo lo que hace está escrito en su propio lenguaje de scripts, así que se puede ampliar. Su propia documentación lo ubica en el medio: no es un Wireshark (no muestra cada campo de cada trama) ni un IDS de firmas (para eso recomienda Suricata), sino un generador de registros compactos y fieles.</p>

<h3>conn.log: una línea por conexión</h3>
<div class="table-wrap"><table>
  <tr><th>Campo</th><th>Qué dice</th></tr>
  <tr><td><code>ts</code>, <code>duration</code></td><td>Cuándo empezó (segundos desde 1970) y cuánto duró</td></tr>
  <tr><td><code>id.orig_h</code>, <code>id.orig_p</code></td><td>El que inició la conexión (<em>originator</em>): IP y puerto</td></tr>
  <tr><td><code>id.resp_h</code>, <code>id.resp_p</code></td><td>El que respondió (<em>responder</em>)</td></tr>
  <tr><td><code>proto</code>, <code>service</code></td><td>Transporte (tcp, udp, icmp) y el protocolo que Zeek reconoció por el contenido, no por el puerto</td></tr>
  <tr><td><code>orig_bytes</code>, <code>resp_bytes</code></td><td>Bytes de aplicación que mandó cada lado</td></tr>
  <tr><td><code>conn_state</code></td><td>Cómo empezó y terminó la conexión</td></tr>
  <tr><td><code>history</code></td><td>Lo que pasó, letra por letra</td></tr>
  <tr><td><code>uid</code></td><td>Un identificador único de la conexión, el mismo en todos los logs</td></tr>
</table></div>
<p>Los estados más comunes de <code>conn_state</code>:</p>
<div class="table-wrap"><table>
  <tr><th>Estado</th><th>Significa</th><th>Suele ser</th></tr>
  <tr><td><code>S0</code></td><td>Se vio el intento, sin respuesta</td><td>Puerto filtrado o equipo apagado; muchos juntos, un escaneo</td></tr>
  <tr><td><code>REJ</code></td><td>Intento rechazado (RST)</td><td>Puerto cerrado</td></tr>
  <tr><td><code>S1</code></td><td>Establecida, todavía sin cerrar</td><td>Conexión larga o captura cortada</td></tr>
  <tr><td><code>SF</code></td><td>Establecida y cerrada normalmente</td><td>Lo normal</td></tr>
  <tr><td><code>RSTO</code> / <code>RSTR</code></td><td>Establecida y abortada con RST por el que inició / por el que respondió</td><td>Cierres bruscos, a veces normales</td></tr>
  <tr><td><code>SH</code></td><td>SYN y después FIN, sin SYN+ACK</td><td>Escaneos raros</td></tr>
  <tr><td><code>OTH</code></td><td>No se vio el SYN: tráfico a mitad de conexión</td><td>Conexión que empezó antes de la captura</td></tr>
</table></div>
<p>En <code>history</code>, cada letra es un evento: <code>s</code> SYN, <code>h</code> SYN+ACK, <code>a</code> ACK solo, <code>d</code> datos, <code>f</code> FIN, <code>r</code> RST, <code>t</code> retransmisión. <strong>Mayúscula si lo hizo el que inició, minúscula si lo hizo el que respondió.</strong> <code>ShADadFf</code> se lee: SYN, SYN+ACK, ACK, datos del cliente, ACK y datos del servidor, FIN de cada lado. Es el handshake y el cierre de la unidad 7 en ocho letras.</p>

<h3>Los logs de cada protocolo</h3>
<ul>
  <li><strong>dns.log</strong>: una línea por pregunta y respuesta. <code>query</code>, <code>qtype_name</code> (A, AAAA, TXT…), <code>rcode_name</code> (NOERROR, NXDOMAIN), <code>answers</code> y sus <code>TTLs</code>.</li>
  <li><strong>http.log</strong>: una línea por pedido. <code>method</code>, <code>host</code>, <code>uri</code>, <code>user_agent</code>, <code>status_code</code>, el tipo MIME de la respuesta y un identificador del archivo (<code>fuid</code>) por si se lo extrajo.</li>
  <li><strong>ssl.log</strong>: una línea por sesión TLS. <code>version</code>, <code>cipher</code>, <code>curve</code>, <code>server_name</code> (el SNI) y si se estableció. Con TLS 1.2 se ven además los certificados; con TLS 1.3 ya no, porque viajan cifrados; y si el cliente cifra también el nombre del servidor (ECH), no queda ni el <code>server_name</code>.</li>
  <li><strong>weird.log</strong>: cosas que un analizador no entendió (un método HTTP inexistente, un TCP fuera de orden). Son muchas y casi siempre inofensivas.</li>
  <li><strong>notice.log</strong>: situaciones que un script de Zeek marcó como dignas de mirar, como un certificado autofirmado. Es lo más parecido a una alerta que da Zeek.</li>
</ul>

<h3>Pivotear con el uid</h3>
<p>Una consulta DNS deja una línea en <code>conn.log</code> (la “conexión” UDP) y una o más en <code>dns.log</code>, todas con el mismo <code>uid</code>. Una visita a una página deja su conexión en <code>conn.log</code> y su pedido en <code>http.log</code> o <code>ssl.log</code>. Buscar el uid en todos los logs junta la historia completa de esa conexión, en un archivo de mil líneas o de mil millones.</p>

<h2>La captura</h2>
<p>La documentación de Zeek corre Zeek sobre una captura chica: una PC (<code>192.168.4.76</code>) pide <code>http://testmyids.com</code> con curl. Salen dos líneas en <code>conn.log</code>:</p>
<ul>
  <li><strong>El DNS</strong>: UDP a <code>192.168.4.1:53</code>, <code>service</code> dns, 62 bytes de ida y 141 de vuelta, <code>history</code> <code>Dd</code> (datos de cada lado). En <code>dns.log</code>, ese mismo uid tiene <strong>dos</strong> líneas: una pregunta AAAA sin respuesta y una A que devuelve <code>31.3.245.133</code> con TTL 3600. Una “conexión” UDP, dos transacciones DNS.</li>
  <li><strong>El HTTP</strong>: TCP a <code>31.3.245.133:80</code>, 0,25 s, el cliente manda 77 bytes y el servidor 295, <code>conn_state</code> <code>SF</code> e <code>history</code> <code>ShADadFf</code>. Con ese uid, <code>http.log</code> dice: GET <code>/</code> a testmyids.com con user agent <code>curl/7.47.0</code>, respuesta 200 de tipo <code>text/plain</code>.</li>
</ul>
<p>En el ejemplo de TLS 1.3 de la misma documentación, <code>ssl.log</code> muestra versión <code>TLSv13</code>, cifrado <code>TLS_AES_128_GCM_SHA256</code>, curva <code>x25519</code> y <code>server_name</code> www.taosecurity.com, y ningún dato del certificado. En el ejemplo con ESNI, ni siquiera el nombre: solo IP, versión y cifrado.</p>

<h2>Comandos</h2>
<pre>zeek -C -r captura.pcap LogAscii::use_json=T     <span class="c">leer un pcap y escribir los logs en JSON en la carpeta actual</span>
jq -c . conn.log                                  <span class="c">una línea JSON por conexión</span>
jq -r '.query' dns.log | sort | uniq -c | sort -rn <span class="c">los nombres más pedidos</span>
grep CMdzit1AMNsmfAIiQc *.log                     <span class="c">todo lo de un uid</span>
zeek-cut -m uid service history < conn.log        <span class="c">columnas elegidas, con los logs en TSV</span></pre>
<p>La opción <code>-C</code> le dice a Zeek que no descarte paquetes con la suma de verificación mal: en una captura hecha en la misma PC es lo normal, porque la placa de red la calcula después de que se copió el paquete.</p>
<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>conn_state cuenta la historia rápido.</strong> Cientos de <code>S0</code> y <code>REJ</code> desde una IP son un escaneo; una conexión <code>SF</code> de horas hacia afuera con muchos bytes de <code>orig_bytes</code> es una subida grande; un mismo destino cada 60 segundos con los mismos tamaños es una PC que “llama a casa”.</li>
  <li><strong>service, no el puerto.</strong> Zeek reconoce el protocolo por el contenido: SSH en el 443 o HTTP en el 8081 aparecen con su <code>service</code> real.</li>
  <li><strong>Los weird se miran en conjunto.</strong> Uno solo casi nunca dice nada; un equipo que de golpe genera muchos, sí.</li>
  <li><strong>Menos visibilidad con TLS 1.3, ECH y DoH.</strong> Lo que queda (IP, tamaños, tiempos, versión y cifrado) sigue sirviendo: es la lección de “Tráfico cifrado”, más adelante en esta unidad.</li>
</ul>

<h2>Para leer más</h2>
<p>En la documentación de Zeek: “Quick Start Guide” (<code>zeek -r</code>, pivotear con el uid), la sección de logs (<code>conn.log</code>, <code>dns.log</code>, <code>http.log</code>, <code>ssl.log</code>, <code>weird.log</code> y <code>notice.log</code>), “Log Formats” (TSV y JSON, <code>zeek-cut</code>) y, para la lista completa de estados e historia, el registro <code>Conn::Info</code> del script <code>base/protocols/conn/main.zeek</code>.</p>
`,
  lab: {
    titulo: 'Zeek sobre la traza TLS de Kurose',
    herramienta: 'Zeek, jq',
    sudo: false,
    verificar: 'sin-fuente',
    enunciado: `<p>Corrés Zeek sobre una captura ya hecha, sin permisos de administrador, y respondés preguntas con los logs. Bajá el archivo de trazas de Kurose y Ross (<a href="http://gaia.cs.umass.edu/wireshark-labs/wireshark-traces-9e.zip" target="_blank" rel="noopener">wireshark-traces-9e.zip</a>) y sacá <code>tls-wireshark-trace1.pcapng</code>: una PC (<code>192.168.1.245</code>) abre <code>https://www.cics.umass.edu</code>, 1068 paquetes en 6,5 s.</p>
<p>Zeek se instala con el gestor de paquetes de la distribución o, sin instalar nada, con la imagen oficial de contenedor (<code>zeek/zeek:lts</code>). Necesitás también <code>jq</code>.</p>`,
    topologia: `tls-wireshark-trace1.pcapng ──► zeek -r ──► conn.log, dns.log, ssl.log, …`,
    pasos: [
      { titulo: 'Correr Zeek', html: `<pre>mkdir zeek-tls &amp;&amp; cd zeek-tls
cp ~/Descargas/tls-wireshark-trace1.pcapng .
zeek -C -r tls-wireshark-trace1.pcapng LogAscii::use_json=T
<span class="c"># o con la imagen oficial, sin instalar Zeek (podman o docker):</span>
podman run --rm -v "$PWD":/pcap:Z -w /pcap docker.io/zeek/zeek:lts zeek -C -r tls-wireshark-trace1.pcapng LogAscii::use_json=T
ls *.log</pre>
<p>Antes de mirar: ¿qué logs esperás? ¿Va a haber <code>http.log</code>?</p>` },
      { titulo: 'Las conexiones', html: `<pre>jq -r '.conn_state' conn.log | sort | uniq -c
jq -r '[.proto, .["id.resp_h"], .["id.resp_p"], .service, .orig_bytes, .resp_bytes, .conn_state] | @tsv' conn.log | sort -t$'\\t' -k6 -rn | head</pre>
<p>¿Qué estado es el más común y por qué no es <code>SF</code>? ¿Cuál es la conexión que más bytes recibió: es TCP o UDP, y qué servicio es?</p>` },
      { titulo: 'Los nombres', html: `<pre>jq -r '[.qtype_name, .query] | @tsv' dns.log | sort | uniq -c | sort -rn | head -20</pre>
<p>Hay muchas consultas TXT a nombres raros terminados en <code>sophosxl.net</code>, como <code>jjj.pvpf.hznff.rqh.w.02.a.sophosxl.net</code>. Probá:</p>
<pre>echo jjj.pvpf.hznff.rqh | tr 'a-z' 'n-za-m'</pre>
<p>¿Qué son esas consultas? ¿Es un túnel DNS?</p>` },
      { titulo: 'Las sesiones TLS', html: `<pre>jq -r '[.uid, .version, .server_name] | @tsv' ssl.log | sort -k2</pre>
<p>¿Cuántas sesiones son TLS 1.2 y cuántas TLS 1.3? ¿De cuáles podés ver el certificado? Buscalo en <code>x509.log</code> (si existe) o en Wireshark con el filtro <code>tls.handshake.type == 11</code>.</p>` },
      { titulo: 'Pivotear', html: `<p>Tomá el uid de la línea de <code>ssl.log</code> con <code>server_name</code> www.cics.umass.edu y buscalo en todos los logs:</p>
<pre>grep &lt;uid&gt; *.log</pre>
<p>¿Cuánto duró esa conexión, cuántos bytes mandó cada lado y cómo terminó?</p>` },
    ],
    verificacion: `<pre><span class="c">paso 1: conn, dns, ssl y otros (quic, x509, files, weird según la versión); no hay http.log: todo va por HTTPS o QUIC</span>
<span class="c">paso 2: la mayoría en S1; la que más recibe es UDP 443 (QUIC) a 216.58.215.40, unos 160 kB</span>
<span class="c">paso 3: www.cics.umass.edu en ROT13: el antivirus Sophos consulta la reputación de cada sitio</span>
<span class="c">paso 4: TLS 1.2 con certificado visible; TLS 1.3 sin certificado</span></pre>`,
    solucion: `<p><strong>Paso 1.</strong> Aparecen <code>conn.log</code>, <code>dns.log</code> y <code>ssl.log</code>, y según la versión de Zeek también <code>quic.log</code>, <code>x509.log</code>, <code>files.log</code> o <code>weird.log</code>. No hay <code>http.log</code>: en la traza no hay ni un paquete de HTTP en claro, todo es TLS por TCP o QUIC por UDP.</p>
<p><strong>Paso 2.</strong> La captura dura 6,5 s y casi ninguna conexión se cerró en ese tiempo: Zeek las deja en <code>S1</code> (establecidas, sin cerrar). Las que ya estaban abiertas cuando empezó la captura (por ejemplo, la de <code>34.226.161.166</code>, la primera de la traza, sin SYN) salen como <code>OTH</code>; algunas a cics y a Facebook terminan con FIN y RST. La conexión que más recibe es QUIC (UDP 443) con <code>216.58.215.40</code> (googletagmanager), unos 160 kB, más que cualquier TCP: la de la página, <code>51146 → 128.119.240.84:443</code>, recibe unos 41 kB.</p>
<p><strong>Paso 3.</strong> <code>jjj.pvpf.hznff.rqh</code> en ROT13 es <code>www.cics.umass.edu</code>. Son 28 de las 53 consultas de la traza: el antivirus (Sophos) consulta por DNS la reputación de cada sitio que visita la PC, con el nombre apenas disfrazado, y también la de cada IP, escrita al revés (<code>84.240.119.128.ip.02.a.sophosxl.net</code>). Tiene la forma de un túnel DNS (TXT, subdominios raros, muchas consultas), pero el contenido es legible y el dominio es de un antivirus conocido. Una regla que solo mire la forma da un falso positivo: es el caso del juego de triage.</p>
<p><strong>Paso 4.</strong> Por TCP hay 12 sesiones TLS 1.2 (cics, telemetría de Mozilla, tvsquared, LinkedIn, mathtag) y 6 TLS 1.3 (Mozilla, Google Analytics, Google, Facebook, LinkedIn); por QUIC, 8 más, todas TLS 1.3. Los certificados solo se ven en las TLS 1.2: el de cics (paquete 37) es de <code>www.cs.umass.edu</code> y lista <code>www.cics.umass.edu</code> entre sus nombres alternativos. En TLS 1.3 el certificado viaja cifrado.</p>
<p><strong>Paso 5.</strong> La conexión de la página dura cerca de 1,5 s; el cliente manda unos 5 kB y recibe unos 41 kB, y termina con FIN de los dos lados y un RST. El mismo uid aparece en <code>conn.log</code> y en <code>ssl.log</code> (y en <code>x509.log</code> o <code>files.log</code> por el certificado).</p>`,
  },
  quiz: [
    { q: 'En conn.log, history vale ShADadFf. ¿Quién mandó el primer FIN?', o: ['El que respondió', 'El que inició la conexión (F mayúscula)', 'Nadie', 'No se puede saber'], a: 1,
      e: 'Mayúscula: el originator; minúscula: el responder.' },
    { q: 'Cientos de líneas con conn_state S0 desde una misma IP de Internet hacia tu red. ¿Qué es?', o: ['Tráfico normal', 'Intentos de conexión sin respuesta: un escaneo contra puertos filtrados', 'Conexiones cerradas bien', 'Una descarga'], a: 1,
      e: 'S0: se vio el intento y nunca hubo respuesta.' },
    { q: '¿Para qué sirve el campo uid?', o: ['Para identificar al usuario', 'Para unir las líneas de una misma conexión en conn.log, dns.log, http.log, ssl.log…', 'Es un hash del archivo', 'Para ordenar por tiempo'], a: 1,
      e: 'Es la llave para pivotear entre logs.' },
    { q: 'Una consulta DNS por UDP deja una línea en conn.log y dos en dns.log con el mismo uid. ¿Por qué?', o: ['Es un error', 'La “conexión” UDP es una (mismos IP y puertos) pero adentro hubo dos transacciones: A y AAAA', 'Zeek duplica todo', 'Una es la respuesta'], a: 1,
      e: 'Es el ejemplo de testmyids.com de la documentación.' },
    { q: 'Con TLS 1.3, ¿qué deja de aparecer en ssl.log?', o: ['La versión', 'El nombre del servidor', 'Los datos del certificado, porque viajan cifrados', 'La IP'], a: 2,
      e: 'El SNI sigue en claro (salvo con ECH); el certificado no.' },
    { q: 'HTTP en el puerto 8081. ¿Cómo lo muestra Zeek?', o: ['Como desconocido', 'Con service http: reconoce el protocolo por el contenido', 'Como TLS', 'No lo registra'], a: 1,
      e: 'service sale del análisis del contenido, no del número de puerto.' },
    { q: '¿Qué diferencia hay entre weird.log y notice.log?', o: ['Ninguna', 'weird son cosas que un analizador no entendió, muchas y casi siempre inofensivas; notice son situaciones que un script marcó para mirar', 'notice es para errores de Zeek', 'weird es solo para HTTP'], a: 1,
      e: 'notice es lo más parecido a una alerta de Zeek.' },
  ],
  sources: [
    { title: 'Documentación de Zeek', ref: '50-seguridad/zeek/md/', url: 'https://docs.zeek.org/en/master/',
      points: ['about.md y quickstart.md: qué es Zeek, zeek -r, -C y pivotear con el uid.', 'logs_conn.md, logs_dns.md, logs_http.md, logs_ssl.md y logs_weird-and-notice.md: campos y ejemplos (testmyids.com, TLS 1.3 y ESNI).', 'src/scripts/base/protocols/conn/main.zeek.rst: estados de conn_state y letras de history. CC BY 4.0: resumida.'] },
    { title: 'J. Kurose y K. Ross, traza tls-wireshark-trace1', ref: '40-trafico/kurose-labs/trazas/tls-wireshark-trace1.md', url: 'https://gaia.cs.umass.edu/kurose_ross/wireshark.php',
      points: ['Usada en el lab; se enlaza, no se redistribuye. Conversaciones, versiones de TLS, certificados y consultas DNS contados con tshark.'] },
  ],
};
