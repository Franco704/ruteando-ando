// Unidad 1, lección 1. Texto propio sobre Systems Approach §3.3.3–3.3.5 (CC BY 4.0), CNP3 principles_network (CC BY-SA 3.0),
// RFC 791 y RFC 4632 (resumidas). Datos de captura: tshark sobre ipv4frags.pcap (ver Fuentes).
export const ipv4Direcciones = {
  id: 'ipv4-direcciones',
  unidad: 1,
  title: 'Direcciones IPv4, máscaras y prefijos',
  keywords: 'ipv4 direccion ip 32 bits octeto decimal con puntos binario mascara prefijo /24 red host clases a b c and gateway por defecto',
  tldr: 'Una dirección IPv4 son 32 bits que se escriben como cuatro números de 0 a 255. Una parte dice en qué red está la interfaz y la otra cuál es dentro de esa red; la máscara (o el prefijo /n) marca dónde está el corte. Con eso cada equipo decide si entrega directo o se lo pasa al router.',
  goals: [
    'Pasar una dirección IPv4 de decimal con puntos a binario y de vuelta.',
    'Separar la parte de red y la de host con la máscara o el prefijo.',
    'Calcular la dirección de red con un AND y decidir si un destino está en la misma red.',
    'Ubicar las direcciones de origen y destino en los bytes de un paquete capturado.',
  ],
  body: `
<h2>El problema</h2>
<p>Una MAC identifica una placa, pero no dice <em>dónde</em> está: es una dirección <strong>plana</strong>. Si los routers de Internet tuvieran que guardar una entrada por cada placa del mundo, sus tablas no entrarían en ninguna memoria ni se podrían recorrer a tiempo. Hace falta una dirección con <strong>estructura</strong>, que permita decir “todo lo que empieza así, va para allá” con una sola entrada.</p>

<h2>Cómo funciona</h2>
<h3>32 bits, cuatro octetos</h3>
<p>Una dirección IPv4 es un número de 32 bits. Para leerla se parte en cuatro bytes (octetos) y cada uno se escribe en decimal, separados por puntos: <code>192.168.1.10</code>. Cada octeto va de 0 a 255.</p>
<p>Para pasar un octeto a binario alcanza con los pesos de cada bit:</p>
<div class="table-wrap"><table>
  <thead><tr><th>Peso</th><th>128</th><th>64</th><th>32</th><th>16</th><th>8</th><th>4</th><th>2</th><th>1</th><th>Total</th></tr></thead>
  <tbody>
    <tr><td>192</td><td>1</td><td>1</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>128 + 64</td></tr>
    <tr><td>168</td><td>1</td><td>0</td><td>1</td><td>0</td><td>1</td><td>0</td><td>0</td><td>0</td><td>128 + 32 + 8</td></tr>
    <tr><td>10</td><td>0</td><td>0</td><td>0</td><td>0</td><td>1</td><td>0</td><td>1</td><td>0</td><td>8 + 2</td></tr>
  </tbody>
</table></div>

<h3>Red y host</h3>
<p>Las direcciones IP son <strong>jerárquicas</strong>: tienen una parte de <strong>red</strong>, igual para todas las interfaces conectadas a la misma red, y una parte de <strong>host</strong>, que distingue a cada una dentro de esa red. Por eso una dirección pertenece a una <em>interfaz</em>, no a un equipo: un router con tres interfaces tiene tres direcciones, una en cada red.</p>
<p>El corte entre las dos partes lo marca la <strong>máscara</strong>: 32 bits con unos en la parte de red y ceros en la de host, siempre los unos primero. Se escribe igual que una dirección (<code>255.255.255.0</code>) o como <strong>prefijo</strong>: una barra y la cantidad de unos (<code>/24</code>).</p>
<div class="table-wrap"><table>
  <thead><tr><th>Prefijo</th><th>Máscara</th><th>Bits de host</th><th>Direcciones</th><th>Hosts usables</th></tr></thead>
  <tbody>
    <tr><td>/8</td><td>255.0.0.0</td><td>24</td><td>16 777 216</td><td>16 777 214</td></tr>
    <tr><td>/16</td><td>255.255.0.0</td><td>16</td><td>65 536</td><td>65 534</td></tr>
    <tr><td>/24</td><td>255.255.255.0</td><td>8</td><td>256</td><td>254</td></tr>
    <tr><td>/25</td><td>255.255.255.128</td><td>7</td><td>128</td><td>126</td></tr>
    <tr><td>/30</td><td>255.255.255.252</td><td>2</td><td>4</td><td>2</td></tr>
  </tbody>
</table></div>
<p>Dos direcciones de cada red no se asignan a hosts: la que tiene <strong>todos los bits de host en 0</strong> es la dirección de la red, y la que los tiene <strong>todos en 1</strong> es el broadcast de esa red. Por eso los hosts usables son 2<sup>bits de host</sup> − 2.</p>

<h3>El AND: ¿está en mi red?</h3>
<p>La dirección de red sale de hacer un AND bit a bit entre la dirección y la máscara: donde la máscara tiene 1 el bit queda, donde tiene 0 se borra. El ejemplo de Systems Approach:</p>
<pre>  128.96.34.15    = 10000000.01100000.00100010.<b>0</b>0001111
AND 255.255.255.128 = 11111111.11111111.11111111.<b>1</b>0000000
  = 128.96.34.0     <span class="c">← la red de este host</span></pre>
<p>Cada vez que un equipo tiene que mandar un paquete hace la misma cuenta con la dirección de destino y su propia máscara:</p>
<ol class="flow">
  <li>destino AND mi máscara</li>
  <li>¿Da mi red?</li>
  <li>Sí: entrega directa (ARP por el destino)</li>
  <li>No: al gateway por defecto (ARP por el gateway)</li>
</ol>
<p>Con 128.96.34.15/25 y destino 128.96.34.139: 139 en binario es 10001011, el primer bit queda, y el resultado es 128.96.34.128. No es la red propia (128.96.34.0), así que el paquete va al router aunque “parezca” la misma red.</p>

<h3>Las clases, por historia</h3>
<p>Al principio el corte no se configuraba: lo decían los primeros bits. Si empezaba con 0 era clase A (8 bits de red), con 10 clase B (16) y con 110 clase C (24); 1110 era multicast (D) y el resto quedaba reservado (E). Hoy las redes son <strong>sin clase</strong>: el prefijo puede ser cualquiera y se escribe siempre. Las clases sobreviven en el vocabulario (“una clase C” por un /24).</p>
<div class="table-wrap"><table>
  <thead><tr><th>Clase</th><th>Primeros bits</th><th>Primer octeto</th><th>Prefijo de la clase</th></tr></thead>
  <tbody>
    <tr><td>A</td><td>0</td><td>1–126 (0 y 127 reservados)</td><td>/8</td></tr>
    <tr><td>B</td><td>10</td><td>128–191</td><td>/16</td></tr>
    <tr><td>C</td><td>110</td><td>192–223</td><td>/24</td></tr>
    <tr><td>D (multicast)</td><td>1110</td><td>224–239</td><td>—</td></tr>
  </tbody>
</table></div>

<h2>La captura: las direcciones en los bytes</h2>
<p>La muestra <code>ipv4frags.pcap</code> de la wiki de Wireshark tiene tres paquetes entre 2.1.1.2 y 2.1.1.1 (la vamos a usar entera en la lección de la cabecera). Así se ve el comienzo del primero:</p>
<pre>08 00 27 e2 9f a6 08 00 27 fc 6a c9 08 00   <span class="c">Ethernet: destino, origen, tipo 0x0800 = IPv4</span>
45 00 03 e4 b5 d0 20 00 40 01 9b 44         <span class="c">primeros 12 bytes de la cabecera IP</span>
<b>02 01 01 02</b>                                 <span class="c">origen:  2.1.1.2</span>
<b>02 01 01 01</b>                                 <span class="c">destino: 2.1.1.1</span></pre>
<p>Cada octeto de la dirección es un byte: <code>0x02</code> = 2, <code>0x01</code> = 1. En el paquete <strong>no viaja la máscara</strong>: cada equipo la tiene en su configuración y la aplica él mismo. Por eso mirando una captura no podés saber si 2.1.1.2 y 2.1.1.1 están en un /24 o en un /30; lo sabés por la configuración o porque se hablan sin router en el medio.</p>

<h2>Comandos</h2>
<div class="note verificar sin-fuente"><p>Los comandos de Linux y Windows de esta sección no tienen fuente en la carpeta: comprobalos con la ayuda del sistema.</p></div>
<pre>$ <b>ip -4 addr show</b>                     <span class="c">Linux: direcciones con prefijo, por ejemplo inet 192.168.1.10/24</span>
$ ip route                             <span class="c">las redes conectadas y el gateway por defecto (default via …)</span>
&gt; <b>ipconfig</b>                            <span class="c">Windows: dirección, máscara y puerta de enlace</span></pre>
<div class="note verificar"><p>En IOS la dirección se configura con la máscara en decimal con puntos, no con prefijo. Comprobalo en Packet Tracer.</p></div>
<pre>R1(config)# interface g0/0
R1(config-if)# <b>ip address 192.168.1.1 255.255.255.0</b>
R1(config-if)# no shutdown
R1# show ip interface brief             <span class="c">interfaces, dirección y estado</span></pre>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Una IP no es una persona ni un equipo.</strong> Es la dirección de una interfaz en un momento dado. Con DHCP cambia de dueño; detrás de un NAT la comparten muchos. Antes de atribuir algo a “la .25”, conseguí qué MAC y qué usuario la tenían a esa hora.</li>
  <li><strong>El origen no se verifica.</strong> El campo de origen lo escribe quien manda el paquete. Sirve para contestar, no como prueba.</li>
  <li><strong>La estructura delata.</strong> Que la dirección sea jerárquica permite agrupar: en un log, cientos de IP distintas del mismo /24 suelen ser una misma red o un mismo proveedor, y conviene mirarlas juntas.</li>
</ul>

<h2>La RFC</h2>
<p><strong>RFC 791</strong> (1981), <em>Internet Protocol</em>, define IPv4. Sobre direcciones, con palabras propias:</p>
<ul>
  <li>Las direcciones miden 32 bits y empiezan con un número de red seguido de una dirección local (§2.3, Addressing).</li>
  <li>Define las tres clases originales por los bits más altos: A con 7 bits de red, B con 14 y C con 21.</li>
  <li>Separa <em>nombre</em> (qué buscamos), <em>dirección</em> (dónde está) y <em>ruta</em> (cómo llegar): IP trabaja con direcciones.</li>
</ul>
<p>La <strong>RFC 4632</strong> (CIDR) cambia la forma de escribirlas: un prefijo es la dirección, una barra y la cantidad de bits significativos, de 0 a 32 (§3.1). La vemos en la lección de CIDR.</p>
`,
  quiz: [
    { q: '¿Cuánto vale el octeto 11000000 en decimal?', o: ['12', '128', '192', '224'], a: 2,
      e: '128 + 64 = 192. El primer bit vale 128 y el segundo 64.' },
    { q: '¿Qué prefijo equivale a la máscara 255.255.255.240?', o: ['/24', '/26', '/28', '/30'], a: 2,
      e: '240 = 11110000: cuatro unos en el último octeto. 24 + 4 = 28.' },
    { q: '¿Cuál es la dirección de red de 128.96.34.139/25?', o: ['128.96.34.0', '128.96.34.128', '128.96.34.139', '128.96.0.0'], a: 1,
      e: '139 = 10001011. La máscara /25 deja solo el primer bit del último octeto: 10000000 = 128. Es el ejemplo de Systems Approach.' },
    { q: 'Un host 128.96.34.15/25 quiere mandar a 128.96.34.139. ¿Qué hace?', o: ['Lo entrega directo: es la misma red', 'Lo manda a su gateway por defecto, porque el destino está en otra red', 'Hace broadcast', 'Lo descarta'], a: 1,
      e: 'Con /25, el destino da red 128.96.34.128 y el host está en 128.96.34.0. Distintas: el paquete va al router, aunque los primeros tres octetos coincidan.' },
    { q: '¿Cuántos hosts usables tiene una red /26?', o: ['62', '64', '126', '30'], a: 0,
      e: '32 − 26 = 6 bits de host: 2⁶ = 64 direcciones, menos la de red y la de broadcast: 62.' },
    { q: '¿Por qué se dice que una dirección IP pertenece a una interfaz y no a un equipo?', o: ['Porque la placa la trae grabada', 'Porque un equipo conectado a varias redes, como un router, tiene una dirección en cada una', 'Porque IP no tiene parte de red', 'Porque cada equipo puede tener una sola'], a: 1,
      e: 'La parte de red tiene que coincidir con la red donde está conectada la interfaz. Un router en tres redes necesita tres direcciones.' },
    { q: 'En una captura ves un paquete de 10.0.0.5 a 10.0.0.9. ¿Qué máscara usan?', o: ['/24, porque es lo habitual', '/8, por la clase A', 'No se puede saber por el paquete: la máscara no viaja en la cabecera', '/30'], a: 2,
      e: 'La cabecera IP lleva origen y destino, no la máscara. Cada equipo la tiene en su configuración.' },
  ],
  sources: [
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/internetworking_basic-ip.md',
      url: 'https://book.systemsapproach.org/internetworking/basic-ip.html',
      points: ['§3.3.3 Global Addresses: direcciones jerárquicas, red y host, direcciones por interfaz, clases A, B y C, notación con puntos.', '§3.3.4 Datagram Forwarding in IP: entrega directa o al router por defecto.', '§3.3.5 Subnetting: la máscara, el AND y el ejemplo 128.96.34.15 / 128.96.34.139.', 'Licencia CC BY 4.0.'] },
    { title: 'O. Bonaventure, CNP3, Building a network', ref: '10-libros/cnp3-bonaventure/principles_network.md', url: 'https://www.computer-networking.info/',
      points: ['Flat or hierarchical addresses: por qué las direcciones planas hacen crecer las tablas de reenvío.', 'Licencia CC BY-SA 3.0.'] },
    { title: 'RFC 791, Internet Protocol', ref: '30-rfc/rfc791.txt', url: 'https://www.rfc-editor.org/rfc/rfc791',
      points: ['§2.3 Addressing y §3.2 Discussion: formato de 32 bits y las tres clases.', 'Resumido con palabras propias.'] },
    { title: 'RFC 4632, Classless Inter-domain Routing (CIDR)', ref: '30-rfc/rfc4632.txt', url: 'https://www.rfc-editor.org/rfc/rfc4632',
      points: ['§3.1: notación de prefijo y su equivalencia con la máscara.'] },
    { title: 'Captura ipv4frags.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/ipv4frags.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Bytes del paquete 1 con tshark -x: direcciones de origen y destino en la cabecera.', 'La captura no se redistribuye: se descarga de la wiki.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md', points: ['1.3 Troubleshoot IPv4 address configuration, assignment, and subnetting. Solo nombra el tema.'] },
  ],
};
