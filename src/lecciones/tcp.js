// Unidad 7, lección 3. RFC 9293 resumida; traza tcp-wireshark-trace1-1 de Kurose y Ross (se enlaza) y
// 200722_tcp_anon.pcapng (wiki de Wireshark) leídas con tshark. Lab propio con namespaces (sudo, sin fuente).
export const tcp = {
  id: 'tcp',
  unidad: 7,
  title: 'TCP: handshake, secuencia, ventana y cierre',
  keywords: 'tcp transmission control protocol rfc 9293 handshake tres vias syn syn-ack ack fin rst psh numero de secuencia acuse isn ventana window scale mss opciones sack retransmision ack duplicado control de flujo control de congestion slow start time-wait estados listen established close-wait puerto cerrado escaneo',
  tldr: 'TCP convierte los datagramas sueltos de IP en un flujo de bytes confiable y en orden. Numera cada byte, el otro lado acusa hasta dónde recibió, y lo que no se acusa se vuelve a mandar. Abre con SYN, SYN+ACK, ACK; cierra con un FIN por cada lado; y un RST corta todo.',
  goals: [
    'Seguir un handshake y calcular números de secuencia y de acuse.',
    'Explicar la ventana, el MSS y para qué sirven.',
    'Distinguir un cierre con FIN de un corte con RST, y un puerto cerrado de uno filtrado.',
    'Capturar una conexión TCP propia entre namespaces y leerla con tcpdump.',
  ],
  body: `
<h2>El problema</h2>
<p>IP puede perder paquetes, duplicarlos o entregarlos desordenados. Una página web, un archivo o una sesión SSH no aguantan nada de eso: necesitan que llegue todo, una vez, en orden. Y el emisor no puede mandar más rápido de lo que el receptor lee ni de lo que la red aguanta. TCP resuelve todo eso en los extremos, sin pedirle nada a los routers.</p>

<h2>Cómo funciona</h2>
<h3>La cabecera</h3>
<p>Puertos de origen y destino (como UDP), <strong>número de secuencia</strong>, <strong>número de acuse</strong> (ack), largo de la cabecera, <strong>flags</strong>, <strong>ventana</strong>, checksum (con la misma pseudo cabecera que UDP), puntero urgente y <strong>opciones</strong>. Sin opciones son 20 bytes. En IP es el protocolo 6. Las flags que importan:</p>
<ul>
  <li><strong>SYN</strong>: abrir, y anunciar el número de secuencia inicial.</li>
  <li><strong>ACK</strong>: el campo ack es válido. Después del primer SYN, todos los segmentos lo llevan.</li>
  <li><strong>FIN</strong>: “no tengo más datos para mandar”.</li>
  <li><strong>RST</strong>: cortar ya, o “acá no hay ninguna conexión así”.</li>
  <li><strong>PSH</strong>: entregar a la aplicación sin esperar más datos.</li>
</ul>

<h3>Secuencia y acuse</h3>
<p>TCP numera <strong>bytes</strong>, no paquetes. Cada lado elige al azar un número inicial (ISN) y desde ahí cuenta lo que manda. El ack dice “recibí todo hasta acá; el próximo byte que espero es este”. El SYN y el FIN ocupan un número cada uno, aunque no lleven datos. Wireshark muestra por defecto números <em>relativos</em> (empezando en 0) para que se lean fácil; en el cable van los absolutos.</p>
<pre>cliente                                      servidor
  SYN      seq=1000                       →
                                          ←  SYN, ACK  seq=5000 ack=1001
  ACK      seq=1001 ack=5001              →
  PSH,ACK  seq=1001 ack=5001  (100 bytes) →
                                          ←  ACK       seq=5001 ack=1101</pre>
<p>Si algo no se acusa a tiempo, se retransmite. Si llegan segmentos después de un hueco, el receptor repite el último ack (ACK duplicado) y el emisor entiende que se perdió uno. Con la opción SACK, el receptor puede además decir qué bloques sueltos sí recibió.</p>

<h3>Ventana y MSS</h3>
<ul>
  <li><strong>Ventana</strong>: cuántos bytes más puede recibir este lado sin acuse. Es el <strong>control de flujo</strong>: el receptor lento frena al emisor. Una ventana en 0 lo detiene del todo.</li>
  <li><strong>MSS</strong> (opción del SYN): el segmento más grande que cada lado quiere recibir. Con Ethernet, 1500 − 20 de IP − 20 de TCP = <strong>1460</strong>.</li>
  <li>El <strong>control de congestión</strong> es otro freno, para no saturar la red: el emisor empieza mandando poco y va duplicando (slow start) hasta que algo se pierde.</li>
</ul>

<h3>Abrir, cerrar y cortar</h3>
<p>Se abre con el <strong>handshake de tres vías</strong>: SYN, SYN+ACK, ACK. Sirve para que los dos lados acuerden sus números iniciales y para descartar SYN viejos que andaban dando vueltas.</p>
<p>Se cierra de a un sentido por vez: quien terminó manda FIN, el otro lo acusa y puede seguir mandando (conexión a medio cerrar) hasta mandar su propio FIN. Quien cerró primero espera en <strong>TIME-WAIT</strong> dos veces el tiempo de vida máximo de un segmento (2 × MSL, con MSL de 2 minutos según la RFC) por si llega algo tarde.</p>
<p>Un <strong>RST</strong> corta sin ceremonia. Si llega un SYN a un puerto donde nadie escucha, la respuesta es un RST: el puerto está <strong>cerrado</strong>. Si no llega nada y el cliente repite el SYN, lo más probable es que un firewall lo esté descartando: el puerto está <strong>filtrado</strong>.</p>
<pre>LISTEN → (SYN) → SYN-RECEIVED → (ACK) → ESTABLISHED
ESTABLISHED → (cierro: FIN) → FIN-WAIT-1 → FIN-WAIT-2 → TIME-WAIT → CLOSED
ESTABLISHED → (recibo FIN) → CLOSE-WAIT → (mi FIN) → LAST-ACK → CLOSED</pre>

<h2>La captura</h2>
<p>La traza <code>tcp-wireshark-trace1-1</code> de Kurose y Ross: una PC sube un archivo de 150 kB con un POST de HTTP. El handshake, con números absolutos:</p>
<pre>1  192.168.86.68:55639 → 128.119.245.12:80  [SYN]      seq=4236649187           MSS=1460 WS=64  SACK_PERM
2  128.119.245.12:80 → 192.168.86.68:55639  [SYN, ACK] seq=1068969752 ack=4236649188  MSS=1460 WS=128 SACK_PERM
3  192.168.86.68 → 128.119.245.12            [ACK]      seq=4236649188 ack=1068969753  ventana 2058 (× 64 = 131712)
4  …                                         [ACK]      seq=4236649188 ack=1068969753  1448 bytes: “POST /wireshark-labs/lab3-1-reply.htm”</pre>
<ul>
  <li>El ack del SYN+ACK es el ISN del cliente más uno: el SYN ocupó un número.</li>
  <li>Los dos ofrecen MSS 1460 y SACK. El paquete 4 lleva 1448 bytes y no 1460 porque la opción de timestamps ocupa 12 bytes en cada segmento.</li>
  <li>Ventana 2058 en el cable, pero WS=64 (opción <em>window scale</em>) la multiplica: 131 712 bytes. Sin esa opción, la ventana no puede pasar de 65 535.</li>
  <li>El SYN+ACK tardó 22 ms: es el tiempo de ida y vuelta hasta el servidor.</li>
</ul>
<p>Y los dos cierres de <code>200722_tcp_anon.pcapng</code> (wiki de Wireshark), con números relativos:</p>
<pre><span class="c">conexión 1: cierra el cliente (paquetes 6 a 8), en tres segmentos</span>
6  cliente  [FIN, ACK] seq=7    ack=1
7  servidor [FIN, ACK] seq=1    ack=8      <span class="c">acusa el FIN y cierra en el mismo segmento</span>
8  cliente  [ACK]      seq=8    ack=2
<span class="c">conexión 2: cierra el servidor (paquetes 32 a 35), en cuatro segmentos</span>
32 servidor [FIN, ACK] seq=7    ack=9520
33 cliente  [ACK]      seq=9520 ack=8
34 cliente  [FIN, ACK] seq=9520 ack=8
35 servidor [ACK]      seq=8    ack=9521</pre>

<!--lab-->

<h2>Comandos</h2>
<pre>ss -tan                                     <span class="c">conexiones TCP y su estado (LISTEN, ESTAB, TIME-WAIT…)</span>
ss -tlnp                                    <span class="c">quién escucha en qué puerto</span>
netstat -an -p tcp                          <span class="c">en Windows</span>
sudo tcpdump -n -S -i eth0 'tcp port 80'    <span class="c">-S: números absolutos</span>
tshark -r traza.pcapng -Y "tcp.analysis.retransmission"
tshark -r traza.pcapng -q -z conv,tcp       <span class="c">conversaciones TCP con bytes y duración</span></pre>
<div class="note verificar sin-fuente"><p>Las opciones de <code>ss</code>, <code>netstat</code>, <code>tcpdump</code> y <code>tshark</code> no están en la carpeta. La opción window scale es de RFC 7323, que tampoco está: el cálculo sale de la captura.</p></div>

<!--juegos-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Escaneos.</strong> Muchos SYN desde un mismo origen a muchos puertos, con RST de vuelta, son un escaneo de puertos. Un SYN suelto con ventana 1024 y sin opciones, como el de la traza de Ethernet de Kurose (paquete 37), tiene la cara de una herramienta de escaneo, no de un sistema operativo normal.</li>
  <li><strong>SYN sin ACK.</strong> Miles de SYN que nunca completan el handshake llenan la memoria del servidor con conexiones a medio abrir: es una inundación de SYN.</li>
  <li><strong>Quién cerró.</strong> Un RST en medio de una transferencia (de un firewall, de un IPS o de la aplicación) explica muchos “se cortó”. Mirá desde qué lado vino y con qué TTL: un RST con un TTL distinto al del resto de los paquetes del servidor probablemente lo mandó otro equipo.</li>
  <li><strong>Retransmisiones.</strong> Muchas retransmisiones y ACK duplicados apuntan a pérdida en la red; una ventana en 0 apunta a un receptor que no da abasto. Son dos problemas distintos con dos soluciones distintas.</li>
</ul>
<div class="note verificar sin-fuente"><p>Las firmas de herramientas de escaneo, la inundación de SYN y la lectura del TTL de un RST no tienen fuente en la carpeta.</p></div>

<h2>La RFC</h2>
<p>RFC 9293 reemplazó en 2022 a la RFC 793 original. §3.1 es la cabecera; §3.2 las opciones (MSS en §3.7.1; SACK, timestamps y window scale apenas nombradas, porque están en otras RFC); §3.3.2 el diagrama de estados; §3.4 los números de secuencia (“SEG.LEN cuenta el SYN y el FIN”) y §3.4.1 la elección al azar del ISN; §3.5 el handshake y por qué tres vías; §3.5.2 cuándo se manda un RST y con qué números; §3.6 el cierre, con TIME-WAIT y la MSL de 2 minutos; §3.8 retransmisión, congestión, keep-alives y la ventana.</p>
`,
  lab: {
    titulo: 'Una conexión TCP entre dos namespaces, de punta a punta',
    herramienta: 'Linux (namespaces, nc, tcpdump)',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Armás dos “equipos” con namespaces, abrís una conexión con <code>nc</code> y la capturás entera: handshake, datos y cierre. Después probás un puerto cerrado y uno filtrado. Necesitás <code>iproute2</code>, <code>nc</code> (netcat), <code>tcpdump</code> e <code>iptables</code> (o <code>nft</code>).</p>
<p>Para seguir practicando con trazas ya hechas: los laboratorios de TCP y de UDP de Kurose y Ross (<a href="https://gaia.cs.umass.edu/kurose_ross/wireshark.php" target="_blank" rel="noopener">gaia.cs.umass.edu</a>) traen sus capturas para responder sin capturar.</p>`,
    topologia: `[ cli 10.7.0.1 ] ── veth ── [ srv 10.7.0.2 ]`,
    pasos: [
      { titulo: 'Los dos equipos', html: `<pre>sudo ip netns add cli
sudo ip netns add srv
sudo ip link add v-cli type veth peer name v-srv
sudo ip link set v-cli netns cli
sudo ip link set v-srv netns srv
sudo ip -n cli addr add 10.7.0.1/24 dev v-cli
sudo ip -n srv addr add 10.7.0.2/24 dev v-srv
sudo ip -n cli link set v-cli up
sudo ip -n srv link set v-srv up
sudo ip netns exec cli ping -c 1 10.7.0.2</pre>` },
      { titulo: 'Capturar y conectar', html: `<pre><span class="c"># terminal 1: captura con números absolutos</span>
sudo ip netns exec srv tcpdump -n -S -i v-srv tcp

<span class="c"># terminal 2: el servidor</span>
sudo ip netns exec srv nc -l -p 8080      <span class="c">con el nc de OpenBSD: nc -l 8080</span>

<span class="c"># terminal 3: el cliente</span>
sudo ip netns exec cli nc 10.7.0.2 8080</pre>
<p>Antes de mirar: ¿cuántos segmentos aparecen en la terminal 1 antes de que escribas nada? Escribí <code>hola</code> y Enter en el cliente. ¿Cuántos bytes lleva el segmento y cuánto sube el ack del servidor?</p>` },
      { titulo: 'Cerrar', html: `<p>Apretá Ctrl+D en el cliente (cierra su lado para escritura). Mirá qué segmentos aparecen y desde qué lado. Si el servidor no cierra solo, Ctrl+C en el servidor. En otra terminal, enseguida:</p>
<pre>sudo ip netns exec cli ss -tan</pre>
<p>¿En qué estado quedó la conexión y de qué lado?</p>` },
      { titulo: 'Puerto cerrado', html: `<pre>sudo ip netns exec cli nc -v -w 2 10.7.0.2 9999</pre>
<p>Antes de mirar: ¿qué responde el servidor, si nadie escucha en el 9999? Calculá el ack que debería traer la respuesta a partir del seq del SYN.</p>` },
      { titulo: 'Puerto filtrado', html: `<pre>sudo ip netns exec srv iptables -A INPUT -p tcp --dport 9090 -j DROP
sudo ip netns exec cli nc -v -w 10 10.7.0.2 9090</pre>
<p>¿Qué ves ahora en la captura? ¿Cada cuánto se repite el SYN? Al terminar, borrá todo:</p>
<pre>sudo ip netns del cli
sudo ip netns del srv</pre>` },
    ],
    verificacion: `<pre><span class="c">paso 2: tres segmentos (SYN, SYN+ACK, ACK) antes de escribir; "hola" y Enter son 5 bytes</span>
<span class="c">paso 4: [R.] con seq 0 y ack = seq del SYN + 1</span>
<span class="c">paso 5: el SYN se repite y nunca hay respuesta</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> Tres segmentos: <code>[S]</code>, <code>[S.]</code> y <code>[.]</code> (tcpdump escribe el ACK como un punto). <code>hola</code> más el salto de línea son 5 bytes: el segmento va con <code>[P.]</code>, <code>length 5</code>, y el ack del servidor sube en 5.</p>
<p><strong>Paso 3.</strong> El cliente manda <code>[F.]</code>, el servidor lo acusa. Según la versión de <code>nc</code>, el servidor cierra enseguida (su propio <code>[F.]</code>) o espera a que lo cortes. Quien cerró primero queda en <code>TIME-WAIT</code> unos segundos o minutos; el otro pasó por <code>CLOSE-WAIT</code> y <code>LAST-ACK</code>.</p>
<p><strong>Paso 4.</strong> El servidor contesta <code>[R.]</code>, <code>seq 0</code>, con ack = seq del SYN + 1, como pide RFC 9293 §3.5.2 para un SYN que no trae ACK. <code>nc</code> dice “Connection refused” al instante: el puerto está cerrado.</p>
<p><strong>Paso 5.</strong> No hay respuesta: el filtro descarta el SYN en silencio. El cliente repite el SYN con esperas cada vez más largas (1 s, 2 s, 4 s…) hasta rendirse con un “timed out”. Cerrado responde rápido; filtrado hace esperar: así distingue un escaneo los dos casos.</p>`,
    jeremy: [{ curso: 'CCNA', dia: 'Day 30', tema: 'TCP y UDP, flashcards' }, { curso: 'ENCOR', dia: 'lab 005', tema: 'TCP MSS' }],
  },
  juegos: ['tcp-flags'],
  quiz: [
    { q: 'El SYN de un cliente lleva seq=1000. ¿Qué ack lleva el SYN+ACK del servidor?', o: ['1000', '1001', '0', 'El ISN del servidor'], a: 1,
      e: 'El SYN ocupa un número de secuencia.' },
    { q: 'Después del handshake, el cliente manda 300 bytes con seq=1001. ¿Qué ack manda el servidor?', o: ['1002', '1301', '1300', '301'], a: 1,
      e: 'El ack es el próximo byte que se espera: 1001 + 300.' },
    { q: 'Mandás un SYN a un puerto y vuelve un RST. ¿Qué concluís?', o: ['El puerto está filtrado', 'El equipo existe y el puerto está cerrado: nadie escucha ahí', 'El puerto está abierto', 'Hubo congestión'], a: 1,
      e: 'Filtrado suele ser silencio y SYN repetidos.' },
    { q: '¿Para qué sirve la ventana de TCP?', o: ['Para cifrar', 'Para que el receptor diga cuántos bytes más puede recibir sin acuse: control de flujo', 'Para elegir la ruta', 'Para numerar los paquetes'], a: 1,
      e: 'La congestión de la red se controla aparte.' },
    { q: 'En la traza de Kurose, la ventana dice 2058 pero Wireshark muestra 131712. ¿Por qué?', o: ['Es un error de Wireshark', 'El SYN negoció window scale 64: el valor del cable se multiplica por 64', 'Son dos conexiones', 'Por el MSS'], a: 1,
      e: 'Sin esa opción, la ventana no pasa de 65 535.' },
    { q: 'En una conexión, el servidor manda FIN y el cliente lo acusa pero sigue mandando datos un rato. ¿Es normal?', o: ['No, es un error', 'Sí: el cierre es por sentido; la conexión queda a medio cerrar hasta que el cliente mande su FIN', 'Solo con UDP', 'Solo si hay RST'], a: 1,
      e: 'RFC 9293 §3.6.1.' },
    { q: '¿Cuál es el MSS típico en Ethernet con IPv4?', o: ['1500', '1460', '1480', '536'], a: 1,
      e: '1500 de MTU menos 20 de IP y 20 de TCP.' },
    { q: 'Un analista ve miles de SYN a un servidor desde muchas IP, sin el ACK final del handshake. ¿Qué es lo más probable?', o: ['Una transferencia grande', 'Una inundación de SYN para agotar las conexiones a medio abrir', 'Un cierre normal', 'Retransmisiones por pérdida'], a: 1,
      e: 'El servidor guarda estado por cada SYN recibido.' },
  ],
  sources: [
    { title: 'RFC 9293, Transmission Control Protocol (TCP)', ref: '30-rfc/rfc9293.txt', url: 'https://www.rfc-editor.org/rfc/rfc9293',
      points: ['§3.1 cabecera; §3.3.2 estados; §3.4 secuencia (SYN y FIN cuentan); §3.4.1 ISN.', '§3.5 handshake; §3.5.2 generación de RST; §3.6 cierre, TIME-WAIT y MSL de 2 minutos; §3.7.1 MSS; §3.8 retransmisión, congestión y ventana.'] },
    { title: 'J. Kurose y K. Ross, Wireshark Lab: TCP v9 y la traza tcp-wireshark-trace1-1', ref: '40-trafico/kurose-labs/Wireshark_TCP_v9.md', url: 'https://gaia.cs.umass.edu/kurose_ross/wireshark.php',
      points: ['Paquetes 1 a 4 leídos con tshark (ISN, MSS, WS, SACK, ventana). La traza se enlaza.'] },
    { title: 'Captura 200722_tcp_anon.pcapng (wiki de Wireshark)', ref: '40-trafico/muestras/200722_tcp_anon.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Paquetes 6 a 8 y 32 a 35: cierres en tres y en cuatro segmentos.'] },
  ],
};
