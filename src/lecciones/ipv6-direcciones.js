// Unidad 4, lección 1. Texto propio; adapta CNP3 (protocols_ipv6, CC BY-SA 3.0) y Systems Approach §4.2 (CC BY 4.0).
// Notación resumida de RFC 4291 §2.2 y §2.3.
export const ipv6Direcciones = {
  id: 'ipv6-direcciones',
  unidad: 4,
  title: 'Direcciones IPv6: notación, prefijos y subredes',
  keywords: 'ipv6 direccion 128 bits hexadecimal notacion abreviar expandir :: doble dos puntos ceros a la izquierda prefijo /64 /48 /56 /32 subnetting ipv6 nibble identificador de interfaz prefijo global id de subred 2001:db8',
  tldr: 'Una IPv6 tiene 128 bits escritos como 8 grupos de 4 dígitos hexadecimales. Se abrevia sacando ceros a la izquierda y cambiando una racha de grupos en cero por "::". Casi siempre se divide en 64 bits de red y 64 de interfaz, y el subnetting se hace con el ID de subred que queda entre el prefijo asignado y el /64.',
  goals: [
    'Abreviar y expandir direcciones IPv6 sin errores.',
    'Separar una dirección en prefijo global, ID de subred e identificador de interfaz.',
    'Calcular cuántas subredes /64 entran en un /48 o un /56 y escribir la n-ésima.',
    'Aplicar el prefijo más largo con rutas IPv6.',
  ],
  body: `
<h2>El problema</h2>
<p>IPv4 se quedó sin direcciones: 32 bits no alcanzan para cada teléfono, televisor y sensor del planeta. CIDR y NAT estiraron la vida de IPv4 (unidades 1 y 5), pero la solución de fondo es una dirección más grande. IPv6 usa <strong>128 bits</strong>: unos 3,4 × 10<sup>38</sup> direcciones. El precio: hay que aprender a leerlas y a escribirlas.</p>

<h2>Cómo funciona</h2>
<h3>Notación</h3>
<p>Los 128 bits se escriben como <strong>8 grupos de 16 bits</strong> en hexadecimal, separados por dos puntos:</p>
<pre>2001:0db8:0000:0000:0008:0800:200c:417a</pre>
<p>Dos reglas para acortarla:</p>
<ol>
  <li><strong>Ceros a la izquierda</strong>: en cada grupo se pueden sacar. <code>0db8</code> → <code>db8</code>, <code>0008</code> → <code>8</code>, <code>0000</code> → <code>0</code>. Cada grupo conserva al menos un dígito.</li>
  <li><strong>Doble dos puntos</strong>: una racha de uno o más grupos en cero se reemplaza por <code>::</code>, <strong>una sola vez</strong> por dirección. Si hubiera dos <code>::</code>, no se sabría cuántos ceros va en cada uno.</li>
</ol>
<pre>2001:0db8:0000:0000:0008:0800:200c:417a
2001:db8:0:0:8:800:200c:417a        <span class="c">regla 1</span>
2001:db8::8:800:200c:417a           <span class="c">regla 2</span>
ff01:0:0:0:0:0:0:101  →  ff01::101
0:0:0:0:0:0:0:1       →  ::1         <span class="c">loopback</span>
0:0:0:0:0:0:0:0       →  ::          <span class="c">sin especificar</span></pre>
<p>Para <strong>expandir</strong>, al revés: contá cuántos grupos hay escritos y el <code>::</code> vale los que faltan para llegar a 8. En <code>2001:db8::1</code> hay 3 escritos, así que el <code>::</code> son 5 grupos en cero.</p>
<p>Si hay dos rachas de ceros, la forma más corta comprime la más larga, y si empatan, la primera. Las mayúsculas y minúsculas valen igual; en la práctica se escribe en minúsculas.</p>
<div class="note verificar sin-fuente"><p>Las reglas de “la más larga, la primera si empatan” y “en minúsculas” son de RFC 5952, que no está en la carpeta. RFC 4291 admite cualquier abreviatura válida.</p></div>

<h3>Prefijos</h3>
<p>Como en CIDR, un prefijo se escribe <code>dirección/largo</code>: <code>2001:db8:acad::/48</code> son los primeros 48 bits. La parte de la dirección después del largo no importa, pero conviene escribirla en cero.</p>
<p>Una dirección unicast global tiene tres partes:</p>
<pre>|   prefijo global (lo asigna el proveedor)  | ID de subred |   identificador de interfaz   |
|              48 bits (típico)              |    16 bits   |            64 bits            |
 2001:0db8:acad                              :0010          :0260:97ff:fe07:69ea</pre>
<p>El <strong>identificador de interfaz</strong> es de 64 bits casi siempre: cada LAN es un <code>/64</code>. Parece un desperdicio (2<sup>64</sup> direcciones por LAN), pero es lo que permite que los equipos se configuren solos (lección de SLAAC).</p>
<p>Tamaños típicos de lo que se asigna:</p>
<div class="table-wrap"><table>
  <thead><tr><th>Prefijo</th><th>A quién</th><th>Cuántos /64 tiene</th></tr></thead>
  <tbody>
    <tr><td>/32</td><td>Un proveedor</td><td>2<sup>32</sup></td></tr>
    <tr><td>/48</td><td>Una empresa o un sitio</td><td>65.536</td></tr>
    <tr><td>/56</td><td>Un sitio chico, un hogar</td><td>256</td></tr>
    <tr><td>/64</td><td>Una sola LAN</td><td>1</td></tr>
  </tbody>
</table></div>

<h3>Subnetting en IPv6</h3>
<p>Es más fácil que en IPv4: no hay que cuidar hosts ni broadcast, cada subred es un /64 y solo se numera. Con un /48, el ID de subred es el <strong>cuarto grupo</strong> entero:</p>
<pre>2001:db8:acad:<b>0000</b>::/64     subred 0
2001:db8:acad:<b>0001</b>::/64     subred 1
2001:db8:acad:<b>000a</b>::/64     subred 10
2001:db8:acad:<b>ffff</b>::/64     subred 65535</pre>
<p>Truco: cortar en múltiplos de 4 bits (un dígito hexa) para que los límites se lean a simple vista. Un /52 son los primeros 3 dígitos del cuarto grupo: <code>2001:db8:acad:1000::/52</code> contiene las subredes <code>1000</code> a <code>1fff</code> (4096 subredes /64). Así se reparte jerárquicamente: un dígito por edificio, otro por piso.</p>

<h3>Prefijo más largo</h3>
<p>El ruteo funciona igual que en IPv4 (unidad 3). Con esta tabla (ejemplo de CNP3):</p>
<pre>::/0                    via fe80::dead:beef
2001:6a8::/32           via fe80::aaaa:bbbb
2001:6a8:3080::/48      via fe80::bad:cafe
2a02:2788:2c4:16f::/64  eth0 (conectada)</pre>
<p><code>2001:6a8:3080::1234</code> coincide con <code>::/0</code>, el /32 y el /48: sale por <code>fe80::bad:cafe</code>. <code>2001:6a8:3880:40::2</code> no está en el /48 (el tercer grupo es 3880): sale por el /32. Fijate que los siguientes saltos son <strong>link-local</strong>: en IPv6 es lo normal.</p>

<h2>Comandos</h2>
<pre><span class="c">IOS</span>
R1(config)# ipv6 unicast-routing
R1(config)# interface g0/0
R1(config-if)# ipv6 address 2001:db8:acad:10::1/64
R1# show ipv6 interface brief

<span class="c">Linux</span>
ip -6 addr show
ip -6 route show

<span class="c">Windows</span>
ipconfig</pre>
<div class="note verificar"><p>Comandos de IOS a verificar en Packet Tracer.</p></div>
<div class="note verificar sin-fuente"><p>Comandos de Linux y Windows sin fuente en la carpeta.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Una dirección, muchas escrituras.</strong> <code>2001:db8::1</code>, <code>2001:0db8:0:0::1</code> y <code>2001:DB8:0:0:0:0:0:1</code> son la misma. Una búsqueda de texto en los logs o una lista de bloqueo que no normaliza se pierde coincidencias. Antes de comparar, expandir o abreviar siempre igual.</li>
  <li><strong>No se escanea igual.</strong> Recorrer un /64 dirección por dirección es imposible. Los atacantes buscan direcciones previsibles (<code>::1</code>, <code>::10</code>, las derivadas de la MAC) o las sacan del DNS. Numerar servidores con valores obvios los hace fáciles de encontrar.</li>
  <li><strong>El plan es documentación.</strong> Con un plan jerárquico (un dígito por sitio, otro por VLAN), una dirección en una alerta ya dice de dónde viene.</li>
</ul>
<div class="note verificar sin-fuente"><p>Las técnicas de reconocimiento en IPv6 no tienen fuente en la carpeta.</p></div>

<!--juegos-->

<h2>La RFC</h2>
<p>RFC 4291 (arquitectura de direcciones IPv6), §2.2, define las tres formas de escribir una dirección: la completa con hasta 4 dígitos por grupo, la comprimida con <code>::</code> una sola vez y la mixta con una IPv4 al final (<code>::ffff:129.144.52.38</code>). §2.3 define los prefijos con <code>/largo</code> con un ejemplo útil: el prefijo de 60 bits <code>2001:db8:0:cd30::/60</code> <strong>no</strong> se puede escribir <code>2001:db8:0:cd3/60</code> (solo se sacan ceros a la izquierda, no a la derecha) ni <code>2001:db8::cd30/60</code> (eso pone el <code>cd30</code> en el último grupo).</p>
`,
  juegos: ['ipv6-notacion'],
  quiz: [
    { q: '¿Cuál es la forma más corta de <code>2001:0db8:0000:0000:0000:ff00:0042:8329</code>?', o: ['2001:db8::ff00:42:8329', '2001:db8:0::ff00:42:8329', '2001:db8::ff:42:8329', '2001:db8:ff00:42:8329'], a: 0,
      e: 'Sin ceros a la izquierda (0042 → 42) y los tres grupos en cero → ::. ff00 no se toca: sus ceros están a la derecha.' },
    { q: '¿Por qué <code>2001::1::5</code> no es válida?', o: ['Porque tiene pocos grupos', 'Porque el :: aparece dos veces y no se sabe cuántos ceros va en cada uno', 'Porque 2001 no existe', 'Es válida'], a: 1,
      e: 'El :: puede aparecer una sola vez.' },
    { q: 'En <code>fe80::1</code>, ¿cuántos grupos representa el <code>::</code>?', o: ['1', '2', '6', '7'], a: 2,
      e: 'Hay 2 grupos escritos (fe80 y 1): faltan 6.' },
    { q: 'Una empresa recibe <code>2001:db8:acad::/48</code>. ¿Cuántas subredes /64 puede armar?', o: ['256', '4096', '65.536', '2^64'], a: 2,
      e: 'De /48 a /64 hay 16 bits: 2^16 = 65.536.' },
    { q: '¿Cuál es la subred 26 (en decimal) de <code>2001:db8:acad::/48</code> si cada LAN es un /64?', o: ['2001:db8:acad:26::/64', '2001:db8:acad:1a::/64', '2001:db8:acad::26/64', '2001:db8:26::/64'], a: 1,
      e: '26 en hexadecimal es 1a, y va en el cuarto grupo.' },
    { q: 'Tabla: <code>2001:6a8::/32</code>, <code>2001:6a8:3080::/48</code> y <code>::/0</code>. ¿Qué ruta usa <code>2001:6a8:3880:40::2</code>?', o: ['2001:6a8:3080::/48', '2001:6a8::/32', '::/0', 'Ninguna'], a: 1,
      e: 'El tercer grupo es 3880, no 3080: el /48 no coincide. Gana el /32.' },
    { q: 'En un log aparece <code>2001:DB8:0:0::A</code> y la lista de bloqueo tiene <code>2001:db8::a</code>. ¿Son la misma dirección?', o: ['No', 'Sí: mayúsculas y abreviaturas no cambian el valor', 'Solo si el prefijo es /64', 'Depende del sistema operativo'], a: 1,
      e: 'Por eso hay que normalizar antes de comparar texto.' },
  ],
  sources: [
    { title: 'RFC 4291, IP Version 6 Addressing Architecture', ref: '30-rfc/rfc4291.txt', url: 'https://www.rfc-editor.org/rfc/rfc4291',
      points: ['§2.2: forma completa, ceros a la izquierda opcionales, :: una sola vez, forma mixta con IPv4; ejemplos 2001:DB8::8:800:200C:417A, FF01::101, ::1 y ::.', '§2.3: prefijos con /largo.'] },
    { title: 'O. Bonaventure, CNP3, IPv6 addressing architecture', ref: '10-libros/cnp3-bonaventure/protocols_ipv6.md', url: 'https://www.computer-networking.info/',
      points: ['128 bits; prefijo global, ID de subred e identificador de interfaz de 64 bits.', 'Tamaños típicos /32, /48, /56, /64 y /128; asignación jerárquica.', 'Tabla de ejemplo con longest prefix match y siguientes saltos link-local.', 'Licencia CC BY-SA 3.0.'] },
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach, §4.2', ref: '10-libros/systems-approach/scaling_ipv6.md', url: 'https://book.systemsapproach.org/',
      points: ['Por qué IPv6: el espacio de 32 bits y la transición larga.', 'Notación con :: una sola vez. Licencia CC BY 4.0.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['1.4 Troubleshoot IPv6 address configuration, assignment, and prefix sizing (unicast and modified EUI 64). Solo nombra los temas.'] },
  ],
};
