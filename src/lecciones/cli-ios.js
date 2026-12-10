// Unidad 0, lección 5, cierre de la unidad (lleva la tarea). Los comandos de IOS no tienen fuente en la carpeta: van con aviso.
// Datos de captura: tshark sobre The-Ultimate-PCAP.pcapng.gz, tramas Telnet 20976 a 21129.
export const cliIos = {
  id: 'cli-ios',
  unidad: 0,
  title: 'La CLI de IOS y la seguridad básica',
  keywords: 'cisco ios cli modo usuario privilegiado configuración enable secret consola vty ssh telnet running-config startup-config banner hostname',
  tldr: 'Los switches y routers Cisco se manejan desde una línea de comandos con modos. Lo primero que se configura en un equipo nuevo es quién puede entrar y por dónde, porque un equipo de red mal protegido le da a un atacante la red entera. Y Telnet, como vas a ver en una captura real, manda la contraseña a la vista.',
  goals: [
    'Moverte entre los modos de la CLI de IOS.',
    'Distinguir la configuración en ejecución de la guardada.',
    'Aplicar la seguridad básica de un equipo: contraseñas, usuario local y SSH.',
    'Mostrar con una captura por qué Telnet no se usa para administrar.',
  ],
  body: `
<h2>El problema</h2>
<p>Un router recién sacado de la caja no tiene contraseña. Quien llegue a su consola, o a una sesión remota si está habilitada, puede cambiar rutas, apagar interfaces o copiar todo el tráfico a otro lado. Antes que cualquier protocolo, hay que saber hablar con el equipo y cerrarle la puerta a los demás.</p>

<h2>Cómo funciona</h2>
<div class="note verificar"><p>Todo lo de IOS en esta lección (modos, comandos, salidas y valores por defecto) no tiene fuente en la carpeta de material: probalo en Packet Tracer antes de darlo por bueno. El CCNA solo nombra el tema (4.1, gestión con usuarios locales).</p></div>
<h3>Los modos</h3>
<div class="table-wrap"><table>
  <thead><tr><th>Modo</th><th>Indicador</th><th>Para qué</th><th>Cómo se entra</th></tr></thead>
  <tbody>
    <tr><td>Usuario</td><td><code>R1&gt;</code></td><td>Mirar poco</td><td>Al conectarse</td></tr>
    <tr><td>Privilegiado</td><td><code>R1#</code></td><td>Ver todo, guardar, reiniciar</td><td><code>enable</code></td></tr>
    <tr><td>Configuración global</td><td><code>R1(config)#</code></td><td>Cambiar la configuración del equipo</td><td><code>configure terminal</code></td></tr>
    <tr><td>Configuración de interfaz o línea</td><td><code>R1(config-if)#</code>, <code>R1(config-line)#</code></td><td>Cambiar una interfaz o un acceso</td><td><code>interface g0/0</code>, <code>line vty 0 4</code></td></tr>
  </tbody>
</table></div>
<p><code>exit</code> sube un nivel y <code>end</code> vuelve al modo privilegiado. El signo <code>?</code> muestra qué se puede escribir en cada punto y la tecla Tab completa los comandos.</p>
<h3>Dos configuraciones</h3>
<p>Lo que escribís entra en la <strong>running-config</strong>, en memoria, y tiene efecto inmediato. Si el equipo se reinicia, arranca con la <strong>startup-config</strong>, la guardada. Si no copiás una en la otra, perdés los cambios al reiniciar; y también te salva: si te quedás afuera por un error, un reinicio vuelve a lo último guardado.</p>
<h3>Las puertas de entrada</h3>
<ul>
  <li><strong>Consola</strong> (<code>line console 0</code>): el cable directo al equipo. Requiere acceso físico.</li>
  <li><strong>Líneas virtuales</strong> (<code>line vty</code>): acceso remoto por la red, con Telnet o SSH.</li>
  <li><strong>Modo privilegiado</strong>: protegido con <code>enable secret</code>, que se guarda con un hash. <code>enable password</code> es la versión vieja y débil.</li>
</ul>

<h2>La captura: Telnet a la vista</h2>
<p><em>The Ultimate PCAP</em> tiene una sesión Telnet completa (tramas 20976 a 21129) entre <code>2001:db8::2</code> (el cliente) y <code>2001:db8::1</code>, puerto 23 (el equipo). Con un solo filtro se lee todo:</p>
<pre><span class="c">$ tshark -r The-Ultimate-PCAP.pcapng.gz -Y telnet.data -T fields -e frame.number -e telnet.data</span>
20984   User Access Verification   Username:        <span class="c">← el equipo pide usuario</span>
20993   t                                          <span class="c">← el cliente teclea una letra</span>
20994   t                                          <span class="c">← el equipo la devuelve (eco)</span>
20995   e
20996   e
…       (así hasta completar <b>telnetuser</b>)
21015   Password:
21017   <b>L35j…</b>                                     <span class="c">← la contraseña completa, en texto plano (acá recortada)</span></pre>
<p>Cada letra del usuario viaja en su propio paquete y vuelve como eco para que aparezca en la pantalla del cliente. La contraseña no tiene eco, pero viaja igual: entera, legible, en la trama 21017. Cualquiera que capture en el camino la tiene. Con SSH, en la misma captura, solo se ve el intercambio de claves y después datos cifrados.</p>

<h2>Comandos</h2>
<pre>R1&gt; enable
R1# configure terminal
R1(config)# hostname R1
R1(config)# <b>enable secret</b> UnaClaveLarga
R1(config)# <b>username admin secret</b> OtraClaveLarga
R1(config)# service password-encryption          <span class="c">oculta las contraseñas que quedaron en texto (cifrado débil)</span>
R1(config)# banner motd # Acceso solo autorizado #
R1(config)# line console 0
R1(config-line)# login local
R1(config-line)# exit
R1(config)# ip domain-name lab.local
R1(config)# crypto key generate rsa modulus 2048   <span class="c">claves para SSH</span>
R1(config)# ip ssh version 2
R1(config)# line vty 0 4
R1(config-line)# login local
R1(config-line)# <b>transport input ssh</b>             <span class="c">solo SSH, nada de Telnet</span>
R1(config-line)# end
R1# show running-config
R1# <b>copy running-config startup-config</b>
R1# show ip interface brief                      <span class="c">resumen de interfaces y direcciones</span></pre>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Telnet en la red es un hallazgo.</strong> Un filtro <code>telnet</code> en Wireshark, o tráfico al puerto 23 en los logs de conexiones, muestra credenciales en texto plano. La captura de arriba es la prueba.</li>
  <li><strong>El plano de gestión es un objetivo.</strong> Quien controla un router controla lo que pasa por él. Las líneas vty deberían aceptar solo SSH y, mejor, solo desde la red de administración.</li>
  <li><strong>Usuarios con nombre.</strong> Con <code>login local</code> y un usuario por persona, los logs dicen quién entró. Con una contraseña compartida, no.</li>
  <li><strong>Lo que no se guarda se pierde, también para el atacante.</strong> Un cambio malicioso en la running-config desaparece al reiniciar, salvo que lo guarde: comparar running y startup es una forma rápida de detectar cambios.</li>
</ul>

<h2>Para leer más</h2>
<p>Esta lección no tiene RFC en la carpeta: Telnet y SSH tienen las suyas, pero no están entre las fuentes. Para practicar la CLI paso a paso, el curso gratuito de Jeremy's IT Lab la trabaja en sus primeros días (ver el lab).</p>
`,
  lab: {
    titulo: 'Primera red en Packet Tracer',
    herramienta: 'Packet Tracer',
    verificar: true,
    enunciado: `<p>Armá una PC, un switch y un router. Dejá el router con nombre, contraseñas, un usuario local, acceso por SSH (sin Telnet), un aviso legal y la configuración guardada. Comprobá que desde la PC entrás por SSH y no por Telnet.</p>`,
    topologia: `PC1 ─────── SW1 ─────── R1
192.168.1.10/24            G0/0 192.168.1.1/24
gateway 192.168.1.1`,
    pasos: [
      { titulo: 'Topología y direcciones', html: `<p>Conectá PC1 a SW1 y SW1 a la G0/0 de R1 con cables directos. En PC1, en <em>Desktop → IP Configuration</em>, poné 192.168.1.10/24 con gateway 192.168.1.1.</p>
<pre>R1(config)# interface g0/0
R1(config-if)# ip address 192.168.1.1 255.255.255.0
R1(config-if)# no shutdown</pre>` },
      { titulo: 'Nombre, contraseñas y usuario', html: `<p>Configurá el hostname, un <code>enable secret</code>, un usuario local con <code>secret</code> y <code>login local</code> en la consola. Agregá un banner.</p>` },
      { titulo: 'SSH y nada más', html: `<p>Generá las claves RSA (necesitás antes un nombre de dominio), activá SSH versión 2 y dejá las líneas vty con <code>login local</code> y solo SSH.</p>` },
      { titulo: 'Probar y guardar', html: `<p>Desde la <em>Command Prompt</em> de PC1, probá las dos formas de entrar. Antes: ¿cuál esperás que ande?</p>
<pre>C:\\&gt; telnet 192.168.1.1
C:\\&gt; ssh -l admin 192.168.1.1</pre>
<p>Guardá la configuración y comprobá que sobrevive a un reinicio del router.</p>` },
    ],
    verificacion: `<pre>R1# show running-config | section line vty    <span class="c">login local y transport input ssh</span>
R1# show ip ssh                                <span class="c">SSH habilitado, versión 2</span>
R1# show ip interface brief                    <span class="c">G0/0 con 192.168.1.1, up/up</span>
R1# show startup-config                        <span class="c">lo mismo que la running después de guardar</span></pre>`,
    solucion: `<pre>enable
configure terminal
hostname R1
enable secret UnaClaveLarga
username admin secret OtraClaveLarga
banner motd # Acceso solo autorizado #
interface g0/0
 ip address 192.168.1.1 255.255.255.0
 no shutdown
line console 0
 login local
ip domain-name lab.local
crypto key generate rsa modulus 2048
ip ssh version 2
line vty 0 4
 login local
 transport input ssh
end
copy running-config startup-config</pre>
<p>El Telnet desde PC1 se rechaza porque las vty solo aceptan SSH; el SSH pide la contraseña de <code>admin</code> y entra al modo usuario. Si después de reiniciar el router perdiste todo, te faltó el <code>copy running-config startup-config</code>.</p>`,
    jeremy: [{ curso: 'CCNA', dia: 'Day 04', tema: 'Basic Device Security' }, { curso: 'CCNA', dia: 'Day 42', tema: 'SSH' }],
  },
  quiz: [
    { q: '¿Qué indica el prompt <code>R1#</code>?', o: ['Modo usuario', 'Modo privilegiado', 'Configuración global', 'Configuración de interfaz'], a: 1,
      e: '<code>&gt;</code> es modo usuario, <code>#</code> es privilegiado (se entra con <code>enable</code>) y <code>(config)#</code> es configuración global.' },
    { q: 'Configuraste todo, el router se reinició y volvió sin tus cambios. ¿Qué pasó?', o: ['Se borró la startup-config', 'No copiaste la running-config en la startup-config', 'SSH borró la configuración', 'El banner reemplazó la configuración'], a: 1,
      e: 'Los cambios entran en la running-config, en memoria. Al arrancar, el equipo carga la startup-config: hay que guardar con <code>copy running-config startup-config</code>.' },
    { q: 'En la sesión Telnet de The Ultimate PCAP, ¿por qué cada letra del usuario aparece dos veces?', o: ['Porque Telnet manda todo dos veces por seguridad', 'Porque el cliente manda la letra y el equipo la devuelve como eco para mostrarla', 'Porque hay dos usuarios', 'Porque la captura está duplicada'], a: 1,
      e: 'Una trama del cliente al puerto 23 con la letra y otra del equipo de vuelta con la misma letra: el eco. La contraseña no tiene eco, pero viaja igual en texto plano.' },
    { q: '¿Qué ve un atacante que captura una sesión SSH, comparado con una Telnet?', o: ['Lo mismo', 'El intercambio de claves y después datos cifrados, sin credenciales legibles', 'Solo el usuario', 'Nada: SSH no se puede capturar'], a: 1,
      e: 'SSH cifra la sesión, incluida la autenticación. En Telnet, usuario y contraseña viajan legibles.' },
    { q: '¿Para qué sirve <code>transport input ssh</code> en las líneas vty?', o: ['Para activar Telnet y SSH', 'Para aceptar solo SSH como acceso remoto', 'Para cifrar la consola', 'Para guardar la configuración'], a: 1,
      e: 'Limita los protocolos aceptados en las líneas virtuales: con solo SSH, Telnet queda rechazado. (A verificar en Packet Tracer.)' },
    { q: '¿Por qué conviene <code>login local</code> con un usuario por persona en lugar de una contraseña compartida?', o: ['Porque es más rápido', 'Porque así los registros dicen quién entró y se puede quitar el acceso a una sola persona', 'Porque SSH no admite contraseñas', 'Porque es obligatorio en Packet Tracer'], a: 1,
      e: 'Con usuarios con nombre hay trazabilidad y se puede revocar individualmente. Con una clave compartida, todos son el mismo.' },
  ],
  tarea: {
    titulo: 'La sucursal que tarda',
    escenario: `<p>Una empresa tiene su centro de datos en Buenos Aires y una sucursal en Tucumán, unidas por 1200 km de fibra con un enlace de 100 Mbps. En la sucursal pasan tres cosas:</p>
<ol>
  <li>Todas las noches se manda un respaldo de 5 GB al centro de datos.</li>
  <li>El sistema de ventas, alojado en Buenos Aires, hace 50 consultas chiquitas, una después de la otra, por cada venta. Los cajeros dicen que “cada venta tarda”.</li>
  <li>El router de la sucursal se administra desde Buenos Aires por Telnet.</li>
</ol>
<p>El gerente propone pasar el enlace a 1 Gbps “para que ande todo más rápido”.</p>`,
    entregables: ['Cuánto tarda en transmitirse el respaldo a 100 Mbps y a 1 Gbps.', 'El piso de demora por venta que impone la distancia, sin importar el ancho de banda.', 'Si el aumento a 1 Gbps resuelve cada problema, y qué propondrías para el sistema de ventas.', 'Qué riesgo tiene administrar el router por Telnet y qué cambiarías.'],
    criterios: [
      'Calculo el respaldo con el × 8: 5 × 10⁹ × 8 bits / 10⁸ bps = 400 s (unos 6 min 40 s) a 100 Mbps, y 40 s a 1 Gbps.',
      'Calculo la propagación: 1200 km / 2 × 10⁸ m/s = 6 ms de ida, un RTT de al menos 12 ms y al menos 0,6 s por venta por las 50 idas y vueltas.',
      'Concluyo que 1 Gbps acelera el respaldo pero casi no cambia la venta, que depende de la propagación.',
      'Propongo algo que reduzca la distancia o las idas y vueltas: un servidor local (por ejemplo, en una VM o un contenedor en la sucursal) o agrupar las consultas.',
      'Explico que Telnet manda las credenciales en texto plano y propongo SSH con usuario local, restringido a la red de administración.',
    ],
    solucion: `<p><strong>Respaldo.</strong> 5 GB = 5 × 10⁹ bytes = 4 × 10¹⁰ bits. A 100 Mbps: 4 × 10¹⁰ / 10⁸ = 400 s, unos 6 minutos y 40 segundos. A 1 Gbps: 40 s. La propagación (6 ms) no pesa nada al lado de eso: acá manda la transmisión, y el aumento sirve.</p>
<p><strong>Ventas.</strong> La señal en fibra viaja a 2 × 10⁸ m/s: 1 200 000 m / 2 × 10⁸ = 6 ms de ida, 12 ms de ida y vuelta como mínimo, sin contar colas ni procesamiento. Con 50 consultas en serie son al menos 0,6 s por venta, y eso no lo cambia el ancho de banda: cada consulta es chiquita y su transmisión dura microsegundos. Con 1 Gbps la venta sigue tardando casi lo mismo.</p>
<p><strong>Qué haría.</strong> Acercar el servicio (un servidor de ventas local en la sucursal, en una VM o un contenedor, que sincronice con Buenos Aires) o cambiar la aplicación para que haga menos idas y vueltas. El aumento de enlace se justifica, si acaso, por el respaldo.</p>
<p><strong>Gestión.</strong> Telnet manda usuario y contraseña legibles, como se ve en la sesión de <em>The Ultimate PCAP</em>: cualquiera en el camino de esos 1200 km que capture el tráfico se lleva las credenciales del router. Hay que pasar a SSH, con un usuario por persona y Telnet deshabilitado en las vty, y, mejor, aceptar conexiones solo desde la red de administración (esto último con una ACL, unidad 6).</p>`,
  },
  sources: [
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Sesión Telnet (tramas 20976 a 21129) extraída con tshark: aviso de acceso, usuario con eco y contraseña en texto plano en la trama 21017. La contraseña se muestra recortada.', 'SSH en la misma captura, cifrado.', 'La captura no se redistribuye.'] },
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/foundation_performance.md', url: 'https://book.systemsapproach.org/foundation/performance.html',
      points: ['§1.5.1: fórmula de latencia y velocidad de la señal en fibra, usadas en la tarea.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md', points: ['4.1: gestión con usuarios locales. Solo nombra el tema; los comandos de IOS quedan a verificar en Packet Tracer.'] },
  ],
};
