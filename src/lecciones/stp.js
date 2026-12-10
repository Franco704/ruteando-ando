// Unidad 2, lección 6. Texto propio sobre CNP3, The Spanning Tree Protocol (802.1d) (CC BY-SA 3.0).
// Rapid PVST+, PortFast y los guards son del temario CCNA y no tienen fuente en la carpeta. Datos de captura: tshark sobre stp.pcap.
export const stp = {
  id: 'stp',
  unidad: 2,
  title: 'STP y Rapid PVST+',
  keywords: 'spanning tree stp 802.1d rstp rapid pvst+ bpdu root bridge raiz prioridad bridge id puerto raiz designado bloqueado alternativo costo portfast bpdu guard root guard loop guard bucle',
  tldr: 'STP deja la red con forma de árbol aunque los cables formen anillos: elige un switch raíz, calcula el camino más barato hacia él desde cada switch y bloquea los puertos que cerrarían un bucle. Si algo se cae, recalcula y desbloquea.',
  goals: [
    'Explicar cómo se elige el root bridge y qué es el identificador de puente.',
    'Calcular el puerto raíz de cada switch y qué puerto se bloquea.',
    'Leer un BPDU en una captura: raíz, costo, puente, puerto y temporizadores.',
    'Explicar para qué sirven PortFast, BPDU guard y root guard.',
  ],
  body: `
<h2>El problema</h2>
<p>En la lección del switch vimos que un anillo de switches hace girar las tramas para siempre, porque Ethernet no tiene TTL. Pero sin anillos, un solo cable cortado deja media red aislada. Queremos los cables redundantes <strong>conectados</strong> y, a la vez, que el tráfico use un <strong>árbol</strong>: un solo camino entre cada par de switches.</p>

<h2>Cómo funciona</h2>
<h3>Los BPDU y el identificador</h3>
<p>Los switches intercambian <strong>BPDU</strong>, tramas a la dirección multicast <code>01:80:c2:00:00:00</code>. Cada switch tiene un <strong>identificador de puente</strong> de 64 bits: 16 bits de <strong>prioridad</strong> configurable (32768 por defecto) seguidos de su MAC, que lo hace único. Cada BPDU dice, en ese orden: quién cree que es la raíz, a qué costo está de ella, quién lo manda y por qué puerto: <code>&lt;raíz, costo, puente, puerto&gt;</code>. Un BPDU es mejor que otro si tiene menor raíz; si empatan, menor costo; después menor puente y, por último, menor puerto.</p>

<h3>Los tres pasos</h3>
<ol class="steps">
  <li><strong>Elegir la raíz</strong>: gana el identificador más chico (menor prioridad; si empatan, menor MAC). Todos sus puertos son <strong>designados</strong>.</li>
  <li><strong>Puerto raíz</strong> en cada uno de los demás switches: el que llega a la raíz con menor costo total, sumando el costo de cada puerto del camino. Hay uno solo por switch.</li>
  <li><strong>Designado en cada enlace</strong>: de las dos puntas, la que manda el mejor BPDU. El puerto que no es raíz ni designado queda <strong>bloqueado</strong>: no reenvía tramas de datos, pero sigue escuchando BPDU.</li>
</ol>
<div class="table-wrap"><table>
  <thead><tr><th>Ancho de banda</th><th>Costo recomendado por 802.1D</th></tr></thead>
  <tbody><tr><td>10 Mbps</td><td>2 000 000</td></tr><tr><td>100 Mbps</td><td>200 000</td></tr><tr><td>1 Gbps</td><td>20 000</td></tr><tr><td>10 Gbps</td><td>2 000</td></tr></tbody>
</table></div>
<p>El ejemplo de CNP3: Switch1, Switch4 y Switch9 en triángulo. Switch1 tiene el menor identificador y es la raíz. Switch9 está a costo 1 de la raíz. Switch4 podría ir directo (costo 3) o por Switch9 (1 + 1 = 2): su puerto raíz es el que va a Switch9. En el enlace Switch1–Switch4, el BPDU de Switch1 (costo 0) es mejor que el de Switch4: el puerto de Switch4 hacia Switch1 se bloquea.</p>

<h3>Fallas y convergencia</h3>
<p>La raíz manda su BPDU cada tanto y cada switch lo reenvía por sus puertos designados. Cada BPDU guardado envejece; si pasa el <em>máximo de edad</em> sin renovarse, el switch supone que algo se cayó y recalcula. Mientras recalcula no reenvía datos, porque la topología puede tener un bucle: ese es el corte que se siente cuando falla un enlace con STP clásico.</p>

<h3>Rapid PVST+, PortFast y los guards</h3>
<div class="note verificar"><p>Esta parte es del temario CCNA (2.5) y no tiene fuente en la carpeta: ni las variantes rápidas, ni los nombres de roles y estados, ni los valores por defecto. Probalo en Packet Tracer.</p></div>
<ul>
  <li><strong>Rapid STP</strong> converge en segundos en lugar de decenas de segundos. Agrega roles: <em>alternativo</em> (un camino de repuesto hacia la raíz, listo para reemplazar al puerto raíz) y <em>backup</em>. Los estados se reducen a descartando, aprendiendo y reenviando.</li>
  <li><strong>PVST+ y Rapid PVST+</strong> (Cisco) corren un árbol <strong>por VLAN</strong>: cada VLAN puede tener otra raíz y bloquear otro puerto, para repartir carga. Por eso el identificador lleva la VLAN sumada a la prioridad (<em>extended system ID</em>), y la prioridad se configura en múltiplos de 4096.</li>
  <li><strong>PortFast</strong>: un puerto hacia una PC pasa a reenviar de inmediato, sin esperar. Solo para puertos de acceso a equipos finales.</li>
  <li><strong>BPDU guard</strong>: si un puerto con PortFast recibe un BPDU (alguien enchufó un switch), lo apaga.</li>
  <li><strong>Root guard</strong>: si por un puerto llega un BPDU que se haría raíz, lo bloquea; protege la elección de la raíz.</li>
  <li><strong>Loop guard</strong>: si un puerto bloqueado deja de recibir BPDU (por ejemplo, por un enlace que solo anda en un sentido), no lo pasa a reenviar.</li>
</ul>

<h2>La captura: un BPDU cada 2 segundos</h2>
<p><code>stp.pcap</code> (wiki de Wireshark): 96 BPDU en 190 segundos, todos iguales, uno cada 2 s, del mismo switch. Así lo decodifica Wireshark:</p>
<pre>Destination: 01:80:c2:00:00:00          <span class="c">multicast de los switches</span>
Length: 38, LLC DSAP/SSAP 0x42          <span class="c">trama 802.3 (lección de Ethernet)</span>
BPDU Type: Configuration
Root Identifier:   <b>32768 / 100 / 00:1c:0e:87:78:00</b>
Root Path Cost:    <b>4</b>
Bridge Identifier: <b>32768 / 100 / 00:1c:0e:87:85:00</b>
Port identifier:   <b>0x8004</b>
Message Age: 1   Max Age: 20   Hello Time: 2   Forward Delay: 15</pre>
<ul>
  <li><strong>Quién manda y quién es raíz</strong>: el emisor (…85:00) no es la raíz (…78:00). Está a costo 4 de ella, y la edad del mensaje es 1: la información viene un salto más allá de la raíz.</li>
  <li><strong>El identificador</strong>: en los bytes aparece <code>80 64</code> = 32868 = 32768 + 100. Es la prioridad por defecto más la VLAN 100: un árbol por VLAN, como hace PVST+.</li>
  <li><strong>El puerto</strong> <code>0x8004</code>: prioridad de puerto 128 (0x80) y puerto número 4.</li>
  <li><strong>La MAC de origen</strong> de la trama (…85:04) no es la del puente (…85:00): el switch usa la MAC de cada puerto para mandar y su MAC base para identificarse.</li>
  <li><strong>Hello 2</strong> coincide con el ritmo de la captura; <strong>Max Age 20</strong> es cuánto espera sin BPDU antes de recalcular.</li>
</ul>
<div class="note verificar sin-fuente"><p>El costo 4 no está en la tabla de 802.1D de CNP3: Cisco usa por defecto otra escala (con 4 para 1 Gbps). Eso no tiene fuente en la carpeta.</p></div>

<h2>Comandos</h2>
<div class="note verificar"><p>Los comandos de IOS no tienen fuente en la carpeta: probalos en Packet Tracer.</p></div>
<pre>SW1(config)# spanning-tree mode rapid-pvst
SW1(config)# <b>spanning-tree vlan 10 root primary</b>       <span class="c">o: spanning-tree vlan 10 priority 4096</span>
SW1(config)# interface f0/1
SW1(config-if)# <b>spanning-tree portfast</b>
SW1(config-if)# <b>spanning-tree bpduguard enable</b>
SW1(config)# interface g0/2
SW1(config-if)# spanning-tree guard root
SW1# <b>show spanning-tree vlan 10</b>      <span class="c">raíz, identificador propio y rol, estado y costo de cada puerto</span></pre>
<p>Filtros de Wireshark: <code>stp</code>, <code>stp.flags.tc == 1</code> (cambios de topología), <code>stp.root.hw != 00:1c:0e:87:78:00</code> (alguien anuncia otra raíz).</p>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Un BPDU donde no debe haberlo.</strong> Un puerto de usuario que recibe BPDU tiene un switch (o un atacante con una herramienta) del otro lado. Si ese BPDU anuncia una prioridad más baja, puede robarse la raíz y hacer pasar el tráfico por él. BPDU guard y root guard están para eso.</li>
  <li><strong>Cambios de topología que no paran.</strong> Cada cambio hace que los switches vacíen rápido sus tablas MAC e inunden más. Un puerto que se cae y se levanta todo el tiempo se ve como una tormenta de BPDU con la marca de cambio de topología.</li>
  <li><strong>La raíz es un diseño, no un azar.</strong> Si nadie la fija, gana la MAC más baja: muchas veces el switch más viejo y lento del edificio. Fijá la raíz (y una de repuesto) en el núcleo.</li>
</ul>

<!--juegos-->

<h2>Para leer más</h2>
<p>STP es del estándar IEEE 802.1D, que no está en la carpeta; lo inventó Radia Perlman en 1985. CNP3, en <em>The Spanning Tree Protocol (802.1d)</em>, trae el orden de BPDU en Python, la tabla de costos, los roles y el ejemplo de tres switches paso a paso. Los labs de STP de netlab-examples (MIT) arman bucles con y sin STP para varios fabricantes.</p>
`,
  juegos: ['stp'],
  lab: {
    titulo: 'VLAN, trunks y STP en Packet Tracer',
    herramienta: 'Packet Tracer',
    verificar: true,
    enunciado: `<p>Tres switches en triángulo, con dos VLAN repartidas entre ellos. Configurá las VLAN y los trunks, mirá qué raíz y qué puerto bloqueado elige STP solo, y después forzá la raíz donde vos quieras. Al final, protegé los puertos de las PC.</p>`,
    topologia: `               SW1
         G0/1 /     \\ G0/2
             /       \\
       G0/1 /         \\ G0/1
         SW2 ───────── SW3
           G0/2     G0/2
  F0/1 │    │ F0/2   F0/1 │    │ F0/2
     PC-A  PC-C         PC-B  PC-D
  VLAN 10  VLAN 20   VLAN 10  VLAN 20`,
    pasos: [
      { titulo: 'VLAN y puertos de acceso', html: `<p>En SW2 y SW3: crear las VLAN 10 y 20 y poner F0/1 en la 10 y F0/2 en la 20 (<code>switchport mode access</code>, <code>switchport access vlan</code>). Crear las VLAN también en SW1, aunque no tenga PC. PC-A y PC-B en 192.168.10.0/24; PC-C y PC-D en 192.168.20.0/24.</p>` },
      { titulo: 'Trunks', html: `<p>Los seis puertos G0/1 y G0/2 en <code>switchport mode trunk</code>. Comprobá con <code>show interfaces trunk</code>.</p>
<p>Antes de probar: ¿PC-A le hace ping a PC-B? ¿Y a PC-C?</p>` },
      { titulo: 'Leer el árbol que se armó solo', html: `<pre>SW1# show spanning-tree vlan 10
SW2# show spanning-tree vlan 10
SW3# show spanning-tree vlan 10</pre>
<p>Anotá quién es la raíz y por qué (prioridad y MAC), el puerto raíz de cada switch y el puerto bloqueado. ¿Coincide con lo que predecís con el juego de esta lección?</p>` },
      { titulo: 'Elegir la raíz', html: `<pre>SW1(config)# spanning-tree vlan 10,20 root primary</pre>
<p>Volvé a mirar <code>show spanning-tree</code> en los tres. Antes de mirar: ¿qué puerto se va a bloquear ahora?</p>` },
      { titulo: 'Proteger los puertos de las PC', html: `<p>En F0/1 y F0/2 de SW2 y SW3: <code>spanning-tree portfast</code> y <code>spanning-tree bpduguard enable</code>. Después conectá un switch nuevo a F0/1 de SW2 y mirá qué le pasa al puerto.</p>` },
    ],
    verificacion: `<pre>SW1# show spanning-tree vlan 10     <span class="c">"This bridge is the root" después del paso 4</span>
SW2# show interfaces trunk           <span class="c">G0/1 y G0/2, VLAN 10 y 20 permitidas</span>
PC-A&gt; ping 192.168.10.x (PC-B)      <span class="c">responde; a PC-C no hay ruta</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> PC-A llega a PC-B: misma VLAN, por el trunk. A PC-C no: está en otra VLAN y no hay router (eso es la lección de ruteo entre VLAN).</p>
      <p><strong>Paso 3.</strong> Con todas las prioridades en 32768 (más la VLAN), gana la MAC más baja: depende de las MAC que te tocaron en Packet Tracer. En el switch más lejano de la raíz queda bloqueado el puerto del enlace entre los dos que no son raíz, del lado del que tiene peor identificador.</p>
      <p><strong>Paso 4.</strong> Con SW1 como raíz, SW2 y SW3 tienen el puerto raíz hacia SW1 y el enlace SW2–SW3 queda con un extremo bloqueado: el del switch con mayor identificador.</p>
      <p><strong>Paso 5.</strong> El switch nuevo manda BPDU; BPDU guard apaga F0/1 de SW2 (queda en estado de error). Hay que sacar la causa y levantar el puerto a mano.</p>`,
    jeremy: [{ curso: 'CCNA', dia: 'Day 16 y 17', tema: 'VLANs' }, { curso: 'CCNA', dia: 'Day 20', tema: 'Analyzing STP' }, { curso: 'CCNA', dia: 'Day 21', tema: 'Configuring Spanning Tree' }, { curso: 'CCNA', dia: 'Day 22', tema: 'Rapid STP' }],
  },
  quiz: [
    { q: '¿Cómo se elige el root bridge?', o: ['El que tiene más puertos', 'El de menor identificador: menor prioridad y, si empatan, menor MAC', 'El más nuevo', 'El que arranca primero'], a: 1,
      e: 'El identificador son 16 bits de prioridad seguidos de la MAC. Gana el más chico.' },
    { q: 'Todos los switches tienen prioridad 32768. ¿Quién es la raíz?', o: ['Ninguno', 'El de MAC más baja', 'El de MAC más alta', 'El que tenga el enlace más rápido'], a: 1,
      e: 'Con la prioridad empatada decide la MAC. Por eso conviene fijar la raíz a mano.' },
    { q: 'S4 llega a la raíz directo por un enlace de costo 3, o a través de S9 por 1 + 1. ¿Cuál es su puerto raíz?', o: ['El directo', 'El que va a S9', 'Los dos', 'Ninguno'], a: 1,
      e: 'El puerto raíz es el de menor costo total: 2 contra 3. Es el ejemplo de CNP3.' },
    { q: '¿Qué hace un puerto bloqueado?', o: ['Nada: está apagado', 'No reenvía tramas de datos, pero sigue recibiendo BPDU', 'Reenvía todo menos broadcast', 'Solo manda BPDU'], a: 1,
      e: 'Escucha BPDU para poder pasar a reenviar si el camino principal se cae.' },
    { q: 'En stp.pcap el identificador del puente es 32768 / 100 / 00:1c:0e:87:85:00. ¿Qué es el 100?', o: ['El costo', 'La VLAN, sumada a la prioridad: un árbol por VLAN', 'El número de puerto', 'La edad del mensaje'], a: 1,
      e: 'En los bytes aparece 0x8064 = 32768 + 100. Así PVST+ distingue el árbol de cada VLAN.' },
    { q: 'Un BPDU llega con Message Age 1 y Root Path Cost 4. ¿Qué podés decir del emisor?', o: ['Que es la raíz', 'Que no es la raíz: está a un salto y a costo 4 de ella', 'Que está bloqueado', 'Que tiene prioridad 4'], a: 1,
      e: 'La raíz manda con edad 0 y costo 0. Cada switch suma el costo de su puerto raíz y la edad crece en cada salto.' },
    { q: '¿Para qué sirve BPDU guard en un puerto con PortFast?', o: ['Para acelerar STP', 'Para apagar el puerto si recibe un BPDU: ahí debería haber una PC, no un switch', 'Para elegir la raíz', 'Para cifrar BPDU'], a: 1,
      e: 'Evita que alguien enchufe un switch (o una herramienta) y altere el árbol.' },
    { q: 'Nadie configuró prioridades y la raíz quedó en un switch viejo del último piso. ¿Por qué es un problema?', o: ['No es un problema', 'Porque todo el tráfico entre ramas pasa por la raíz y por sus enlaces, quizás los más lentos', 'Porque los switches viejos no mandan BPDU', 'Porque se apaga STP'], a: 1,
      e: 'El árbol se arma alrededor de la raíz: conviene que sea un switch del núcleo, fijado a mano.' },
  ],
  sources: [
    { title: 'O. Bonaventure, CNP3, The Spanning Tree Protocol (802.1d)', ref: '10-libros/cnp3-bonaventure/protocols_ethernet.md', url: 'https://www.computer-networking.info/',
      points: ['BPDU a la dirección de todos los puentes, identificador de 64 bits con prioridad 32768 por defecto.', 'Orden de BPDU <R, c, T, p> y vector de prioridad.', 'Tabla de costos por ancho de banda.', 'Roles raíz, designado y bloqueado; qué hace cada uno con BPDU y datos.', 'Ejemplo Switch1, Switch4, Switch9; edad y máximo de edad.', 'Licencia CC BY-SA 3.0.'] },
    { title: 'Captura stp.pcap (wiki de Wireshark)', ref: '40-trafico/muestras/stp.md', url: 'https://wiki.wireshark.org/SampleCaptures',
      points: ['Ficha: 96 BPDU de configuración.', 'Decodificación propia con tshark -V y -x: raíz, costo, puente, puerto 0x8004, temporizadores, 0x8064 y duración de 190 s.'] },
    { title: 'ipSpace, netlab-examples: STP', ref: '70-labs/netlab-examples/STP/examples/', url: 'https://github.com/ipspace/netlab-examples',
      points: ['Topologías con bucles, prioridades por VLAN y tipos de puerto (edge). Licencia MIT, © Ivan Pepelnjak (ipSpace.net AG) y colaboradores.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md', points: ['2.5 Rapid PVST+: raíz primaria y secundaria, roles y estados, PortFast, root guard, loop guard y BPDU guard. Solo nombra los temas.'] },
  ],
};
