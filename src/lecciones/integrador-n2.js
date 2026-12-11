// Fase 14, integrador N2: investigación SOC sobre una captura propia (unidades 7 y 8). La red de tres namespaces y los
// comandos de ataque salen del TODO de la fase 14 de PLAN.md (propios, no probados acá). El método de investigación
// sigue las lecciones de incidentes y Zeek. Los campos de tshark y Zeek y el comportamiento de nmap/arping no tienen
// fuente en la carpeta: van marcados.
export const integradorN2 = {
  id: 'integrador-n2',
  unidad: 13,
  title: 'Integrador N2: investigar una captura propia',
  keywords: 'integrador n2 soc investigacion incidente captura propia pcap namespaces tcpdump nmap escaneo syn arp spoofing envenenamiento arp duplicado zeek conn.log tshark linea de tiempo indicadores ioc informe triage',
  tldr: 'Armás una red de tres equipos con namespaces, grabás todo lo que pasa en el bridge y corrés un guion con tráfico normal, un escaneo de puertos y un envenenamiento de ARP. Después cambiás de sombrero: con Wireshark, tshark y Zeek reconstruís qué pasó, quién lo hizo y cuándo, y lo escribís como un informe de incidente. Es la unidad 7 (leer tráfico) y la 8 (detectar y responder) juntas.',
  goals: [
    'Generar una captura propia con tráfico normal y dos ataques conocidos.',
    'Encontrar un escaneo y un envenenamiento de ARP sin saber de antemano a qué hora pasaron.',
    'Armar una línea de tiempo con evidencia de cada hecho.',
    'Escribir un informe de incidente breve y verificable.',
  ],
  body: `
<h2>El problema</h2>
<p>En las unidades 7 y 8 analizaste capturas de otros, sabiendo qué buscar. En un SOC no te avisan: llega una alerta vaga (“b dice que la red anda rara”) y una captura de una hora. Este integrador tiene dos partes: primero generás el incidente vos, después lo investigás como si no supieras nada. Si podés, pedile a otra persona que corra el guion cambiando el orden o los tiempos, y vos solo recibís el <code>.pcap</code>.</p>

<h2>Cómo encararlo</h2>
<p>El método es el de la lección de <a href="#/incidentes">incidentes</a>, aplicado a una captura:</p>
<ol>
  <li><strong>Panorama</strong> antes de filtrar: cuánto dura, qué protocolos, quién habla con quién (<em>Estadísticas → Jerarquía de protocolos</em> y <em>Conversaciones</em>, o <code>conn.log</code> de Zeek).</li>
  <li><strong>Lo raro</strong>: un equipo que habla con muchos puertos, muchas conexiones que no terminan, una IP con dos MAC.</li>
  <li><strong>Cada hecho con su evidencia</strong>: número de paquete, hora, filtro que lo muestra.</li>
  <li><strong>Línea de tiempo</strong>: qué pasó primero. ¿El escaneo vino antes del ARP? ¿Qué se interceptó después?</li>
  <li><strong>Informe</strong>: qué pasó, impacto, evidencia y qué recomendás. Corto, y que otra persona pueda repetir tus pasos.</li>
</ol>

<h2>Qué deja cada ataque en la captura</h2>
<div class="table-wrap"><table>
  <tr><th>Hecho</th><th>Huella</th><th>Para encontrarlo</th></tr>
  <tr><td>Escaneo SYN</td><td>Un origen manda SYN a cientos de puertos de un destino en segundos. Los cerrados contestan RST; los abiertos, SYN-ACK, y el escáner corta con RST sin completar la conexión</td><td><code>tcp.flags.syn==1 &amp;&amp; tcp.flags.ack==0</code> y contar puertos por origen; en Zeek, muchas líneas en <code>conn.log</code> con estado <code>REJ</code> o <code>S0</code></td></tr>
  <tr><td>Envenenamiento de ARP</td><td>Respuestas o anuncios de ARP que dicen que 10.0.0.1 está en una MAC que no es la de siempre; Wireshark avisa de uso duplicado de la dirección</td><td><code>arp</code>, <code>arp.duplicate-address-detected</code>; comparar la MAC de 10.0.0.1 antes y después</td></tr>
  <tr><td>Tráfico desviado</td><td>Los ping de b a 10.0.0.1 salen hacia la MAC de c</td><td><code>icmp</code> mostrando la columna de MAC de destino</td></tr>
</table></div>
<div class="note verificar sin-fuente"><p>El campo <code>arp.duplicate-address-detected</code>, los estados de Zeek para un escaneo y la forma en que <code>nmap -sS</code> cierra con RST no tienen fuente en la carpeta: comprobalos en tu captura.</p></div>

<h2>La captura</h2>
<p>Esta vez la captura es tuya: la generás en el lab. Como es tuya, se puede compartir y subir (solo tiene direcciones de laboratorio); si la grabás en tu red real, revisala antes: tiene tus MAC, nombres de equipos y lo que haya andado por ahí.</p>

<h2>Comandos</h2>
<pre>capinfos caso.pcap                                   <span class="c">duración y cantidad de paquetes</span>
tshark -r caso.pcap -q -z io,phs                     <span class="c">jerarquía de protocolos</span>
tshark -r caso.pcap -q -z conv,ip                    <span class="c">conversaciones</span>
tshark -r caso.pcap -Y 'tcp.flags.syn==1 &amp;&amp; tcp.flags.ack==0' \\
  -T fields -e ip.src -e tcp.dstport | sort | uniq | cut -f1 | uniq -c
tshark -r caso.pcap -Y arp -T fields -e frame.number -e frame.time_relative \\
  -e arp.opcode -e arp.src.proto_ipv4 -e arp.src.hw_mac
zeek -C -r caso.pcap &amp;&amp; zeek-cut id.orig_h id.resp_p conn_state &lt; conn.log | sort | uniq -c | sort -rn | head</pre>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Un escaneo es un aviso, no el incidente.</strong> Lo grave de este caso es el ARP: con él, c puede ver y cambiar el tráfico de b. Priorizá por impacto, no por volumen.</li>
  <li><strong>La captura tiene límites.</strong> Grabaste en el bridge, así que viste todo. En una red real, un sensor en un solo punto no ve el ARP de otros segmentos: por eso las protecciones de capa 2 (DAI, unidad 2 y 6) valen más que detectarlo después.</li>
  <li><strong>Un informe que no se puede repetir no sirve.</strong> Cada afirmación con su número de paquete y su filtro.</li>
</ul>

<h2>Para leer más</h2>
<ul>
  <li><a href="#/arp">ARP</a>, <a href="#/conversaciones">conversaciones</a>, <a href="#/zeek">Zeek</a> e <a href="#/incidentes">incidentes</a>.</li>
</ul>
`,
  lab: {
    titulo: 'El caso del bridge: generar, investigar, informar',
    herramienta: 'namespaces + tcpdump + nmap + Wireshark/tshark + Zeek',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Tres namespaces en un bridge: <strong>a</strong> (10.0.0.1, hace de gateway y cliente), <strong>b</strong> (10.0.0.2, un servidor) y <strong>c</strong> (10.0.0.66, el atacante). Grabás todo el bridge mientras corre un guion; después investigás la captura y escribís el informe.</p>
<p>Necesitás Linux con <code>sudo</code>, <code>iproute2</code>, <code>tcpdump</code>, <code>nc</code> (OpenBSD), <code>nmap</code>, <code>arping</code> (iputils), Wireshark o tshark y, si querés, Zeek.</p>`,
    topologia: `      a 10.0.0.1        b 10.0.0.2        c 10.0.0.66
        │ va               │ vb               │ vc
        └──── va-br ─── br0 ─── vb-br ─── vc-br ┘
                          │
                   tcpdump -i br0`,
    pasos: [
      { titulo: 'La red', html: `<pre>sudo ip link add br0 type bridge &amp;&amp; sudo ip link set br0 up
for n in a b c; do
  sudo ip netns add $n
  sudo ip link add v$n type veth peer name v$n-br
  sudo ip link set v$n netns $n
  sudo ip link set v$n-br master br0 up
  sudo ip -n $n link set v$n up
done
sudo ip -n a addr add 10.0.0.1/24 dev va
sudo ip -n b addr add 10.0.0.2/24 dev vb
sudo ip -n c addr add 10.0.0.66/24 dev vc</pre>` },
      { titulo: 'Grabar y correr el guion', html: `<pre>sudo tcpdump -i br0 -w caso.pcap &amp;
sudo ip netns exec b nc -l -k 8080 &amp;
sudo ip netns exec b ping -c 3 10.0.0.1                  <span class="c">normal</span>
echo hola | sudo ip netns exec a nc -q 1 10.0.0.2 8080   <span class="c">normal</span>
sleep 5
sudo ip netns exec c nmap -sS -p 1-1024,8080 10.0.0.2    <span class="c">escaneo</span>
sleep 5
sudo ip -n c addr add 10.0.0.1/32 dev vc                 <span class="c">c se apropia de 10.0.0.1</span>
sudo ip netns exec c arping -U -I vc -c 5 10.0.0.1       <span class="c">anuncios de ARP</span>
sudo ip netns exec b ping -c 3 10.0.0.1                  <span class="c">¿a quién le llega?</span>
sudo kill %2 %1</pre>
<p>Si <code>arping</code> no anuncia, la alternativa es <code>scapy</code> dentro de c (ver PLAN.md). Mejor todavía: que otra persona corra el guion cambiando los <code>sleep</code> y el orden, y te pase solo <code>caso.pcap</code>.</p>` },
      { titulo: 'Panorama', html: `<p>Sin filtrar todavía: duración, protocolos, conversaciones. ¿Qué origen tiene muchas más conversaciones que los demás? ¿Qué pares IP–MAC ves?</p>` },
      { titulo: 'Los dos hechos', html: `<p>Encontrá el escaneo (origen, destino, cuántos puertos, cuáles abiertos, cuánto duró) y el envenenamiento (qué MAC tenía 10.0.0.1 antes, cuál después, desde qué paquete). ¿Los ping de b del final llegaron a a?</p>` },
      { titulo: 'Línea de tiempo e informe', html: `<p>Una tabla con hora relativa, hecho, evidencia (paquete y filtro). Después un informe de media página: resumen, impacto, evidencia, recomendaciones. Al final, limpiá: <code>for n in a b c; do sudo ip netns del $n; done; sudo ip link del br0</code>.</p>` },
    ],
    verificacion: `<pre>Conversaciones                 <span class="c">10.0.0.66 → 10.0.0.2 con ~1025 puertos</span>
SYN-ACK de 10.0.0.2            <span class="c">solo desde el 8080</span>
arp, 10.0.0.1                  <span class="c">dos MAC distintas: la de va y, desde los anuncios, la de vc</span>
ping final de b                <span class="c">las tramas van a la MAC de vc</span>
Informe                        <span class="c">cada hecho con número de paquete y filtro</span></pre>`,
    solucion: `<p><strong>Panorama.</strong> Una captura corta (decenas de segundos) con ARP, ICMP y TCP. En conversaciones TCP, 10.0.0.1 ↔ 10.0.0.2 tiene una sola, con datos (el <code>hola</code> al 8080, conexión completa con FIN). 10.0.0.66 ↔ 10.0.0.2 tiene más de mil, casi todas de dos o tres paquetes.</p>
<p><strong>Escaneo.</strong> Con el filtro de SYN sin ACK, 10.0.0.66 manda un SYN a cada uno de los 1025 puertos pedidos en uno o dos segundos. b contesta RST-ACK desde los cerrados y SYN-ACK solo desde el 8080 (el <code>nc</code>); c responde a ese SYN-ACK con RST: nunca completa la conexión, por eso se llama escaneo “semiabierto”. En Zeek, <code>conn.log</code> muestra cientos de líneas de 10.0.0.66 con <code>REJ</code> y una distinta para el 8080. Impacto: reconocimiento; c ya sabe que b atiende en el 8080.</p>
<p><strong>Envenenamiento.</strong> Al principio, las respuestas de ARP de 10.0.0.1 traen la MAC de <code>va</code> (la ves en el primer ping de b). Después del escaneo aparecen cinco anuncios gratuitos de ARP con origen 10.0.0.1 y la MAC de <code>vc</code>. Wireshark marca uso duplicado de 10.0.0.1. Desde ahí, el ping final de b sale hacia la MAC de <code>vc</code>: c recibe lo que iba para el gateway, y como tiene 10.0.0.1 asignada, contesta él. b no nota nada. Impacto: c puede leer y cambiar el tráfico de b hacia el gateway (hombre en el medio).</p>
<p><strong>Línea de tiempo</strong> (los tiempos dependen de tu corrida):</p>
<pre>t≈0 s     ARP y ping normales b → a (MAC de va)
t≈1 s     conexión a → b:8080, “hola”, cierre normal
t≈6 s     escaneo SYN de 10.0.0.66 a 1025 puertos de b; abierto: 8080
t≈12 s    anuncios ARP: 10.0.0.1 está en la MAC de vc
t≈13 s    ping de b a 10.0.0.1 entregado a vc</pre>
<p><strong>Informe</strong> (modelo): <em>Resumen</em>: el equipo 10.0.0.66 escaneó al servidor 10.0.0.2 y luego suplantó al gateway 10.0.0.1 con ARP; desde entonces el tráfico de b hacia el gateway llega a c. <em>Impacto</em>: alto, posible intercepción. <em>Evidencia</em>: paquetes y filtros de arriba. <em>Recomendaciones</em>: aislar el puerto de c, limpiar la caché ARP de b (<code>ip -n b neigh flush all</code>), activar DHCP snooping y DAI en los switches, alertar en el NSM ante cambios de MAC del gateway.</p>`,
    jeremy: [],
  },
  quiz: [
    { q: '¿Qué se mira primero en una captura desconocida?', o: ['El primer paquete', 'El panorama: duración, protocolos y conversaciones', 'Solo el HTTP', 'Los paquetes con errores'], a: 1,
      e: 'Filtrar sin saber qué hay suele hacer perder lo importante.' },
    { q: 'Un origen manda SYN a 1000 puertos en dos segundos y casi todos responden RST. ¿Qué es?', o: ['Una descarga', 'Un escaneo de puertos', 'Un DDoS', 'Una caída del servidor'], a: 1,
      e: 'RST desde los cerrados, SYN-ACK desde los abiertos.' },
    { q: '¿Por qué el escaneo SYN se llama semiabierto?', o: ['Porque usa UDP', 'Porque el escáner no completa el saludo: ante el SYN-ACK manda RST', 'Porque solo prueba la mitad de los puertos', 'Porque es lento'], a: 1,
      e: 'No llega a haber conexión establecida.' },
    { q: 'En la captura, 10.0.0.1 aparece primero con una MAC y después con otra. ¿Qué sospechás?', o: ['Un cambio de placa', 'Envenenamiento de ARP: otro equipo se hace pasar por esa IP', 'Un error de Wireshark', 'Un escaneo'], a: 1,
      e: 'Puede ser un cambio legítimo, pero para el gateway es una alarma.' },
    { q: 'Entre el escaneo y el envenenamiento de ARP, ¿qué tiene más impacto?', o: ['El escaneo, porque tiene más paquetes', 'El ARP: permite interceptar el tráfico', 'Igual', 'Ninguno'], a: 1,
      e: 'Se prioriza por impacto, no por volumen.' },
    { q: '¿Qué debe tener cada afirmación del informe?', o: ['Una opinión', 'Su evidencia: número de paquete, hora y filtro', 'Un gráfico', 'La firma del analista'], a: 1,
      e: 'Así otra persona puede repetir el análisis.' },
    { q: 'Vas a compartir una captura grabada en tu red de casa. ¿Qué hacés antes?', o: ['Nada', 'Revisarla: puede tener tus MAC, nombres de equipos y contenido privado', 'Comprimirla', 'Cambiarle el nombre'], a: 1,
      e: 'La del lab solo tiene direcciones de laboratorio.' },
  ],
  sources: [
    { title: 'D. C. Plummer, RFC 826, An Ethernet Address Resolution Protocol', ref: '30-rfc/rfc826.txt', url: 'https://www.rfc-editor.org/rfc/rfc826',
      points: ['Por qué un anuncio de ARP alcanza para cambiar la caché de b: la regla de recepción actualiza la entrada del emisor.'] },
  ],
};
