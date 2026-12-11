// Unidad 11, lección 4. Cisco Campus LAN and WLAN Design Guide (2020), "LAN High Availability" (SSO, NSF, supervisores
// 1+1, StackWise Virtual y SVL, StackWise hasta 8 switches en anillo, MEC y EtherChannel entre switches del stack, SMU,
// ISSU, GIR, FSU) y "High availability" de la WLAN (HA SSO, N+1): solo resumida. NIST SP 800-207 §4.1 (sucursal con MPLS
// y salida directa a la nube) y §5.2 (PE/PA como punto único). Captura: sesión BFD de The Ultimate PCAP (paquetes
// 23630–23637 y eco en 3785), leída con tshark. BFD (RFC 5880/5881) y las prácticas de WAN redundante no tienen fuente.
export const altaDisponibilidad = {
  id: 'alta-disponibilidad',
  unidad: 11,
  title: 'Alta disponibilidad: stacks, SSO y redundancia en WAN',
  keywords: 'alta disponibilidad redundancia stack stackwise switch activo standby miembro sso stateful switchover nsf non-stop forwarding graceful restart supervisor redundante stackwise virtual svl mec multichassis etherchannel issu smu gir mantenimiento fsu wlc ha sso n+1 wan doble proveedor dual homing sd-wan bfd deteccion de fallas punto unico de falla',
  tldr: 'Alta disponibilidad es que la caída de una pieza no se note. En el campus se logra juntando equipos para que funcionen como uno: un stack de switches o un par StackWise Virtual tiene un plano de control activo y uno de respaldo sincronizado (SSO), que toma el mando en menos de un segundo mientras el hardware sigue reenviando (NSF). Hacia el WAN se duplican enlaces y proveedores, y hace falta detectar rápido que un camino murió: para eso está BFD.',
  goals: [
    'Distinguir un stack, un supervisor redundante y un par StackWise Virtual.',
    'Explicar qué aportan SSO y NSF cuando se cae el equipo activo.',
    'Planear actualizaciones de software sin cortar el servicio (SMU, ISSU, GIR).',
    'Diseñar la salida WAN de una sucursal sin puntos únicos de falla y leer una sesión BFD.',
  ],
  body: `
<h2>El problema</h2>
<p>Un campus bien diseñado en capas sigue teniendo piezas que, si se caen, se llevan a mucha gente: el switch de distribución de un edificio, la controladora inalámbrica, el router que sale al proveedor. Y no solo se caen por fallas: hay que actualizarlos, y cada reinicio es un corte. La guía de Cisco lo dice claro: la disponibilidad se diseña para todo el ciclo de vida, incluidas las actualizaciones.</p>

<h2>Cómo funciona</h2>
<h3>Varios equipos que funcionan como uno</h3>
<div class="table-wrap"><table>
  <tr><th>Solución</th><th>Cómo es</th><th>Dónde se usa</th></tr>
  <tr><td><strong>Stack</strong> (StackWise)</td><td>Hasta 8 switches unidos en anillo por cables de stack. Uno es el <strong>activo</strong>, otro el <strong>de respaldo</strong> (standby) y el resto <strong>miembros</strong>. Un solo plano de control y de administración (una IP, una configuración); el reenvío se reparte entre todos.</td><td>Acceso</td></tr>
  <tr><td><strong>Supervisor redundante</strong></td><td>Un chasis modular con dos supervisoras: una activa y otra de respaldo que la vigila.</td><td>Acceso modular, distribución, núcleo</td></tr>
  <tr><td><strong>StackWise Virtual</strong></td><td>Dos switches separados que se ven como uno, unidos por el <strong>SVL</strong> (un EtherChannel de hasta 8 enlaces; la guía pide al menos 2). STP los ve como un solo puente.</td><td>Distribución y núcleo</td></tr>
</table></div>
<p>En los tres casos el truco es el mismo, y lo que se gana también: el vecino ve un solo equipo. Un switch de acceso puede subir con un <strong>EtherChannel repartido entre los dos switches</strong> de un par StackWise Virtual (MEC, <em>Multichassis EtherChannel</em>) o entre dos switches de un stack (<em>cross-stack</em>). No hay lazo, así que STP no bloquea nada, y si se cae un switch, el EtherChannel pierde la mitad de sus enlaces y sigue andando. Es la “distribución simplificada” de la lección de campus.</p>

<h3>SSO y NSF: cuando se cae el activo</h3>
<ul>
  <li><strong>SSO</strong> (<em>Stateful Switchover</em>): el activo le copia al de respaldo, todo el tiempo, la configuración y el estado de sus procesos. Si el activo muere, el de respaldo toma el mando en menos de un segundo, sin empezar de cero.</li>
  <li><strong>NSF</strong> (<em>Non-Stop Forwarding</em>): durante ese cambio el hardware sigue reenviando con las tablas que tenía. Lo que sí se pierde son las sesiones con los vecinos de ruteo, que hay que restablecer; NSF usa el <strong>graceful restart</strong> de los protocolos para que los vecinos sigan mandando tráfico por las rutas conocidas mientras tanto, en vez de borrarlas y recalcular.</li>
</ul>
<p>Juntos, SSO y NSF hacen que la falla del cerebro del equipo no sea una falla de la red. Un detalle de diseño de la lección anterior: los uplinks del stack van en los miembros, no en el activo, para que su caída no sea doble.</p>

<h3>Actualizar sin cortar</h3>
<div class="table-wrap"><table>
  <tr><th>Herramienta</th><th>Qué hace</th></tr>
  <tr><td><strong>SMU</strong></td><td>Un parche para un error o una vulnerabilidad, sin cambiar de versión. Algunos se aplican en caliente; otros piden reinicio.</td></tr>
  <tr><td><strong>ISSU</strong></td><td>Pasa de una versión a otra mientras el equipo sigue reenviando (en chasis con dos supervisoras o pares StackWise Virtual). Solo entre versiones compatibles.</td></tr>
  <tr><td><strong>GIR</strong></td><td>Modo mantenimiento: el equipo infla sus métricas de ruteo y de gateway para que el tráfico se vaya solo por los caminos redundantes; recién entonces se lo toca, y al terminar se lo devuelve.</td></tr>
  <tr><td><strong>FSU</strong></td><td>Reduce el corte de un switch de acceso que se reinicia (la versión extendida, a menos de 30 segundos).</td></tr>
</table></div>
<p>GIR muestra la idea general: antes de un cambio, <em>sacar el tráfico</em> del equipo por medios normales (métricas, prioridad de FHRP) y comprobar que ya no pasa nada por él. Es lo mismo que hace un operador de BGP con el prepending antes de apagar un enlace.</p>

<h3>La WLAN también</h3>
<p>Con todo el teléfono por Wi-Fi, la controladora es crítica. La guía prefiere <strong>HA SSO</strong>: dos controladoras en par, con la configuración y el estado de AP y clientes sincronizados; si cae la activa, la otra sigue en menos de un segundo. La alternativa más barata es <strong>N+1</strong>: una controladora de respaldo para varias, independiente, incluso en otro centro de datos; si cae la principal, los AP reinician su túnel CAPWAP contra la de respaldo (hay corte) y se les puede dar prioridad a los más importantes.</p>

<h3>Redundancia en WAN</h3>
<p>Una sucursal con un solo enlace y un solo router tiene dos puntos únicos de falla. Los niveles habituales, de menos a más:</p>
<ol>
  <li><strong>Dos enlaces al mismo proveedor</strong>: protege del corte del cable, no de una falla del proveedor.</li>
  <li><strong>Dos proveedores</strong> (por ejemplo, el MPLS de la empresa y un acceso a Internet con un túnel IPsec de respaldo): NIST SP 800-207 describe justamente la sucursal con un enlace MPLS a la casa central que no alcanza para todo, y que sale directo a la nube por Internet.</li>
  <li><strong>Dos routers</strong>, cada uno con su proveedor, y un FHRP con seguimiento (<em>tracking</em>) hacia la LAN: si el enlace del router activo se cae, baja su prioridad y el otro toma el gateway (unidad 3). Con direcciones propias, BGP con los dos proveedores (unidad 9).</li>
</ol>
<p>En todos los casos, el respaldo solo sirve si alguien se da cuenta de que el principal murió. Un enlace puede quedar “arriba” en la interfaz y sin pasar tráfico (un equipo del proveedor en el medio, un switch intermedio). Los temporizadores de los protocolos de ruteo tardan decenas de segundos; para detectar la falla en menos de un segundo se usa <strong>BFD</strong> (<em>Bidirectional Forwarding Detection</em>): dos routers se mandan paquetes chicos todo el tiempo y, si faltan varios seguidos, le avisan a OSPF, BGP o al FHRP que el vecino se fue.</p>
<div class="note verificar sin-fuente"><p>BFD (RFC 5880 y 5881) y las prácticas de WAN redundante de esta sección no tienen fuente en la carpeta, salvo el escenario de NIST. Para practicar con routers: el ejemplo <code>multihoming/redundant-small-site</code> de <a href="https://github.com/ipspace/netlab-examples" target="_blank" rel="noopener">netlab-examples</a> (dos gateways, dos proveedores).</p></div>

<h2>La captura</h2>
<p>The Ultimate PCAP tiene una sesión BFD entre dos routers, <code>193.24.225.54</code> y <code>193.24.225.56</code>, que arranca en el paquete 23630:</p>
<pre>23630  .54 → .56  UDP 3784  TTL 255  estado Down   intervalo 1 000 000 µs  multiplicador 3
23634  .54 → .56                      estado Down
23635  .56 → .54                      estado Init   <span class="c">“te escucho”</span>
23636  .54 → .56                      estado Up
23637  .56 → .54                      estado Up     <span class="c">sesión arriba en tres pasos</span>

23737  .54 → .54  UDP 3785  TTL 254   eco           <span class="c">a su propia dirección: el vecino lo devuelve</span></pre>
<ul>
  <li><strong>El saludo en tres pasos</strong>: cada uno empieza en Down, pasa a Init cuando ve al otro y a Up cuando el otro confirma que lo ve. Así se sabe que el camino funciona <em>en los dos sentidos</em>.</li>
  <li><strong>Intervalo 1 s y multiplicador 3</strong>: si faltan tres paquetes seguidos, el vecino se da por caído a los 3 segundos. En producción se baja a decenas o cientos de milisegundos.</li>
  <li><strong>Los ecos</strong> (472 paquetes al puerto 3785) van dirigidos a la propia dirección del que los manda: el vecino los reenvía por el camino de datos, sin procesarlos. Prueban el reenvío, no la CPU del otro. Se ve en el TTL: la mitad aparece con 255 (de ida) y la otra mitad con 254 (de vuelta, ya ruteados una vez por el vecino).</li>
  <li><strong>TTL 255 y DSCP 48 (CS6)</strong> en los paquetes de control. El TTL alto es el truco de GTSM de la unidad 9: solo un vecino directo puede hacer llegar un paquete con 255. CS6 es la clase de control de la lección de QoS: BFD no puede esperar en una cola.</li>
</ul>

<h2>Comandos</h2>
<pre>SW-ACC1# show switch                     <span class="c">miembros del stack, quién es activo y quién standby</span>
SW-DIS1# show redundancy                 <span class="c">estado de SSO</span>
SW-DIS1# show stackwise-virtual          <span class="c">el par y el SVL</span>
R1# show bfd neighbors                   <span class="c">vecinos BFD, estado e intervalos</span>
R1(config-if)# bfd interval 300 min_rx 300 multiplier 3
R1(config-router)# bfd all-interfaces    <span class="c">en OSPF: que use BFD para detectar vecinos caídos</span></pre>
<div class="note verificar"><p>Los comandos de esta sección no tienen fuente en la carpeta. Los de stack, SSO y StackWise Virtual no se pueden probar en Packet Tracer.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>La redundancia es una superficie.</strong> Los protocolos que mantienen la redundancia (FHRP, BFD, el ruteo) son mensajes que alguien puede falsificar para quedarse con el gateway o tirar una sesión. TTL 255, autenticación y filtros hacia los puertos de control los protegen.</li>
  <li><strong>Un respaldo que nunca se probó no es un respaldo.</strong> Los cambios de activo (SSO), las caídas de BFD y los cambios de FHRP generan mensajes de syslog: son eventos para alertar y correlacionar. Un cambio que nadie pidió puede ser una falla o un ataque.</li>
  <li><strong>El punto único de falla también es de seguridad.</strong> NIST SP 800-207 (§5.2) advierte que en Zero Trust el motor de políticas se vuelve una pieza de la que depende todo: si un ataque o una falla lo deja inalcanzable, nadie entra a nada. Se replica igual que una controladora.</li>
  <li><strong>Actualizar es seguridad.</strong> Los SMU existen para cerrar vulnerabilidades sin esperar una versión nueva; ISSU y GIR quitan la excusa de “no se puede cortar”.</li>
</ul>

<h2>Para leer más</h2>
<ul>
  <li>Cisco, <em>Campus LAN and Wireless LAN Design Guide</em>: “Design Fundamentals: LAN High Availability” y, en la parte inalámbrica, “High availability”.</li>
  <li>NIST SP 800-207, §4.1 (empresa con sucursales) y §5.2.</li>
  <li>Si seguís el curso gratuito de <a href="https://www.youtube.com/@JeremysITLab" target="_blank" rel="noopener">Jeremy's IT Lab</a>, los mazos Anki 008 (Switch Stacking) y 009 (SSO) de ENCOR repasan esta lección.</li>
</ul>
`,
  quiz: [
    { q: '¿Qué tienen en común un stack, un chasis con dos supervisoras y un par StackWise Virtual?', o: ['Que no necesitan energía', 'Un plano de control activo y otro de respaldo sincronizado: el resto de la red ve un solo equipo', 'Que usan STP entre ellos', 'Que no admiten EtherChannel'], a: 1,
      e: 'Por eso se puede subir con un EtherChannel a dos cajas físicas.' },
    { q: '¿Qué hace SSO?', o: ['Cifra la configuración', 'Mantiene al respaldo sincronizado para que tome el mando en menos de un segundo si cae el activo', 'Reparte la carga entre dos enlaces', 'Actualiza el software'], a: 1,
      e: 'Stateful Switchover.' },
    { q: 'Durante un cambio de activo, ¿para qué sirve NSF?', o: ['Para que el hardware siga reenviando y los vecinos de ruteo no borren las rutas mientras se restablecen las sesiones', 'Para apagar los puertos', 'Para elegir el nuevo activo', 'Para no perder la configuración'], a: 0,
      e: 'Usa el graceful restart de los protocolos de ruteo.' },
    { q: 'Un switch de acceso sube con un EtherChannel a dos switches de un par StackWise Virtual. ¿Qué pasa con STP?', o: ['Bloquea uno de los enlaces', 'No bloquea nada: el par es un solo puente y el EtherChannel, un solo enlace lógico', 'Se apaga', 'Forma un lazo'], a: 1,
      e: 'Es el MEC de la distribución simplificada.' },
    { q: '¿Qué hace GIR antes de un mantenimiento?', o: ['Reinicia el equipo', 'Infla métricas y prioridades para que el tráfico se vaya solo por los caminos redundantes', 'Copia la configuración', 'Corta todos los enlaces'], a: 1,
      e: 'Primero se saca el tráfico; después se toca el equipo.' },
    { q: 'Una controladora N+1 respalda a varias. ¿Qué la diferencia de un par HA SSO?', o: ['Nada', 'Es independiente y no comparte estado: los AP reinician su túnel CAPWAP contra ella, con corte', 'Es más rápida', 'No necesita AP'], a: 1,
      e: 'Más barata y puede estar en otro sitio, pero no es transparente.' },
    { q: 'En la captura, la sesión BFD tiene intervalo de 1 s y multiplicador 3. ¿Cuándo se da por caído al vecino?', o: ['Al primer paquete perdido', 'A los 3 segundos sin paquetes', 'A los 30 segundos', 'Nunca'], a: 1,
      e: 'En producción se usan intervalos mucho más cortos.' },
    { q: 'Una sucursal tiene dos routers, cada uno con su proveedor. ¿Qué falta para que el respaldo funcione hacia la LAN?', o: ['Nada', 'Un FHRP con seguimiento del enlace WAN, para que el gateway pase al otro router si cae el enlace', 'Una VLAN más', 'Desactivar STP'], a: 1,
      e: 'Sin tracking, el router activo seguiría siendo el gateway con su enlace caído.' },
  ],
  sources: [
    { title: 'Cisco, Campus LAN and Wireless LAN Design Guide (2020)', ref: '60-semisenior/diseno/cisco-campus-lan-wlan-design-guide.md', url: 'https://www.cisco.com/c/en/us/td/docs/solutions/CVD/Campus/cisco-campus-lan-wlan-design-guide.html',
      points: ['“LAN High Availability”: SSO, NSF, supervisores 1+1, StackWise Virtual y SVL, StackWise (8 switches, activo, standby y miembros), EtherChannel, MEC y cross-stack, SMU, ISSU, GIR, FSU y su versión extendida.', '“High availability” (WLAN): HA SSO, N+1, prioridad y fallback de AP. Solo resumido (© Cisco).'] },
    { title: 'NIST SP 800-207, Zero Trust Architecture', ref: '50-seguridad/nist/nist-sp800-207-zero-trust.md', url: 'https://csrc.nist.gov/pubs/sp/800/207/final',
      points: ['§4.1: sucursal con enlace MPLS insuficiente y salida a la nube. §5.2: PE/PA como punto único ante negación de servicio. Dominio público.'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Paquetes 23630–23637: sesión BFD Down → Init → Up, intervalo 1 s, multiplicador 3, TTL 255, DSCP 48. Ecos al puerto 3785 (472). Leído con tshark.'] },
    { title: 'I. Pepelnjak y otros, netlab-examples', ref: '70-labs/netlab-examples/multihoming/redundant-small-site/', url: 'https://github.com/ipspace/netlab-examples',
      points: ['Topología redundant-small-site: dos gateways y dos proveedores, para practicar. Licencia MIT.'] },
  ],
};
