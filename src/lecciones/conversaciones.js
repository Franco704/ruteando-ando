// Unidad 7, lección 4. Wireshark User's Guide (Following Protocol Streams, Export Objects, Conversations, Endpoints)
// resumida; http.cap y 200722_tcp_anon.pcapng (wiki de Wireshark) leídas con tshark.
export const conversaciones = {
  id: 'conversaciones',
  unidad: 7,
  title: 'Seguir una conversación y extraer objetos',
  keywords: 'follow tcp stream seguir flujo tcp.stream conversaciones endpoints estadisticas export objects exportar objetos http archivo reconstruir contenido retransmision espuria ack duplicado medio cerrado keep-alive tshark -z follow export-objects',
  tldr: 'Una conexión TCP son decenas de segmentos sueltos en la lista de Wireshark. “Follow TCP Stream” los une y muestra lo que vio la aplicación, de un lado en rojo y del otro en azul. “Export Objects” va más lejos: rearma los archivos que viajaron (páginas, imágenes, descargas) y los guarda.',
  goals: [
    'Aislar una conversación con tcp.stream y con la ventana de Conversaciones.',
    'Leer una conversación entera con Follow TCP Stream.',
    'Extraer los objetos que viajaron por HTTP y saber de dónde salió cada uno.',
    'Reconocer en una conversación retransmisiones, ACK duplicados y cierres a medias.',
  ],
  body: `
<h2>El problema</h2>
<p>Un analista recibe la pregunta “¿qué bajó este equipo?”. En la lista de paquetes, una página de 18 kB son trece segmentos de 1380 bytes mezclados con los ACK, con otras conexiones y con DNS. Leer el contenido paquete por paquete es imposible. Hace falta ver la conversación como la vio la aplicación, y poder sacar el archivo para analizarlo aparte.</p>

<h2>Cómo funciona</h2>
<h3>Conversaciones y extremos</h3>
<p>Wireshark le da a cada conexión TCP un número, <code>tcp.stream</code> (0, 1, 2…), y lo mismo para UDP con <code>udp.stream</code>. El menú <strong>Estadísticas › Conversaciones</strong> lista cada par de extremos (por Ethernet, IPv4, IPv6, TCP o UDP) con paquetes, bytes en cada sentido, inicio y duración. <strong>Estadísticas › Endpoints</strong> lista cada dirección sola. Con eso se responde rápido quién habló con quién y cuánto, y se ordena por bytes para encontrar lo grande.</p>

<h3>Follow TCP Stream</h3>
<p>Con un paquete de la conexión elegido, <strong>Analizar › Seguir › TCP Stream</strong> hace dos cosas: aplica el filtro <code>tcp.stream eq N</code> y abre una ventana con los datos de la conexión, ya ordenados y sin repetidos, como los recibió la aplicación. Lo que mandó el cliente va en rojo y lo del servidor en azul; los caracteres que no se pueden imprimir aparecen como puntos. Se puede ver un solo sentido, cambiar a hexadecimal o guardar el contenido. Hay también Follow UDP, TLS (si se tienen las claves), HTTP, HTTP/2 y QUIC.</p>

<h3>Export Objects</h3>
<p><strong>Archivo › Exportar objetos</strong> recorre las conversaciones de un protocolo (HTTP, SMB, TFTP, IMF para correos, DICOM…) y rearma cada archivo que viajó. Muestra en qué paquete apareció, el servidor que lo mandó, el tipo de contenido, el tamaño y el nombre (en HTTP, la última parte de la URL). Se puede guardar uno o todos.</p>
<p>Si el tráfico va cifrado (HTTPS), no hay objetos que exportar: Wireshark solo ve TLS. Ahí hacen falta las claves de la sesión, o mirar en otro lado (el proxy, el propio equipo).</p>

<h2>La captura</h2>
<p><code>http.cap</code> (wiki de Wireshark, 2004): un navegador baja una página. La ventana de Conversaciones TCP muestra dos:</p>
<pre>145.254.160.237:3372 ↔ 65.208.228.223:80    34 paquetes, 20 kB, desde 0 s, dura 30,4 s
145.254.160.237:3371 ↔ 216.239.59.99:80      7 paquetes, 4 kB, desde 2,98 s, dura 1,8 s</pre>
<p>Siguiendo la primera (<code>tcp.stream eq 0</code>), en rojo el pedido y en azul la respuesta:</p>
<pre>GET /download.html HTTP/1.1
Host: www.ethereal.com
User-Agent: Mozilla/5.0 (Windows; U; Windows NT 5.1; en-US; rv:1.6) Gecko/20040113
…
HTTP/1.1 200 OK
Server: Apache
Content-Length: 18070
Keep-Alive: timeout=15, max=100
Content-Type: text/html; charset=ISO-8859-1
…</pre>
<p>Y Export Objects › HTTP encuentra dos archivos:</p>
<div class="table-wrap"><table>
  <thead><tr><th>Paquete</th><th>Servidor</th><th>Tipo</th><th>Nombre</th></tr></thead>
  <tbody>
    <tr><td>27</td><td>pagead2.googlesyndication.com</td><td>text/html</td><td><code>ads?client=ca-pub-…</code></td></tr>
    <tr><td>38</td><td>www.ethereal.com</td><td>text/html, 18 070 bytes</td><td><code>download.html</code></td></tr>
  </tbody>
</table></div>
<p>La historia completa: el navegador pide la página (paquete 4); mientras llega, la página pide un aviso de Google, así que el navegador resuelve <code>pagead2.googlesyndication.com</code> por DNS (13 y 17) y abre la segunda conexión (18). Tres detalles que muestra la conversación:</p>
<ul>
  <li><strong>Falta el principio de la segunda conexión.</strong> Empieza con un GET en el paquete 18: el handshake no está en la captura, así que Wireshark no sabe con qué números empezó y algunas de sus marcas de análisis pueden fallar.</li>
  <li><strong>Una retransmisión que sobraba.</strong> En el paquete 36 el servidor de Google vuelve a mandar 1430 bytes que el cliente ya había acusado; el cliente contesta con un ACK duplicado (37). Wireshark lo llama <em>spurious retransmission</em>: el servidor se apuró.</li>
  <li><strong>Un cierre a medias de 12 segundos.</strong> El servidor de la página había anunciado <code>Keep-Alive: timeout=15</code>: la conexión quedó abierta por si el navegador pedía algo más, y como no pidió nada, el servidor mandó FIN a los 17,9 s (paquete 40); el cliente lo acusa pero recién manda su FIN a los 30,1 s (42). Mientras tanto, la conexión quedó medio cerrada.</li>
</ul>
<p>Otro ejemplo, <code>200722_tcp_anon.pcapng</code>: el puerto 2000 no es de ningún protocolo conocido, así que no hay objetos que exportar. Pero Follow TCP Stream sobre la conexión 1 muestra en rojo 9519 bytes de texto (la RFC 2549, “IP over Avian Carriers with Quality of Service”, la del 1 de abril) y en azul, de a una letra por segmento: <code>b</code>, <code>y</code>, <code>e</code>. Alguien mandó un archivo con algo como netcat y del otro lado le escribieron a mano.</p>

<h2>Comandos</h2>
<pre>tshark -r http.cap -q -z conv,tcp                       <span class="c">la ventana de Conversaciones</span>
tshark -r http.cap -q -z endpoints,ip                   <span class="c">Endpoints</span>
tshark -r http.cap -q -z follow,tcp,ascii,0             <span class="c">Follow TCP Stream de la conexión 0</span>
mkdir objetos && tshark -r http.cap -q --export-objects http,objetos
sha256sum objetos/*                                     <span class="c">huella de cada archivo, para buscarla o compararla</span></pre>
<div class="note verificar sin-fuente"><p>Las opciones <code>-z</code> y <code>--export-objects</code> de <code>tshark</code> y <code>sha256sum</code> no están en la carpeta: la guía describe las ventanas gráficas.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Lo exportado puede ser peligroso.</strong> Un objeto sacado de una captura puede ser el malware que se está investigando. Se guarda en una carpeta aislada, no se abre con doble clic y se analiza en una máquina preparada para eso. Lo primero es calcular su hash y buscarlo.</li>
  <li><strong>Follow muestra credenciales.</strong> En protocolos en claro (HTTP, FTP, Telnet, POP, SMTP sin TLS), seguir la conversación muestra usuarios y contraseñas. Es evidencia de que la red las expone; en un informe se muestran recortadas.</li>
  <li><strong>El orden cuenta la historia.</strong> DNS antes de cada conexión, la página antes de sus objetos, el servidor que cierra por tiempo: con Conversaciones (ordenadas por inicio) y los números de paquete se arma una línea de tiempo.</li>
  <li><strong>Lo incompleto también informa.</strong> Una conversación sin handshake empezó antes de la captura; una sin cierre siguió después. La captura es una ventana, no toda la historia.</li>
</ul>

<h2>Para leer más</h2>
<p>En la <em>Wireshark User's Guide</em>: “Following Protocol Streams” (colores, sentidos, formatos y el filtro que aplica), “The Export Objects Dialog Box” (columnas y protocolos), “Conversations” y “Endpoints” en el menú Estadísticas, y “TCP Analysis” para las marcas de retransmisión, ACK duplicado y ventana. El laboratorio de HTTP de Kurose y Ross practica todo esto con sus propias trazas.</p>
`,
  quiz: [
    { q: '¿Qué hace Follow TCP Stream además de abrir la ventana con el contenido?', o: ['Nada más', 'Aplica el filtro tcp.stream eq N con esa conexión', 'Descifra TLS', 'Exporta los archivos'], a: 1,
      e: 'Por eso algunos lo usan solo para aislar una conexión.' },
    { q: 'En Follow TCP Stream, ¿de qué color va lo que mandó el cliente?', o: ['Azul', 'Rojo', 'Verde', 'Negro'], a: 1,
      e: 'El servidor va en azul.' },
    { q: 'Querés el archivo que un equipo bajó por HTTP. ¿Qué usás?', o: ['Estadísticas › Endpoints', 'Archivo › Exportar objetos › HTTP', 'Follow UDP', 'El filtro http'], a: 1,
      e: 'Rearma el archivo de los segmentos.' },
    { q: 'La descarga fue por HTTPS. ¿Qué muestra Export Objects?', o: ['El archivo', 'Nada de esa descarga: el contenido va cifrado en TLS', 'Solo el nombre', 'Los certificados'], a: 1,
      e: 'Hacen falta las claves de la sesión.' },
    { q: 'Una conversación TCP empieza con un GET, sin SYN ni SYN+ACK. ¿Qué pasó?', o: ['TCP falló', 'La conexión se abrió antes de que empezara la captura', 'Es UDP', 'Es un ataque'], a: 1,
      e: 'Como la segunda conexión de http.cap.' },
    { q: 'En http.cap, el servidor manda FIN a los 17,9 s y el cliente recién a los 30,1 s. ¿Qué estado tuvo la conexión mientras tanto?', o: ['Cerrada', 'Medio cerrada: un sentido terminó y el otro podía seguir mandando', 'Reseteada', 'En handshake'], a: 1,
      e: 'El cliente estaba en CLOSE-WAIT.' },
    { q: 'Exportaste un .exe de una captura de un incidente. ¿Qué hacés primero?', o: ['Lo ejecutás para ver qué hace', 'Calculás su hash y lo analizás en un entorno aislado', 'Lo mandás por correo al equipo', 'Lo borrás'], a: 1,
      e: 'Puede ser el malware investigado.' },
  ],
  sources: [
    { title: "Wireshark User's Guide", ref: '40-trafico/wireshark-users-guide.md', url: 'https://www.wireshark.org/docs/wsug_html_chunked/',
      points: ['“Following Protocol Streams”: filtro que aplica, colores, protocolos que se pueden seguir.', '“The Export Objects Dialog Box”: columnas y protocolos; “Conversations”, “Endpoints” y “TCP Analysis”. GPL v2: resumida.'] },
    { title: 'Captura http.cap (wiki de Wireshark, SampleCaptures)', ref: '40-trafico/muestras/http.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Conversaciones, Follow TCP Stream, objetos HTTP, retransmisión espuria (36–37) y cierre a medias (40–43), leídos con tshark.'] },
    { title: 'Captura 200722_tcp_anon.pcapng (wiki de Wireshark)', ref: '40-trafico/muestras/200722_tcp_anon.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Follow TCP Stream de la conexión 1: texto de la RFC 2549 y la respuesta escrita a mano.'] },
    { title: 'J. Kurose y K. Ross, Wireshark Lab: HTTP v9', ref: '40-trafico/kurose-labs/Wireshark_HTTP_v9.0.md', url: 'https://gaia.cs.umass.edu/kurose_ross/wireshark.php',
      points: ['Práctica con HTTP, objetos y conversaciones: se enlaza.'] },
  ],
};
