// Unidad 11, lección 1. Cisco, Campus LAN and Wireless LAN Design Guide (2020): modelo jerárquico, acceso (mGig, PoE,
// sobresuscripción, stacks, encolado del uplink), distribución (dos y tres capas, núcleo colapsado), núcleo (N·2 contra
// N·(N−1)/2), opciones de diseño (capa 2 tradicional, acceso ruteado, distribución simplificada, SD-Access, EVPN) y
// buenas prácticas de seguridad del acceso. Solo resumida con palabras propias (© Cisco). Sin captura propia: el diseño
// no se ve en un paquete; la lección se apoya en los cálculos de la guía.
export const campus = {
  id: 'campus',
  unidad: 11,
  title: 'Diseño de campus: acceso, distribución y núcleo',
  keywords: 'diseño jerarquico campus lan acceso distribucion nucleo core collapsed core nucleo colapsado dos capas tres capas modular sobresuscripcion oversubscription uplink mgig poe idf stack stackwise virtual mec etherchannel acceso ruteado capa 3 sd-access evpn vxlan dominio de falla stp fhrp sumarizacion',
  tldr: 'Un campus se diseña en capas: el acceso conecta personas y equipos, la distribución junta el acceso de cada edificio y separa la capa 2 de la capa 3, y el núcleo une distribuciones y nada más. Las capas limitan hasta dónde llega una falla o un cambio, y se repiten como bloques. Lo que más se calcula es la sobresuscripción: cuánto ancho de banda del acceso puede querer pasar por cada uplink.',
  goals: [
    'Explicar qué hace cada capa del modelo jerárquico y por qué conviene separarlas.',
    'Decidir entre un diseño de dos capas (núcleo colapsado) y uno de tres.',
    'Calcular la sobresuscripción de un uplink, también ante la caída de un switch del stack.',
    'Comparar el diseño de capa 2 tradicional, el acceso ruteado y la distribución simplificada.',
  ],
  body: `
<h2>El problema</h2>
<p>Hasta acá armamos redes de dos o tres switches. Una universidad o una fábrica tienen varios edificios, decenas de armarios de piso (los <em>IDF</em>) y miles de puertos. Si todo se conecta con todo, cualquier cambio toca a todos, un lazo de STP tumba el campus entero y nadie sabe por dónde pasa el tráfico. La guía de diseño de campus de Cisco propone lo de siempre en ingeniería: partir el problema en piezas chicas que se repiten.</p>

<h2>Cómo funciona</h2>
<h3>Tres capas, tres trabajos</h3>
<div class="table-wrap"><table>
  <tr><th>Capa</th><th>Qué hace</th><th>Qué vive ahí</th></tr>
  <tr><td><strong>Acceso</strong></td><td>Conecta a las personas y los equipos: PC, teléfonos, AP, cámaras.</td><td>PoE, puertos multigigabit para AP Wi-Fi 6, VLAN de voz, 802.1X, DHCP snooping, DAI, BPDU guard, la primera marca de QoS.</td></tr>
  <tr><td><strong>Distribución</strong></td><td>Junta el acceso de un edificio. Es la frontera entre la capa 2 del acceso y la capa 3 del resto.</td><td>Gateways de las VLAN, fin del dominio de STP, resumen de rutas, QoS, conexión a servicios (controladoras, WAN, Internet) en los diseños chicos.</td></tr>
  <tr><td><strong>Núcleo</strong></td><td>Une los bloques de distribución.</td><td>Solo capa 3, enlaces rápidos, nada de políticas complicadas: tiene que andar las 24 horas.</td></tr>
</table></div>
<p>La guía insiste en dos ideas. Primero, la <strong>modularidad</strong>: un edificio es un bloque de acceso más distribución, y el segundo edificio es una copia del primero. Segundo, el <strong>dominio de falla</strong>: en una red plana o en malla, un cambio afecta a muchos equipos; con capas, un error en un edificio se queda en su distribución.</p>

<h3>¿Dos capas o tres?</h3>
<p>No todo campus necesita núcleo. En un solo edificio alcanza con acceso y una distribución que además hace de núcleo: el <strong>núcleo colapsado</strong> (dos capas), donde se conectan también las controladoras inalámbricas, los routers WAN y el firewall. El núcleo aparece cuando hay varios edificios. La guía lo justifica con una cuenta: para unir <em>N</em> distribuciones de forma redundante sin núcleo hace falta una malla de N × (N − 1) / 2 enlaces; con núcleo, N × 2. Con 3 distribuciones la malla todavía sale más barata (3 contra 6); con 8, son 28 contra 16, y cada enlace es un par de fibras entre edificios. La recomendación de la guía: pensar en un núcleo desde tres distribuciones y usarlo cuando son más de tres en el mismo lugar. Además del número de enlaces cuentan el tamaño del dominio de falla y cuántas fibras hay que tender entre edificios.</p>

<h3>Sobresuscripción</h3>
<p>Un switch de acceso nunca tiene tanto uplink como la suma de sus puertos: se apuesta a que no todos transmitan a la vez. La relación entre lo que puede entrar por los puertos y lo que puede salir por los uplinks es la <strong>sobresuscripción</strong>. La guía hace las cuentas con un switch de 48 puertos (12 multigigabit hasta 10 Gbps y 36 de 1 Gbps) y dos uplinks de 10 Gbps:</p>
<pre>máximo posible:   12 × 10 + 36 × 1 = 156 Gbps  contra 20 Gbps  →  7,8:1
lo conectado:      8 AP × 5 + 32 × 1 =  72 Gbps  contra 20 Gbps  →  3,6:1</pre>
<p>Con un stack de cuatro switches iguales y cuatro uplinks de 10 Gbps, el máximo es 624:40 = 15,6:1. Dos detalles de diseño salen de ahí:</p>
<ul>
  <li><strong>Calcular también con algo caído.</strong> Si se cae el switch del stack que tenía la mitad de los uplinks, el stack pierde también sus 48 puertos; si los AP estaban repartidos entre todos los switches, la relación se mantiene parecida.</li>
  <li><strong>Los uplinks en los miembros, no en el activo.</strong> Conviene que el switch activo y el de respaldo del stack no tengan uplinks: si se cae el activo, no se pierde a la vez el control del stack y la mitad de la salida.</li>
</ul>
<p>Entre distribución y núcleo pasa lo mismo: cuatro pisos con dos IDF cada uno y cuatro uplinks de 25 Gbps por IDF suman 32 × 25 = 800 Gbps; con dos uplinks de 40 Gbps al núcleo la relación es 10:1, con dos de 100 Gbps, 4:1. La guía cuenta casos reales de hasta 20:1 entre acceso y distribución y 4:1 entre distribución y núcleo. Cuanto más alta, más probable una congestión momentánea en el uplink, y por eso recomienda <strong>encolar</strong> (QoS) en esos puertos: que la voz pase primero cuando se llenan los buffers. Es el tema de la lección de QoS.</p>

<h3>Dónde termina la capa 2</h3>
<div class="table-wrap"><table>
  <tr><th>Diseño</th><th>Cómo es</th><th>Lo bueno</th><th>Lo malo</th></tr>
  <tr><td>Capa 2 tradicional</td><td>Acceso en capa 2 hasta dos switches de distribución independientes, gateway con FHRP</td><td>Una VLAN puede estar en varios armarios</td><td>STP bloquea enlaces, FHRP que ajustar, convergencia lenta. La guía recomienda limitar cada VLAN a un solo armario</td></tr>
  <tr><td>Acceso ruteado</td><td>El switch de acceso ya rutea: capa 3 desde el armario</td><td>Sin STP entre capas, los dos uplinks activos, sin FHRP</td><td>Cada VLAN queda encerrada en su armario</td></tr>
  <tr><td>Distribución simplificada (la preferida por la guía)</td><td>Los dos switches de distribución funcionan como uno (StackWise Virtual o un stack); el acceso sube con un EtherChannel a los dos</td><td>Sin enlaces bloqueados, sin FHRP, la falla de un enlace se resuelve dentro del EtherChannel en menos de un segundo, menos equipos que administrar</td><td>Depende de la tecnología del fabricante para “juntar” dos switches</td></tr>
  <tr><td>Overlay (SD-Access, EVPN/VXLAN)</td><td>Acceso ruteado como underlay y una capa 2 virtual encima</td><td>VLAN donde haga falta, segmentación por grupos</td><td>Más complejo; EVPN pide más tablas en el acceso</td></tr>
</table></div>
<p>El último renglón es la VXLAN con EVPN de la unidad anterior, llevada al campus: la guía la presenta como la alternativa abierta a la solución propia de Cisco.</p>

<h2>Comandos</h2>
<p>El diseño se hace en papel antes que en la consola, pero hay comandos para comprobar que la red se parece al dibujo:</p>
<pre>SW-ACC1# show etherchannel summary     <span class="c">los uplinks agrupados y activos</span>
SW-ACC1# show spanning-tree summary    <span class="c">¿hay puertos bloqueados? en un diseño simplificado, no debería</span>
SW-ACC1# show interfaces g1/1/1 | include rate   <span class="c">carga del uplink, para medir la sobresuscripción real</span>
SW-DIS1# show ip route summary         <span class="c">¿la distribución resume lo del edificio?</span></pre>
<div class="note verificar"><p>Los comandos de IOS de esta lección no tienen fuente en la carpeta.</p></div>

<!--juegos-->

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>El acceso es la primera línea.</strong> La guía pone en el acceso DHCP snooping (contra servidores DHCP falsos que entregan otro DNS), DAI (contra ARP falso), BPDU guard (contra un switch que se quiere hacer raíz) y 802.1X (contra el que enchufa una notebook en una oficina vacía). Son los controles de la unidad 6, ubicados en su capa.</li>
  <li><strong>Las capas son lugares para mirar.</strong> La distribución es donde termina la capa 2 de cada edificio: es el punto natural para un puerto espejo o un sensor que vea el tráfico entre VLAN (unidad 8). En el núcleo hay mucho volumen y poco contexto.</li>
  <li><strong>Un dominio de falla chico también es un dominio de ataque chico.</strong> Un lazo, una tormenta de broadcast o un ARP falso no cruzan la frontera de capa 3 de la distribución.</li>
</ul>

<h2>Para leer más</h2>
<ul>
  <li>Cisco, <em>Campus LAN and Wireless LAN Design Guide</em>: “Hierarchical design model”, “Access layer”, “Distribution layer”, “Core layer” y “Design Options: Campus Wired LAN”.</li>
  <li>Las protecciones del acceso están en las lecciones <a href="#/seguridad-l2">Seguridad de capa 2</a> y <a href="#/aaa">AAA</a>; EtherChannel, en la <a href="#/etherchannel">unidad 2</a>.</li>
</ul>
`,
  juegos: ['tres-capas'],
  lab: {
    titulo: 'Capa 2 tradicional contra acceso ruteado',
    herramienta: 'Packet Tracer',
    verificar: 'pt',
    enunciado: `<p>Armás el mismo bloque de un edificio de dos maneras y contás lo que la guía de campus promete: enlaces bloqueados por STP, gateways redundantes y cuánto tarda en recuperarse cuando se corta un uplink. Necesitás Packet Tracer con dos switches multicapa (distribución), dos switches de acceso y dos PC.</p>`,
    topologia: `   [ DIS1 ]━━━━━━[ DIS2 ]
     │   ╲      ╱   │
     │    ╲    ╱    │
   [ ACC1 ]    [ ACC2 ]
     │            │
    PC1          PC2`,
    pasos: [
      { titulo: 'Capa 2 tradicional', html: `<p>Una VLAN (10) en los dos switches de acceso, trunks de cada acceso a las dos distribuciones y entre ellas. En DIS1 y DIS2, una SVI de la VLAN 10 con HSRP (gateway 10.10.10.1). Las PC con IP fija y ese gateway.</p>
<pre>ACC1# show spanning-tree vlan 10
DIS1# show standby brief</pre>
<p>Antes de mirar: ¿cuántos puertos bloqueados esperás en todo el bloque?</p>` },
      { titulo: 'Cortar un uplink', html: `<p>Dejá un ping continuo de PC1 a PC2 (<code>ping -t</code>) y apagá el uplink de ACC1 que está reenviando. Contá cuántos pings se pierden. Volvé a prenderlo.</p>` },
      { titulo: 'Acceso ruteado', html: `<p>Ahora cada switch de acceso es el gateway de su propia VLAN (ACC1: VLAN 10, 10.10.10.0/24; ACC2: VLAN 20, 10.10.20.0/24) y los uplinks son enlaces de capa 3 (<code>no switchport</code>, una /30 cada uno) con OSPF hacia las dos distribuciones.</p>
<pre>ACC1# show spanning-tree summary
ACC1# show ip route ospf</pre>
<p>¿Quedan puertos bloqueados en los uplinks? ¿Cuántas rutas a la red de PC2 tiene ACC1?</p>` },
      { titulo: 'Cortar otra vez', html: `<p>Repetí el corte del paso 2 con el ping continuo y compará.</p>` },
    ],
    verificacion: `<pre><span class="c">paso 1: al menos un puerto en estado BLK y un HSRP activo y uno en espera</span>
<span class="c">paso 2: se pierden varios pings mientras STP reconverge</span>
<span class="c">paso 3: sin bloqueos en los uplinks; dos rutas OSPF de igual costo a 10.10.20.0/24</span>
<span class="c">paso 4: se pierden menos pings (o ninguno, según los tiempos de OSPF)</span></pre>`,
    solucion: `<p><strong>Paso 1.</strong> Con dos distribuciones unidas entre sí y a cada acceso hay bucles: STP bloquea al menos un puerto (en general, un uplink de un acceso hacia la distribución que no es raíz). Uno de los dos HSRP queda activo y el otro en espera: la mitad de los uplinks y un gateway están parados esperando una falla.</p>
<p><strong>Paso 2.</strong> Al cortar el uplink activo, STP tiene que desbloquear el otro: con STP clásico tarda decenas de segundos; con Rapid PVST+ (si está configurado), bastante menos. Se pierden varios pings.</p>
<p><strong>Paso 3.</strong> Con capa 3 desde el armario, entre acceso y distribución no hay bucles de capa 2: no hay nada que bloquear, ni FHRP, porque el gateway está en el propio switch de acceso. OSPF ve dos caminos de igual costo y usa los dos. El precio es el de la tabla de la lección: la VLAN 10 ya no puede estar en ACC2.</p>
<p><strong>Paso 4.</strong> Al cortar un uplink, la ruta por ese lado desaparece y queda la otra, que ya estaba instalada: la recuperación depende de cuánto tarda OSPF en darse cuenta (inmediato si la interfaz se cae, segundos si hay que esperar los Hello). Es el argumento de la guía a favor del acceso ruteado y del diseño simplificado: que los dos uplinks trabajen siempre.</p>`,
  },
  quiz: [
    { q: '¿Cuál es el trabajo principal de la capa de distribución?', o: ['Dar PoE a los teléfonos', 'Juntar el acceso de un edificio y ser la frontera entre capa 2 y capa 3', 'Unir edificios a 100 Gbps', 'Autenticar usuarios con 802.1X'], a: 1,
      e: 'Ahí terminan STP y las VLAN del edificio y se resumen las rutas.' },
    { q: '¿Por qué el núcleo tiene que ser lo más simple posible?', o: ['Porque es barato', 'Porque une a todas las distribuciones: si falla o se configura mal, se cae todo el campus', 'Porque no tiene capa 3', 'Porque no lleva tráfico de usuarios'], a: 1,
      e: 'Solo capa 3 y reenvío rápido; las políticas van en el acceso y en la distribución.' },
    { q: 'Un único edificio con tres switches de piso. ¿Qué diseño es razonable?', o: ['Tres capas con núcleo dedicado', 'Dos capas: la distribución hace de núcleo (núcleo colapsado)', 'Todos los switches en malla', 'Un solo switch para todo'], a: 1,
      e: 'Hay una sola distribución: el núcleo aparece cuando hay varias (la guía lo recomienda con más de tres).' },
    { q: 'Seis bloques de distribución. ¿Cuántos enlaces redundantes hacen falta sin núcleo y con núcleo?', o: ['6 y 6', '15 y 12', '30 y 6', '12 y 15'], a: 1,
      e: 'N(N−1)/2 = 15 contra 2N = 12, y la diferencia crece con cada edificio.' },
    { q: 'Un switch de 48 puertos de 1 Gbps sube con dos uplinks de 10 Gbps. ¿Sobresuscripción máxima?', o: ['1:1', '2,4:1', '4,8:1', '24:1'], a: 1,
      e: '48 Gbps contra 20 Gbps.' },
    { q: 'En un stack, ¿por qué conviene que los uplinks no estén en el switch activo?', o: ['Porque el activo no tiene puertos', 'Para que la caída del activo no se lleve a la vez el control del stack y la mitad de los uplinks', 'Por la licencia', 'Para que STP elija mejor'], a: 1,
      e: 'Es una doble falla evitable.' },
    { q: '¿Qué gana el diseño de distribución simplificada frente al de capa 2 tradicional?', o: ['VLAN más grandes', 'Sin enlaces bloqueados por STP ni FHRP: el acceso sube con un EtherChannel a dos switches que funcionan como uno', 'Más switches que administrar', 'Elimina el núcleo'], a: 1,
      e: 'Y la falla de un enlace se resuelve dentro del EtherChannel.' },
    { q: 'En un bloque de capa 2 tradicional con dos distribuciones, ¿qué hace STP con los uplinks redundantes de un switch de acceso?', o: ['Los usa a los dos', 'Bloquea uno: la mitad de los uplinks queda esperando una falla', 'Los agrupa en un EtherChannel', 'Los apaga a los dos'], a: 1,
      e: 'Es lo que resuelven el acceso ruteado (sin capa 2 entre capas) y la distribución simplificada (un solo switch lógico y un EtherChannel).' },
  ],
  sources: [
    { title: 'Cisco, Campus LAN and Wireless LAN Design Guide (2020)', ref: '60-semisenior/diseno/cisco-campus-lan-wlan-design-guide.md', url: 'https://www.cisco.com/c/en/us/td/docs/solutions/CVD/Campus/cisco-campus-lan-wlan-design-guide.html',
      points: ['“Hierarchical design model”: tres capas, modularidad, dominios de falla. “Access layer”: mGig, PoE, sobresuscripción (156:20, 72:20, 624:40), stacks y uplinks fuera del activo, encolado del uplink (hasta 20:1 y 4:1).', '“Distribution layer”: dos capas (núcleo colapsado) y tres. “Core layer”: N·2 contra N·(N−1)/2, solo capa 3, 800:80 y 800:200.', '“Design Options”: capa 2 tradicional, acceso ruteado, distribución simplificada, SD-Access, BGP EVPN VXLAN. “LAN Security Best Practices”. Solo resumido (© Cisco).'] },
  ],
};
