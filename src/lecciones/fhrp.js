// Unidad 3, lección 6 (cierra la unidad, lleva la tarea). Texto propio. RFC 2281 (HSRP) y 5798 (VRRP) resumidas;
// HSRP y VRRP de The Ultimate PCAP decodificados con tshark. Sintaxis IOS, HSRPv2, GLBP y tracking sin fuente.
export const fhrp = {
  id: 'fhrp',
  unidad: 3,
  title: 'Gateways redundantes: HSRP y VRRP',
  keywords: 'fhrp first hop redundancy protocol hsrp vrrp glbp gateway virtual ip virtual mac 0000.0c07.ac 00-00-5e-00-01 activo standby master backup prioridad preempt desalojo hellotime holdtime 224.0.0.2 224.0.0.18 udp 1985 protocolo 112 standby show standby brief',
  tldr: 'Una PC tiene un solo gateway configurado. HSRP y VRRP hacen que dos routers compartan una IP y una MAC virtuales: uno atiende, el otro escucha, y si el primero calla durante unos segundos, el segundo toma la IP y la MAC sin que la PC se entere.',
  goals: [
    'Explicar por qué un gateway único es un punto de falla y cómo lo resuelve una IP virtual.',
    'Comparar HSRP y VRRP: roles, direcciones, temporizadores, prioridad y desalojo.',
    'Leer en una captura un cambio de router activo y calcular cuánto tardó.',
    'Diagnosticar una red con una ruta flotante mal puesta y un vecino OSPF que no levanta (tarea).',
  ],
  body: `
<h2>El problema</h2>
<p>Las PC de una LAN tienen configurado un gateway: <code>192.168.50.1</code>. Si ponemos dos routers para tener redundancia, ¿cuál de los dos es el .1? Si es R1 y R1 se apaga, las PC siguen mandando a una MAC que ya nadie atiende. Cambiar el gateway en cada PC no es una opción, y OSPF no ayuda: las PC no hablan OSPF.</p>

<h2>Cómo funciona</h2>
<p>La idea de todos los FHRP (protocolos de redundancia del primer salto) es la misma: un <strong>router virtual</strong> con una IP y una MAC que no son de ningún router físico. Las PC usan esa IP como gateway y aprenden esa MAC por ARP. Uno de los routers atiende la MAC virtual; los demás escuchan sus mensajes periódicos. Si dejan de llegar, otro toma la IP y la MAC, y para la PC no cambió nada.</p>

<h3>HSRP (Cisco, RFC 2281)</h3>
<ul>
  <li><strong>Roles</strong>: un router <strong>activo</strong> (atiende), uno <strong>standby</strong> (el reemplazo) y el resto escuchando. Estados: Initial, Learn, Listen, Speak, Standby y Active.</li>
  <li><strong>Mensajes</strong>: UDP 1985 a <code>224.0.0.2</code> con TTL 1. Hellotime recomendado 3 s; holdtime 10 s (al menos tres hellos).</li>
  <li><strong>MAC virtual</strong>: <code>00:00:0c:07:ac:XX</code>, con XX = número de grupo en hexadecimal. El activo manda sus Hello con la MAC virtual como origen, para que los switches aprendan dónde está; los demás, con su MAC real.</li>
  <li><strong>Prioridad</strong>: gana la más alta; si empatan, la IP más alta. Un router de más prioridad <strong>solo desaloja</strong> al activo si tiene configurado el desalojo (preempt).</li>
  <li><strong>Autenticación</strong>: 8 caracteres en texto claro; si no se configura, el valor recomendado es <code>cisco</code>. Sirve contra errores, no contra atacantes.</li>
</ul>

<h3>VRRP (estándar, RFC 5798)</h3>
<ul>
  <li><strong>Roles</strong>: un <strong>master</strong> y uno o más <strong>backup</strong>. Solo el master manda anuncios.</li>
  <li><strong>Mensajes</strong>: protocolo IP 112 a <code>224.0.0.18</code>, con <strong>TTL 255</strong>: un anuncio que llegue con otro TTL se descarta, así nadie fuera del enlace puede inyectar uno. Un anuncio por segundo por defecto.</li>
  <li><strong>MAC virtual</strong>: <code>00:00:5e:00:01:XX</code>, con XX = identificador del router virtual (VRID).</li>
  <li><strong>Prioridad</strong>: 1 a 254, por defecto 100; el dueño de la IP virtual (si la IP virtual es la de su interfaz) tiene 255. Si empatan, gana la IP más alta. El desalojo está <strong>activado por defecto</strong>.</li>
  <li><strong>Caída del master</strong>: un backup lo da por muerto tras <code>3 × intervalo + skew</code>, donde el skew es <code>(256 − prioridad) × intervalo / 256</code>: a más prioridad, menos espera, y así el mejor backup se adelanta.</li>
</ul>

<div class="table-wrap"><table>
  <thead><tr><th></th><th>HSRP v1</th><th>VRRP</th></tr></thead>
  <tbody>
    <tr><td>Quién</td><td>Cisco (RFC informativa)</td><td>Estándar IETF</td></tr>
    <tr><td>Roles</td><td>Activo y standby</td><td>Master y backup</td></tr>
    <tr><td>Transporte</td><td>UDP 1985 a 224.0.0.2, TTL 1</td><td>IP 112 a 224.0.0.18, TTL 255</td></tr>
    <tr><td>MAC virtual</td><td>00:00:0c:07:ac:<em>grupo</em></td><td>00:00:5e:00:01:<em>VRID</em></td></tr>
    <tr><td>Temporizadores</td><td>Hello 3 s, hold 10 s</td><td>Anuncio 1 s, caída ≈ 3 s</td></tr>
    <tr><td>Desalojo</td><td>Hay que configurarlo</td><td>Activado por defecto</td></tr>
  </tbody>
</table></div>
<p>Cisco tiene además <strong>HSRP versión 2</strong> (más grupos, IPv6) y <strong>GLBP</strong>, que reparte las PC entre varios routers activos a la vez. Los dos aparecen en la captura, pero no tienen fuente en la carpeta.</p>
<div class="note verificar sin-fuente"><p>HSRPv2 (224.0.0.102 y FF02::66, UDP 2029, MAC <code>00:00:0c:9f:fX:XX</code>) y GLBP: lo que digo sale de la captura, no de una especificación.</p></div>

<h3>Lo que el FHRP no ve</h3>
<p>HSRP y VRRP vigilan que el router <em>esté vivo en la LAN</em>, no que tenga salida. Si a R1 se le corta el enlace hacia el núcleo, sigue mandando Hello y sigue siendo activo: las PC le mandan todo a un router que no tiene por dónde sacarlo. La solución es el <strong>seguimiento</strong> (tracking): R1 vigila su enlace o una ruta y, si se cae, se baja la prioridad; con desalojo en el otro router, el otro toma el rol.</p>
<div class="note verificar"><p>El seguimiento de objetos y su sintaxis (<code>standby track</code>, <code>track</code>) son de IOS y no tienen fuente en la carpeta.</p></div>

<h2>La captura: dos cambios de router</h2>
<p>The Ultimate PCAP (Johannes Weber) tiene un grupo HSRPv1 y uno VRRP en los que se ve una falla de verdad.</p>
<p><strong>HSRP, grupo 20 (VLAN 20), IP virtual 192.168.20.1:</strong></p>
<div class="table-wrap"><table>
  <thead><tr><th>Segundo</th><th>Qué pasa</th></tr></thead>
  <tbody>
    <tr><td>0</td><td>192.168.20.2 es <strong>activo</strong> (estado 16): manda Hello cada 3 s con origen <code>00:00:0c:07:ac:14</code> (0x14 = grupo 20), hold 10, prioridad 100, autenticación <code>cisco</code>.</td></tr>
    <tr><td>38</td><td>Aparece 192.168.20.3 con su MAC real (<code>c2:02:07:32:00:00</code>): pasa por Speak (4) y queda en <strong>standby</strong> (8). Tiene la IP más alta y la misma prioridad, pero no desaloja.</td></tr>
    <tr><td>156,0</td><td>Último Hello de .2.</td></tr>
    <tr><td>166,1</td><td>.3 se declara activo y empieza a usar la MAC virtual. Pasaron <strong>10 s: el holdtime</strong>.</td></tr>
    <tr><td>204,7</td><td>.2 vuelve, con su MAC real, pasa por Speak y queda en standby. Tampoco desaloja.</td></tr>
  </tbody>
</table></div>
<p>Durante esos 10 s, las PC de la VLAN 20 no tuvieron gateway.</p>
<p><strong>VRRP, VRID 1, IP virtual 192.168.42.1</strong> (versión 2, con anuncios cada 1 s, prioridad 100 y TTL 255, MAC <code>00:00:5e:00:01:01</code>): el master es 192.168.42.5. Su último anuncio llega 384,1 s después del primero de la captura y 192.168.42.4 asume como master <strong>3,61 s</strong> después: exactamente <code>3 × 1 + (256 − 100) / 256 = 3,61</code>. Unos 149 s más tarde .5 vuelve y en 0,4 s recupera el puesto: con la misma prioridad, gana la IP más alta, y en VRRP el desalojo viene activado.</p>
<div class="note verificar sin-fuente"><p>La captura es VRRPv2 y la RFC de la carpeta es la 5798 (VRRPv3); la fórmula y la regla de desempate coinciden con lo observado, pero la versión 2 no está en la carpeta.</p></div>

<h2>Comandos</h2>
<pre><span class="c">HSRP en R1 (en R2 igual, con otra IP y prioridad 100)</span>
R1(config)# interface g0/0
R1(config-if)# ip address 192.168.50.2 255.255.255.0
R1(config-if)# standby 50 ip 192.168.50.1
R1(config-if)# standby 50 priority 110
R1(config-if)# standby 50 preempt
R1# show standby brief
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Gi0/0       50   110 P Active  local           192.168.50.3    192.168.50.1

<span class="c">VRRP</span>
R1(config-if)# vrrp 1 ip 192.168.50.1
R1(config-if)# vrrp 1 priority 110
R1# show vrrp brief</pre>
<div class="note verificar"><p>Sintaxis y salidas de HSRP y VRRP a verificar en Packet Tracer (algunas versiones de IOS usan <code>fhrp version vrrp v3</code> y otra sintaxis para VRRP).</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Hacerse el gateway.</strong> RFC 2281 lo dice: HSRP “no provee seguridad” y un intruso en la LAN lo subvierte con facilidad. Un equipo que manda Hello con prioridad 255 y la clave por defecto <code>cisco</code> se queda con la MAC virtual: todo el tráfico de la LAN pasa por él (o se pierde). Lo mismo con VRRP.</li>
  <li><strong>Qué mirar.</strong> En una LAN con FHRP, los mensajes HSRP o VRRP solo deberían venir de los routers conocidos. Un origen nuevo, un cambio de activo sin ventana de mantenimiento o la MAC virtual apareciendo en un puerto de acceso son alertas.</li>
  <li><strong>Cada cambio es una caída corta.</strong> Los 10 s de la captura son 10 s sin gateway: si se repiten, alguien o algo está haciendo caer al activo.</li>
</ul>

<h2>La RFC</h2>
<p>RFC 2281 (HSRP) define el formato, los estados (§5.3), los temporizadores (§5.4), la MAC <code>00:00:0c:07:ac:XX</code> (§6.1) y en §7 avisa que el protocolo no da seguridad. RFC 5798 (VRRPv3) define el protocolo 112, la dirección 224.0.0.18 y el TTL 255 (§5.1), la MAC virtual (§7.3), los parámetros (prioridad 100 por defecto, 255 para el dueño, desalojo activado; §6.1) y la máquina de estados con el desempate por IP (§6.4).</p>
`,
  quiz: [
    { q: '¿Qué gateway configuran las PC en una LAN con HSRP?', o: ['La IP del router activo', 'La IP virtual del grupo', 'Las dos IP de los routers', 'Ninguna: lo aprenden por HSRP'], a: 1,
      e: 'La IP virtual no cambia aunque cambie el router que la atiende.' },
    { q: 'Grupo HSRP 20. ¿Qué MAC aprenden las PC para el gateway?', o: ['00:00:0c:07:ac:20', '00:00:0c:07:ac:14', '00:00:5e:00:01:14', 'La MAC del activo'], a: 1,
      e: 'El grupo va en hexadecimal: 20 = 0x14. Es lo que se ve en la captura.' },
    { q: 'En la captura, ¿cuánto tardó 192.168.20.3 en tomar el rol después del último Hello de .2, y por qué?', o: ['3 s: el hellotime', '10 s: el holdtime', '1 s: el anuncio VRRP', 'Al instante'], a: 1,
      e: 'El standby espera el holdtime sin Hello del activo.' },
    { q: 'R2 tiene más prioridad que R1, que es activo, pero R2 no le saca el puesto. ¿Qué falta?', o: ['Más prioridad', 'Configurar preempt en R2', 'Que R1 tenga preempt', 'Cambiar el grupo'], a: 1,
      e: 'En HSRP el desalojo hay que configurarlo; en VRRP viene activado.' },
    { q: '¿Por qué VRRP manda sus anuncios con TTL 255?', o: ['Para llegar lejos', 'Para que un anuncio que viene de afuera del enlace (con TTL menor) se descarte', 'Por compatibilidad con HSRP', 'Es un valor cualquiera'], a: 1,
      e: 'Cualquier router en el camino lo habría bajado de 255.' },
    { q: 'A R1 (activo) se le corta el enlace al núcleo, pero sigue vivo en la LAN. ¿Qué pasa sin seguimiento?', o: ['R2 toma el rol solo', 'R1 sigue activo y las PC le mandan todo a un router sin salida', 'Las PC cambian de gateway', 'OSPF mueve la IP virtual'], a: 1,
      e: 'HSRP y VRRP solo ven si el router habla en la LAN. Hace falta tracking.' },
    { q: 'Un equipo desconocido manda Hello HSRP con prioridad 255 y la clave por defecto. ¿Qué riesgo hay?', o: ['Ninguno, la clave lo frena', 'Se convierte en activo y recibe el tráfico de la LAN', 'Solo genera logs', 'Se cae el grupo'], a: 1,
      e: 'La “autenticación” de HSRPv1 va en texto claro y por defecto es cisco.' },
  ],
  tarea: {
    titulo: 'La factura del 4G y el router que no tiene vecinos',
    escenario: `<p>Una sucursal tiene la LAN 192.168.50.0/24 con dos routers en HSRP (grupo 50, IP virtual .1): R1 (.2, prioridad 110, preempt) y R2 (.3, prioridad 100). Cada uno tiene un enlace al router del núcleo, CORE, en OSPF área 0: R1 por 10.0.1.0/30 y R2 por 10.0.2.0/30. CORE anuncia la ruta por defecto en OSPF. R1 además tiene un módem 4G de respaldo (Gi0/2, siguiente salto 198.51.100.1).</p>
<p>Llega la factura del 4G: diez veces lo normal. La fibra anda. Un <code>tracert</code> desde una PC muestra <code>192.168.50.2</code> y después <code>198.51.100.1</code>. Te pasan esto:</p>
<pre><span class="c">R1# show running-config | include ip route</span>
ip route 0.0.0.0 0.0.0.0 198.51.100.1 <b>100</b>

<span class="c">R1# show ip route 0.0.0.0</span>
S*   0.0.0.0/0 [1<b>00</b>/0] via 198.51.100.1

<span class="c">R1# show ip ospf neighbor</span>
Neighbor ID   Pri  State      Dead Time  Address    Interface
10.255.0.1      1  FULL/DR    00:00:36   10.0.1.1   GigabitEthernet0/1

<span class="c">R2# show ip ospf neighbor</span>
                                          <span class="c">(vacío)</span>

<span class="c">R2# show ip ospf interface g0/1 | include Timer</span>
  Timer intervals configured, Hello 30, Dead 120, Wait 120, Retransmit 5

<span class="c">CORE# show ip ospf interface g0/2 | include Timer</span>
  Timer intervals configured, Hello 10, Dead 40, Wait 40, Retransmit 5

<span class="c">R1# show standby brief</span>
Gi0/0   50   110 P Active  local   192.168.50.3   192.168.50.1</pre>
<div class="note verificar"><p>El formato de las salidas de IOS no tiene fuente en la carpeta: comparalo con el de Packet Tracer.</p></div>`,
    entregables: [
      'Por qué todo el tráfico de la sucursal sale por el 4G aunque la fibra ande.',
      'Cómo corregís la ruta flotante y con qué valor, y cómo comprobás que quedó bien.',
      'Por qué R2 no tiene vecino OSPF y cómo lo corregís.',
      'Ya corregido todo: qué pasa con el tráfico de la LAN si se corta el enlace de R1 a CORE, y qué cambiarías para que el resultado sea mejor.',
      'Qué mirarías desde el SOC para enterarte la próxima vez antes de que llegue la factura.',
    ],
    criterios: [
      'Explico que la estática con distancia 100 le gana a la default de OSPF (110): no flota, se instala siempre.',
      'Corrijo con una distancia mayor a 110 (por ejemplo 200) y compruebo con show ip route que la default vuelve a ser O*E2 (o la que anuncie CORE) por 10.0.1.1.',
      'Identifico que el Hello y el Dead de R2 (30/120) no coinciden con los de CORE (10/40) y que por eso nunca pasan de Init.',
      'Lo corrijo dejando los dos extremos iguales (por ejemplo, no ip ospf hello-interval en R2) y verifico FULL con show ip ospf neighbor.',
      'Explico que si se corta R1–CORE, R1 sigue activo en HSRP (no ve su uplink) y saca el tráfico por el 4G, aunque R2 tenga un camino bueno por CORE.',
      'Propongo seguimiento en R1 que le baje la prioridad por debajo de 100 si se cae Gi0/1, y preempt en R2 para que tome el rol.',
      'Para el SOC nombro algo concreto: alerta por tráfico saliendo por la interfaz de respaldo, por cambio de la ruta por defecto, por vecinos OSPF caídos o por un cambio de activo HSRP.',
    ],
    solucion: `<p><strong>El 4G.</strong> En R1 hay dos candidatas para <code>0.0.0.0/0</code>: la de OSPF (distancia 110) y la estática (100). Mismo prefijo, así que decide la distancia administrativa, y gana la estática. La “flotante” nunca flotó: desde el día que se configuró, todo sale por el 4G. La ruta de OSPF ni aparece en la tabla.</p>
<p><strong>Corrección.</strong> <code>no ip route 0.0.0.0 0.0.0.0 198.51.100.1 100</code> y <code>ip route 0.0.0.0 0.0.0.0 198.51.100.1 200</code>. Con <code>show ip route 0.0.0.0</code> tiene que verse la default de OSPF por 10.0.1.1, con [110/...]. Un <code>tracert</code> desde una PC ahora pasa por 10.0.1.1. Probá también el respaldo: con Gi0/1 apagada, la estática tiene que aparecer.</p>
<p><strong>R2.</strong> Hello 30 y Dead 120 en R2; Hello 10 y Dead 40 en CORE. Esos dos valores tienen que coincidir (RFC 2328 §10.5): cada uno descarta los Hello del otro y nunca pasan de Init. Alguien cambió el Hello en R2 y el Dead se ajustó solo a 4×Hello. Se corrige con <code>no ip ospf hello-interval</code> en Gi0/1 de R2 (o poniendo los mismos valores en los dos extremos), y se verifica con <code>show ip ospf neighbor</code> en FULL. Hasta ahora, R2 no tenía rutas hacia afuera: si R1 se caía, R2 asumía el gateway sin tener por dónde salir.</p>
<p><strong>Si se corta R1–CORE.</strong> R1 pierde el vecino OSPF y la default de OSPF; entra la flotante, así que saca el tráfico por el 4G. HSRP no se entera: R1 sigue vivo en la LAN y sigue activo. Sin embargo, R2 tiene un camino perfecto por CORE. Mejor: en R1, seguimiento de Gi0/1 (o de la default de OSPF) que baje la prioridad de 110 a, por ejemplo, 90, y <code>standby 50 preempt</code> en R2. Así R2 toma la IP virtual y el 4G queda solo para cuando se caen los dos enlaces.</p>
<p><strong>SOC.</strong> Alertar cuando hay tráfico saliendo por la interfaz del 4G (contadores o NetFlow de Gi0/2), cuando cambia la ruta por defecto de un router, cuando un vecino OSPF se cae o no levanta (logs de adyacencia) y cuando cambia el activo HSRP. Cualquiera de esas cuatro alertas habría avisado el primer día.</p>`,
  },
  sources: [
    { title: 'RFC 2281, Cisco Hot Standby Router Protocol (HSRP)', ref: '30-rfc/rfc2281.txt', url: 'https://www.rfc-editor.org/rfc/rfc2281',
      points: ['UDP 1985, 224.0.0.2, TTL 1; hellotime 3 s y holdtime 10 s recomendados.', 'Prioridad con desempate por IP más alta; desalojo solo si está configurado.', 'Estados Initial, Learn, Listen, Speak, Standby y Active (§5.3).', 'MAC virtual 00:00:0c:07:ac:XX y Hello del activo con la MAC virtual (§6.1).', 'Autenticación en texto claro con valor por defecto cisco; §7: el protocolo no provee seguridad.'] },
    { title: 'RFC 5798, VRRP version 3 for IPv4 and IPv6', ref: '30-rfc/rfc5798.txt', url: 'https://www.rfc-editor.org/rfc/rfc5798',
      points: ['Protocolo 112, 224.0.0.18, TTL 255 obligatorio.', 'MAC 00-00-5E-00-01-{VRID} (§7.3).', 'Prioridad 100 por defecto, 255 para el dueño de la dirección; desalojo activado por defecto.', 'Skew_Time y Master_Down_Interval; desempate por IP más alta con igual prioridad (§6.4.3).'] },
    { title: 'The Ultimate PCAP (Johannes Weber)', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Decodificación propia con tshark: cambio de activo HSRPv1 en el grupo 20 a los 10 s del último Hello; cambio de master VRRP a los 3,61 s y recuperación por IP más alta; autenticación cisco y TTL 1 en HSRP; HSRPv2 y GLBP presentes.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['3.4 Interpret the operational status of First Hop Redundancy Protocols (HSRP and VRRP). Solo nombra los temas.'] },
  ],
};
