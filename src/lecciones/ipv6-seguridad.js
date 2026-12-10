// Unidad 4, lección 6 (cierra la unidad, lleva la tarea). Texto propio. Lo que tiene fuente: hop limit 255 y SEND
// (CNP3, RFC 4861), RA y prefijos (RFC 4861, 4862). RA guard (RFC 6105) y sus comandos no están en la carpeta.
export const ipv6Seguridad = {
  id: 'ipv6-seguridad',
  unidad: 4,
  title: 'Rutas estáticas IPv6 y seguridad del primer salto: RA guard',
  keywords: 'ruta estatica ipv6 ipv6 route ::/0 /128 flotante link-local siguiente salto ra falso rogue router advertisement ra guard dhcpv6 guard nd spoofing send dual stack ipv6 activado por defecto seguridad primer salto first hop security',
  tldr: 'Las estáticas IPv6 son como las de IPv4, con un detalle: si el siguiente salto es una link-local, hay que nombrar la interfaz. El riesgo grande de una LAN IPv6 es el Router Advertisement falso: cualquiera puede anunciarse como router. RA guard, en el switch, solo deja pasar RA por los puertos donde hay routers.',
  goals: [
    'Configurar estáticas IPv6 por defecto, de red, de host y flotantes.',
    'Explicar qué puede hacer un RA falso y por qué el hop limit 255 no lo frena.',
    'Explicar qué hace RA guard y dónde se aplica.',
    'Planificar y diagnosticar una migración a dual stack (tarea).',
  ],
  body: `
<h2>El problema</h2>
<p>Una empresa “que no usa IPv6” suele tenerlo prendido en todas sus PC: los sistemas operativos lo traen activo y prefieren IPv6 cuando pueden. Si un equipo de la LAN empieza a mandar Router Advertisements, todas las PC se configuran una dirección con su prefijo y lo toman como router. Nadie configuró nada, y el tráfico ya pasa por otro lado.</p>
<div class="note verificar sin-fuente"><p>Que los sistemas operativos traigan IPv6 activo y lo prefieran no tiene fuente en la carpeta.</p></div>

<h2>Cómo funciona</h2>
<h3>Rutas estáticas IPv6</h3>
<p>Mismas ideas que en la unidad 3: ganan por prefijo más largo, y entre fuentes, por distancia administrativa.</p>
<pre>R1(config)# ipv6 unicast-routing
R1(config)# ipv6 route ::/0 2001:db8:ffff::1                     <span class="c">default, salto global</span>
R1(config)# ipv6 route 2001:db8:acad:2::/64 g0/1 fe80::2          <span class="c">de red, salto link-local + interfaz</span>
R1(config)# ipv6 route 2001:db8:acad:9::53/128 2001:db8:acad:ff::2 <span class="c">de host</span>
R1(config)# ipv6 route ::/0 2001:db8:eeee::1 200                  <span class="c">flotante</span></pre>
<p>Tres detalles propios de IPv6:</p>
<ul>
  <li><code>ipv6 unicast-routing</code> es lo que convierte al equipo en router: sin eso no reenvía IPv6 ni manda RA.</li>
  <li>Un salto <strong>link-local</strong> necesita la interfaz: <code>fe80::2</code> puede existir en cada enlace. Es lo más común, porque los routers se aprenden por link-local (como en OSPFv3).</li>
  <li>Cuidado con la notación: <code>2001:db8:acad:200::/56</code> y <code>2001:db8:acad:2000::/56</code> son prefijos distintos. Un cero que falta a la izquierda de un grupo cambia la red.</li>
</ul>
<div class="note verificar"><p>Sintaxis de <code>ipv6 route</code> a verificar en Packet Tracer.</p></div>

<h3>El RA falso</h3>
<p>Cualquier equipo de la LAN puede mandar un RA. Con eso puede:</p>
<ul>
  <li><strong>Hacerse el router por defecto</strong> y quedar en el medio de todo el tráfico IPv6 que sale de la LAN.</li>
  <li><strong>Anunciar un prefijo</strong>: las PC se arman una dirección más en ese prefijo.</li>
  <li><strong>Matar al router de verdad</strong>, con un RA con su link-local de origen y Router Lifetime 0: “no me uses más como default”.</li>
  <li><strong>Mandar a las PC a DHCPv6</strong> con la bandera M o O, y tener listo un servidor DHCPv6 propio que les dé un DNS falso.</li>
</ul>
<p>No hace falta un atacante: un router hogareño enchufado al revés, o una PC con “compartir conexión” activado, manda RA y produce el mismo efecto.</p>
<p>El <strong>hop limit 255</strong> no ayuda acá: solo garantiza que el RA salió del mismo enlace, y el atacante está en el mismo enlace. NDP tiene una versión con criptografía (SEND), casi sin uso.</p>
<div class="note verificar sin-fuente"><p>El RA con Router Lifetime 0 como ataque, el caso del router hogareño y que SEND casi no se use no tienen fuente en la carpeta; el significado del Router Lifetime 0 sí (RFC 4861).</p></div>

<h3>RA guard</h3>
<p>La defensa está en el <strong>switch</strong>, que sabe en qué puerto hay un router y en cuál una PC. Con RA guard, a cada puerto se le asigna un papel:</p>
<ul>
  <li><strong>host</strong>: los RA que entran por ese puerto se descartan. Todos los puertos de acceso.</li>
  <li><strong>router</strong>: los RA pasan. Solo los puertos donde hay routers de verdad (o el trunk hacia ellos).</li>
</ul>
<p>Es la misma lógica que DHCP snooping en IPv4 (unidad 6): puertos de confianza y puertos que no. Hay hermanos para lo demás: <strong>DHCPv6 guard</strong> (servidores DHCPv6 solo en puertos de confianza) y la inspección de NDP, que compara cada NA con lo que el switch ya aprendió.</p>
<div class="note verificar"><p>RA guard (RFC 6105), DHCPv6 guard, la inspección de NDP y sus comandos no tienen fuente en la carpeta; están en el temario CCNA (4.7.d). Verificar en Packet Tracer, que puede no soportarlos.</p></div>
<pre>SW1(config)# ipv6 nd raguard policy HOSTS
SW1(config-nd-raguard)# device-role host
SW1(config)# ipv6 nd raguard policy ROUTERS
SW1(config-nd-raguard)# device-role router
SW1(config)# interface range g1/0/1 - 44
SW1(config-if-range)# ipv6 nd raguard attach-policy HOSTS
SW1(config)# interface g1/0/48
SW1(config-if)# ipv6 nd raguard attach-policy ROUTERS</pre>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>RA que no deberían existir.</strong> En una LAN, los RA tienen que venir siempre de las mismas link-local y MAC (los routers). Un RA de otro origen, un prefijo que no está en el plan o un Router Lifetime 0 son alertas. En Wireshark: <code>icmpv6.type == 134</code>.</li>
  <li><strong>IPv6 en la red “solo IPv4”.</strong> Si la red no usa IPv6, cualquier RA es sospechoso. Y los controles (firewall, proxy, IDS) tienen que mirar IPv6 igual, porque las PC lo hablan.</li>
  <li><strong>DNS por DHCPv6.</strong> Un servidor DHCPv6 que nadie instaló puede cambiar el DNS de todas las PC sin tocar IPv4.</li>
</ul>

<h2>Para leer más</h2>
<p>RFC 4861 define el RA, el Router Lifetime y la validación con hop limit 255; CNP3 explica ese truco y nombra SEND (RFC 3971) como la forma de asegurar NDP. RA guard es RFC 6105, que no está en la carpeta. El temario CCNA v2.0 pide estáticas IPv6 (3.2) y RA guard (4.7.d).</p>
`,
  quiz: [
    { q: '<code>ipv6 route 2001:db8:acad:2::/64 fe80::2</code> no funciona. ¿Qué le falta?', o: ['La distancia administrativa', 'La interfaz de salida: el salto es link-local', 'El /128', 'ipv6 enable'], a: 1,
      e: 'fe80::2 puede existir en cualquier enlace del router.' },
    { q: 'Un equipo de usuario manda RA con un prefijo propio. ¿Qué pasa en las PC con SLAAC?', o: ['Nada', 'Se arman una dirección en ese prefijo y pueden tomarlo como router por defecto', 'Se desconectan', 'Pierden IPv4'], a: 1,
      e: 'SLAAC confía en cualquier RA que llegue con hop limit 255.' },
    { q: '¿Por qué el hop limit 255 de NDP no frena un RA falso?', o: ['Porque el atacante lo cambia a 254', 'Porque solo prueba que el RA salió del mismo enlace, y el atacante está en el enlace', 'Porque RA no usa hop limit', 'Sí lo frena'], a: 1,
      e: 'Protege contra lo que viene de afuera, no contra el vecino.' },
    { q: '¿Dónde se aplica RA guard?', o: ['En el router', 'En los puertos de acceso del switch', 'En las PC', 'En el servidor DHCPv6'], a: 1,
      e: 'El switch sabe qué hay en cada puerto: los de usuarios no deberían mandar RA.' },
    { q: 'Un RA llega con la link-local del router de verdad y Router Lifetime 0. ¿Qué efecto tiene?', o: ['Las PC renuevan el prefijo', 'Las PC dejan de usar ese router como default', 'El router se reinicia', 'Ninguno'], a: 1,
      e: 'Lifetime 0 significa “no me uses como default”: quien lo falsifica corta la salida.' },
    { q: '<code>2001:db8:acad:200::/56</code> y <code>2001:db8:acad:2000::/56</code>, ¿son el mismo prefijo?', o: ['Sí', 'No: el cuarto grupo es 0200 en uno y 2000 en el otro', 'Solo en IOS', 'Depende de la máscara'], a: 1,
      e: 'Los ceros que se sacan son los de la izquierda del grupo.' },
  ],
  tarea: {
    titulo: 'Dual stack en tres sedes (y el piloto que salió raro)',
    escenario: `<p>Una empresa tiene tres sedes: Central, Norte y Sur. Hoy todo es IPv4. El proveedor le asignó <code>2001:db8:4a00::/48</code>. En cada sede hay las mismas VLAN: 10 (usuarios), 20 (telefonía), 30 (servidores) y 99 (gestión). Norte y Sur se conectan a Central por enlaces punto a punto; no hay protocolo de ruteo, todo es estático. Te piden el plan de IPv6.</p>
<p>Mientras tanto, ya hicieron un piloto en Norte (VLAN 10) y en Sur, y hay dos quejas:</p>
<pre><span class="c">PC-N07 (Norte, VLAN 10)&gt; ipconfig</span>
   Dirección IPv6 . . . . : 2001:db8:4a00:2010:5a1f:d2ff:fe31:9c07
   Dirección IPv6 . . . . : fd00:bad:1:0:5a1f:d2ff:fe31:9c07
   Puerta de enlace . . . : fe80::1%12
                            fe80::8e3b:adff:fe12:3456%12

<span class="c">SW-NORTE# (log)</span>
   RA recibido en Gi1/0/14 desde fe80::8e3b:adff:fe12:3456, prefijo fd00:bad:1::/64

<span class="c">R-SUR# show running-config | include ipv6 route</span>
   ipv6 route ::/0 2001:db8:4a00:f03::1
   ipv6 route 2001:db8:4a00:200::/52 2001:db8:4a00:f03::1

<span class="c">R-CENTRAL# show running-config | include ipv6 route</span>
   ipv6 route 2001:db8:4a00:2000::/52 2001:db8:4a00:f02::2
   ipv6 route 2001:db8:4a00:3000::/52 2001:db8:4a00:f02::2

<span class="c">PC de Sur&gt; ping 2001:db8:4a00:2010::1</span>
   Tiempo de espera agotado para esta solicitud.  (x4)

<span class="c">R-CENTRAL# traceroute 2001:db8:4a00:3010::1</span>
   1 2001:db8:4a00:f02::2
   2 2001:db8:4a00:f02::1
   3 2001:db8:4a00:f02::2
   4 2001:db8:4a00:f02::1
   ...</pre>
<div class="note verificar"><p>El formato de las salidas no tiene fuente en la carpeta: es ilustrativo.</p></div>`,
    entregables: [
      'Un plan de prefijos /64 para las tres sedes, sus VLAN y los enlaces, con una regla que se pueda leer en la dirección (qué dígito es la sede, cuál la VLAN) y un resumen por sede.',
      'Una convención para las direcciones de los routers (global y link-local) y qué método de configuración (SLAAC, SLAAC + DHCPv6 sin estado, DHCPv6 con estado o fijo) usa cada VLAN, con el porqué.',
      'Las rutas estáticas IPv6 de Central, Norte y Sur.',
      'Qué está pasando con PC-N07 y qué hacés ahora y para que no se repita.',
      'Por qué Sur no llega a Norte y cómo lo corregís (y por qué igual había algo de conectividad).',
    ],
    criterios: [
      'Cada VLAN de cada sede tiene su /64, y la regla es legible: por ejemplo, cuarto grupo = sede (un dígito) + VLAN (tres dígitos), como 2001:db8:4a00:2010::/64 para Norte VLAN 10.',
      'Cada sede queda en un bloque que se puede resumir con una sola ruta (por ejemplo, un /52 por sede: 2001:db8:4a00:2000::/52 para Norte), y los enlaces en un bloque aparte.',
      'Los routers usan direcciones fáciles (::1 en cada VLAN) y link-local fijas (fe80::1); servidores y gestión con direcciones fijas; usuarios con SLAAC (+ DHCPv6 sin estado si hace falta DNS), con una razón para cada elección.',
      'Las estáticas: Norte y Sur con una default hacia Central; Central con un resumen por sede hacia cada enlace; los saltos link-local, con interfaz.',
      'Identifico un RA falso desde un puerto de usuario (Gi1/0/14): PC-N07 tiene una dirección en fd00:bad:1::/64 y un segundo gateway que no es el router.',
      'Propongo desconectar o revisar el equipo de Gi1/0/14 y aplicar RA guard (rol host en todos los puertos de acceso, rol router solo hacia el router), y alertar por RA de orígenes nuevos.',
      'Encuentro que Central manda el bloque de Sur (…:3000::/52) al enlace de Norte (f02::2): la respuesta de Norte rebota entre Central y Norte hasta agotar el hop limit. La corrijo hacia f03::2. Y noto que la ruta de Sur a …:200::/52 está mal escrita (cuarto grupo 0200, no 2000) pero sobra: Sur ya tiene una default.',
    ],
    solucion: `<p><strong>Plan.</strong> Con un /48, el cuarto grupo entero es el ID de subred. Una regla legible: primer dígito = sede (1 Central, 2 Norte, 3 Sur, 0 infraestructura), los otros tres = número de VLAN escrito tal cual. Norte VLAN 10 = <code>2001:db8:4a00:2010::/64</code>, Sur VLAN 99 = <code>2001:db8:4a00:3099::/64</code>. Cada sede queda en un /52 (<code>…:1000::/52</code>, <code>…:2000::/52</code>, <code>…:3000::/52</code>) con 4096 subredes para crecer. Los enlaces, en <code>2001:db8:4a00:f00::/56</code>: <code>…:f02::/64</code> para Central–Norte, <code>…:f03::/64</code> para Central–Sur. Escribir el número de VLAN en decimal dentro de un campo hexadecimal desperdicia combinaciones (nunca se usa <code>a</code> a <code>f</code> ahí), pero se lee sin pensar, y hay de sobra.</p>
<p><strong>Direcciones y métodos.</strong> Router: <code>::1</code> en cada VLAN y <code>fe80::1</code> como link-local en todas sus interfaces de LAN: las PC ven siempre el mismo gateway. Usuarios: SLAAC, más DHCPv6 sin estado (bandera O) para el DNS. Telefonía: igual que usuarios, salvo que los teléfonos necesiten algo más por DHCPv6. Servidores y gestión: direcciones fijas (<code>::10</code>, <code>::11</code>…), porque van en el DNS, en reglas de firewall y en la documentación. DHCPv6 con estado solo si hace falta un registro de quién tuvo cada dirección.</p>
<p><strong>Estáticas.</strong> Norte: <code>ipv6 route ::/0 2001:db8:4a00:f02::1</code>. Sur: <code>ipv6 route ::/0 2001:db8:4a00:f03::1</code>. Central: <code>ipv6 route 2001:db8:4a00:2000::/52 2001:db8:4a00:f02::2</code>, <code>ipv6 route 2001:db8:4a00:3000::/52 2001:db8:4a00:f03::2</code>, más su default a Internet. Con saltos link-local, cada una lleva la interfaz.</p>
<p><strong>PC-N07.</strong> Tiene dos direcciones y dos gateways: la de su VLAN (correcta, por <code>fe80::1</code>) y otra en <code>fd00:bad:1::/64</code> por <code>fe80::8e3b:adff:fe12:3456</code>. El switch registró un RA desde Gi1/0/14, un puerto de usuario: hay algo mandando RA (un router hogareño, una PC compartiendo conexión o un atacante). Parte del tráfico de las PC puede estar yendo a ese equipo. Ahora: apagar o revisar Gi1/0/14 y encontrar el equipo (su link-local trae la MAC adentro: <code>8c:3b:ad:12:34:56</code>, con el bit U/L vuelto a invertir). Para siempre: RA guard con rol host en todos los puertos de acceso y rol router solo hacia el router; alerta por RA con origen o prefijo fuera del plan.</p>
<p><strong>Sur.</strong> El ping sale bien: Sur lo manda por su default a Central, y Central, por su ruta a <code>…:2000::/52</code>, a Norte. La respuesta de Norte vuelve a Central por la default de Norte, y ahí está el error: Central manda <code>…:3000::/52</code> (Sur) a <code>f02::2</code>, que es Norte. Norte se lo devuelve a Central por su default, Central otra vez a Norte, y así hasta que el hop limit llega a 0. El aviso de Time Exceeded también va dirigido a Sur, así que entra en el mismo bucle: la PC no recibe nada. El traceroute desde Central lo muestra: los saltos alternan entre Norte (<code>f02::2</code>) y Central (<code>f02::1</code>). Se corrige con <code>ipv6 route 2001:db8:4a00:3000::/52 2001:db8:4a00:f03::2</code> (y <code>no</code> de la vieja). Aparte, la segunda ruta de Sur tiene un error de notación: <code>2001:db8:4a00:200::/52</code> es el cuarto grupo <code>0200</code>, no <code>2000</code>, así que no cubre Norte. No causa el problema, porque Sur tiene una default, pero confunde a quien la lea: se borra.</p>`,
  },
  sources: [
    { title: 'RFC 4861, Neighbor Discovery for IPv6', ref: '30-rfc/rfc4861.txt', url: 'https://www.rfc-editor.org/rfc/rfc4861',
      points: ['§4.2: Router Lifetime (0 = no usar como router por defecto), banderas M y O, opción de prefijo.', '§6.1.2: validación del RA con hop limit 255.'] },
    { title: 'RFC 4862, IPv6 Stateless Address Autoconfiguration', ref: '30-rfc/rfc4862.txt', url: 'https://www.rfc-editor.org/rfc/rfc4862',
      points: ['§5.5.3: cualquier RA válido con la bandera A genera una dirección.'] },
    { title: 'O. Bonaventure, CNP3, Interactions between IPv6 and the datalink layer', ref: '10-libros/cnp3-bonaventure/protocols_ipv6.md', url: 'https://www.computer-networking.info/',
      points: ['El hop limit 255 como chequeo de que el RA es del enlace y sus límites; SEND (RFC 3971) y CGA.', 'Licencia CC BY-SA 3.0.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['3.2 Troubleshoot IPv4 and IPv6 static routing; 4.7.d RA guard. Solo nombra los temas.'] },
  ],
};
