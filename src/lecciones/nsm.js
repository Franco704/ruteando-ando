// Unidad 8, lección 1. Documentación de Zeek (About: los cuatro tipos de datos de NSM; CC BY 4.0), documentación de
// Security Onion (Introduction, Network Visibility, Workflow, Hardware; CC BY 4.0) y NIST SP 800-94 §2 y §4.2.2
// (sensores en línea y pasivos, SPAN, tap), resumidas. Datos de la traza tls-wireshark-trace1 de Kurose y Ross (tshark).
export const nsm = {
  id: 'nsm',
  unidad: 8,
  title: 'NSM y el trabajo del SOC',
  keywords: 'nsm network security monitoring monitoreo de seguridad de red soc centro de operaciones de seguridad analista full content captura completa transaction data metadatos extracted content alert data alertas sensor span tap en linea pasivo norte sur este oeste movimiento lateral security onion zeek suricata siem retencion',
  tldr: 'Monitorear la seguridad de una red (NSM) es juntar cuatro tipos de datos —paquetes completos, registros de cada conexión, archivos extraídos y alertas— desde sensores bien ubicados, para que un analista pueda pasar de una alerta a la evidencia. El SOC es el equipo que hace ese trabajo todos los días.',
  goals: [
    'Distinguir los cuatro tipos de datos de NSM y para qué sirve cada uno.',
    'Ubicar un sensor: en línea o pasivo, con un puerto espejo (SPAN) o un tap, mirando norte-sur o este-oeste.',
    'Estimar cuánto disco ocupa guardar paquetes completos y por qué los registros de conexión duran más.',
    'Describir el recorrido de un analista: alerta, contexto, paquetes, caso.',
  ],
  body: `
<h2>El problema</h2>
<p>En la unidad 7 abriste capturas que alguien ya había hecho, sabiendo qué buscar. En una red de verdad nadie avisa: el ataque pasa un martes a las 3 de la mañana, y cuando alguien se entera, semanas después, la pregunta es “¿qué pasó?”. Si en ese momento no se estaba guardando nada, no hay respuesta. El monitoreo de seguridad de red (<strong>NSM</strong>, <em>network security monitoring</em>) es decidir de antemano qué guardar, desde dónde y por cuánto tiempo, para poder contestar.</p>

<h2>Cómo funciona</h2>
<h3>Cuatro tipos de datos</h3>
<p>La documentación de Zeek, siguiendo la forma clásica de NSM, separa cuatro tipos de datos de red. Cada uno responde una pregunta distinta:</p>
<div class="table-wrap"><table>
  <tr><th>Tipo</th><th>Qué es</th><th>Pregunta que responde</th><th>Herramienta típica</th></tr>
  <tr><td><strong>Contenido completo</strong> (<em>full content</em>)</td><td>Los paquetes enteros, como en Wireshark</td><td>¿Qué se dijo exactamente?</td><td>Suricata o tcpdump escribiendo pcap</td></tr>
  <tr><td><strong>Transacciones</strong> (<em>transaction data</em>)</td><td>Un registro por conexión o por pedido: quién, a quién, cuándo, cuánto, qué protocolo</td><td>¿Quién habló con quién?</td><td>Zeek (conn.log, dns.log, http.log…)</td></tr>
  <tr><td><strong>Contenido extraído</strong> (<em>extracted content</em>)</td><td>Los archivos que viajaron, sacados del tráfico</td><td>¿Qué archivo se bajó y qué es?</td><td>Zeek o Suricata, y un analizador de archivos</td></tr>
  <tr><td><strong>Alertas</strong> (<em>alert data</em>)</td><td>Un juicio: “esto se parece a algo malo”</td><td>¿Qué merece mirarse primero?</td><td>Suricata (firmas), avisos de Zeek</td></tr>
</table></div>
<p>La alerta sola no alcanza: dice que algo se parece a un ataque, no qué pasó. El valor está en poder saltar de la alerta a las transacciones de ese equipo y, si hace falta, a los paquetes.</p>

<h3>Dónde se pone el sensor</h3>
<p>Un <strong>sensor</strong> es el equipo que mira el tráfico. NIST SP 800-94 describe dos formas de conectarlo:</p>
<ul>
  <li><strong>En línea</strong>: el tráfico pasa a través del sensor, como por un firewall. Puede bloquear (es un IPS), pero si se cae o se satura, se corta la red.</li>
  <li><strong>Pasivo</strong>: el sensor recibe una copia. No puede frenar nada, pero tampoco rompe nada. La copia sale de un <strong>puerto espejo</strong> (SPAN) del switch, que es barato pero puede perder paquetes cuando el switch está cargado, o de un <strong>tap</strong>, un aparato que se intercala en el cable y copia todo, a cambio de un corte para instalarlo.</li>
</ul>
<p>El lugar importa tanto como la forma. Security Onion habla de dos direcciones: <strong>norte-sur</strong> (entre la red y el exterior: entrada del atacante, comando y control, salida de datos) y <strong>este-oeste</strong> (entre equipos internos: el <strong>movimiento lateral</strong> después del primer equipo comprometido). Un sensor solo en el borde no ve una PC infectada atacando al servidor de archivos del mismo piso.</p>

<h3>Cuánto se puede guardar</h3>
<p>Security Onion hace la cuenta para un enlace con un promedio de 50 Mbps: 6,25 MB por segundo, 375 MB por minuto, unos <strong>540 GB por día</strong> solo de paquetes. Por eso los paquetes completos se guardan días, y las transacciones (que ocupan una fracción) se guardan meses. Cuando aparece algo viejo, muchas veces solo quedan los registros de conexión: con eso hay que poder trabajar.</p>

<h3>El SOC y su recorrido</h3>
<p>El <strong>SOC</strong> (centro de operaciones de seguridad) es el equipo que mira todo esto. Security Onion junta las herramientas en una consola y propone un recorrido que sirve para cualquier SOC:</p>
<ol>
  <li>Revisar las alertas que nadie reconoció todavía.</li>
  <li>Ajustar las reglas que hacen ruido, para que lo que queda valga la pena.</li>
  <li>Ante algo interesante, ampliar la búsqueda: todos los registros de esa IP, antes y después.</li>
  <li>Si hace falta, bajar los paquetes de esa conexión y mirarlos.</li>
  <li>Escalar a un <strong>caso</strong>: documentar lo encontrado y los observables (IP, dominios, hashes) y buscar si aparecen en otros equipos.</li>
  <li>Cerrar el caso con la investigación completa escrita.</li>
</ol>
<p>Las próximas lecciones recorren las piezas: Zeek (transacciones), Suricata (alertas), qué se ve cuando todo va cifrado y cómo se responde a un incidente.</p>

<h2>La captura</h2>
<p>La traza <code>tls-wireshark-trace1</code> del laboratorio de TLS de Kurose y Ross dura 6,5 segundos: una PC (<code>192.168.1.245</code>) abre la página de <code>www.cics.umass.edu</code>. Tiene <strong>1068 paquetes y unos 615 kB</strong>. Visto como transacciones, es otra cosa:</p>
<ul>
  <li>21 conversaciones TCP y 8 por QUIC (UDP 443). La de la página (<code>51146 → 128.119.240.84:443</code>) son 65 paquetes y 46 kB; en un registro de conexión, es <strong>una línea</strong> con origen, destino, duración y bytes de cada lado.</li>
  <li>53 consultas DNS: de 1068 paquetes, la lista de nombres pedidos (lo que más dice sobre qué hizo la PC) cabe en una pantalla.</li>
  <li>La página de la universidad arrastra conexiones a Google Analytics, Facebook, LinkedIn y otros: un registro por conexión muestra en segundos el ruido de fondo que en paquetes hay que buscar.</li>
</ul>
<p>Esa compresión es la que permite guardar meses de transacciones y solo días de paquetes.</p>

<h2>Comandos</h2>
<pre>tshark -r traza.pcapng -q -z conv,tcp          <span class="c">un resumen por conversación: la idea de una transacción</span>
tshark -r traza.pcapng -Y "dns.flags.response == 0" -T fields -e dns.qry.name | sort | uniq -c
capinfos traza.pcapng                           <span class="c">tamaño y duración: para calcular cuánto ocupa un día</span></pre>
<div class="note verificar sin-fuente"><p>Las opciones de <code>tshark</code> y <code>capinfos</code> no están en la carpeta (se vieron en la unidad 7): comprobalas con su <code>man</code>. La configuración de un puerto espejo depende del switch y tampoco tiene fuente.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Lo que no se guardó no existe.</strong> Antes del incidente hay que decidir qué tipos de datos se guardan, de qué segmentos y cuántos días. Después es tarde.</li>
  <li><strong>El sensor también es un blanco.</strong> NIST SP 800-94 pide administrar los sensores por una red de gestión separada (o al menos una VLAN aparte): un sensor alcanzable desde la red que vigila es un regalo para el atacante.</li>
  <li><strong>Saber cuánto se pierde.</strong> Un SPAN saturado o un sensor sin CPU descarta paquetes en silencio. Zeek la estima en su <code>capture_loss.log</code>: si no se mira, un “no hay nada” puede ser “no vimos nada”.</li>
  <li><strong>Privacidad.</strong> El nombre original de Zeek, “Bro”, era un recordatorio orwelliano de que monitorear trae el riesgo de violar la privacidad. Guardar el contenido de todo el tráfico necesita una política que diga quién lo puede mirar y para qué.</li>
</ul>

<h2>Para leer más</h2>
<p>En la documentación de Zeek, “About Zeek” (“Why Zeek?”, los cuatro tipos de datos). En la de Security Onion, “Introduction” (visibilidad de red y de equipos, herramientas de análisis, recorrido) y la sección de hardware (cuenta del almacenamiento de paquetes). En NIST SP 800-94, §2.1 a §2.2 (usos y funciones de un IDPS) y §4.2.2 (sensores en línea y pasivos, SPAN, tap y balanceadores).</p>
`,
  quiz: [
    { q: 'Una alerta dice “posible comando y control desde 10.1.20.33”. ¿Qué tipo de datos te deja ver qué más hizo esa PC en la última semana?', o: ['Las alertas', 'Las transacciones (registros de conexión)', 'Los paquetes completos, siempre', 'Ninguno'], a: 1,
      e: 'Los registros de conexión duran meses; los paquetes completos, días.' },
    { q: '¿Qué diferencia hay entre un sensor en línea y uno pasivo?', o: ['Ninguna', 'El en línea está en el camino del tráfico y puede bloquear; el pasivo recibe una copia y solo observa', 'El pasivo es más rápido', 'El en línea solo mira DNS'], a: 1,
      e: 'NIST SP 800-94 §4.2.2: inline contra passive.' },
    { q: 'Un SPAN en un switch muy cargado…', o: ['Ve más tráfico', 'Puede perder paquetes sin avisar, y el sensor no ve todo', 'Corta la red', 'Cifra la copia'], a: 1,
      e: 'Por eso un tap es más confiable, aunque instalarlo requiere un corte.' },
    { q: 'Un sensor ubicado solo en la salida a Internet, ¿qué se pierde?', o: ['Nada', 'El tráfico este-oeste: una PC comprometida atacando a otra de la misma red', 'El DNS', 'Las descargas'], a: 1,
      e: 'El movimiento lateral no cruza el borde.' },
    { q: 'Un enlace promedia 50 Mbps. ¿Cuánto ocupa un día de paquetes completos?', o: ['Unos 5 GB', 'Unos 54 GB', 'Unos 540 GB', 'Unos 5 TB'], a: 2,
      e: '50 Mb/s = 6,25 MB/s → 375 MB/min → 22,5 GB/h → 540 GB/día (cuenta de Security Onion).' },
    { q: 'En la traza de Kurose, una conexión de 65 paquetes y 46 kB, ¿cuánto ocupa como transacción?', o: ['65 líneas', 'Una línea con quién, a quién, cuándo, cuánto y qué protocolo', 'Nada', 'Lo mismo que los paquetes'], a: 1,
      e: 'Esa compresión es la que permite guardar meses de transacciones.' },
  ],
  sources: [
    { title: 'Documentación de Zeek: About Zeek', ref: '50-seguridad/zeek/md/about.md', url: 'https://docs.zeek.org/en/master/about.html',
      points: ['Los cuatro tipos de datos de NSM (full content, transaction, extracted content, alert data) y qué cubre Zeek.', 'El origen del nombre “Bro” como recordatorio sobre la privacidad; capture_loss.log (logs_capture-loss-and-reporter.md). CC BY 4.0: resumida.'] },
    { title: 'Documentación de Security Onion', ref: '50-seguridad/security-onion/securityonion-docs.md', url: 'https://docs.securityonion.net/',
      points: ['2. Introduction: visibilidad de red (Suricata, Zeek, captura completa), norte-sur y este-oeste, recorrido del analista (Alerts, Hunt, PCAP, Cases).', 'Hardware: la cuenta de almacenamiento para 50 Mbps. CC BY 4.0: resumida.'] },
    { title: 'NIST SP 800-94, Guide to Intrusion Detection and Prevention Systems', ref: '50-seguridad/nist/nist-sp800-94-idps.md', url: 'https://csrc.nist.gov/pubs/sp/800/94/final',
      points: ['§4.2.2: sensores en línea y pasivos, puerto espejo, tap y balanceador; red de gestión separada.'] },
    { title: 'J. Kurose y K. Ross, traza tls-wireshark-trace1', ref: '40-trafico/kurose-labs/trazas/tls-wireshark-trace1.md', url: 'https://gaia.cs.umass.edu/kurose_ross/wireshark.php',
      points: ['Paquetes, conversaciones y consultas DNS contados con tshark; la traza se enlaza, no se redistribuye.'] },
  ],
};
