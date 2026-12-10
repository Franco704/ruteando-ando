// Unidad 7, lección 5 (cierra la unidad: lleva la tarea). Wireshark User's Guide (Statistics, Export Specified
// Packets, Time Display Formats) resumida; datos de la ficha de The Ultimate PCAP; tarea sobre la traza
// http-wireshark-trace4-1 de Kurose y Ross (se enlaza; datos leídos con tshark).
export const capturaGrande = {
  id: 'captura-grande',
  unidad: 7,
  title: 'Orientarse en una captura grande',
  keywords: 'captura grande triage propiedades del archivo capinfos jerarquia de protocolos conversaciones endpoints io graph linea de tiempo exportar paquetes especificados editcap mergecap pcapng interfaces tiempo relativo referencia de tiempo ruido de fondo hipotesis evidencia ultimate pcap',
  tldr: 'Ante una captura de miles de paquetes no se empieza por el paquete 1. Primero el resumen (cuánto, cuándo, de dónde), después qué protocolos hay y quién habla con quién, después una pregunta concreta y un filtro para responderla. Lo que interesa se exporta a un archivo chico.',
  goals: [
    'Seguir un orden de trabajo ante una captura grande: resumen, protocolos, conversaciones, pregunta.',
    'Usar Propiedades, Jerarquía de protocolos, Conversaciones y Endpoints para orientarse.',
    'Desconfiar del tiempo en capturas unidas y separar el ruido de fondo de lo que interesa.',
    'Reconstruir qué pasó en una captura y defenderlo con números de paquete.',
  ],
  body: `
<h2>El problema</h2>
<p>Las capturas de las lecciones anteriores tenían 40 o 200 paquetes. Una captura real de diez minutos en la salida a Internet de una oficina tiene millones. Bajar con la rueda del mouse no es un método. Hace falta un orden de trabajo que en pocos minutos diga qué hay en el archivo y dónde mirar.</p>

<h2>Cómo funciona</h2>
<h3>Un orden de trabajo</h3>
<ol>
  <li><strong>El resumen.</strong> <em>Estadísticas › Propiedades del archivo de captura</em>: cantidad de paquetes, tamaño, primer y último paquete, duración, interfaces y si se perdieron paquetes al capturar. Una captura de una hora con 200 paquetes o con huecos de tiempo ya cuenta algo.</li>
  <li><strong>Qué protocolos hay.</strong> <em>Estadísticas › Jerarquía de protocolos</em>: un árbol con el porcentaje de paquetes y bytes de cada protocolo, de abajo hacia arriba. Lo que sobra o falta salta a la vista: Telnet en 2025, mucho DNS, “data” en cantidad.</li>
  <li><strong>Quién habla con quién.</strong> <em>Conversaciones</em> y <em>Endpoints</em>, ordenados por bytes, por paquetes o por inicio. Las conversaciones más grandes, las más largas y las que van a lugares raros son las candidatas.</li>
  <li><strong>En el tiempo.</strong> <em>Estadísticas › Gráficos de E/S</em>: paquetes o bytes por segundo, con un filtro por línea. Un pico, un hueco o algo que se repite cada 60 segundos se ve enseguida.</li>
  <li><strong>Una pregunta, un filtro.</strong> “¿Qué hizo 10.0.0.44 entre los segundos 3 y 4?” es una pregunta; “mirar todo” no. Cada pregunta es un filtro de visualización, y la respuesta se apoya en números de paquete.</li>
  <li><strong>Achicar.</strong> <em>Archivo › Exportar paquetes especificados</em> guarda solo lo que pasa el filtro: un archivo chico, fácil de compartir y de volver a abrir.</li>
</ol>

<h3>El tiempo</h3>
<p>Wireshark muestra por defecto los segundos desde el primer paquete. Se puede cambiar a hora del día, tiempo desde el paquete anterior (útil para ver esperas) o fijar una <strong>referencia de tiempo</strong> en un paquete y contar desde ahí. Ojo con dos trampas: un archivo hecho uniendo varias capturas (mergecap) mezcla relojes y fechas, y el reloj del equipo que capturó puede estar mal. Es lo mismo que pasaba con los logs sin NTP en la unidad 5.</p>

<h3>Ruido de fondo</h3>
<p>Cualquier equipo, mientras el usuario hace una sola cosa, habla con muchos lados: actualizaciones, sincronización de correo, telemetría, publicidad, descubrimiento de dispositivos (mDNS, SSDP), STP del switch. Parte del trabajo es reconocer ese ruido para dejarlo de lado, sin descartarlo a ciegas: el malware también se esconde ahí.</p>

<h2>La captura</h2>
<p>The Ultimate PCAP (Johannes Weber) es el caso extremo. Su ficha (salida de tshark) dice:</p>
<ul>
  <li><strong>52 243 paquetes, unos 14 MB</strong>. La jerarquía empieza con cuatro tipos de enlace: Ethernet (40 472 paquetes), Linux cooked (1067, capturas hechas en “cualquier interfaz” de un Linux), tramas 802.3br (10 667) y IP sin enlace (37). No son de un solo cable.</li>
  <li><strong>El tiempo no tiene sentido como línea de tiempo</strong>: el paquete 1 está en el segundo 0 y el paquete 5 en el segundo 113 831 506, unos tres años y medio después. Weber juntó cientos de capturas de distintos momentos y redes para tener un ejemplo de cada protocolo. Cada conversación tiene su propio tiempo; entre conversaciones, el orden no dice nada.</li>
  <li><strong>Unos 300 pares IPv4 en Conversaciones</strong>. La más grande es <code>84.146.135.221 ↔ 217.0.5.215</code>: 6464 paquetes, 1,46 MB, a lo largo de 282 969 segundos (más de tres días). La siguen <code>192.168.7.26 ↔ 192.168.7.12</code> (1577 paquetes) y <code>172.16.81.99 ↔ 172.16.80.10</code> (1534).</li>
  <li><strong>La jerarquía es un catálogo</strong>: OSPF, EIGRP, BGP, LDP y MPLS, IPsec, GRE y VXLAN, SNMP, syslog, NetFlow, RADIUS y TACACS+, Modbus (industrial), IPMI (gestión de servidores), RDP, QUIC… Es la que se usó en las unidades 3 a 6 para sacar ejemplos sueltos.</li>
</ul>
<p>La lección para una captura real: antes de armar una línea de tiempo, comprobá que el tiempo sea uno solo. Si la captura se armó uniendo archivos, trabajá conversación por conversación.</p>

<h2>Comandos</h2>
<pre>capinfos captura.pcapng                                    <span class="c">el resumen: paquetes, duración, interfaces</span>
tshark -r captura.pcapng -q -z io,phs                      <span class="c">jerarquía de protocolos</span>
tshark -r captura.pcapng -q -z conv,ip                     <span class="c">conversaciones IPv4</span>
tshark -r captura.pcapng -q -z io,stat,60                  <span class="c">paquetes y bytes por minuto</span>
tshark -r captura.pcapng -Y "ip.addr == 10.0.0.44" -w chica.pcapng   <span class="c">exportar lo filtrado</span>
editcap -A "2024-05-01 10:00:00" -B "2024-05-01 10:05:00" grande.pcapng ventana.pcapng
mergecap -w unida.pcapng a.pcapng b.pcapng                 <span class="c">unir (y mezclar relojes)</span></pre>
<div class="note verificar sin-fuente"><p>Las herramientas <code>capinfos</code>, <code>editcap</code> y <code>mergecap</code>, y las opciones <code>-z</code> de <code>tshark</code>, vienen con Wireshark pero no están descriptas en la carpeta: comprobalas con su <code>man</code>. Los datos de la captura salen solo de la ficha.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Hipótesis, no recorrido.</strong> En un incidente se llega con una alerta (“10.0.0.44 habló con una IP mala a las 3:12”). Se filtra por eso, se mira antes y después, y se va abriendo. Recorrer la captura entera esperando que algo salte casi nunca funciona.</li>
  <li><strong>Cada afirmación, con su paquete.</strong> “El equipo bajó el archivo” se escribe “paquetes 95 a 106, conversación tcp.stream 7”. Otro analista tiene que poder llegar al mismo lugar.</li>
  <li><strong>Lo que se ve y lo que se deduce.</strong> En tráfico cifrado se ve con quién, cuándo y cuánto, y el nombre del servidor en el saludo de TLS. Lo demás es inferencia: se escribe como tal.</li>
  <li><strong>Cadena de custodia.</strong> El archivo original no se toca: se calcula su hash, se trabaja sobre copias y se guarda qué filtros y exportaciones se hicieron.</li>
</ul>
<div class="note verificar sin-fuente"><p>Las prácticas de esta sección (hipótesis, cadena de custodia) no tienen fuente en la carpeta; se verán con fuente en la unidad 8.</p></div>

<h2>Para leer más</h2>
<p>En la <em>Wireshark User's Guide</em>: el menú Estadísticas (“Capture File Properties”, “The Protocol Hierarchy Window”, “Conversations”, “Endpoints”, “The I/O Graphs Window”), “Exporting Data” (“Export Specified Packets”), “Merging Capture Files” y “Time Display Formats And Time References”. La ficha de The Ultimate PCAP está en la carpeta de fuentes; la captura se baja del blog de su autor.</p>
`,
  tarea: {
    titulo: '¿Qué hizo el usuario en estos cuatro segundos?',
    escenario: `<p>Bajá el archivo de trazas de Kurose y Ross (<a href="http://gaia.cs.umass.edu/wireshark-labs/wireshark-traces-9e.zip" target="_blank" rel="noopener">wireshark-traces-9e.zip</a>) y abrí <code>http-wireshark-trace4-1.pcapng</code>: 200 paquetes, 4,1 segundos, capturados en la PC <code>10.0.0.44</code>. No sabés nada más.</p>
<p>Tu jefe pregunta: “¿Qué hizo el usuario? ¿Qué páginas y archivos pidió, a qué servidores, y qué de todo esto es ruido de fondo?”. Respondé con un informe corto apoyado en la captura.</p>`,
    entregables: [
      'Un resumen de la captura: paquetes, duración, protocolos principales y las conversaciones TCP más relevantes.',
      'Una línea de tiempo de lo que hizo el usuario, con números de paquete.',
      'Para cada objeto pedido: servidor, protocolo (HTTP o HTTPS), respuesta y cómo lo sabés.',
      'Qué tráfico es ruido de fondo y por qué lo considerás así.',
      'Los filtros de visualización que usaste, y qué cosas son evidencia directa y cuáles inferencia.',
    ],
    criterios: [
      'Identifico la página pedida: GET /wireshark-labs/HTTP-wireshark-file4.html a gaia.cs.umass.edu (128.119.245.12) en el paquete 95, con 200 OK en el 97.',
      'Identifico la imagen pearson.png pedida a gaia por la misma conexión TCP (paquetes 99 y 104), y explico que es la misma conexión porque es el mismo puerto de origen (55023) o el mismo tcp.stream.',
      'Veo que el navegador abrió dos conexiones a gaia casi a la vez (55022 y 55023, paquetes 89 y 90) y que usó solo una.',
      'Explico lo que pasó con 8E_cover_small.jpg: GET por HTTP a kurose.cslash.net (118), respuesta 301 que redirige a https (120), y una conexión TLS nueva al puerto 443 con SNI kurose.cslash.net (122 a 125). Digo que el contenido de la imagen no se ve porque va cifrado.',
      'Separo el ruido de fondo (login.microsoftonline.com, clients.config.office.net, capi.connatix.com y otras conexiones TLS que empiezan antes de la página) de lo que pidió el usuario, con un argumento: tiempo, nombres o relación con la página.',
      'Distingo evidencia directa (un GET, un 301, un SNI) de inferencia (que los 25 kB cifrados de la conexión 55025 son la imagen, o que la consulta a r3.o.lencr.org es una comprobación del certificado).',
      'Cada afirmación del informe tiene un número de paquete o un filtro que otro puede repetir.',
    ],
    solucion: `<p><strong>Resumen.</strong> 200 paquetes en 4,11 s. Casi todo es TCP (187 paquetes), con TLS (57) y HTTP (8); hay 8 paquetes DNS a 75.75.75.75. La PC es <code>10.0.0.44</code>. Las conversaciones TCP interesantes son las de gaia (128.119.245.12:80), kurose.cslash.net (178.79.137.164, por el 80 y por el 443) y r3.o.lencr.org (104.98.115.146:80). Filtros: <code>http</code>, <code>dns</code>, <code>tcp.flags.syn == 1 &amp;&amp; tcp.flags.ack == 0</code>, <code>tls.handshake.extensions_server_name</code> y Conversaciones TCP ordenadas por inicio.</p>
<p><strong>Línea de tiempo.</strong></p>
<pre>0,00–1,59 s  ruido: DNS y TLS a login.microsoftonline.com (1–3, 6), clients.config.office.net (35–36, 40),
             capi.connatix.com (80–81) y otras conexiones cortas a servicios en la nube
2,98 s  89, 90   dos SYN a gaia.cs.umass.edu:80 desde los puertos 55022 y 55023
3,02 s  95       GET /wireshark-labs/HTTP-wireshark-file4.html (por 55023)
3,05 s  97       200 OK, text/html, 942 bytes (Apache/2.4.6 en CentOS)
3,07 s  99       GET /pearson.png, misma conexión (keep-alive)
3,09 s  104      200 OK, image/png
3,31 s  118      GET /8E_cover_small.jpg a kurose.cslash.net:80 (Referer: la página de gaia)
3,45 s  120      301 Moved Permanently → https://kurose.cslash.net/8E_cover_small.jpg
3,45 s  122–125  conexión nueva al 443 (puerto 55025), Client Hello con SNI kurose.cslash.net
3,45–4,11 s      unos 25 kB del servidor por esa conexión, cifrados
3,72 s  136–155  DNS de r3.o.lencr.org y GET por HTTP: respuesta application/ocsp-response</pre>
<p><strong>Los objetos.</strong> La página y <code>pearson.png</code> van por HTTP en claro: se ven el pedido y la respuesta, y salen en Exportar objetos › HTTP. La segunda conexión a gaia (55022) completó el handshake (89, 92, 94) y no se usó: el navegador abrió dos por si las necesitaba. La imagen de la tapa se pidió por HTTP, pero el servidor contestó 301 y el navegador fue a HTTPS: de ahí en más solo se ve el nombre del servidor (SNI) y el tamaño. Que esos 25 kB sean la imagen es una inferencia razonable (es lo único que el navegador iba a buscar ahí), no algo que la captura muestre.</p>
<p><strong>El OCSP.</strong> Justo después del saludo TLS con kurose.cslash.net, el navegador consulta por HTTP a <code>r3.o.lencr.org</code> y recibe un <code>application/ocsp-response</code>. Lo más probable es que esté comprobando que el certificado del servidor (emitido por Let's Encrypt) no esté revocado: también es una inferencia, apoyada en el momento y en el nombre.</p>
<p><strong>El ruido.</strong> Las conexiones a servicios de Microsoft (login, configuración de Office), a capi.connatix.com y otras TLS cortas empiezan antes de que el usuario pida la página y no tienen relación con ella: son programas en segundo plano o pestañas abiertas. La conexión a login.microsoftonline.com se repite en 135, en medio de todo: confirma que va por su cuenta.</p>`,
  },
  quiz: [
    { q: 'Abrís una captura de 2 millones de paquetes. ¿Por dónde empezás?', o: ['Por el paquete 1', 'Por el resumen: propiedades del archivo, jerarquía de protocolos y conversaciones', 'Por la información experta', 'Exportando todo'], a: 1,
      e: 'Primero saber qué hay; después, una pregunta.' },
    { q: 'En la jerarquía de protocolos de una red de oficina aparece Telnet. ¿Qué hacés?', o: ['Nada', 'Lo mirás: es un protocolo en claro que no debería usarse, y Conversaciones dice entre quiénes', 'Lo borrás de la captura', 'Es ruido de fondo'], a: 1,
      e: 'Lo que sobra en la jerarquía es una pista.' },
    { q: 'En The Ultimate PCAP, el paquete 5 está 113 millones de segundos después del 1. ¿Qué significa?', o: ['La captura duró tres años', 'Es una unión de muchas capturas distintas: el tiempo entre conversaciones no sirve como línea de tiempo', 'Un error de Wireshark', 'Que el reloj iba rápido'], a: 1,
      e: 'Por eso hay que trabajar conversación por conversación.' },
    { q: '¿Para qué sirve Archivo › Exportar paquetes especificados?', o: ['Para descifrar', 'Para guardar en otro archivo solo los paquetes que pasan el filtro', 'Para exportar los objetos HTTP', 'Para unir capturas'], a: 1,
      e: 'Un archivo chico para compartir y volver a abrir.' },
    { q: 'En la tarea, ¿cómo sabés que la imagen de la tapa se bajó por HTTPS si no ves su contenido?', o: ['Por el Export Objects', 'Por el 301 que redirige a https, la conexión nueva al 443 y el SNI kurose.cslash.net: la imagen en sí es una inferencia', 'Porque Wireshark lo dice', 'No se puede saber nada'], a: 1,
      e: 'Evidencia directa y deducción, por separado.' },
    { q: 'Mientras el usuario mira una página, su PC habla con servidores de Microsoft y de publicidad. ¿Cómo lo tratás?', o: ['Como parte de lo que pidió', 'Como ruido de fondo probable, con un argumento (empieza antes, no tiene relación con la página), sin descartarlo a ciegas', 'Como malware', 'Lo ignorás sin mirarlo'], a: 1,
      e: 'El malware también se esconde en el ruido.' },
  ],
  sources: [
    { title: "Wireshark User's Guide", ref: '40-trafico/wireshark-users-guide.md', url: 'https://www.wireshark.org/docs/wsug_html_chunked/',
      points: ['Menú Estadísticas: Capture File Properties, Protocol Hierarchy, Conversations, Endpoints, I/O Graphs.', '“Export Specified Packets”, “Merging Capture Files” y “Time Display Formats And Time References”. GPL v2: resumida.'] },
    { title: 'J. Weber, The Ultimate PCAP (ficha)', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Solo datos de la ficha: jerarquía de protocolos, conversaciones IPv4 y tiempos de los primeros paquetes.'] },
    { title: 'J. Kurose y K. Ross, traza http-wireshark-trace4-1', ref: '40-trafico/kurose-labs/trazas/http-wireshark-trace4-1.md', url: 'https://gaia.cs.umass.edu/kurose_ross/wireshark.php',
      points: ['Usada en la tarea; se enlaza, no se redistribuye. Paquetes y conversaciones leídos con tshark.'] },
  ],
};
