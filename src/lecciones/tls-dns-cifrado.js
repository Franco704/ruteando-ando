// Unidad 8, lección 4. RFC 8446 (TLS 1.3: §2, §4.1.3, §4.2.1, apéndice D.4), RFC 7858 (DNS sobre TLS) y RFC 8484
// (DNS sobre HTTPS) resumidas; ssl.log de la documentación de Zeek (TLS 1.3 y ESNI/ECH, CC BY 4.0). Datos de la traza
// tls-wireshark-trace1 del laboratorio de TLS de Kurose y Ross, leídos con tshark (la traza se enlaza).
export const tlsDnsCifrado = {
  id: 'tls-dns-cifrado',
  unidad: 8,
  title: 'Tráfico cifrado: TLS 1.3, DoT y DoH',
  keywords: 'tls 1.3 tls 1.2 rfc 8446 client hello server hello sni server name indication certificado cifrado encrypted extensions supported_versions legacy_version 0x0303 0x0304 change cipher spec compatibilidad middlebox quic ech esni dns sobre tls dot 853 rfc 7858 dns sobre https doh rfc 8484 application/dns-message visibilidad metadatos ja3 analista',
  tldr: 'Con TLS 1.3, todo lo que sigue al Server Hello va cifrado, incluido el certificado: el analista ve con quién, cuándo y cuánto, y el nombre del servidor (SNI) mientras no se cifre también. DNS sobre TLS (puerto 853) y DNS sobre HTTPS (443, mezclado con la web) le sacan además la lista de nombres pedidos. Lo que queda son metadatos, y hay que saber leerlos.',
  goals: [
    'Distinguir en una captura un handshake TLS 1.2 de uno TLS 1.3 y decir qué se ve de cada uno.',
    'Explicar por qué un TLS 1.3 dice “TLS 1.2” en la cabecera del registro.',
    'Reconocer DNS sobre TLS y DNS sobre HTTPS, y qué pierde el monitoreo con cada uno.',
    'Listar qué metadatos siguen sirviendo cuando el contenido está cifrado.',
  ],
  body: `
<h2>El problema</h2>
<p>Las lecciones anteriores de esta unidad leen el contenido: el URI de un pedido HTTP, el nombre de una consulta DNS, el certificado de un servidor. Hoy casi todo el tráfico web va cifrado, y cada versión nueva cifra más. Un analista tiene que saber exactamente qué se sigue viendo, qué no, y qué se puede deducir de lo que queda.</p>

<h2>Cómo funciona</h2>
<h3>El handshake de TLS 1.3</h3>
<p>RFC 8446 reordena el saludo para que se cifre lo antes posible:</p>
<ol>
  <li>El cliente manda el <strong>Client Hello</strong> en claro: versiones y cifrados que acepta, su parte del intercambio de claves (<code>key_share</code>) y, en la extensión <code>server_name</code>, el nombre del servidor al que quiere llegar (el <strong>SNI</strong>).</li>
  <li>El servidor contesta el <strong>Server Hello</strong>, también en claro: el cifrado elegido y su parte de la clave. Desde ahí los dos ya pueden calcular claves.</li>
  <li><strong>Todo lo demás va cifrado</strong>: las extensiones del servidor (<code>EncryptedExtensions</code>), el <strong>certificado</strong>, la prueba de que el servidor tiene la clave privada y el <code>Finished</code>. Los datos de la aplicación pueden salir en el primer viaje de ida y vuelta.</li>
</ol>
<p>En TLS 1.2 el certificado viajaba en claro, después del Server Hello: cualquiera en el camino veía a nombre de quién estaba emitido, quién lo firmó y hasta cuándo valía. En TLS 1.3 eso desaparece del cable.</p>

<h3>Un TLS 1.3 que dice “1.2”</h3>
<p>Muchos equipos intermedios (firewalls, proxies) se rompían al ver un número de versión nuevo. Por eso TLS 1.3 se disfraza: el campo <code>legacy_version</code> del Server Hello vale siempre <code>0x0303</code> (TLS 1.2), y la versión real va en la extensión <code>supported_versions</code>, con <code>0x0304</code>. El apéndice D.4 agrega un “modo de compatibilidad”: cada lado manda un <code>Change Cipher Spec</code> falso, que en TLS 1.3 no sirve para nada, para que el saludo se parezca a una reanudación de TLS 1.2. Para saber la versión, hay que mirar la extensión, no la cabecera.</p>

<h3>QUIC</h3>
<p>QUIC (el transporte de HTTP/3, sobre UDP 443) lleva adentro el mismo handshake de TLS 1.3. La diferencia para el analista: ya no hay TCP, ni SYN, ni números de secuencia visibles; solo UDP con paquetes cifrados casi desde el primero.</p>

<h3>El nombre del servidor también se puede cifrar</h3>
<p>El SNI es lo último que queda en claro sobre a qué sitio se conecta alguien (la IP muchas veces es de una CDN que sirve a miles de sitios). Con <strong>ECH</strong> (<em>Encrypted Client Hello</em>, antes ESNI) el cliente cifra también esa parte. La documentación de Zeek muestra el efecto: en <code>ssl.log</code> quedan la IP, la versión y el cifrado, y nada que diga qué sitio era.</p>

<h3>DNS cifrado</h3>
<div class="table-wrap"><table>
  <tr><th></th><th>DNS clásico</th><th>DNS sobre TLS (DoT)</th><th>DNS sobre HTTPS (DoH)</th></tr>
  <tr><td>RFC</td><td>1034, 1035</td><td>7858</td><td>8484</td></tr>
  <tr><td>Transporte</td><td>UDP o TCP 53</td><td>TCP 853, con TLS</td><td>HTTPS (443), con TLS</td></tr>
  <tr><td>Se ve el nombre pedido</td><td>Sí</td><td>No</td><td>No</td></tr>
  <tr><td>Se distingue del resto</td><td>Sí</td><td>Sí: el puerto 853 es solo para eso</td><td>No: va mezclado con la navegación</td></tr>
</table></div>
<p>DoT abre una conexión TLS a un puerto propio y manda los mensajes DNS de siempre adentro. DoH manda el mensaje DNS como un pedido HTTP: con POST, o con GET y el mensaje en base64url en el parámetro <code>?dns=</code>, con el tipo <code>application/dns-message</code>. RFC 8484 pide usar ID 0 en las consultas para que se aprovechen las cachés HTTP, y dice en sus consideraciones de privacidad que usar el puerto 443 y mezclarse con otro tráfico HTTPS dificulta interferir o analizar el DNS. Desde el punto de vista del monitoreo, eso es exactamente el problema: <code>dns.log</code> se queda vacío.</p>

<h2>La captura</h2>
<p>La traza <code>tls-wireshark-trace1</code> de Kurose y Ross tiene los dos mundos en 6,5 segundos:</p>
<ul>
  <li><strong>TLS 1.2 con www.cics.umass.edu.</strong> Client Hello en el paquete 28 con SNI <code>www.cics.umass.edu</code>; Server Hello en el 32 con el cifrado <code>0xc02f</code> (ECDHE-RSA con AES-128-GCM); en el 37, el <strong>certificado en claro</strong>: emitido para <code>www.cs.umass.edu</code>, con <code>www.cics.umass.edu</code> entre sus nombres alternativos, firmado por InCommon RSA Server CA, que a su vez cuelga de USERTrust. Después, en 39 y 40, Change Cipher Spec y mensajes cifrados.</li>
  <li><strong>TLS 1.3 con firefox.settings.services.mozilla.com.</strong> Client Hello en el 96 (que Wireshark rotula “TLSv1.2” por la versión del registro), y en el 103 un Server Hello con <code>legacy_version</code> <code>0x0303</code>, <code>supported_versions</code> <code>0x0304</code>, cifrado <code>0x1301</code> (TLS_AES_128_GCM_SHA256), un Change Cipher Spec de compatibilidad y enseguida “Application Data”: el certificado está ahí adentro, cifrado.</li>
  <li><strong>La cuenta.</strong> Por TCP hay 12 sesiones TLS 1.2 y 6 TLS 1.3; por QUIC, 8 conversaciones más, todas TLS 1.3. Solo de las 12 primeras se puede leer el certificado.</li>
  <li><strong>El DNS todavía va en claro</strong>: 53 consultas al router <code>192.168.1.1</code> (y algunas a <code>192.168.86.1</code>), sin DoT ni DoH. Por eso se puede leer toda la lista de sitios que arrastró la página (Google Analytics, Facebook, LinkedIn, DoubleClick…).</li>
</ul>

<h2>Comandos</h2>
<pre>tshark -r traza.pcapng -Y "tls.handshake.type == 1" -T fields -e frame.number -e ip.dst -e tls.handshake.extensions_server_name
tshark -r traza.pcapng -Y "tls.handshake.type == 2" -T fields -e frame.number -e tls.handshake.version -e tls.handshake.extensions.supported_version
tshark -r traza.pcapng -Y "tls.handshake.type == 11"     <span class="c">certificados en claro: solo TLS 1.2 o anteriores</span>
tshark -r traza.pcapng -Y "tcp.port == 853"              <span class="c">DNS sobre TLS</span>
openssl s_client -connect www.ejemplo.com:443 -tls1_3 -servername www.ejemplo.com
dig @1.1.1.1 +tls ejemplo.com                            <span class="c">una consulta por DoT (dig 9.18 o posterior)</span></pre>
<div class="note verificar sin-fuente"><p>Los nombres de campo de los filtros de Wireshark se comprobaron sobre la traza, pero las opciones de <code>openssl s_client</code> y de <code>dig +tls</code> (y desde qué versión existe) no están en la carpeta: comprobalas con su <code>man</code>.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Lo que queda sigue siendo mucho.</strong> IP de destino, puertos, tiempos, tamaños, cuánto dura cada conexión, cada cuánto se repite, la versión y los cifrados ofrecidos. Una PC que manda 2 GB a una IP desconocida a las 3 de la mañana es sospechosa aunque no se vea ni un byte del contenido.</li>
  <li><strong>Huellas del cliente.</strong> El Client Hello va en claro, y la combinación de versiones, cifrados y extensiones que ofrece cada programa es bastante particular. JA3 (que Zeek puede agregar al <code>ssl.log</code>) la resume en un hash: un mismo malware tiende a dar el mismo JA3 aunque cambie de servidor.</li>
  <li><strong>DoH saltea los controles.</strong> Si la red bloquea o vigila dominios en su DNS, un navegador o un malware con DoH propio no pasa por él. Muchas organizaciones fijan por política qué resolvedor usan las PC y desconfían de conexiones HTTPS frecuentes a resolvedores públicos.</li>
  <li><strong>Romper el cifrado es una decisión, no un filtro.</strong> Hay equipos que interceptan TLS (un proxy que firma certificados propios) para inspeccionar. Tiene costos de privacidad, legales y de seguridad (el proxy pasa a ser un blanco), y se decide con política, no desde la consola del analista.</li>
</ul>
<div class="note verificar sin-fuente"><p>Las prácticas de esta sección (huellas JA3 como indicador, política de resolvedores, intercepción de TLS) no tienen fuente en la carpeta más allá de la mención de JA3 en la documentación de Zeek.</p></div>

<h2>RFC y repaso</h2>
<ul>
  <li><a href="https://www.rfc-editor.org/rfc/rfc8446" target="_blank" rel="noopener">RFC 8446</a>, TLS 1.3: §2 (el handshake y qué va cifrado), §4.1.3 (<code>legacy_version</code> 0x0303), §4.2.1 (<code>supported_versions</code>) y el apéndice D.4 (modo de compatibilidad).</li>
  <li><a href="https://www.rfc-editor.org/rfc/rfc7858" target="_blank" rel="noopener">RFC 7858</a>, DNS sobre TLS: §3.1 (puerto 853) y §4 (perfiles de privacidad oportunista y con clave fijada).</li>
  <li><a href="https://www.rfc-editor.org/rfc/rfc8484" target="_blank" rel="noopener">RFC 8484</a>, DNS sobre HTTPS: §4 (GET y POST, <code>?dns=</code>, ID 0), §6 (<code>application/dns-message</code>) y §8 (privacidad).</li>
  <li>Para practicar: el laboratorio de TLS de Kurose y Ross (<a href="https://gaia.cs.umass.edu/kurose_ross/wireshark.php" target="_blank" rel="noopener">gaia.cs.umass.edu</a>) recorre Client Hello, Server Hello y los datos cifrados sobre esta misma traza.</li>
</ul>
`,
  quiz: [
    { q: 'En un handshake TLS 1.3, ¿qué viaja en claro?', o: ['Todo', 'El Client Hello y el Server Hello; el certificado y lo que sigue van cifrados', 'Solo el certificado', 'Nada'], a: 1,
      e: 'RFC 8446 §2: todo lo que va entre llaves en la figura 1 se protege con claves del handshake.' },
    { q: 'Wireshark muestra un Server Hello con versión 0x0303. ¿Es TLS 1.2?', o: ['Sí, seguro', 'No necesariamente: en TLS 1.3 legacy_version vale 0x0303 y la versión real va en supported_versions (0x0304)', 'Es SSL 3.0', 'Es un error'], a: 1,
      e: 'RFC 8446 §4.1.3 y §4.2.1. En la traza, el paquete 103.' },
    { q: '¿Para qué manda TLS 1.3 un Change Cipher Spec si no lo usa?', o: ['Para cambiar las claves', 'Para parecerse a TLS 1.2 y no romper equipos intermedios viejos (modo de compatibilidad)', 'Para cerrar la sesión', 'Para pedir el certificado'], a: 1,
      e: 'RFC 8446, apéndice D.4.' },
    { q: 'En la traza de Kurose, ¿de qué sesiones podés leer el certificado?', o: ['De todas', 'Solo de las TLS 1.2 (por ejemplo, la de cics en el paquete 37)', 'Solo de las QUIC', 'De ninguna'], a: 1,
      e: 'En TLS 1.3 y en QUIC el certificado va cifrado.' },
    { q: '¿Qué diferencia hay, para el monitoreo, entre DoT y DoH?', o: ['Ninguna', 'DoT usa un puerto propio (853) y se reconoce; DoH va por 443 mezclado con la navegación', 'DoH va en claro', 'DoT usa UDP 53'], a: 1,
      e: 'RFC 7858 §3.1 y RFC 8484 §8.1.' },
    { q: 'Con ECH, ¿qué deja de verse en ssl.log?', o: ['La IP', 'El nombre del servidor (server_name)', 'La versión', 'El puerto'], a: 1,
      e: 'Es el ejemplo de ESNI en la documentación de Zeek: quedan IP, versión y cifrado.' },
    { q: 'Todo va cifrado. ¿Qué sigue sirviendo para detectar una exfiltración?', o: ['Nada', 'Metadatos: destino, tamaños, horario, duración y repetición de las conexiones', 'Solo el contenido', 'El checksum'], a: 1,
      e: 'Mucho volumen hacia afuera, a un destino raro y a una hora rara, se ve sin descifrar nada.' },
  ],
  sources: [
    { title: 'RFC 8446, The Transport Layer Security (TLS) Protocol Version 1.3', ref: '30-rfc/rfc8446.txt', url: 'https://www.rfc-editor.org/rfc/rfc8446',
      points: ['§2: el handshake completo y qué mensajes van protegidos.', '§4.1.3 y §4.2.1: legacy_version 0x0303 y supported_versions 0x0304. Apéndice D.4: modo de compatibilidad.'] },
    { title: 'RFC 7858, Specification for DNS over Transport Layer Security (TLS)', ref: '30-rfc/rfc7858.txt', url: 'https://www.rfc-editor.org/rfc/rfc7858',
      points: ['§3.1: TCP 853. §4: perfiles de privacidad.'] },
    { title: 'RFC 8484, DNS Queries over HTTPS (DoH)', ref: '30-rfc/rfc8484.txt', url: 'https://www.rfc-editor.org/rfc/rfc8484',
      points: ['§4: GET y POST, el parámetro dns y el ID 0. §6: application/dns-message. §8: privacidad en el cable y en el servidor.'] },
    { title: 'Documentación de Zeek: ssl.log', ref: '50-seguridad/zeek/md/logs_ssl.md', url: 'https://docs.zeek.org/en/master/logs/ssl.html',
      points: ['Qué muestra ssl.log con TLS 1.2, con TLS 1.3 y con ESNI/ECH; JA3 y JA3S. CC BY 4.0: resumida.'] },
    { title: 'J. Kurose y K. Ross, Wireshark Lab: TLS y su traza', ref: '40-trafico/kurose-labs/Wireshark_TLS_v9.md', url: 'https://gaia.cs.umass.edu/kurose_ross/wireshark.php',
      points: ['Traza tls-wireshark-trace1: handshakes, versiones, cifrados, certificados y consultas DNS leídos con tshark. Se enlaza; no se copian consignas.'] },
  ],
};
