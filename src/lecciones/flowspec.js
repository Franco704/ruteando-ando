// Unidad 9, lección 6 (cierra la unidad y lleva la tarea). Day One: Deploying BGP FlowSpec (J. Ryburn, Juniper Networks
// Books): solo resumido y enlazado; RFC 5575 no está en la carpeta (y RFC 8955 lo reemplazó). Mitigaciones previas:
// ruta de descarte estática, filtros, D/RTBH (RFC 3882) y S/RTBH (RFC 5635), contadas según el libro. Tarea propia.
export const flowspec = {
  id: 'flowspec',
  unidad: 9,
  title: 'BGP para mitigar DDoS: RTBH y FlowSpec',
  keywords: 'ddos denegacion de servicio mitigacion blackhole rtbh remote triggered black hole d/rtbh s/rtbh ruta de descarte discard null0 urpf flowspec flow specification nlri traffic-rate redirect traffic-marking comunidad extendida centro de limpieza scrubbing netflow sflow ipfix deteccion proveedor cliente',
  tldr: 'Cuando un DDoS llena el enlace, filtrar en tu propio firewall ya no sirve: hay que frenarlo antes, en el proveedor. BGP ya conecta a cliente y proveedor, así que se usa para pedirlo. RTBH descarta todo el tráfico hacia la IP atacada (el ataque “gana”, pero el resto de la red respira). FlowSpec manda la descripción del ataque (destino, protocolo, puerto, tamaño) y una acción (descartar, limitar, desviar, marcar), y el proveedor lo convierte en un filtro en todos sus bordes.',
  goals: [
    'Explicar por qué un DDoS volumétrico se mitiga en el proveedor y no en el cliente.',
    'Comparar ruta de descarte, filtros manuales, RTBH y FlowSpec.',
    'Leer una regla FlowSpec: componentes de coincidencia y acción.',
    'Nombrar los controles que evitan que FlowSpec se use para atacar.',
  ],
  body: `
<h2>El problema</h2>
<p>Tu enlace con el proveedor es de 1 Gb/s y te llegan 10 Gb/s de respuestas DNS hacia tu servidor web. El firewall de tu borde puede descartarlas todas, pero no sirve: el enlace ya está lleno antes de llegar a él, y el tráfico legítimo no entra. Un ataque volumétrico solo se frena <strong>antes</strong> del cuello de botella, en la red del proveedor. La pregunta es cómo pedírselo rápido, en medio del ataque, sin llamar al centro de operaciones y esperar.</p>

<h2>Cómo funciona</h2>
<h3>Antes de FlowSpec</h3>
<p>El libro Day One de Juniper repasa lo que se hacía (y en muchas redes se sigue haciendo):</p>
<div class="table-wrap"><table>
  <tr><th>Método</th><th>Cómo</th><th>Problema</th></tr>
  <tr><td>Ruta de descarte estática</td><td>El cliente llama; el proveedor pone a mano una ruta <code>/32</code> a la víctima con descarte en todos sus bordes.</td><td>Manual en los dos lados, y “completa” el ataque: la víctima queda inalcanzable. Alguien tiene que acordarse de sacarla.</td></tr>
  <tr><td>Filtros manuales</td><td>El proveedor escribe un filtro en cada borde: por ejemplo, UDP desde el puerto 53 con cierto tamaño.</td><td>Fino, pero lento y difícil de mantener a escala.</td></tr>
  <tr><td><strong>D/RTBH</strong> (RFC 3882)</td><td>El proveedor deja preparada en todos sus routers una ruta de descarte. Durante el ataque, el cliente anuncia por BGP la IP atacada con una community acordada, que cambia el NEXT_HOP hacia ese descarte.</td><td>Rápido y sin llamadas, pero igual completa el ataque, y el cliente tiene que conocer la community del proveedor.</td></tr>
  <tr><td><strong>S/RTBH</strong> (RFC 5635)</td><td>Lo mismo con la dirección de <em>origen</em> del ataque, combinado con uRPF en los bordes: se descarta lo que viene desde ahí.</td><td>Sirve con pocos orígenes; un DDoS distribuido tiene miles.</td></tr>
</table></div>

<h3>FlowSpec</h3>
<p>BGP FlowSpec (RFC 5575, de 2009) usa la sesión BGP que ya existe entre cliente y proveedor para mandar <strong>una descripción del tráfico</strong> en lugar de un prefijo. Se habilita de antemano como otra familia de direcciones (AFI/SAFI 1/133 para unicast) y, durante un ataque, el cliente anuncia una regla que el proveedor convierte automáticamente en un filtro en todos sus routers de borde. Combina la precisión de un filtro con la automatización de RTBH.</p>
<p><strong>Qué coincide</strong>: componentes numerados, que tienen que ir en orden. Los de RFC 5575:</p>
<div class="table-wrap"><table>
  <tr><th>Tipo</th><th>Componente</th><th>Tipo</th><th>Componente</th></tr>
  <tr><td>1</td><td>Prefijo de destino</td><td>7</td><td>Tipo ICMP</td></tr>
  <tr><td>2</td><td>Prefijo de origen</td><td>8</td><td>Código ICMP</td></tr>
  <tr><td>3</td><td>Protocolo IP</td><td>9</td><td>Flags TCP</td></tr>
  <tr><td>4</td><td>Puerto (origen o destino)</td><td>10</td><td>Largo del paquete</td></tr>
  <tr><td>5</td><td>Puerto de destino</td><td>11</td><td>DSCP</td></tr>
  <tr><td>6</td><td>Puerto de origen</td><td>12</td><td>Fragmentación</td></tr>
</table></div>
<p><strong>Qué se hace</strong>: va como community extendida en la misma ruta.</p>
<ul>
  <li><strong>traffic-rate</strong>: limitar a tantos bytes por segundo. Con <strong>0</strong>, descartar todo lo que coincide.</li>
  <li><strong>traffic-action</strong>: por ejemplo, muestrear el tráfico para estudiar el ataque.</li>
  <li><strong>redirect</strong>: desviarlo a otra tabla de rutas (una VRF), por ejemplo hacia un <strong>centro de limpieza</strong> que separa lo legítimo de lo malo y devuelve lo limpio.</li>
  <li><strong>traffic-marking</strong>: cambiar el DSCP, para que se descarte primero cuando haya congestión sin descartarlo siempre.</li>
</ul>
<p>El ejemplo del libro, en palabras: “destino <code>203.0.113.1/32</code>, protocolo 17 (UDP), puerto de origen 53 → traffic-rate 0”. Se descartan las respuestas DNS del reflejo, y el resto del tráfico hacia el servidor sigue pasando. Si varias reglas coinciden con un paquete, el orden lo da una comparación determinística de sus componentes, para que todos los routers apliquen lo mismo.</p>

<h3>Que no se use para atacar</h3>
<p>Una regla FlowSpec es un filtro en la red de otro: mal controlada, es un DoS en sí misma. Por eso:</p>
<ul>
  <li><strong>Validación</strong>: una regla solo es aceptable si quien la manda es el mismo que origina la mejor ruta unicast hacia el prefijo de destino, y no hay rutas más específicas de otro vecino. Dicho simple: solo podés pedir filtros para tu propio espacio de direcciones.</li>
  <li><strong>Filtros de entrada</strong>, como con cualquier ruta: qué prefijos de destino se aceptan del cliente.</li>
  <li><strong>Máximo de prefijos</strong> para la familia FlowSpec: las reglas y los filtros que generan son un recurso finito del router. El libro pone un máximo de 1 regla por cliente en su ejemplo.</li>
</ul>

<h3>Detectar para mitigar</h3>
<p>Nada de esto arranca solo: alguien tiene que ver el ataque. El libro nombra las fuentes habituales: contadores por SNMP y datos de flujo por NetFlow, sFlow o IPFIX, que muestran de golpe un pico de bytes hacia un destino desde un puerto de origen. Con eso se arma la regla.</p>
<div class="note verificar sin-fuente"><p>RFC 5575 no está en la carpeta y fue reemplazado por RFC 8955 (2020), que tampoco está: la lista de componentes y acciones sale del libro Day One, que es de 2015. La lista vigente está en el registro de IANA que el libro enlaza.</p></div>

<h2>La captura</h2>
<p>En <code>bgp.pcap</code> no hay FlowSpec (es un router viejo, sin capacidades en el OPEN). Lo que sí se puede ver es dónde aparecería: una sesión que soporta FlowSpec lo anuncia en el OPEN como capacidad multiprotocolo (AFI 1, SAFI 133), y las reglas viajan en UPDATE con atributos MP_REACH_NLRI y la acción como community extendida. En Wireshark, el filtro sería <code>bgp.update.path_attribute.mp_reach_nlri.safi == 133</code>.</p>
<div class="note verificar sin-fuente"><p>No hay captura de FlowSpec en la carpeta; el nombre del campo de Wireshark está tomado de su lista de campos, sin una traza para probarlo.</p></div>

<h2>Comandos</h2>
<p>La configuración depende mucho del equipo, y el libro la muestra en Junos. Del lado del proveedor, la idea es la misma en cualquier marca: habilitar la familia FlowSpec en la sesión del cliente, ponerle un máximo de prefijos y una política que solo acepte destinos dentro de los prefijos del cliente. Del lado del cliente, alcanza con poder anunciar la regla (desde un router o desde el sistema de detección).</p>
<div class="note verificar sin-fuente"><p>No hay en la carpeta sintaxis de FlowSpec para FRR ni IOS; la de Junos está en el libro y no se copia.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>El plan de DDoS se hace antes.</strong> Saber si tu proveedor ofrece RTBH o FlowSpec, qué community usa, quién puede activarlo y cómo se pide fuera de horario. Durante el ataque no es momento de leer contratos.</li>
  <li><strong>Mitigar también es decidir qué perder.</strong> RTBH sacrifica la IP atacada para salvar el resto; FlowSpec permite sacrificar solo el tráfico del ataque. En el informe del incidente queda qué se decidió y por qué.</li>
  <li><strong>Las reglas se sacan.</strong> Una ruta de descarte o una regla FlowSpec olvidada sigue descartando tráfico legítimo semanas después. Toda mitigación lleva fecha de revisión.</li>
</ul>

<h2>RFC y repaso</h2>
<ul>
  <li>RFC 5575 (FlowSpec), 3882 (D/RTBH) y 5635 (S/RTBH) se conocen por el libro; ninguno está en la carpeta. Para la versión vigente de FlowSpec, <a href="https://www.rfc-editor.org/rfc/rfc8955" target="_blank" rel="noopener">RFC 8955</a>.</li>
  <li><a href="https://www.juniper.net/dayone" target="_blank" rel="noopener">Day One: Deploying BGP FlowSpec</a> (Juniper): capítulos 1 y 2 para la idea; 4 a 6 para ver la mitigación entre dominios, dentro de un dominio y con centro de limpieza.</li>
  <li>La tarea de abajo junta toda la unidad: política de un AS multihomed, de punta a punta.</li>
</ul>
`,
  quiz: [
    { q: '¿Por qué un DDoS volumétrico no se frena en el firewall propio?', o: ['Porque el firewall no ve UDP', 'Porque el enlace se llena antes de llegar al firewall', 'Porque BGP lo impide', 'Sí se frena'], a: 1,
      e: 'Hay que descartar antes del cuello de botella: en el proveedor.' },
    { q: 'Con D/RTBH, ¿qué le pasa a la IP atacada?', o: ['Sigue andando normal', 'Queda inalcanzable: se descarta todo lo que va hacia ella', 'Se cambia de dirección', 'Se limpia el tráfico'], a: 1,
      e: 'Por eso se dice que completa el ataque: salva al resto de la red.' },
    { q: 'Una regla FlowSpec con traffic-rate 0, ¿qué hace?', o: ['Nada', 'Descarta todo el tráfico que coincide', 'Lo deja pasar sin límite', 'Lo desvía'], a: 1,
      e: 'Un límite de 0 bytes por segundo es descartar.' },
    { q: 'Ataque de reflejo DNS contra 203.0.113.10. ¿Qué regla es más precisa?', o: ['Descartar todo hacia 203.0.113.10', 'Destino 203.0.113.10/32, protocolo UDP, puerto de origen 53 → descartar', 'Descartar todo UDP', 'Descartar el puerto 80'], a: 1,
      e: 'El resto del tráfico hacia el servidor sigue pasando.' },
    { q: '¿Para qué sirve la acción redirect?', o: ['Para cambiar el MED', 'Para desviar el tráfico que coincide a otra tabla (VRF), por ejemplo un centro de limpieza', 'Para borrar la ruta', 'Para cerrar la sesión'], a: 1,
      e: 'El centro de limpieza devuelve el tráfico legítimo.' },
    { q: '¿Qué evita que un cliente use FlowSpec para filtrar el tráfico de otro?', o: ['Nada', 'La validación: la regla tiene que venir de quien origina la mejor ruta al destino, más filtros y máximo de prefijos', 'El Hold Time', 'El TTL'], a: 1,
      e: 'Solo podés pedir filtros para tu propio espacio de direcciones.' },
  ],
  tarea: {
    titulo: 'La política BGP de una PyME con dos proveedores',
    escenario: `<p>Trabajás en una empresa que acaba de conseguir número de AS propio y un bloque de direcciones. Te piden diseñar la política BGP de punta a punta.</p>
<ul>
  <li>Empresa: <strong>AS 64500</strong>, bloque <code>203.0.113.0/24</code>. El servidor web público es <code>203.0.113.10</code>; adentro se usa <code>10.20.0.0/16</code> con OSPF.</li>
  <li><strong>Proveedor A</strong>: AS 64501, fibra de 1 Gb/s, vecino <code>198.51.100.1</code> (tu lado <code>198.51.100.2</code>). Ofrece tabla completa o solo ruta por defecto, a elección. Ofrece FlowSpec en la sesión, y RTBH con la community <code>64501:666</code>.</li>
  <li><strong>Proveedor B</strong>: AS 64502, radioenlace de 100 Mb/s, vecino <code>192.0.2.1</code> (tu lado <code>192.0.2.2</code>). Solo ruta por defecto. No ofrece mitigación.</li>
  <li>Un solo router de borde, <code>r1</code>, tiene las dos sesiones.</li>
</ul>
<p>Requisitos de la dirección: que el tráfico entre y salga por A mientras A ande, que B sea respaldo automático, que la empresa nunca lleve tráfico entre A y B, y tener un plan si el servidor web sufre un DDoS.</p>`,
    entregables: [
      'Filtros de entrada y de salida para cada proveedor, como lista o en sintaxis de FRR.',
      'Cómo lográs que el tráfico salga por A y cómo intentás que entre por A, y qué tan seguro es cada mecanismo.',
      'La protección de las dos sesiones.',
      'El ROA que pedirías al registro regional (prefijo, largo máximo, AS) y por qué ese largo máximo.',
      'Qué pasa, paso a paso, cuando se cae la fibra de A, y cuando vuelve.',
      'El plan ante un DDoS de 5 Gb/s de respuestas DNS (UDP desde el puerto 53) contra 203.0.113.10: qué le mandás a A, por qué así y qué no harías.',
    ],
    criterios: [
      'Salida a los dos proveedores: solo 203.0.113.0/24, con lista explícita (nunca redistribuyo OSPF). Así no puedo volverme tránsito.',
      'Entrada: de B solo 0.0.0.0/0; de A, o solo la por defecto, o tabla completa sin especiales, sin demasiado específicos, sin mi propio prefijo, con máximo de prefijos.',
      'Salida por A con LOCAL_PREF más alta para lo que viene de A. Entrada por A solo influida: prepending hacia B (o MED no sirve, porque son AS distintos), y lo digo.',
      'Sesiones: ACL al 179, GTSM y TCP-AO o MD5 si el proveedor lo soporta.',
      'ROA 203.0.113.0/24, largo máximo 24, AS 64500. Justifico que un largo máximo mayor permitiría anunciar más específicos con mi AS falsificado como origen.',
      'Caída de A: se cae la sesión (Hold Time o la interfaz), se retiran sus rutas, queda la por defecto de B; afuera, solo queda el camino por B. Al volver, la LOCAL_PREF devuelve la salida a A.',
      'DDoS: FlowSpec hacia A con destino 203.0.113.10/32, UDP, puerto de origen 53, traffic-rate 0; RTBH solo si FlowSpec no alcanza, sabiendo que el servidor queda inalcanzable. Explico que filtrar en r1 no sirve, y que por B no hay mitigación.',
    ],
    solucion: `<p><strong>1. Filtros.</strong></p>
<pre>ip prefix-list MIOS seq 5 permit 203.0.113.0/24
ip prefix-list POR-DEFECTO seq 5 permit 0.0.0.0/0
router bgp 64500
 neighbor 198.51.100.1 remote-as 64501
 neighbor 192.0.2.1 remote-as 64502
 address-family ipv4 unicast
  network 203.0.113.0/24
  neighbor 198.51.100.1 prefix-list MIOS out
  neighbor 192.0.2.1    prefix-list MIOS out
  neighbor 198.51.100.1 prefix-list POR-DEFECTO in
  neighbor 192.0.2.1    prefix-list POR-DEFECTO in
  neighbor 198.51.100.1 maximum-prefix 10
  neighbor 192.0.2.1    maximum-prefix 10</pre>
<p>El <code>network</code> necesita que <code>203.0.113.0/24</code> exista en la tabla de rutas (por ejemplo, una ruta estática a descarte); así se origina de forma estática, como recomienda CNP3. Pedir solo la ruta por defecto a los dos es lo más simple para una red hoja con un solo router. Si se pide la tabla completa a A, el filtro de entrada deja de ser una línea: se descartan prefijos especiales, más largos que /24, el propio <code>203.0.113.0/24</code> y caminos con AS privados, y el máximo pasa a ser algo más que la tabla de Internet (RFC 7454 §6.3.1 y §8).</p>
<p><strong>2. Preferencias.</strong> Salida: un route-map de entrada en la sesión de A con <code>set local-preference 200</code> (B queda en 100). Con solo ruta por defecto, las dos por defecto compiten y gana la de A. Es seguro: lo decido yo. Entrada: <code>set as-path prepend 64500 64500</code> en la salida hacia B. Es una sugerencia: si algún AS de Internet le da más LOCAL_PREF a lo que aprende de B (porque B es su cliente, por ejemplo), va a entrar por B igual. El MED no sirve acá porque solo se compara entre rutas del mismo AS vecino, y A y B son distintos.</p>
<p><strong>3. Sesiones.</strong> ACL en r1 que solo deja llegar al 179 desde 198.51.100.1 y 192.0.2.1. GTSM (<code>ttl-security hops 1</code>) en las dos, porque son vecinos directos. TCP-AO, o MD5 si es lo que soporta cada proveedor, con claves distintas por sesión.</p>
<p><strong>4. ROA.</strong> 203.0.113.0/24, largo máximo 24, AS 64500. Con largo máximo 25 o más, alguien podría anunciar un /25 con origen 64500 falsificado al final del camino y salir Valid, ganándole al /24 por coincidencia más larga. Si un día hace falta anunciar más específicos, se agrega un ROA para eso antes de anunciarlo.</p>
<p><strong>5. Caída de A.</strong> La interfaz cae (o vence el Hold Time): la sesión se cierra, r1 borra las rutas de A y queda la por defecto de B, que ahora es la mejor. A retira 203.0.113.0/24 hacia el resto de Internet, y solo queda el camino por B (el alargado: es el único). El tráfico va por la radio de 100 Mb/s: hay que avisar que va a andar lento. Al volver A, se reabre la sesión (OPEN, KEEPALIVE, UPDATE), vuelve la por defecto con LOCAL_PREF 200 y la salida pasa a A; la entrada vuelve a A a medida que Internet ve otra vez el camino corto.</p>
<p><strong>6. DDoS.</strong> 5 Gb/s no entran en el enlace de 1 Gb/s: filtrar en r1 no sirve. Se manda a A una regla FlowSpec: destino 203.0.113.10/32, protocolo 17, puerto de origen 53, acción traffic-rate 0. A la valida (203.0.113.0/24 es mío), la convierte en filtro en sus bordes y el resto del tráfico hacia el web sigue entrando. Si el ataque cambia de forma y no se puede describir, el último recurso es RTBH: anunciar 203.0.113.10/32 a A con la community 64501:666 (agregarlo a la lista de salida solo hacia A y solo con esa community), sabiendo que el servidor queda inalcanzable por A. Por B no hay mitigación: si el atacante empuja tráfico por B, ese enlace se llena; lo dejo escrito como riesgo. Y al terminar, se sacan las reglas.</p>`,
  },
  sources: [
    { title: 'J. Ryburn, Day One: Deploying BGP FlowSpec (Juniper Networks Books)', ref: '60-semisenior/bgp-mpls/dayone-bgp-flowspec.md', url: 'https://www.juniper.net/dayone',
      points: ['Cap. 1: rutas de descarte, filtros, D/RTBH (RFC 3882) y S/RTBH (RFC 5635). Cap. 2: AFI/SAFI 1/133, componentes 1 a 12, acciones traffic-rate, traffic-action, redirect y traffic-marking, orden de reglas, validación. Cap. 3: detección con SNMP, NetFlow, sFlow e IPFIX. Prácticas: máximo de prefijos y política de entrada.', 'Solo resumido con palabras propias y enlazado; no se copian configuraciones.'] },
    { title: 'RFC 7454, BGP Operations and Security', ref: '30-rfc/rfc7454.txt', url: 'https://www.rfc-editor.org/rfc/rfc7454',
      points: ['Para la tarea: §4, §5, §6.3 y §8.'] },
    { title: 'RFC 6811, BGP Prefix Origin Validation', ref: '30-rfc/rfc6811.txt', url: 'https://www.rfc-editor.org/rfc/rfc6811',
      points: ['Para la tarea: el ROA y el largo máximo.'] },
    { title: 'O. Bonaventure, Computer Networking: Principles, Protocols and Practice', ref: '10-libros/cnp3-bonaventure/protocols_bgp.md', url: 'https://www.computer-networking.info/',
      points: ['Para la tarea: originar estáticamente y LOCAL_PREF para enlace principal y de respaldo. CC BY-SA 3.0.'] },
  ],
};
