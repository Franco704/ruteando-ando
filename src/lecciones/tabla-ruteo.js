// Unidad 3, lección 1. Texto propio. Longest match resumido de RFC 1812 §5.2.4.3; distancia administrativa sin fuente (Cisco).
export const tablaRuteo = {
  id: 'tabla-ruteo',
  unidad: 3,
  title: 'La tabla de ruteo y el longest prefix match',
  keywords: 'tabla de ruteo routing table rib fib longest prefix match prefijo mas largo distancia administrativa metrica ruta por defecto default gateway of last resort show ip route codigos C L S O',
  tldr: 'Para cada paquete, el router busca en su tabla todas las rutas que contienen al destino y usa la de prefijo más largo. Si dos fuentes ofrecen el mismo prefijo, decide la distancia administrativa; si es la misma fuente, la métrica.',
  goals: [
    'Leer una línea de la tabla de ruteo: prefijo, origen, distancia, métrica, siguiente salto e interfaz.',
    'Elegir la ruta ganadora con longest prefix match.',
    'Distinguir distancia administrativa (entre fuentes) de métrica (dentro de una fuente).',
    'Explicar qué hace la ruta por defecto y qué pasa si no hay ninguna.',
  ],
  body: `
<h2>El problema</h2>
<p>Un router recibe un paquete para <code>10.144.2.5</code>. En su tabla hay una ruta a <code>10.0.0.0/8</code>, otra a <code>10.144.0.0/16</code>, otra a <code>10.144.2.0/24</code> y una por defecto. Las cuatro “sirven”: todas contienen esa dirección. ¿Cuál usa? Y si el mismo prefijo lo aprendió por OSPF y además alguien puso una ruta estática, ¿a cuál le cree?</p>

<h2>Cómo funciona</h2>
<h3>Paso 1: quedarse con las que coinciden</h3>
<p>Para cada ruta, el router aplica la máscara de la ruta al destino del paquete y compara con el prefijo. <code>10.144.2.5</code> con /16 da <code>10.144.0.0</code>: coincide. Con <code>10.144.3.0/24</code> no: la máscara da <code>10.144.2.0</code>. Es la misma cuenta del subnetting de la unidad 1.</p>

<h3>Paso 2: gana el prefijo más largo</h3>
<p>De las que coinciden, gana la de prefijo más largo: es la más específica. En el ejemplo, <code>10.144.2.0/24</code>. La ruta por defecto (<code>0.0.0.0/0</code>) coincide con todo, pero tiene el prefijo más corto posible: solo gana cuando no hay otra. Una ruta de host (/32) le gana a cualquiera.</p>
<p>Esto es lo que hace funcionar la agregación de la unidad 1: un /16 resumido convive con un /24 más preciso adentro, y el /24 manda para su pedazo.</p>

<h3>Paso 3: si hay empate de prefijo</h3>
<p>El mismo prefijo puede llegar de varios lados: una interfaz conectada, una estática, OSPF. Una tabla tiene una sola entrada ganadora por prefijo, y para elegirla IOS usa la <strong>distancia administrativa</strong>: un número de “cuánto le creo a esta fuente”. Menor gana.</p>
<div class="table-wrap"><table>
  <thead><tr><th>Fuente</th><th>Distancia administrativa en IOS</th></tr></thead>
  <tbody>
    <tr><td>Conectada</td><td>0</td></tr>
    <tr><td>Estática</td><td>1</td></tr>
    <tr><td>eBGP</td><td>20</td></tr>
    <tr><td>EIGRP (interna)</td><td>90</td></tr>
    <tr><td>OSPF</td><td>110</td></tr>
    <tr><td>RIP</td><td>120</td></tr>
    <tr><td>iBGP</td><td>200</td></tr>
  </tbody>
</table></div>
<div class="note verificar"><p>La distancia administrativa es política de cada fabricante (RFC 1812 deja ese tipo de reglas en la “Vendor Policy”): los valores de la tabla no tienen fuente en la carpeta. Verificalos en Packet Tracer o en la documentación de Cisco.</p></div>
<p>La <strong>métrica</strong> es otra cosa: compara rutas de la <em>misma</em> fuente. OSPF suma costos; RIP cuenta saltos. Comparar una métrica de OSPF con una de RIP no tiene sentido; por eso existe la distancia administrativa. Si dos rutas de la misma fuente empatan en métrica, el router puede instalar las dos y repartir el tráfico (ECMP), en general por flujo con un hash, para no desordenar los paquetes de una conexión TCP.</p>

<h3>RIB y FIB</h3>
<p>Lo que muestra <code>show ip route</code> es la <strong>RIB</strong>: las rutas ganadoras. El router copia lo necesario para reenviar a una estructura más rápida, la <strong>FIB</strong>, y es la que consulta con cada paquete. Si no hay ninguna coincidencia, ni siquiera una default, el paquete se descarta y el router puede avisar con un ICMP “destination unreachable” (unidad 1).</p>

<h2>Comandos</h2>
<pre>R1# show ip route
Codes: L - local, C - connected, S - static, O - OSPF, ...
Gateway of last resort is 203.0.113.1 to network 0.0.0.0

S*    0.0.0.0/0 [1/0] via 203.0.113.1
      10.0.0.0/8 is variably subnetted, 3 subnets, 3 masks
O        10.144.0.0/16 [<b>110</b>/<b>20</b>] via 10.0.12.2, 00:04:11, GigabitEthernet0/1
C        10.0.12.0/30 is directly connected, GigabitEthernet0/1
L        10.0.12.1/32 is directly connected, GigabitEthernet0/1
<span class="c">[110/20] = [distancia administrativa / métrica]</span>

R1# show ip route 10.144.2.5        <span class="c">qué ruta usaría para ese destino</span>
R1# show ip route ospf              <span class="c">solo las de OSPF</span></pre>
<div class="note verificar"><p>Formato de <code>show ip route</code>, códigos y rutas <code>L</code> (la /32 de la propia interfaz) a verificar en Packet Tracer.</p></div>
<p>En Linux, <code>ip route get 10.144.2.5</code> responde lo mismo: qué ruta usaría, por qué interfaz y con qué siguiente salto.</p>
<div class="note verificar sin-fuente"><p><code>ip route get</code> no tiene fuente en la carpeta.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>El /32 gana siempre.</strong> Quien logra meter una ruta más específica (una estática en un equipo comprometido, una ruta inyectada en el protocolo de ruteo) desvía el tráfico sin tocar las rutas existentes: no hay que borrar nada para secuestrar un destino. Es la misma idea del secuestro de prefijos en BGP (unidad 9).</li>
  <li><strong>La default que no debería estar.</strong> En un segmento que no tiene que salir a Internet, una ruta por defecto es una vía de exfiltración. Revisar quién tiene default y hacia dónde.</li>
  <li><strong>Cambios en la tabla.</strong> Una ruta que aparece o cambia de siguiente salto fuera de una ventana de cambios merece alerta.</li>
</ul>

<!--juegos-->

<!--lab-->

<h2>La RFC</h2>
<p>RFC 1812 (requisitos para routers IPv4), §5.2.4.3, describe la elección de la ruta como una poda: primero se descartan las rutas que no coinciden con el destino (Basic Match), después todas menos las de prefijo más largo (Longest Match), después por tipo de servicio y por métrica dentro de un mismo dominio de ruteo, y al final queda la “Vendor Policy”: reglas propias de cada fabricante, que es donde cae la distancia administrativa de Cisco. Usa justo el ejemplo de <code>10.144.2.5</code>.</p>
`,
  juegos: ['lpm'],
  lab: {
    titulo: 'Preguntarle al kernel qué ruta usa',
    herramienta: 'Linux: namespaces',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>En un namespace con tres interfaces de mentira (<code>dummy</code>) cargás una tabla con rutas que se superponen, le preguntás al kernel qué haría con varios destinos y después armás dos caminos de igual costo para ver cómo reparte por conversación. Necesitás <code>iproute2</code>.</p>`,
    pasos: [
      { titulo: 'El router', html: `<pre>sudo ip netns add r
sudo ip netns exec r bash          <span class="c">todo lo que sigue, dentro de este shell</span>
ip link add g1 type dummy; ip link add g2 type dummy; ip link add g3 type dummy
ip addr add 10.0.12.1/30 dev g1; ip addr add 10.0.13.1/30 dev g2; ip addr add 203.0.113.2/30 dev g3
for i in lo g1 g2 g3; do ip link set $i up; done
ip route add default via 203.0.113.1
ip route add 10.0.0.0/8 via 10.0.12.2
ip route add 10.144.0.0/16 via 10.0.13.2
ip route add 10.144.2.0/24 via 10.0.12.2
ip route</pre>` },
      { titulo: 'Longest prefix match', html: `<p>Antes de preguntar, decidí vos por dónde sale cada uno: <code>10.144.2.5</code>, <code>10.144.9.9</code>, <code>10.7.7.7</code> y <code>8.8.8.8</code>.</p>
<pre>for d in 10.144.2.5 10.144.9.9 10.7.7.7 8.8.8.8; do ip route get $d | head -1; done</pre>` },
      { titulo: 'Dos caminos iguales', html: `<pre>ip route replace 10.144.0.0/16 nexthop via 10.0.12.2 nexthop via 10.0.13.2
sysctl -qw net.ipv4.fib_multipath_hash_policy=1      <span class="c">el hash incluye los puertos</span>
for sp in 1000 1001 1002 1003 1004 1005; do ip route get 10.144.9.9 ipproto tcp sport $sp dport 443 | head -1; done
ip route get 10.144.9.9 ipproto tcp sport 1000 dport 443 | head -1</pre>
<p>¿Salen todas por el mismo lado? ¿La conversación con puerto 1000 cambia de camino si preguntás dos veces? Al terminar: <code>exit</code> y <code>sudo ip netns del r</code>.</p>` },
    ],
    verificacion: `<pre><span class="c">paso 2: 10.144.2.5 por g1 (/24), 10.144.9.9 por g2 (/16), 10.7.7.7 por g1 (/8), 8.8.8.8 por g3 (default)</span>
<span class="c">paso 3: las seis conversaciones se reparten entre g1 y g2; la misma conversación sale siempre por el mismo lado</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> 10.144.2.5 coincide con la /8, la /16, la /24 y la default: gana la /24 y sale por g1. 10.144.9.9 coincide con la /8, la /16 y la default: gana la /16, por g2. 10.7.7.7 solo con la /8 y la default: g1. 8.8.8.8 solo con la default: g3. Fijate que la /24 manda por g1 algo que, sin ella, habría ido por g2: una ruta más específica le gana a cualquier otra, sin importar el orden en que se cargaron.</p>
<p><strong>Paso 3.</strong> Con dos siguientes saltos para el mismo prefijo, el kernel calcula un hash de la conversación (direcciones, protocolo y, con esa opción, puertos) y elige con él. Conversaciones distintas se reparten; la misma conversación da siempre el mismo hash y el mismo camino, así sus paquetes no llegan desordenados. Es la misma idea que el reparto de EtherChannel.</p>`,
  },
  quiz: [
    { q: 'Tabla: <code>10.0.0.0/8</code>, <code>10.20.0.0/16</code>, <code>10.20.30.0/24</code> y <code>0.0.0.0/0</code>. ¿Qué ruta usa un paquete para <code>10.20.31.7</code>?', o: ['10.20.30.0/24', '10.20.0.0/16', '10.0.0.0/8', 'La default'], a: 1,
      e: '10.20.31.7 no está en 10.20.30.0/24 (eso va de .30.0 a .30.255). Coinciden el /16, el /8 y la default; gana el /16.' },
    { q: '¿Cuándo gana la ruta por defecto?', o: ['Siempre, porque es la primera', 'Solo cuando ninguna otra ruta contiene el destino', 'Cuando tiene menor métrica', 'Nunca, es solo de respaldo para OSPF'], a: 1,
      e: 'Su prefijo es /0: coincide con todo pero es el menos específico posible.' },
    { q: 'El mismo prefijo llega por OSPF y por una estática. ¿Qué decide cuál se instala en IOS?', o: ['La métrica', 'La distancia administrativa', 'El largo del prefijo', 'La que llegó primero'], a: 1,
      e: 'El prefijo es el mismo, así que no decide el largo; métricas de fuentes distintas no se comparan. Decide la distancia administrativa (estática 1, OSPF 110).' },
    { q: 'En <code>[110/20]</code>, ¿qué es el 20?', o: ['La distancia administrativa', 'La métrica de la ruta (el costo OSPF)', 'El número de saltos', 'El tiempo desde que se aprendió'], a: 1,
      e: 'Primero va la distancia administrativa y después la métrica.' },
    { q: 'Un atacante agrega en un router una ruta a <code>203.0.113.10/32</code> hacia una máquina suya. ¿Qué pasa con el tráfico a ese servidor, si ya había una ruta a <code>203.0.113.0/24</code>?', o: ['Nada: la /24 estaba primero', 'Se desvía: la /32 es más específica y gana', 'Se reparte entre las dos', 'El router rechaza la /32 por solaparse'], a: 1,
      e: 'Longest prefix match: el /32 gana, sin tocar la /24.' },
    { q: 'No hay ninguna ruta que contenga el destino, ni default. ¿Qué hace el router?', o: ['Lo manda por todas las interfaces', 'Lo descarta (y puede mandar un ICMP destination unreachable)', 'Lo devuelve al origen', 'Lo guarda hasta aprender una ruta'], a: 1,
      e: 'Un router no inunda como un switch: sin ruta, el paquete se descarta.' },
    { q: 'Hay dos rutas de igual costo a 10.144.0.0/16. ¿Cómo reparte el router en general?', o: ['Un paquete por cada camino, alternando', 'Por conversación, con un hash: los paquetes de una misma conexión van siempre por el mismo camino', 'Todo por el primero', 'Al azar paquete por paquete'], a: 1,
      e: 'Repartir por paquete desordenaría las conexiones TCP; el hash de la conversación lo evita.' },
  ],
  sources: [
    { title: 'RFC 1812, Requirements for IP Version 4 Routers', ref: '30-rfc/rfc1812.txt', url: 'https://www.rfc-editor.org/rfc/rfc1812',
      points: ['§5.2.4.3: Basic Match, Longest Match, Weak TOS, Best Metric y Vendor Policy, con el ejemplo de 10.144.2.5.', 'Orden de preferencia: ruta de host, prefijos de mayor a menor largo, ruta por defecto.'] },
    { title: 'O. Bonaventure, CNP3, Routing in IP networks', ref: '10-libros/cnp3-bonaventure/protocols_routing.md', url: 'https://www.computer-networking.info/',
      points: ['Caminos de igual costo: round-robin contra reparto por flujo con hash, y el problema del desorden en TCP.', 'Licencia CC BY-SA 3.0.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['3.1 Interpret a routing table to identify the next hop for a packet: protocolo de ruteo, prefijo y máscara, distancia administrativa, métrica y ruta por defecto. Solo nombra los temas.'] },
  ],
};
