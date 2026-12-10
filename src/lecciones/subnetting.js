// Unidad 1, lección 2. Texto propio sobre Systems Approach §3.3.5 (CC BY 4.0).
// Datos de captura: tshark sobre arp-storm.pcap (IP buscadas por cada IP de emisor; ver la lección de ARP).
export const subnetting = {
  id: 'subnetting',
  unidad: 1,
  title: 'Subnetting y VLSM',
  keywords: 'subred subnetting vlsm mascara variable salto numero magico broadcast rango hosts usables bloque /25 /26 /27 /30 plan de direccionamiento',
  tldr: 'Subnetear es tomar un bloque de direcciones y partirlo en redes más chicas corriendo el corte de la máscara hacia la derecha. Con VLSM cada pedazo puede tener un tamaño distinto: se asignan primero los más grandes y se cuidan los límites de cada bloque.',
  goals: [
    'Calcular red, broadcast, rango de hosts y cantidad de hosts de cualquier dirección con prefijo.',
    'Elegir el prefijo más chico que alcanza para una cantidad de hosts.',
    'Armar un plan VLSM sin superposiciones, de mayor a menor.',
    'Deducir el tamaño mínimo de una subred a partir de las direcciones que aparecen en una captura.',
  ],
  body: `
<h2>El problema</h2>
<p>Te dan <code>192.168.10.0/24</code> para una sede con tres LAN (100, 50 y 20 equipos) y dos enlaces entre routers. Un /24 es <em>una</em> red; vos necesitás cinco. Y si le dieras un bloque entero a cada una (una “clase C” para un enlace de dos routers), tirarías 252 direcciones por enlace. Systems Approach lo cuenta como el problema que dio origen al subnetting: una red de dos nodos que ocupa un número de red completo.</p>

<h2>Cómo funciona</h2>
<h3>Correr el corte</h3>
<p>Subnetear es <strong>pedirle bits prestados a la parte de host</strong>. Cada bit que pasa a la parte de red duplica la cantidad de subredes y parte a la mitad el tamaño de cada una:</p>
<div class="table-wrap"><table>
  <thead><tr><th>Desde un /24</th><th>Subredes</th><th>Direcciones por subred</th><th>Hosts usables</th><th>Empiezan en</th></tr></thead>
  <tbody>
    <tr><td>/25</td><td>2</td><td>128</td><td>126</td><td>.0 .128</td></tr>
    <tr><td>/26</td><td>4</td><td>64</td><td>62</td><td>.0 .64 .128 .192</td></tr>
    <tr><td>/27</td><td>8</td><td>32</td><td>30</td><td>.0 .32 .64 …</td></tr>
    <tr><td>/28</td><td>16</td><td>16</td><td>14</td><td>.0 .16 .32 …</td></tr>
    <tr><td>/30</td><td>64</td><td>4</td><td>2</td><td>.0 .4 .8 …</td></tr>
  </tbody>
</table></div>
<p>Afuera de la sede nadie se entera: el resto de Internet sigue viendo un solo /24 y guarda una sola entrada. Los routers de adentro sí conocen cada subred. Que distintas partes de la red vean distinto nivel de detalle es <strong>agregación</strong>, y es lo que hace escalar al ruteo.</p>

<h3>El método del salto</h3>
<p>Para no pasar todo a binario, la cuenta se hace en el octeto donde corta la máscara (el “octeto interesante”):</p>
<ol class="steps">
  <li>Buscá el octeto donde la máscara no es ni 255 ni 0. Para /27 es el cuarto: 255.255.255.<strong>224</strong>.</li>
  <li><strong>Salto</strong> = 256 − ese octeto de la máscara. 256 − 224 = 32: las subredes empiezan en 0, 32, 64, 96…</li>
  <li>Ubicá el octeto de la dirección entre dos múltiplos del salto. Para 192.168.10.<strong>77</strong>/27: 77 está entre 64 y 96.</li>
  <li><strong>Red</strong> = el múltiplo de abajo (192.168.10.64). <strong>Broadcast</strong> = el de arriba menos 1 (192.168.10.95). Los octetos de la derecha van en 0 en la red y en 255 en el broadcast.</li>
  <li><strong>Hosts</strong>: de red + 1 a broadcast − 1 (.65 a .94), 2<sup>5</sup> − 2 = 30.</li>
</ol>
<p>Funciona igual en otro octeto. 172.16.77.200/20: la máscara es 255.255.<strong>240</strong>.0, el salto es 16, 77 cae entre 64 y 80. Red 172.16.64.0, broadcast 172.16.79.255, 4094 hosts.</p>

<h3>VLSM: máscaras de largo variable</h3>
<p>Nada obliga a que todas las subredes tengan el mismo tamaño. Con VLSM elegís para cada una el prefijo más largo (la red más chica) que alcance, y las acomodás así:</p>
<ol class="steps">
  <li>Ordená las redes de mayor a menor.</li>
  <li>Para cada una, buscá el menor bloque con 2<sup>h</sup> − 2 ≥ hosts necesarios.</li>
  <li>Asignala en la primera dirección libre que sea <strong>múltiplo de su tamaño</strong>. Empezando por la más grande, eso se cumple solo.</li>
</ol>
<p>El caso del problema, en 192.168.10.0/24:</p>
<div class="table-wrap"><table>
  <thead><tr><th>Red</th><th>Necesita</th><th>Bloque</th><th>Subred</th><th>Hosts</th><th>Broadcast</th></tr></thead>
  <tbody>
    <tr><td>LAN A</td><td>100</td><td>/25 (126)</td><td>192.168.10.0/25</td><td>.1 – .126</td><td>.127</td></tr>
    <tr><td>LAN B</td><td>50</td><td>/26 (62)</td><td>192.168.10.128/26</td><td>.129 – .190</td><td>.191</td></tr>
    <tr><td>LAN C</td><td>20</td><td>/27 (30)</td><td>192.168.10.192/27</td><td>.193 – .222</td><td>.223</td></tr>
    <tr><td>Enlace 1</td><td>2</td><td>/30 (2)</td><td>192.168.10.224/30</td><td>.225 – .226</td><td>.227</td></tr>
    <tr><td>Enlace 2</td><td>2</td><td>/30 (2)</td><td>192.168.10.228/30</td><td>.229 – .230</td><td>.231</td></tr>
  </tbody>
</table></div>
<p>Queda libre de .232 a .255 (un /29 y un /28) para crecer. Si hubieras empezado por los enlaces, la LAN A ya no entraría alineada en un /25.</p>
<div class="note warn"><p>El error clásico: dos subredes que se pisan, por ejemplo 192.168.10.64/26 y 192.168.10.96/27. La segunda está <em>adentro</em> de la primera (64 a 127). Antes de dar por bueno un plan, comprobá que cada red empiece donde terminó el broadcast de la anterior, o más adelante.</p></div>

<h2>La captura: deducir el prefijo</h2>
<p>En <code>arp-storm.pcap</code> (la de la lección de ARP) un router pregunta por cientos de IP. Un router solo hace ARP por direcciones de una red <strong>conectada directamente</strong>, así que lo que pregunta cada una de sus direcciones dice algo de la máscara que tiene esa interfaz. Agrupando las IP buscadas por IP de emisor:</p>
<pre><span class="c">$ tshark -r arp-storm.pcap -Y "arp.src.proto_ipv4==24.166.172.1" -T fields -e arp.dst.proto_ipv4 | cut -d. -f3 | sort -u</span>
172  173  174  175
<span class="c">$ … igual para 69.76.216.1</span>
216  217  218  219  220  221  222  223</pre>
<div class="table-wrap"><table>
  <thead><tr><th>IP del router</th><th>IP buscadas</th><th>Tercer octeto en binario</th><th>Subred mínima</th></tr></thead>
  <tbody>
    <tr><td>24.166.172.1</td><td>24.166.172.6 a 24.166.175.254</td><td>101011<b>00</b> a 101011<b>11</b></td><td>24.166.172.0/22 o más grande</td></tr>
    <tr><td>69.76.216.1</td><td>69.76.216.3 a 69.76.223.252</td><td>11011<b>000</b> a 11011<b>111</b></td><td>69.76.216.0/21 o más grande</td></tr>
    <tr><td>24.145.164.129</td><td>.158, .165 y .174</td><td>cuarto octeto: 10<b>000001</b> a 10<b>101110</b></td><td>24.145.164.128/26 o más grande</td></tr>
  </tbody>
</table></div>
<p>Es la cuenta del subnetting al revés: los bits que <em>cambian</em> entre las direcciones tienen que ser de host. La captura no da la máscara exacta (no sabemos si hay direcciones que nadie buscó), pero sí un límite: con un /24 en esa interfaz, el router nunca preguntaría por 24.166.175.254.</p>

<h2>Comandos</h2>
<div class="note verificar sin-fuente"><p><code>ipcalc</code> no tiene fuente en la carpeta, y su salida cambia según la distribución: comprobalo con <code>man ipcalc</code>.</p></div>
<pre>$ <b>ipcalc 192.168.10.77/27</b>      <span class="c">red, broadcast, rango y hosts: sirve para corregir tus cuentas, no para hacerlas</span></pre>
<p>Hacé las cuentas a mano hasta que te salgan sin pensar: en el examen y en un router a las tres de la mañana no hay calculadora.</p>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>El plan de direccionamiento es un mapa.</strong> Si sabés que 10.20.30.0/27 son las cámaras y 10.20.30.32/28 los servidores, una conexión de una cámara a Internet salta sola. Pedí siempre el plan de la red que vas a monitorear.</li>
  <li><strong>Las reglas se escriben con prefijos.</strong> En un firewall o en una consulta de un SIEM, una máscara mal calculada deja afuera media subred o mete una vecina. Un /23 escrito como /24 es un agujero.</li>
  <li><strong>Un barrido recorre el rango.</strong> Un equipo que habla con .1, .2, .3… hasta el broadcast de su subred está haciendo descubrimiento. Saber dónde termina la subred dice dónde va a parar.</li>
</ul>

<!--juegos-->

<h2>Para leer más</h2>
<p>El subnetting no tiene una RFC en la carpeta. <em>Computer Networks: A Systems Approach</em>, §3.3.5, explica por qué nació (el desperdicio de direcciones y el tamaño de las tablas), la máscara de subred, cómo decide un host y la tabla de un router con entradas (subred, máscara, siguiente salto).</p>
`,
  juegos: ['subnetting'],
  lab: {
    titulo: 'Plan VLSM en Packet Tracer',
    herramienta: 'Packet Tracer',
    verificar: true,
    enunciado: `<p>Implementá el plan VLSM de esta lección en dos routers. Al terminar, cada PC tiene que llegar a su gateway y los routers tienen que verse por el enlace. El ruteo entre las LAN de R1 y la de R2 queda para la unidad 3.</p>`,
    topologia: `PC-A ── SW-A ── G0/0 ┐                    ┌ G0/0 ── SW-C ── PC-C
 LAN A /25            R1 G0/2 ── enlace 1 ── G0/2 R2      LAN C /27
PC-B ── SW-B ── G0/1 ┘        /30`,
    pasos: [
      { titulo: 'Completar el plan', html: `<p>Antes de tocar Packet Tracer, completá en papel: para cada red, la dirección del router (la primera usable), la de la PC (la segunda) y la máscara en decimal con puntos. Usá la tabla de VLSM de esta lección.</p>` },
      { titulo: 'Armar la topología', html: `<p>Dos routers 2911, tres switches 2960 y tres PC. Cable directo PC–switch y switch–router; R1 G0/2 con R2 G0/2.</p>` },
      { titulo: 'Configurar los routers', html: `<pre>R1(config)# interface g0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.128
R1(config-if)# no shutdown
R1(config-if)# interface g0/1
R1(config-if)# ip address 192.168.10.129 255.255.255.192
R1(config-if)# no shutdown
R1(config-if)# interface g0/2
R1(config-if)# ip address 192.168.10.225 255.255.255.252
R1(config-if)# no shutdown</pre>
<p>R2 igual: G0/2 con 192.168.10.226/30 y G0/0 con la primera de la LAN C.</p>` },
      { titulo: 'Configurar las PC', html: `<p>En cada PC, Desktop → IP Configuration: dirección, máscara y gateway (la IP del router en esa LAN).</p>
<p>Antes de probar: ¿qué pasa si a PC-B le ponés máscara 255.255.255.0 en vez de /26? ¿Llega a su gateway? ¿Y a PC-A?</p>` },
    ],
    verificacion: `<pre>R1# show ip interface brief     <span class="c">las tres interfaces up/up con su dirección</span>
R1# show ip route connected     <span class="c">tres redes conectadas: /25, /26 y /30</span>
R1# ping 192.168.10.226         <span class="c">llega a R2 por el enlace</span>
PC-A&gt; ping 192.168.10.1         <span class="c">llega a su gateway</span></pre>`,
    solucion: `<p><strong>Plan:</strong> LAN A: R1 .1, PC-A .2, 255.255.255.128. LAN B: R1 .129, PC-B .130, 255.255.255.192. LAN C: R2 .193, PC-C .194, 255.255.255.224. Enlace 1: R1 .225, R2 .226, 255.255.255.252.</p>
      <p><strong>Pregunta del paso 4.</strong> Con /24, PC-B cree que toda 192.168.10.0–255 está en su LAN. Llega a su gateway (.129 está en ese rango), pero para hablar con PC-A (.2) no le pide nada al router: hace ARP por 192.168.10.2 en su propia LAN y nadie contesta. Una máscara demasiado corta se rompe justo con los destinos “cercanos”.</p>
      <p>Si R1 no puede asignar .129/26 en G0/1 porque se superpone con otra interfaz, revisá la máscara de G0/0: IOS no deja dos interfaces en subredes que se pisan.</p>`,
    jeremy: [{ curso: 'CCNA', dia: 'Day 08', tema: 'IPv4 Addresses' }, { curso: 'CCNA', dia: 'Day 15', tema: 'VLSM' }],
  },
  quiz: [
    { q: '¿Cuál es el broadcast de 192.168.10.77/27?', o: ['192.168.10.63', '192.168.10.95', '192.168.10.127', '192.168.10.255'], a: 1,
      e: 'Salto 256 − 224 = 32. 77 cae entre 64 y 96: red .64 y broadcast 96 − 1 = .95.' },
    { q: 'Necesitás una subred para 60 hosts. ¿Cuál es el prefijo más largo que alcanza?', o: ['/25', '/26', '/27', '/24'], a: 1,
      e: '/26 da 2⁶ − 2 = 62 hosts. /27 da 30, no alcanza. /25 alcanza pero desperdicia.' },
    { q: '¿Cuál es la red de 172.16.77.200/20?', o: ['172.16.0.0', '172.16.64.0', '172.16.77.0', '172.16.72.0'], a: 1,
      e: 'La máscara es 255.255.240.0: salto 16 en el tercer octeto. 77 está entre 64 y 80, así que la red es 172.16.64.0.' },
    { q: 'En un plan VLSM, ¿por qué se asignan primero las redes más grandes?', o: ['Porque son más importantes', 'Para que cada bloque quede alineado en un múltiplo de su tamaño sin dejar huecos', 'Porque IOS lo exige', 'Para usar menos routers'], a: 1,
      e: 'Un bloque de 128 tiene que empezar en múltiplo de 128. Si empezás por los /30, los bloques grandes ya no encuentran un lugar alineado.' },
    { q: '¿Cuál de estos pares de subredes se superpone?', o: ['192.168.10.0/26 y 192.168.10.64/26', '192.168.10.64/26 y 192.168.10.96/27', '192.168.10.128/25 y 192.168.10.0/25', '10.0.0.0/30 y 10.0.0.4/30'], a: 1,
      e: '192.168.10.64/26 va de .64 a .127; .96/27 está adentro.' },
    { q: 'Un router con 24.166.172.1 hace ARP por 24.166.175.254. ¿Qué podés afirmar de esa interfaz?', o: ['Que tiene un /24', 'Que su subred incluye las dos direcciones: un /22 o más grande', 'Que el router está mal configurado', 'Nada: los routers hacen ARP por cualquier IP'], a: 1,
      e: 'Un router solo hace ARP por destinos en redes conectadas directamente. Del 172 al 175 cambian los dos últimos bits del tercer octeto: hacen falta al menos 10 bits de host, o sea /22 o menos.' },
    { q: 'Partiste un /24 en subredes /28. ¿Cuántas subredes y cuántos hosts por subred tenés?', o: ['16 subredes de 14 hosts', '14 subredes de 16 hosts', '8 subredes de 30 hosts', '16 subredes de 16 hosts'], a: 0,
      e: '4 bits prestados: 2⁴ = 16 subredes. Quedan 4 bits de host: 16 direcciones, 14 usables.' },
  ],
  sources: [
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/internetworking_basic-ip.md',
      url: 'https://book.systemsapproach.org/internetworking/basic-ip.html',
      points: ['§3.3.5 Subnetting and Classless Addressing: el desperdicio de direcciones, la máscara de subred, la decisión del host, la tabla (subred, máscara, siguiente salto) y la agregación vista desde afuera.', 'Licencia CC BY 4.0.'] },
    { title: 'Captura arp-storm.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/arp-storm.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['IP buscadas agrupadas por IP de emisor con tshark: rangos de 24.166.172.1, 69.76.216.1 y 24.145.164.129.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md', points: ['1.3: subnetting dentro de la resolución de problemas de direccionamiento IPv4. Solo nombra el tema.'] },
  ],
};
