// Unidad 1, lección 7 (cierra la unidad, lleva la tarea). Texto propio. El método se apoya en lo visto en la unidad
// (Systems Approach §3.3.4–3.3.5, RFC 6890 para 169.254 y 127); los comandos de cada sistema no tienen fuente en la carpeta.
export const diagCliente = {
  id: 'diag-cliente',
  unidad: 1,
  title: 'Diagnosticar la configuración IP de un cliente',
  keywords: 'troubleshooting diagnostico cliente ipconfig ip addr ifconfig gateway puerta de enlace mascara equivocada ip duplicada apipa 169.254 dns windows macos linux no tengo internet',
  tldr: '“No tengo Internet” casi siempre se resuelve con cuatro datos: dirección, máscara, gateway y DNS. Se revisan en orden, de lo más cercano a lo más lejano, y cada prueba descarta una parte del camino.',
  goals: [
    'Leer la configuración IP de un cliente en Windows, macOS y Linux.',
    'Seguir un orden de pruebas que vaya del propio equipo a Internet.',
    'Reconocer el síntoma de cada error típico: sin DHCP, máscara equivocada, gateway equivocado, IP duplicada y DNS.',
    'Explicar el diagnóstico con evidencia, no con “reinicié y anduvo”.',
  ],
  body: `
<h2>El problema</h2>
<p>Te llaman: “no tengo Internet”. Puede ser el cable, la placa, la dirección, la máscara, el gateway, el DNS, el proveedor o el sitio que quiere abrir. Probar cosas al azar lleva horas. Con un orden fijo se resuelve en minutos, y además queda claro <em>por qué</em> pasó.</p>

<h2>Cómo funciona</h2>
<h3>Los cuatro datos</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Dato</th><th>Para qué lo usa el equipo</th><th>Si está mal</th></tr></thead>
  <tbody>
    <tr><td>Dirección IP</td><td>Ser alguien en su red</td><td>Nadie le puede contestar, o choca con otro</td></tr>
    <tr><td>Máscara</td><td>Decidir qué destinos están en su red (el AND de la primera lección)</td><td>Trata como locales destinos remotos, o al revés</td></tr>
    <tr><td>Gateway por defecto</td><td>Salir de su red</td><td>Anda todo lo local y nada de lo remoto</td></tr>
    <tr><td>Servidor DNS</td><td>Traducir nombres a direcciones (unidad 5)</td><td>Anda <code>ping 8.8.8.8</code> pero no los nombres</td></tr>
  </tbody>
</table></div>

<h3>El orden de las pruebas</h3>
<ol class="steps">
  <li><strong>¿Hay enlace?</strong> La interfaz tiene que estar arriba (luz, “conectado”, <code>state UP</code>). Sin enlace, nada de lo que sigue importa.</li>
  <li><strong>¿Qué configuración tiene?</strong> Leé los cuatro datos. Ya acá aparecen la mitad de los problemas: 169.254.x.x, gateway vacío, una máscara rara.</li>
  <li><strong>¿Funciona la pila local?</strong> <code>ping 127.0.0.1</code>. Si falla, es el sistema, no la red.</li>
  <li><strong>¿Llego al gateway?</strong> <code>ping</code> al gateway. Prueba dirección, máscara, enlace y ARP en la red local.</li>
  <li><strong>¿Llego afuera por IP?</strong> <code>ping</code> a una dirección pública conocida. Prueba el gateway y el ruteo hacia afuera.</li>
  <li><strong>¿Resuelvo nombres?</strong> Si lo anterior anda y los nombres no, es el DNS.</li>
  <li><strong>¿Dónde se corta?</strong> Si el paso 5 falla, un <code>traceroute</code> muestra hasta qué salto llega.</li>
</ol>
<p>Cada paso que anda descarta todo lo anterior. Si el ping al gateway responde, no es el cable ni la dirección: no pierdas tiempo ahí.</p>

<h3>Los errores típicos y su síntoma</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Síntoma</th><th>Causa probable</th><th>Cómo confirmarlo</th></tr></thead>
  <tbody>
    <tr><td>Dirección 169.254.x.x</td><td>Pidió DHCP y nadie contestó: servidor caído, VLAN equivocada, cable en otro puerto</td><td>Renovar la dirección y capturar: ¿sale el pedido?, ¿vuelve algo?</td></tr>
    <tr><td>Llega al gateway pero a nada de afuera</td><td>Gateway equivocado (otra IP de la red) o el router no tiene ruta de salida</td><td>Comparar el gateway con la IP real del router; traceroute</td></tr>
    <tr><td>No llega a algunos equipos “cercanos” de otra subred, sí a Internet</td><td>Máscara demasiado corta: cree que están en su red y hace ARP por ellos</td><td>Ver la tabla ARP: entradas incompletas para esas IP</td></tr>
    <tr><td>No llega a vecinos de su propia subred que deberían ser locales</td><td>Máscara demasiado larga: los manda al gateway (a veces anda igual, más lento)</td><td>Hacer el AND con la máscara correcta y con la configurada</td></tr>
    <tr><td>Gateway fuera de la subred del equipo</td><td>Error de tipeo en la IP, la máscara o el gateway</td><td>El AND del gateway con la máscara tiene que dar la red del equipo</td></tr>
    <tr><td>Anda y se corta, aviso de “conflicto de direcciones”</td><td>IP duplicada: otro equipo tiene la misma</td><td>ARP: la misma IP con dos MAC distintas (lección de ARP)</td></tr>
    <tr><td>IP anda, nombres no</td><td>DNS equivocado o caído</td><td>Consultar un nombre contra otro servidor DNS</td></tr>
  </tbody>
</table></div>

<h2>Casos para leer</h2>
<p>Tres configuraciones reales de las que vienen en un ticket. ¿Qué está mal?</p>
<pre><span class="c">Caso 1</span>
IPv4 Address . . . : 192.168.10.150
Subnet Mask  . . . : 255.255.255.0
Default Gateway  . : 192.168.10.129       <span class="c">la red es 192.168.10.128/26</span>

<span class="c">Caso 2</span>
inet 10.1.4.20/24 brd 10.1.4.255
default via 10.1.5.1                       <span class="c">gateway: 10.1.5.1</span>

<span class="c">Caso 3</span>
IPv4 Address . . . : 169.254.12.200
Subnet Mask  . . . : 255.255.0.0
Default Gateway  . :</pre>
<details class="solution"><summary>Ver qué pasa en cada caso</summary><div class="sol-body"><div class="sol-explain">
<p><strong>Caso 1.</strong> Máscara demasiado corta (/24 en una red /26). El equipo llega a su gateway y a Internet, pero para 192.168.10.10 (que está en otra subred, detrás del router) hace ARP en su propia LAN y nadie contesta.</p>
<p><strong>Caso 2.</strong> El gateway está fuera de la subred: 10.1.5.1 AND /24 da 10.1.5.0, y el equipo está en 10.1.4.0. Error de tipeo en el gateway (seguramente 10.1.4.1).</p>
<p><strong>Caso 3.</strong> No consiguió DHCP: 169.254.0.0/16 es link local (RFC 6890) y no tiene gateway. El problema está entre el equipo y el servidor DHCP, no en IP.</p>
</div></div></details>

<h2>Comandos</h2>
<div class="note verificar sin-fuente"><p>Los comandos de esta sección no tienen fuente en la carpeta, y sus salidas cambian entre versiones: comprobalos con <code>man</code> y la ayuda de cada sistema.</p></div>
<div class="table-wrap"><table>
  <thead><tr><th>Qué</th><th>Windows</th><th>macOS</th><th>Linux</th></tr></thead>
  <tbody>
    <tr><td>Dirección y máscara</td><td><code>ipconfig</code> (<code>/all</code> con DNS y MAC)</td><td><code>ifconfig</code></td><td><code>ip addr</code></td></tr>
    <tr><td>Gateway y rutas</td><td><code>route print</code></td><td><code>netstat -rn</code></td><td><code>ip route</code></td></tr>
    <tr><td>DNS configurado</td><td><code>ipconfig /all</code></td><td><code>scutil --dns</code></td><td><code>resolvectl status</code> o <code>/etc/resolv.conf</code></td></tr>
    <tr><td>Renovar DHCP</td><td><code>ipconfig /release</code> y <code>/renew</code></td><td>desde Ajustes de red</td><td>según el gestor de red (<code>nmcli</code>, <code>dhclient</code>…)</td></tr>
    <tr><td>Tabla ARP</td><td><code>arp -a</code></td><td><code>arp -a</code></td><td><code>ip neigh</code></td></tr>
    <tr><td>Probar un nombre</td><td><code>nslookup ejemplo.org</code></td><td><code>nslookup</code> o <code>dig</code></td><td><code>dig</code> o <code>nslookup</code></td></tr>
  </tbody>
</table></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Un gateway que cambia es una alarma.</strong> Si varias PC empiezan a tener problemas de salida a la vez y su tabla ARP muestra otra MAC para el gateway, no es un problema de configuración: es el envenenamiento ARP de la unidad 2.</li>
  <li><strong>Un servidor DHCP que no es tuyo.</strong> Clientes con un gateway o un DNS que nadie configuró suelen venir de un servidor DHCP falso en la red: el atacante se pone de gateway o de DNS de todos. Lo vemos en las unidades 5 y 6.</li>
  <li><strong>Documentá con evidencia.</strong> “El ping al gateway respondía con 1 ms y el ping a 8.8.8.8 se cortaba en el salto 3” sirve para el informe y para el próximo incidente; “reinicié y anduvo” no.</li>
</ul>

<h2>Para leer más</h2>
<p>Este tema no tiene RFC propia. El método se apoya en todo lo de la unidad: el AND y la decisión de entregar directo o al gateway (Systems Approach §3.3.4 y §3.3.5), las direcciones especiales de la RFC 6890 y las herramientas de ICMP. El temario CCNA v2.0 lo pide como tema 1.6, para Windows, macOS y Linux.</p>
`,
  quiz: [
    { q: 'Un cliente llega a su gateway pero no a 8.8.8.8. ¿Qué podés descartar?', o: ['El gateway', 'El cable, la dirección y la máscara para la red local', 'El ruteo hacia afuera', 'Nada'], a: 1,
      e: 'Si el ping al gateway responde, el enlace, la dirección y ARP en la red local funcionan. El problema está del gateway para afuera (o es el gateway equivocado).' },
    { q: 'Un equipo responde a <code>ping 8.8.8.8</code> pero no abre ninguna página por nombre. ¿Qué revisás?', o: ['La máscara', 'El DNS', 'El cable', 'El TTL'], a: 1,
      e: 'Por IP llega afuera: dirección, máscara, gateway y ruteo andan. Lo único que falta es traducir nombres.' },
    { q: 'Una PC tiene 10.1.4.20/24 y gateway 10.1.5.1. ¿Qué pasa?', o: ['Todo anda', 'El gateway está fuera de la subred del equipo: no puede llegar a él para salir', 'La máscara es demasiado larga', 'Es una IP duplicada'], a: 1,
      e: '10.1.5.1 AND 255.255.255.0 = 10.1.5.0, distinto de 10.1.4.0. El gateway tiene que estar en la misma red que el equipo.' },
    { q: 'Una PC de 192.168.10.150 con máscara /24 en una red que en realidad es /26 no llega a 192.168.10.10 (otra subred). ¿Por qué?', o: ['Porque el router lo bloquea', 'Porque con /24 cree que 192.168.10.10 es local y hace ARP en vez de mandarlo al gateway', 'Porque 192.168.10.10 es una dirección de red', 'Porque falta DNS'], a: 1,
      e: 'La máscara decide qué es local. Una máscara demasiado corta convierte destinos remotos en “vecinos” que nunca contestan.' },
    { q: 'En Windows ves 169.254.12.200 sin gateway. ¿Por dónde empezás?', o: ['Por la máscara', 'Por el DHCP: el equipo no consiguió dirección', 'Por el DNS', 'Por el proveedor de Internet'], a: 1,
      e: '169.254.0.0/16 es link local: el sistema se autoconfiguró porque nadie le respondió el pedido de DHCP.' },
    { q: '¿Para qué sirve <code>ping 127.0.0.1</code>?', o: ['Para probar el gateway', 'Para probar la pila TCP/IP del propio equipo, sin red', 'Para probar el DNS', 'Para probar Internet'], a: 1,
      e: '127.0.0.0/8 es loopback: el paquete nunca sale del equipo.' },
  ],
  tarea: {
    titulo: 'Plan VLSM para una empresa con cuatro sedes',
    escenario: `<p>Una empresa recibe el bloque <code>172.20.0.0/22</code> para toda su red interna. Tiene cuatro sedes, cada una con una LAN, y tres enlaces punto a punto desde la Central hacia las otras tres:</p>
<div class="table-wrap"><table>
  <thead><tr><th>Red</th><th>Equipos hoy</th></tr></thead>
  <tbody>
    <tr><td>LAN Central</td><td>300</td></tr>
    <tr><td>LAN Norte</td><td>120</td></tr>
    <tr><td>LAN Sur</td><td>60</td></tr>
    <tr><td>LAN Oeste</td><td>25</td></tr>
    <tr><td>Enlaces Central–Norte, Central–Sur, Central–Oeste</td><td>2 cada uno</td></tr>
  </tbody>
</table></div>
<p>Además, ya hay un ticket abierto: una PC de la sede Sur con esta configuración llega a Internet, pero no a un servidor de la sede Norte.</p>
<pre>IPv4 Address . . . : 172.20.2.150
Subnet Mask  . . . : 255.255.255.0
Default Gateway  . : 172.20.2.129</pre>`,
    entregables: [
      'La tabla del plan: para cada red, subred con prefijo, máscara en decimal con puntos, primer y último host, broadcast y la IP del router.',
      'Por qué elegiste cada prefijo y en qué orden asignaste las redes.',
      'Qué queda libre para crecer, y si alcanza para que la Central duplique sus equipos.',
      'Qué prefijo único anunciaría la empresa a su proveedor.',
      'El diagnóstico del ticket de la sede Sur: qué está mal, por qué llega a Internet y no a la sede Norte, y cómo lo corregís.',
    ],
    criterios: [
      'Cada red tiene el prefijo más largo que alcanza: Central /23, Norte /25, Sur /26, Oeste /27 y los enlaces /30.',
      'Asigné de mayor a menor y cada subred empieza en un múltiplo de su tamaño: ninguna se pisa con otra.',
      'Las direcciones de red y broadcast no aparecen como hosts.',
      'Calculo lo libre (172.20.2.236 a 172.20.3.255) y explico que la Central no puede duplicarse a 600 dentro de un /23: necesitaría un /22 entero o renumerar.',
      'Propongo anunciar 172.20.0.0/22 como un solo prefijo.',
      'En el ticket, identifico la máscara /24 (debería ser /26) y explico que la PC hace ARP por los servidores de la sede Norte (172.20.2.x) en vez de mandarlos al gateway.',
    ],
    solucion: `<div class="table-wrap"><table>
  <thead><tr><th>Red</th><th>Subred</th><th>Máscara</th><th>Hosts</th><th>Broadcast</th><th>Router</th></tr></thead>
  <tbody>
    <tr><td>LAN Central (300)</td><td>172.20.0.0/23</td><td>255.255.254.0</td><td>172.20.0.1 – 172.20.1.254</td><td>172.20.1.255</td><td>172.20.0.1</td></tr>
    <tr><td>LAN Norte (120)</td><td>172.20.2.0/25</td><td>255.255.255.128</td><td>172.20.2.1 – .126</td><td>172.20.2.127</td><td>172.20.2.1</td></tr>
    <tr><td>LAN Sur (60)</td><td>172.20.2.128/26</td><td>255.255.255.192</td><td>172.20.2.129 – .190</td><td>172.20.2.191</td><td>172.20.2.129</td></tr>
    <tr><td>LAN Oeste (25)</td><td>172.20.2.192/27</td><td>255.255.255.224</td><td>172.20.2.193 – .222</td><td>172.20.2.223</td><td>172.20.2.193</td></tr>
    <tr><td>Central–Norte</td><td>172.20.2.224/30</td><td>255.255.255.252</td><td>.225 – .226</td><td>172.20.2.227</td><td>—</td></tr>
    <tr><td>Central–Sur</td><td>172.20.2.228/30</td><td>255.255.255.252</td><td>.229 – .230</td><td>172.20.2.231</td><td>—</td></tr>
    <tr><td>Central–Oeste</td><td>172.20.2.232/30</td><td>255.255.255.252</td><td>.233 – .234</td><td>172.20.2.235</td><td>—</td></tr>
  </tbody>
</table></div>
<p><strong>Prefijos:</strong> 300 no entra en un /24 (254), sí en un /23 (510). 120 entra en un /25 (126); 60 en un /26 (62); 25 en un /27 (30); los enlaces en /30 (2). <strong>Orden:</strong> de mayor a menor, así cada bloque cae alineado.</p>
<p><strong>Libre:</strong> 172.20.2.236 a 172.20.2.255 (un /30, un /29 y un /28) y 172.20.3.0/24 entero. La Central no puede pasar a 600 equipos: un /22 es todo el bloque. Habría que pedir más direcciones o partir la Central en dos LAN (por ejemplo, una nueva en 172.20.3.0/24 para 254 equipos más).</p>
<p><strong>Anuncio:</strong> 172.20.0.0/22, una sola entrada para el proveedor.</p>
<p><strong>Ticket:</strong> la PC tiene /24, pero la LAN Sur es 172.20.2.128/26. Con /24 cree que todo 172.20.2.0–255 es local: llega al gateway (.129 está en ese rango) y a Internet, pero para un servidor de la LAN Norte, por ejemplo 172.20.2.10, hace ARP en su propia LAN y nadie contesta. Se corrige con la máscara 255.255.255.192, en el equipo o, mejor, en el servidor DHCP si de ahí salió.</p>`,
  },
  sources: [
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/internetworking_basic-ip.md',
      url: 'https://book.systemsapproach.org/internetworking/basic-ip.html',
      points: ['§3.3.4 y §3.3.5: la decisión de entregar directo o al router con la máscara, base del método.', 'Licencia CC BY 4.0.'] },
    { title: 'RFC 6890, Special-Purpose IP Address Registries', ref: '30-rfc/rfc6890.txt', url: 'https://www.rfc-editor.org/rfc/rfc6890',
      points: ['§2.2.2: 127.0.0.0/8 (loopback) y 169.254.0.0/16 (link local).'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['1.3 Troubleshoot IPv4 address configuration, assignment, and subnetting.', '1.6 Troubleshoot wired and wireless client connectivity (IP configuration, network reachability…) on Windows, MacOS, and Linux. Solo nombra el tema.'] },
  ],
};
