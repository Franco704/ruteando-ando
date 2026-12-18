// Unidad 2, lección 9 (cierra la unidad, lleva la tarea). Texto propio. El temario CCNA 2.2 solo nombra los casos;
// VLAN de voz, PoE y los modos de los AP no tienen fuente en la carpeta. La tarea se apoya en CNP3 (bucles, VLAN, STP).
export const puertosAcceso = {
  id: 'puertos-acceso',
  unidad: 2,
  title: 'Puertos de acceso: PC, teléfonos, AP, servidores y PoE',
  keywords: 'puerto de acceso access port vlan de voz voice vlan telefono ip poe power over ethernet access point ap flexconnect hipervisor servidor virtualizado impresora iot portfast bpdu guard',
  tldr: 'Cada cosa que se enchufa a un switch pide una configuración distinta del puerto: una PC quiere una VLAN y arrancar rápido; un teléfono con una PC atrás, dos VLAN; un AP o un hipervisor, a veces un trunk; muchos, además, electricidad por el cable.',
  goals: [
    'Elegir la configuración de puerto para PC, impresoras e IoT, teléfonos IP, AP y servidores virtualizados.',
    'Explicar cómo un teléfono IP comparte el puerto con una PC usando dos VLAN.',
    'Explicar qué es PoE y por qué importa el presupuesto de potencia.',
    'Diagnosticar un bucle de capa 2 y una VLAN mal asignada a partir de síntomas y salidas.',
  ],
  body: `
<h2>El problema</h2>
<p>En las lecciones anteriores los puertos tenían dos sabores: acceso o trunk. En una oficina real, del otro lado del cable hay una PC, una impresora, una cámara, un teléfono con una PC enchufada atrás, un access point o un servidor con diez máquinas virtuales. Configurar todos igual es invitar a que algo no ande… o a que ande demasiado.</p>

<div class="note verificar"><p>Los casos salen del temario CCNA (2.2), y lo de PoE y los AP con controlador, de la guía de diseño de campus de Cisco. La VLAN de voz y los comandos quedan a verificar en Packet Tracer.</p></div>

<h2>Cómo funciona</h2>
<div class="table-wrap"><table>
  <thead><tr><th>Qué se conecta</th><th>Puerto</th><th>Además</th></tr></thead>
  <tbody>
    <tr><td>PC, impresora, equipo IoT</td><td>Acceso, en la VLAN de su función (usuarios, impresoras, IoT)</td><td>PortFast y BPDU guard. IoT en su propia VLAN: suelen ser los equipos menos actualizados.</td></tr>
    <tr><td>Teléfono IP con una PC atrás</td><td>Acceso con <strong>VLAN de datos</strong> y <strong>VLAN de voz</strong></td><td>El teléfono manda su voz etiquetada en la VLAN de voz y deja pasar sin etiqueta lo de la PC. PoE para alimentarlo.</td></tr>
    <tr><td>Access point autónomo</td><td>Trunk si publica varias redes inalámbricas en VLAN distintas</td><td>PoE.</td></tr>
    <tr><td>Access point con controlador</td><td>Acceso en la VLAN de gestión si el tráfico va por túnel al controlador; trunk si sale localmente</td><td>PoE.</td></tr>
    <tr><td>Servidor con hipervisor</td><td>Trunk con las VLAN de sus máquinas virtuales (el switch virtual de la unidad 0 las separa adentro)</td><td>Muchas veces un EtherChannel de dos o más cables.</td></tr>
    <tr><td>Firewall, balanceador u otro equipo de red</td><td>Trunk o capa 3, según el diseño</td><td>Sin PortFast si puede generar BPDU.</td></tr>
  </tbody>
</table></div>

<h3>PoE</h3>
<p><strong>Power over Ethernet</strong>: el switch manda electricidad por el mismo par trenzado. Así un teléfono, un AP o una cámara no necesitan enchufe. El switch tiene un <strong>presupuesto de potencia</strong> total; si se lo pasa, deja sin energía a algún puerto. Antes de sumar veinte cámaras a un switch hay que hacer la cuenta.</p>
<p>No todo PoE es igual. La guía de campus de Cisco nombra los escalones: PoE+, y los dos tipos de 802.3bt (UPOE, tipo 3, y UPOE+, tipo 4), hasta <strong>90 W por puerto</strong>, porque los AP Wi-Fi 6, las cámaras y hasta la iluminación piden cada vez más. Pide también <em>PoE perpetuo</em>: que el switch siga alimentando los puertos mientras se actualiza o se reinicia, para que una actualización no apague todos los teléfonos y cámaras del piso.</p>
<h3>Los AP y el controlador</h3>
<p>La guía describe dos modelos. En el <strong>centralizado</strong> (<em>local mode</em>), el controlador está en el mismo sitio y el tráfico de los clientes viaja en un túnel CAPWAP del AP al controlador: al switch le alcanza un puerto de acceso para el AP. En <strong>FlexConnect</strong> con conmutación local, pensado para sucursales, el AP saca el tráfico de los clientes por su propio cable, con un <strong>trunk 802.1Q</strong> que separa cada red inalámbrica en su VLAN; la VLAN nativa de ese trunk lleva el CAPWAP hacia el controlador remoto.</p>

<h3>El puerto que nadie usa</h3>
<p>Un puerto sin nada conectado conviene dejarlo <strong>apagado</strong> y en una VLAN sin uso, no en la de usuarios: así, quien se enchufe en una boca libre de una sala de reuniones no aparece dentro de la red.</p>

<h2>Comandos</h2>
<pre><span class="c">PC con teléfono IP</span>
SW1(config)# interface f0/5
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# <b>switchport voice vlan 50</b>
SW1(config-if)# spanning-tree portfast
SW1(config-if)# spanning-tree bpduguard enable
SW1# show interfaces f0/5 switchport       <span class="c">modo, VLAN de acceso y VLAN de voz</span>
SW1# <b>show power inline</b>                     <span class="c">potencia PoE disponible, usada y por puerto</span>

<span class="c">Puertos libres</span>
SW1(config)# interface range f0/20 - 24
SW1(config-if-range)# switchport access vlan 999
SW1(config-if-range)# shutdown</pre>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>El teléfono es una puerta.</strong> Un puerto con VLAN de voz acepta tramas etiquetadas en esa VLAN: una PC que etiqueta sus tramas como si fuera un teléfono entra a la red de voz.</li>
  <li><strong>El IoT, aparte.</strong> Cámaras, relojes y sensores suelen tener software viejo. En su propia VLAN, con el router dejándolos hablar solo con su servidor, un equipo comprometido no llega a las PC.</li>
  <li><strong>Las bocas libres.</strong> Un puerto activo en la VLAN de usuarios en una sala vacía es el punto de entrada más barato para un intruso físico. Puertos libres apagados, y alerta cuando uno cambia de estado.</li>
</ul>
<div class="note verificar sin-fuente"><p>Los riesgos de la VLAN de voz y del IoT no tienen fuente en la carpeta.</p></div>

<h2>Para leer más</h2>
<p>El temario CCNA v2.0 (2.2) pide configurar puertos para equipos de escritorio, impresoras e IoT, AP autónomos y con controlador, teléfonos IP, hosts virtualizados y equipos de red, con VLAN, PoE, port channel y LACP. La tarea de abajo junta toda la unidad.</p>
`,
  quiz: [
    { q: '¿Cómo comparten un puerto un teléfono IP y la PC conectada atrás?', o: ['No pueden', 'Con una VLAN de datos para la PC (sin etiqueta) y una VLAN de voz para el teléfono (etiquetada)', 'Con dos direcciones MAC iguales', 'Con un trunk de todas las VLAN'], a: 1,
      e: 'El puerto sigue siendo de acceso, pero acepta además la VLAN de voz etiquetada.' },
    { q: 'Un servidor con un hipervisor aloja máquinas virtuales en tres VLAN. ¿Cómo configurás su puerto?', o: ['Acceso en una de las tres', 'Trunk con esas tres VLAN', 'Apagado', 'Con VLAN de voz'], a: 1,
      e: 'El switch virtual del hipervisor separa las VLAN adentro; el cable tiene que llevarlas etiquetadas.' },
    { q: 'Conectás la cámara número veinte a un switch PoE y no enciende. ¿Qué revisás primero?', o: ['La VLAN', 'El presupuesto de potencia del switch', 'STP', 'El DNS'], a: 1,
      e: 'Si el consumo total supera lo que el switch puede dar, algún puerto se queda sin energía.' },
    { q: '¿Qué hacés con los puertos que no tienen nada conectado?', o: ['Los dejás en la VLAN de usuarios por si acaso', 'Los apagás y los ponés en una VLAN sin uso', 'Los ponés en trunk', 'Les activás PoE'], a: 1,
      e: 'Una boca libre y activa en la VLAN de usuarios es una entrada para cualquiera que se enchufe.' },
    { q: '¿Por qué conviene poner los equipos IoT en su propia VLAN?', o: ['Porque son más rápidos', 'Porque suelen tener software viejo: aislados, un equipo comprometido no llega al resto', 'Porque no tienen MAC', 'Porque no soportan IPv4'], a: 1,
      e: 'Y el router entre VLAN deja que hablen solo con lo que necesitan.' },
    { q: 'Un AP de una sucursal trabaja en FlexConnect con conmutación local y publica tres redes inalámbricas. ¿Cómo va su puerto?', o: ['Acceso en la VLAN de usuarios', 'Trunk 802.1Q con las VLAN de las tres redes; la nativa lleva el CAPWAP al controlador', 'Apagado', 'Con VLAN de voz'], a: 1,
      e: 'En conmutación local el AP saca el tráfico por su cable, separado por VLAN. En modo centralizado alcanzaría un puerto de acceso.' },
    { q: 'Vas a actualizar el software de un switch de acceso lleno de teléfonos y cámaras. ¿Qué característica evita que se apaguen?', o: ['PortFast', 'PoE perpetuo: el switch sigue alimentando los puertos durante el reinicio', 'BPDU guard', 'La VLAN de voz'], a: 1,
      e: 'La guía de campus de Cisco lo pide para que una actualización no deje a oscuras a todo el piso.' },
  ],
  tarea: {
    titulo: 'La red se cae cada vez que alguien enchufa algo',
    escenario: `<p>Una oficina tiene tres switches: SW1 (núcleo) unido por trunks a SW2 y SW3, y SW2 unido también a SW3. Ventas es la VLAN 10 (192.168.10.0/24) y Contabilidad la VLAN 20 (192.168.20.0/24). El router entre VLAN cuelga de SW1.</p>
<p>El lunes a las 9:12 toda la oficina se queda sin red: las luces de los switches parpadean sin parar y las PC no responden. A las 9:20 alguien desenchufa un switch chiquito que un usuario había traído para conectar una segunda PC debajo de su escritorio, en SW2 F0/7, y todo vuelve. Ese switch tenía <strong>dos</strong> cables a la pared: uno a F0/7 y otro a F0/8.</p>
<p>Esa misma tarde, Marta (Contabilidad), que se mudó al escritorio conectado a SW3 F0/12, dice que “ve las impresoras de Ventas pero no el servidor de Contabilidad”. Te pasan esto:</p>
<pre><span class="c">SW2# show running-config interface f0/7   (igual en f0/8)</span>
switchport mode access
switchport access vlan 10

<span class="c">SW2# show spanning-tree vlan 10   (fragmento, antes del incidente)</span>
Root ID    Priority 32778   Address 0001.6411.aa01      <span class="c">SW3</span>
Bridge ID  Priority 32778   Address 0001.6411.cc03      <span class="c">SW2</span>

<span class="c">SW3# show vlan brief   (fragmento)</span>
10   VENTAS        Fa0/1-11, <b>Fa0/12</b>
20   CONTABILIDAD  Fa0/13-24

<span class="c">PC de Marta&gt; ipconfig</span>
IPv4 Address . . . : 192.168.10.57
Default Gateway  . : 192.168.10.1</pre>
<div class="note verificar"><p>El formato de las salidas de IOS no tiene fuente en la carpeta: comparalo con el de Packet Tracer.</p></div>`,
    entregables: [
      'Qué pasó a las 9:12, paso a paso: por qué dos cables al mismo switchito tiraron toda la VLAN y por qué también se cayó Contabilidad.',
      'Por qué STP no lo evitó, mirando la configuración de F0/7 y F0/8.',
      'Qué configurarías en los puertos de usuario para que no vuelva a pasar, y qué mirarías en una captura para reconocer el problema la próxima vez.',
      'Qué está mal en el puesto de Marta y cómo lo corregís.',
      'Un problema de diseño que ves en el árbol de STP y cómo lo cambiarías.',
    ],
    criterios: [
      'Explico que los dos cables al switchito forman un bucle en la VLAN 10 y que, sin TTL en Ethernet, los broadcast giran y se multiplican (tormenta).',
      'Explico por qué Contabilidad también sufre: los trunks y la CPU de los switches se saturan, aunque el broadcast no cruce de VLAN.',
      'Noto que el switchito no hizo STP o que STP tardó en bloquear, y que F0/7 y F0/8 no tienen BPDU guard: con PortFast y BPDU guard, el primer BPDU habría apagado el puerto.',
      'Propongo PortFast + BPDU guard (y storm control si lo conozco) en todos los puertos de usuario.',
      'Para una captura, nombro algo concreto: la misma trama broadcast repetida miles de veces por segundo, MAC que saltan de puerto, BPDU desde un puerto de usuario.',
      'Identifico que SW3 F0/12 quedó en la VLAN 10: Marta recibe una IP de Ventas, así que llega a las impresoras de Ventas y para el servidor de Contabilidad depende del router. Se corrige con switchport access vlan 20 en F0/12.',
      'Noto que la raíz de la VLAN 10 es SW3 (por MAC, con prioridad por defecto) y propongo fijar SW1 como raíz primaria y otro como secundaria.',
    ],
    solucion: `<p><strong>9:12.</strong> El switchito une F0/7 y F0/8 de SW2, los dos en la VLAN 10: es un bucle. El primer broadcast (un ARP, por ejemplo) entra a SW2 por F0/7, SW2 lo inunda por F0/8, el switchito lo devuelve por F0/7, y así sin fin, en los dos sentidos. Ethernet no tiene TTL. Cada vuelta también se inunda hacia el resto de la VLAN por los trunks: las MAC saltan de puerto en todas las tablas y las PC reciben miles de broadcasts por segundo. Contabilidad no recibe ese broadcast, pero comparte los trunks y la CPU de los switches, que quedan saturados.</p>
<p><strong>Por qué STP no lo evitó.</strong> Un switchito doméstico suele no hacer STP, y entonces SW2 nunca recibe un BPDU que le muestre el bucle: ve dos puertos de acceso normales. Aun si lo hiciera, F0/7 y F0/8 no tienen BPDU guard.</p>
<p><strong>Prevención.</strong> En todos los puertos de usuario: <code>spanning-tree portfast</code> y <code>spanning-tree bpduguard enable</code>, para que un BPDU apague el puerto; storm control para cortar el broadcast desbocado aunque no haya BPDU. En una captura de la próxima vez: <code>eth.dst == ff:ff:ff:ff:ff:ff</code> con la misma trama repetida (mismo ID de IP, mismo contenido) a un ritmo absurdo, y BPDU (<code>stp</code>) llegando desde un puerto que debería tener una PC.</p>
<p><strong>Marta.</strong> F0/12 de SW3 está en la VLAN 10 (Ventas). Su PC obtuvo 192.168.10.57: está en Ventas. Ve las impresoras de Ventas porque son vecinas; al servidor de Contabilidad solo puede llegar a través del router, y si hay ACL entre VLAN, no llega. Se corrige con <code>switchport access vlan 20</code> en F0/12 y renovando la dirección de la PC. Y conviene preguntar por qué se movió un puesto sin pedir el cambio del puerto.</p>
<p><strong>Diseño.</strong> La raíz de la VLAN 10 es SW3 solo porque tiene la MAC más baja (las dos prioridades son 32768 + 10 = 32778). El tráfico entre SW2 y el router, que cuelga de SW1, puede dar una vuelta por SW3. Fijar <code>spanning-tree vlan 10,20 root primary</code> en SW1 y <code>root secondary</code> en otro switch de distribución.</p>`,
  },
  sources: [
    { title: 'Cisco, Campus LAN and Wireless LAN Design Guide', ref: '60-semisenior/diseno/cisco-campus-lan-wlan-design-guide.md',
      points: ['PoE hasta 90 W por puerto, PoE perpetuo, PoE+, UPOE y UPOE+ (802.3bt tipos 3 y 4).', 'Modelos de WLAN: centralizado (local mode) y FlexConnect con conmutación local por trunk 802.1Q, CAPWAP en la VLAN nativa. © Cisco, resumida.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['2.2 Configure Layer 2 switch port attributes for edge-host connectivity: escritorio, impresoras e IoT; AP autónomos y con controlador; teléfonos IP; hosts virtualizados; equipos de red. Solo nombra los temas.'] },
    { title: 'O. Bonaventure, CNP3, Ethernet Switches, STP y Virtual LANs', ref: '10-libros/cnp3-bonaventure/protocols_ethernet.md', url: 'https://www.computer-networking.info/',
      points: ['Base de la tarea: el bucle sin TTL, la elección de la raíz por identificador y el aislamiento por VLAN.', 'Licencia CC BY-SA 3.0.'] },
  ],
};
