// Unidad 12, lección 2. Colección Ansible cisco.ios (GPL v3, solo resumida): README (requisitos, network_cli, libssh,
// paramiko obsoleto), ios_command (comandos de consulta, wait_for, retries, interval; no entra en modo configuración),
// ios_config (lines, parents, before, after, match, replace, backup y backup_options, save_when, diff_against,
// intended_config, comandos completos para idempotencia, content con plantillas; valores devueltos commands, updates,
// backup_path), ios_facts (ansible_net_*, gather_subset, gather_network_resources) e ios_vlans (estados de los módulos de
// recursos). Temario CCNA 5.5. Los conceptos generales de Ansible (nodo de control, inventario, playbook, --check) no
// tienen fuente en la carpeta.
export const ansible = {
  id: 'ansible',
  unidad: 12,
  title: 'Ansible y la colección cisco.ios',
  keywords: 'ansible playbook inventario nodo de control agentless sin agente ssh yaml tarea task modulo coleccion cisco.ios network_cli ansible_network_os ios_command ios_config ios_facts ios_vlans modulo de recursos state merged replaced overridden deleted gathered rendered parsed idempotencia changed check diff backup save_when intended_config jinja2 plantilla',
  tldr: 'Ansible repite tareas en muchos equipos sin instalarles nada: se conecta por SSH desde una máquina de control, siguiendo un inventario y un playbook escrito en YAML. Para equipos Cisco IOS usa la colección cisco.ios: ios_command corre comandos de consulta, ios_config aplica líneas de configuración, ios_facts junta datos, y los módulos de recursos (ios_vlans, ios_interfaces, …) reciben el estado deseado como datos y calculan solos los comandos. La clave es la idempotencia: correr dos veces no cambia nada la segunda.',
  goals: [
    'Explicar las piezas de Ansible: nodo de control, inventario, playbook, tarea y módulo.',
    'Elegir entre ios_command, ios_config, ios_facts y un módulo de recursos.',
    'Distinguir los estados merged, replaced, overridden, deleted, gathered, rendered y parsed.',
    'Escribir tareas idempotentes y usar backup y diff para cambiar con red.',
  ],
  body: `
<h2>El problema</h2>
<p>Cambiar el servidor NTP en 200 switches a mano es lento y deja errores. Un script propio que entre por SSH y tipee comandos sirve una vez, pero no sabe si el cambio ya estaba hecho, no muestra qué va a cambiar antes de cambiarlo y se rompe con el primer equipo que contesta distinto. Ansible resuelve eso: describe lo que querés y lo aplica igual en todos, mostrando qué cambió.</p>

<h2>Cómo funciona</h2>
<h3>Las piezas</h3>
<ul>
  <li><strong>Nodo de control</strong>: la máquina donde corre Ansible (tu Linux). Los equipos no necesitan agente: con los de red, Ansible habla por SSH.</li>
  <li><strong>Inventario</strong>: la lista de equipos, en grupos, con sus variables (dirección, usuario, tipo de equipo).</li>
  <li><strong>Playbook</strong>: un archivo YAML con una o más jugadas; cada jugada dice a qué grupo apunta y qué <strong>tareas</strong> correr, en orden.</li>
  <li><strong>Módulo</strong>: lo que hace cada tarea. Los módulos vienen en <strong>colecciones</strong>; la de Cisco IOS es <code>cisco.ios</code>.</li>
</ul>
<pre><span class="c"># inventario.ini</span>
[routers]
r1 ansible_host=192.0.2.1
r2 ansible_host=192.0.2.2

[routers:vars]
ansible_connection=ansible.netcommon.network_cli
ansible_network_os=cisco.ios.ios
ansible_user=automata

<span class="c"># ntp.yml</span>
- name: NTP en todos los routers
  hosts: routers
  gather_facts: false
  tasks:
    - name: servidor NTP
      cisco.ios.ios_config:
        lines:
          - ntp server 192.0.2.10
        save_when: modified</pre>
<p>Con equipos de red el módulo no corre en el equipo: corre en el nodo de control, que abre una sesión de CLI por SSH (la conexión <code>network_cli</code>) y tipea por vos. La colección pide Ansible Core 2.16 o más nuevo, Python 3.10 y la colección <code>ansible.netcommon</code>; para el SSH usa <code>ansible-pylibssh</code> (el viejo <code>paramiko</code> quedó obsoleto).</p>
<div class="note verificar sin-fuente"><p>Los conceptos generales de Ansible (inventario en formato INI, <code>hosts</code>, <code>gather_facts</code>, <code>ansible-playbook --check</code>) no tienen fuente en la carpeta: salen de la documentación de Ansible, que no está. Lo de <code>cisco.ios</code> sale de los documentos de la colección.</p></div>

<h3>Los módulos de cisco.ios</h3>
<div class="table-wrap"><table>
  <tr><th>Módulo</th><th>Para qué</th><th>Parámetros clave</th></tr>
  <tr><td><code>ios_command</code></td><td>Correr comandos de consulta y traer la salida. No entra en modo configuración.</td><td><code>commands</code>; <code>wait_for</code> con <code>retries</code> e <code>interval</code> para esperar una condición (“que el vecino esté FULL”)</td></tr>
  <tr><td><code>ios_config</code></td><td>Aplicar líneas de configuración como las escribirías en la CLI.</td><td><code>lines</code> y <code>parents</code> (la sección); <code>before</code>/<code>after</code>; <code>match</code> y <code>replace</code>; <code>backup</code>; <code>save_when</code>; <code>diff_against</code> e <code>intended_config</code></td></tr>
  <tr><td><code>ios_facts</code></td><td>Juntar datos del equipo (versión, modelo, interfaces, direcciones) como variables <code>ansible_net_…</code></td><td><code>gather_subset</code>, <code>gather_network_resources</code></td></tr>
  <tr><td>De recursos: <code>ios_vlans</code>, <code>ios_interfaces</code>, <code>ios_static_routes</code>, <code>ios_ospfv2</code>, <code>ios_acls</code>…</td><td>Describís el recurso como datos y el módulo calcula los comandos.</td><td><code>config</code> y <code>state</code></td></tr>
</table></div>

<h3>Idempotencia</h3>
<p>Una tarea idempotente se puede correr cien veces: la primera cambia lo que falta y las demás informan “nada que hacer” (<code>ok</code> en vez de <code>changed</code>). Para lograrlo, <code>ios_config</code> lee la running-config y solo manda las líneas que no están. La documentación avisa la trampa: hay que escribir los comandos <strong>completos, como aparecen en la running-config</strong>. Si escribís <code>shut</code>, el módulo no lo encuentra (en la configuración dice <code>shutdown</code>) y lo manda siempre: la tarea queda “changed” para siempre.</p>
<p>Tres parámetros de <code>ios_config</code> para cambiar con red:</p>
<ul>
  <li><code>backup: true</code> guarda la running-config completa antes de tocar nada (el módulo devuelve <code>backup_path</code>).</li>
  <li><code>save_when</code>: por defecto <code>never</code>, así que los cambios quedan solo en la running-config. <code>modified</code> guarda si la running quedó distinta de la startup; <code>changed</code>, si la tarea cambió algo; <code>always</code>, siempre.</li>
  <li><code>diff_against</code>: con <code>intended</code> y una <code>intended_config</code> (la configuración maestra), compara sin cambiar nada; con <code>startup</code>, muestra lo que no se guardó. <code>diff_ignore_lines</code> saca de la comparación las líneas que cambian solas, como el reloj.</li>
</ul>

<h3>Módulos de recursos y sus estados</h3>
<p>En vez de líneas de CLI, un módulo de recursos recibe el estado deseado. Con <code>ios_vlans</code> y estas VLAN en el equipo: 10, 20, 30 y 44:</p>
<div class="table-wrap"><table>
  <tr><th><code>state</code></th><th>Qué hace</th><th>Con <code>config</code> = VLAN 20 (MTU 700) y 50</th></tr>
  <tr><td><code>merged</code> (por defecto)</td><td>Agrega o cambia solo lo que escribiste</td><td>Crea la 50, cambia la MTU de la 20; el resto igual</td></tr>
  <tr><td><code>replaced</code></td><td>Reemplaza entera cada VLAN listada (lo no escrito vuelve al valor por defecto)</td><td>La 20 queda solo con lo escrito; crea la 50; 10, 30 y 44 no se tocan</td></tr>
  <tr><td><code>overridden</code></td><td>Deja exactamente lo listado y borra el resto</td><td>Quedan solo 20 y 50: <code>no vlan 10</code>, <code>no vlan 30</code>, <code>no vlan 44</code></td></tr>
  <tr><td><code>deleted</code></td><td>Borra lo listado (sin <code>config</code>, todo)</td><td>Borra la 20 y la 50</td></tr>
  <tr><td><code>gathered</code></td><td>Lee el equipo y devuelve datos. No cambia nada</td><td>—</td></tr>
  <tr><td><code>rendered</code></td><td>Devuelve los comandos que mandaría, sin conectarse</td><td>—</td></tr>
  <tr><td><code>parsed</code></td><td>Convierte en datos una salida de <code>show</code> que le pasás</td><td>—</td></tr>
</table></div>
<p><code>overridden</code> es el más poderoso y el más peligroso: si la lista está incompleta, borra lo que falte. <code>rendered</code> es el mejor amigo de una revisión: muestra los comandos antes de mandar nada.</p>

<h2>Lo que devuelve una tarea</h2>
<p>Ansible no captura paquetes, pero cada tarea devuelve un resultado que conviene leer como una captura. El de <code>ios_config</code> trae, entre otros:</p>
<pre>changed: true                          <span class="c">¿cambió algo?</span>
commands:                              <span class="c">lo que se mandó (o se mandaría)</span>
  - router ospf 1
  - router-id 192.0.2.1
updates: [ ... ]                       <span class="c">las mismas líneas, en el orden en que se aplicaron</span>
backup_path: backup/r1_config.2026-12-10@22:28:34   <span class="c">si backup: true</span></pre>
<p>Con <code>ansible-playbook --check --diff</code> Ansible corre sin cambiar y muestra las diferencias: es el ensayo antes del cambio.</p>

<h2>Comandos</h2>
<pre>python3 -m pip install ansible-core ansible-pylibssh
ansible-galaxy collection install cisco.ios       <span class="c">trae ansible.netcommon</span>
ansible-doc cisco.ios.ios_config                   <span class="c">la documentación del módulo, en la terminal</span>
ansible-inventory -i inventario.ini --graph
ansible-playbook -i inventario.ini ntp.yml --check --diff   <span class="c">ensayo</span>
ansible-playbook -i inventario.ini ntp.yml                  <span class="c">de verdad</span></pre>
<div class="note verificar sin-fuente"><p>Los comandos de instalación y de <code>ansible-playbook</code> no tienen fuente en la carpeta. La versión mínima de Ansible y los paquetes de Python salen del README de la colección.</p></div>

<!--juegos-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>El nodo de control es una llave maestra.</strong> Tiene credenciales para entrar a todos los equipos. Las claves no van en texto plano en el inventario (Ansible tiene un cofre cifrado, <em>vault</em>), el usuario de automatización tiene solo los privilegios que necesita, y sus accesos quedan en el accounting de AAA.</li>
  <li><strong>Un playbook equivocado es un incidente a escala.</strong> Un <code>overridden</code> con la lista incompleta borra VLAN en toda la red en segundos. Por eso: <code>--check</code>, <code>rendered</code>, revisión de otra persona y primero en un equipo.</li>
  <li><strong>Los respaldos son evidencia y son secretos.</strong> <code>backup: true</code> deja configuraciones completas en el nodo de control: con hashes de claves y comunidades SNMP. Se guardan como cualquier dato sensible.</li>
  <li><strong>Comparar con la maestra es detectar.</strong> <code>diff_against: intended</code> corrido todos los días muestra cualquier cambio que no pasó por la herramienta: un desvío o algo peor.</li>
</ul>
<div class="note verificar sin-fuente"><p>Ansible Vault no tiene fuente en la carpeta.</p></div>

<h2>Para leer más</h2>
<ul>
  <li>Documentación de la colección <code>cisco.ios</code>: README, <code>ios_command</code>, <code>ios_config</code>, <code>ios_facts</code> e <code>ios_vlans</code> (<a href="https://github.com/ansible-collections/cisco.ios" target="_blank" rel="noopener">GitHub</a>).</li>
  <li>En la lección siguiente escribís playbooks propios contra routers FRR.</li>
</ul>
`,
  juegos: ['playbook'],
  quiz: [
    { q: '¿Qué hay que instalar en un router para manejarlo con Ansible?', o: ['Un agente de Ansible', 'Nada: Ansible entra por SSH desde el nodo de control', 'Python', 'Un controlador'], a: 1,
      e: 'Con network_cli el módulo corre en el nodo de control y tipea en la CLI.' },
    { q: 'Querés la salida de show ip ospf neighbor de todos los routers. ¿Qué módulo?', o: ['ios_config', 'ios_command', 'ios_vlans', 'ios_facts'], a: 1,
      e: 'ios_command corre comandos de consulta; no entra en modo configuración.' },
    { q: 'Una tarea con ios_config usa la línea “shut” y siempre sale changed. ¿Por qué?', o: ['Un error de Ansible', 'Porque en la running-config figura “shutdown”: el módulo no encuentra “shut” y la manda cada vez', 'Porque falta backup', 'Porque falta save_when'], a: 1,
      e: 'Los comandos abreviados no son idempotentes: escribilos como en la running-config.' },
    { q: 'Por defecto, ¿ios_config guarda los cambios en la startup-config?', o: ['Sí, siempre', 'No: save_when vale never si no lo cambiás', 'Solo si hay backup', 'Solo con overridden'], a: 1,
      e: 'Con save_when: modified guarda si la running quedó distinta.' },
    { q: 'El equipo tiene las VLAN 10, 20 y 30. Aplicás ios_vlans con config = VLAN 20 y state: overridden. ¿Qué queda?', o: ['10, 20 y 30', 'Solo la 20', '10 y 30', 'Ninguna'], a: 1,
      e: 'overridden deja exactamente lo listado y borra lo demás.' },
    { q: '¿Qué estado de un módulo de recursos muestra los comandos sin conectarse al equipo?', o: ['gathered', 'rendered', 'merged', 'parsed'], a: 1,
      e: 'gathered lee el equipo; parsed convierte una salida que le pasás.' },
    { q: 'Querés saber si los routers cumplen la configuración maestra sin cambiar nada. ¿Qué usás?', o: ['state: overridden', 'ios_config con diff_against: intended e intended_config', 'ios_command con write memory', 'backup: true'], a: 1,
      e: 'Compara la running con la maestra y no toca el equipo.' },
  ],
  sources: [
    { title: 'Colección Ansible cisco.ios: README y documentación de módulos', ref: '60-semisenior/automatizacion/cisco.ios-docs/', url: 'https://github.com/ansible-collections/cisco.ios',
      points: ['README: Ansible Core 2.16, Python 3.10, ansible.netcommon, ansible-pylibssh (paramiko obsoleto), conexión network_cli.', 'ios_command: commands, wait_for, retries, interval. ios_config: lines, parents, before, after, match, replace, backup, save_when, diff_against, intended_config, diff_ignore_lines, comandos completos para la idempotencia; devuelve commands, updates, backup_path.', 'ios_facts: ansible_net_*, gather_subset, gather_network_resources. ios_vlans: estados merged, replaced, overridden, deleted, gathered, rendered, parsed y sus ejemplos. GPL v3, solo resumido.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md', url: 'https://learningnetwork.cisco.com/s/ccna-exam-topics',
      points: ['5.5: usar mecanismos de gestión de configuración como Ansible para ejecutar comandos. Solo como lista de temas.'] },
  ],
};
