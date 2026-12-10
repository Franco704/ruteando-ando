// Unidad 8, lección 3. Documentación de Suricata (CC BY-NC 4.0: solo se resume y se enlaza; las reglas de ejemplo son
// propias, no copiadas): Rules Format, Meta keywords, flow, Quickstart, EVE JSON Format, IPS Concept y la página de
// manual. NIST SP 800-94 §2.2 y §2.3 (métodos de detección, falsos positivos y negativos, ajuste, evasión).
export const suricata = {
  id: 'suricata',
  unidad: 8,
  title: 'Suricata: reglas y alertas',
  keywords: 'suricata ids ips nids firma regla signature accion alert drop reject pass cabecera opciones msg sid rev classtype flow established to_server content http.uri dns.query home_net external_net eve json event_type alert flow_id pcap_cnt fast.log falso positivo falso negativo ajuste tuning evasion deteccion por anomalias analisis de protocolo con estado',
  tldr: 'Suricata compara el tráfico con miles de reglas (firmas) y, cuando una coincide, escribe una alerta en eve.json. Una regla tiene acción, cabecera (protocolo, direcciones, puertos y sentido) y opciones (qué contenido buscar, el mensaje, el número). Ninguna regla es perfecta: hay falsos positivos y falsos negativos, y ajustar las reglas es parte del trabajo.',
  goals: [
    'Leer una regla de Suricata: acción, cabecera y opciones.',
    'Distinguir detección por firmas, por anomalías y por análisis de protocolo con estado.',
    'Leer una alerta en EVE JSON y saltar al paquete con flow_id y pcap_cnt.',
    'Decidir ante una alerta si es falso positivo, verdadero sin impacto o algo para escalar.',
  ],
  body: `
<h2>El problema</h2>
<p>Zeek registra todo lo que pasa, sin juzgar. Pero nadie puede leer millones de líneas por día esperando ver algo raro. Hace falta un sistema que levante la mano: “esto se parece a un ataque conocido”. Eso es un <strong>IDS</strong> de red (sistema de detección de intrusos), y Suricata es el más usado de código abierto. Si además puede cortar el tráfico, es un <strong>IPS</strong> (de prevención).</p>

<h2>Cómo funciona</h2>
<h3>Tres formas de detectar</h3>
<p>NIST SP 800-94 describe tres métodos, que los productos combinan:</p>
<ul>
  <li><strong>Por firmas</strong>: comparar con patrones de amenazas conocidas (“un Telnet con usuario root”, “un adjunto llamado así”). Es precisa con lo conocido y ciega a lo nuevo: si el atacante cambia el nombre del archivo, la firma no coincide.</li>
  <li><strong>Por anomalías</strong>: aprender un perfil de lo normal durante un tiempo y avisar cuando algo se aparta mucho. Puede ver lo desconocido, pero da muchas falsas alarmas (el respaldo que corre una vez por mes) y cuesta explicar por qué saltó.</li>
  <li><strong>Análisis de protocolo con estado</strong>: saber cómo debería comportarse cada protocolo en cada estado y avisar si no lo hace (un comando que no corresponde, un campo demasiado largo).</li>
</ul>
<p>Suricata trabaja sobre todo con firmas, pero entiende los protocolos: una regla puede pedir “en la URI de un pedido HTTP” o “en el nombre consultado por DNS”, no solo “en algún lugar del paquete”.</p>

<h3>La forma de una regla</h3>
<p>Una regla tiene tres partes: <strong>acción</strong>, <strong>cabecera</strong> y <strong>opciones</strong> entre paréntesis. Un ejemplo propio:</p>
<pre>alert http $EXTERNAL_NET any -&gt; $HOME_NET 80 (msg:"LOCAL path traversal en la URI"; flow:established,to_server; http.uri; content:"../"; classtype:web-application-attack; sid:1000001; rev:1;)</pre>
<ul>
  <li><strong>Acción</strong>: <code>alert</code> (avisar), <code>drop</code> (descartar y avisar, en modo IPS), <code>reject</code> (además mandar un RST o un ICMP de error), <code>pass</code> (dejar de inspeccionar ese paquete).</li>
  <li><strong>Cabecera</strong>: protocolo (<code>tcp</code>, <code>udp</code>, <code>icmp</code>, <code>ip</code>, o uno de aplicación como <code>http</code>, <code>dns</code>, <code>tls</code>), origen y puerto, la flecha y destino y puerto. <code>$HOME_NET</code> y <code>$EXTERNAL_NET</code> son variables de la configuración: la red propia y el resto. La flecha <code>-&gt;</code> dice el sentido; <code>&lt;&gt;</code>, cualquiera de los dos. Con un protocolo de aplicación, la regla solo coincide si el tráfico <em>es</em> ese protocolo, esté en el puerto que esté.</li>
  <li><strong>Opciones</strong>: <code>msg</code> (el texto de la alerta), <code>flow</code> (solo conexiones establecidas, solo del cliente al servidor), dónde buscar (<code>http.uri</code>, <code>dns.query</code>) y qué (<code>content</code>), <code>classtype</code> (la clase, que da la prioridad), <code>sid</code> (número único de la regla) y <code>rev</code> (su versión).</li>
</ul>
<p>Otro ejemplo propio, para DNS:</p>
<pre>alert dns $HOME_NET any -&gt; any any (msg:"LOCAL consulta a un dominio bloqueado"; dns.query; content:"malo.example"; nocase; classtype:bad-unknown; sid:1000002; rev:1;)</pre>
<p>Nadie escribe todas las reglas: se usan conjuntos públicos (como Emerging Threats Open) que se bajan y actualizan con <code>suricata-update</code>, y se agregan reglas locales.</p>

<h3>IDS o IPS</h3>
<p>En modo IDS Suricata recibe una copia (un sensor pasivo) y solo avisa. En modo IPS va en línea, como un puente o un router, y las acciones <code>drop</code> y <code>reject</code> cortan el tráfico de verdad. La documentación avisa una diferencia: en IDS, el contenido de TCP se inspecciona cuando llega el ACK; en IPS se inspecciona apenas llega, porque si no ya sería tarde para frenarlo.</p>

<h3>Las alertas: eve.json</h3>
<p>Suricata escribe todo en <strong>EVE</strong>, un archivo con un objeto JSON por línea. Todos tienen <code>timestamp</code>, <code>event_type</code> (<code>alert</code>, <code>http</code>, <code>dns</code>, <code>tls</code>, <code>flow</code>, <code>fileinfo</code>, <code>anomaly</code>, <code>stats</code>…), las direcciones y puertos, y un <code>flow_id</code> que une todos los eventos de la misma conexión, como el uid de Zeek. Una alerta trae dentro <code>alert.signature_id</code> (el sid), <code>alert.signature</code> (el msg), <code>alert.category</code>, <code>alert.severity</code> y <code>alert.action</code> (<code>allowed</code> o <code>blocked</code>). Si se procesó un pcap, <code>pcap_cnt</code> es el número del paquete que disparó la regla: se abre la captura en Wireshark y se va directo ahí.</p>

<h3>Nada es exacto</h3>
<p>Un <strong>falso positivo</strong> es una alerta sobre algo benigno; un <strong>falso negativo</strong>, un ataque que no generó alerta. NIST SP 800-94 es claro: no se pueden eliminar los dos, y bajar uno suele subir el otro. La mayoría de las organizaciones prefiere más falsos positivos (y más trabajo de análisis) a dejar pasar ataques. <strong>Ajustar</strong> (<em>tuning</em>) es cambiar reglas y excepciones para mejorar esa relación. Del otro lado, la <strong>evasión</strong> es cambiar la forma de un ataque sin cambiar su efecto (otra codificación, otro tiempo) para que la firma no coincida.</p>

<h2>La captura</h2>
<p>La guía rápida de Suricata trae una prueba para ver una alerta sin atacar a nadie. El sitio <code>testmynids.org</code> devuelve una página cuyo texto es como la salida del comando <code>id</code> de Linux ejecutado como root (<code>uid=0(root)</code>…). Una regla vieja del conjunto Emerging Threats (sid 2100498) busca ese texto en cualquier paquete IP, porque si un servidor lo manda es probable que alguien haya conseguido una consola de root. Con <code>curl</code> a esa página, Suricata escribe en <code>fast.log</code> una línea con <code>[1:2100498:7]</code> (grupo, sid y revisión), el mensaje, la clasificación “Potentially Bad Traffic”, prioridad 2, y la conexión <strong>desde el servidor, puerto 80, hacia la PC</strong>.</p>
<p>Dos cosas para mirar: la alerta va en el sentido de la respuesta, porque el contenido que coincide lo manda el servidor; y es un <strong>verdadero positivo técnico sobre algo inofensivo</strong>: la regla encontró exactamente lo que buscaba, pero nadie obtuvo root. La alerta dice qué coincidió, no qué significa.</p>

<h2>Comandos</h2>
<pre>suricata -r captura.pcap -l salida/                 <span class="c">leer un pcap y escribir los logs en salida/</span>
suricata -r captura.pcap -S locales.rules -l salida/ <span class="c">solo con estas reglas</span>
suricata -T                                          <span class="c">probar la configuración y las reglas</span>
jq 'select(.event_type == "alert") | [.timestamp, .alert.signature_id, .alert.signature, .src_ip, .dest_ip]' salida/eve.json
jq 'select(.flow_id == 1234567890)' salida/eve.json   <span class="c">todo lo de una conexión</span>
sudo suricata-update                                 <span class="c">bajar y actualizar los conjuntos de reglas</span></pre>
<div class="note verificar sin-fuente"><p>Las opciones salen de la página de manual de Suricata, pero ni estos comandos ni las dos reglas propias de la lección se probaron contra un Suricata instalado: cargá las reglas con <code>suricata -T -S locales.rules</code> antes de darlas por buenas.</p></div>
<!--juegos-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Triage en tres preguntas.</strong> ¿Pasó lo que dice la alerta? Si no, es un falso positivo: se cierra y se ajusta la regla. ¿Tuvo éxito o impacto? Si no (un ataque web que recibió 404, una fuerza bruta sin ningún ingreso), se documenta y se cierra. Si tuvo éxito, o no se puede descartar, se escala a un caso.</li>
  <li><strong>La alerta es el comienzo.</strong> Con el <code>flow_id</code> se buscan los eventos <code>http</code>, <code>tls</code> o <code>dns</code> de esa conexión; con las IP, los logs de Zeek de antes y después; con <code>pcap_cnt</code> o la captura completa, el contenido.</li>
  <li><strong>Ajustar sin cegarse.</strong> Una excepción para el dominio del antivirus está bien; desactivar la regla de túnel DNS porque “siempre salta” deja un agujero. Cada ajuste se documenta con su motivo.</li>
  <li><strong>Las reglas también detectan políticas.</strong> NIST SP 800-94 sugiere usar el IDS para encontrar lo que el firewall debería haber bloqueado y no bloqueó: una alerta de Telnet desde Internet puede ser un error de configuración más que un ataque.</li>
</ul>

<h2>Para leer más</h2>
<p>En la documentación de Suricata: “Rules Format” (acción, protocolo, direcciones, puertos, sentido), “Meta Keywords” (msg, sid, rev, classtype), “Flow Keywords”, “Quickstart guide” (la prueba con testmynids.org), “EVE JSON Format” (sección común, flow_id, pcap_cnt, el evento alert), “IPS Concept” y la página de manual (<code>-r</code>, <code>-S</code>, <code>-l</code>, <code>-T</code>). En NIST SP 800-94, §2.2 (falsos positivos y negativos, ajuste, evasión) y §2.3 (los tres métodos de detección).</p>
`,
  juegos: ['triage'],
  quiz: [
    { q: 'En “alert tcp $EXTERNAL_NET any -> $HOME_NET 22 (…)”, ¿qué es $HOME_NET?', o: ['Una IP fija', 'Una variable de la configuración con las redes propias', 'El puerto de destino', 'Un comentario'], a: 1,
      e: 'HOME_NET y EXTERNAL_NET se definen en suricata.yaml.' },
    { q: '¿Para qué sirven sid y rev?', o: ['Para ordenar las reglas', 'sid identifica la regla de forma única; rev es su versión', 'Son la prioridad', 'Son puertos'], a: 1,
      e: 'En la alerta aparecen como signature_id y rev; en fast.log, como [gid:sid:rev].' },
    { q: 'Una regla con protocolo http, ¿coincide con HTTP en el puerto 8080?', o: ['No, solo en el 80', 'Sí: con un protocolo de aplicación, Suricata reconoce HTTP por el contenido', 'Solo con reject', 'Solo en IPS'], a: 1,
      e: 'El puerto no define el protocolo; lo dice la propia documentación.' },
    { q: 'La detección por firmas…', o: ['Ve muy bien los ataques nuevos', 'Es precisa con amenazas conocidas y ciega a variantes y ataques nuevos', 'Necesita un período de entrenamiento', 'No da falsos positivos'], a: 1,
      e: 'Por eso NIST recomienda combinar métodos.' },
    { q: 'Bajás los falsos negativos de una regla haciéndola más amplia. ¿Qué suele pasar?', o: ['Nada', 'Suben los falsos positivos', 'Bajan también los falsos positivos', 'Se desactiva'], a: 1,
      e: 'NIST SP 800-94: bajar uno suele subir el otro.' },
    { q: 'En eve.json, ¿qué campo une la alerta con los eventos http y flow de la misma conexión?', o: ['timestamp', 'flow_id', 'pcap_cnt', 'severity'], a: 1,
      e: 'Es el equivalente del uid de Zeek. pcap_cnt es el número de paquete.' },
    { q: 'La alerta de testmynids.org sale del servidor hacia la PC. ¿Qué es?', o: ['Una intrusión real', 'Un verdadero positivo técnico sin impacto: la regla vio el texto que buscaba, pero nadie obtuvo root', 'Un falso negativo', 'Un error de Suricata'], a: 1,
      e: 'La alerta dice qué coincidió, no qué significa.' },
  ],
  sources: [
    { title: 'Documentación de Suricata', ref: '50-seguridad/suricata/md/', url: 'https://docs.suricata.io/',
      points: ['rules_intro.md, rules_meta.md y rules_flow-keywords.md: forma de una regla, acciones, cabecera y opciones.', 'quickstart.md (prueba con testmynids.org y fast.log), output_eve_eve-json-format.md (flow_id, pcap_cnt, evento alert), ips_ips-concept.md y manpages_suricata.md.', 'CC BY-NC 4.0: solo resumida; las reglas de ejemplo de la lección son propias.'] },
    { title: 'NIST SP 800-94, Guide to Intrusion Detection and Prevention Systems', ref: '50-seguridad/nist/nist-sp800-94-idps.md', url: 'https://csrc.nist.gov/pubs/sp/800/94/final',
      points: ['§2.1 y §2.2: usos de un IDPS, falsos positivos y negativos, ajuste, evasión.', '§2.3: detección por firmas, por anomalías y análisis de protocolo con estado.'] },
  ],
};
