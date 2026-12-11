// Unidad 12, lección 3. Playbooks propios, escritos desde cero. Laboratorio sobre ospf-basics de containerlab-free-labs
// (MIT): imagen frr-ssh con los usuarios admin (shell vtysh, maneja -c) y labshell (bash con sudo), clave cisco, puertos
// 2221–2223. Los routers FRR no tienen colección cisco.ios ni Python: se usa ansible.builtin.raw por SSH, que no necesita
// nada en el equipo. Los módulos y opciones de Ansible genéricos (raw, copy, assert, register, changed_when, when,
// delegate_to, lookup pipe) no tienen fuente en la carpeta: van marcados.
export const playbooks = {
  id: 'playbooks',
  unidad: 12,
  title: 'Playbooks propios contra routers FRR',
  keywords: 'playbook ansible yaml inventario raw ssh frr vtysh containerlab register debug changed_when failed_when when idempotencia assert copy delegate_to respaldo backup cumplimiento compliance check diff variables jinja2 bucle loop host_vars group_vars',
  tldr: 'Un playbook se escribe de a poco: primero tareas que solo leen, después respaldos, después controles y recién al final cambios. Contra routers FRR, que no tienen módulos propios ni Python, alcanza con raw: manda un comando por SSH y trae la salida. raw no es idempotente: hay que decirle a Ansible cuándo algo cambió (changed_when) y cuándo no hace falta correr (when). Con eso, la salida de Ansible vuelve a ser confiable.',
  goals: [
    'Escribir un inventario y un playbook que lean el estado de varios routers.',
    'Guardar la configuración de cada equipo en el nodo de control.',
    'Hacer idempotente una tarea que no lo es, con when y changed_when.',
    'Controlar que cada equipo cumpla una regla con assert.',
  ],
  body: `
<h2>El problema</h2>
<p>La colección <code>cisco.ios</code> sirve para equipos IOS. En el laboratorio tenemos routers FRR en contenedores: hablan una CLI parecida a la de IOS (<code>vtysh</code>), pero no hay módulos de Ansible para ellos en las fuentes y la imagen no trae Python, que la mayoría de los módulos necesitan en el equipo. ¿Se puede automatizar igual? Sí: con lo mínimo, entendiendo qué hace cada pieza.</p>

<h2>Cómo funciona</h2>
<h3>raw: un comando por SSH</h3>
<p>El módulo <code>ansible.builtin.raw</code> abre SSH y corre un comando, como <code>ssh equipo "comando"</code>. No necesita Python ni nada del otro lado, por eso sirve para equipos de red, contenedores mínimos y para instalar Python donde falta. A cambio, Ansible no sabe qué hizo el comando: <strong>raw siempre informa <code>changed</code></strong>, aunque solo haya leído.</p>
<p>En la imagen del laboratorio, el usuario <code>labshell</code> tiene bash y <code>sudo</code>; el comando que corremos es <code>sudo vtysh -c '…'</code>, y <code>vtysh</code> acepta varios <code>-c</code> seguidos, uno por línea de CLI.</p>

<h3>Las herramientas para que raw diga la verdad</h3>
<div class="table-wrap"><table>
  <tr><th>Palabra</th><th>Para qué</th></tr>
  <tr><td><code>register</code></td><td>Guarda el resultado de la tarea (con su <code>stdout</code> y <code>stdout_lines</code>) en una variable</td></tr>
  <tr><td><code>changed_when</code></td><td>Decide cuándo la tarea cuenta como cambio. <code>changed_when: false</code> para las que solo leen</td></tr>
  <tr><td><code>when</code></td><td>Corre la tarea solo si se cumple una condición: así una tarea de configuración no se repite si ya está hecha</td></tr>
  <tr><td><code>failed_when</code></td><td>Decide cuándo la tarea falló, por ejemplo si la salida dice <code>% Unknown command</code></td></tr>
  <tr><td><code>delegate_to: localhost</code></td><td>Corre la tarea en el nodo de control, con los datos del equipo: sirve para escribir archivos</td></tr>
  <tr><td><code>assert</code></td><td>Falla con un mensaje si una condición no se cumple: un control de cumplimiento</td></tr>
</table></div>
<p>El orden es el de la lección anterior: leer, respaldar, controlar, cambiar.</p>
<pre><span class="c"># leer.yml</span>
- name: Estado de OSPF
  hosts: frr
  gather_facts: false
  tasks:
    - name: vecinos OSPF
      ansible.builtin.raw: sudo vtysh -c 'show ip ospf neighbor'
      register: vecinos
      changed_when: false               <span class="c"># solo lee</span>

    - name: mostrar
      ansible.builtin.debug:
        var: vecinos.stdout_lines</pre>
<pre><span class="c"># syslog.yml: un cambio idempotente a mano</span>
- name: Registro en syslog
  hosts: frr
  gather_facts: false
  tasks:
    - name: leer la configuración
      ansible.builtin.raw: sudo vtysh -c 'show running-config'
      register: corriendo
      changed_when: false

    - name: activar el registro si falta
      ansible.builtin.raw: sudo vtysh -c 'configure terminal' -c 'log syslog informational'
      when: "'log syslog informational' not in corriendo.stdout"</pre>
<p>La segunda vez que corrés <code>syslog.yml</code>, la tarea de configuración aparece como <code>skipping</code>: el equipo ya cumple y Ansible no toca nada. Es lo que <code>ios_config</code> hace por dentro (leer la running-config, comparar, mandar solo lo que falta), escrito por nosotros.</p>
<div class="note verificar sin-fuente"><p>Los módulos <code>raw</code>, <code>debug</code>, <code>copy</code> y <code>assert</code>, y las palabras <code>register</code>, <code>changed_when</code>, <code>when</code> y <code>delegate_to</code>, no tienen fuente en la carpeta: salen de la documentación general de Ansible. Que <code>vtysh</code> acepta varios <code>-c</code> seguidos sí sale del lab: lo usan sus ejercicios de troubleshooting.</p></div>

<h2>Lo que devuelve Ansible</h2>
<p>Al final de cada corrida, Ansible imprime un resumen por equipo. Se lee como una captura:</p>
<pre>PLAY RECAP *********************************************************
r1  : ok=3  changed=1  unreachable=0  failed=0  skipped=0
r2  : ok=2  changed=0  unreachable=0  failed=0  skipped=1
r3  : ok=2  changed=0  unreachable=0  failed=0  skipped=1</pre>
<p>Acá r1 no tenía el syslog y se lo puso (<code>changed=1</code>); r2 y r3 ya lo tenían (<code>skipped=1</code>). Si todo dice <code>changed</code> en cada corrida, alguna tarea no es idempotente y el resumen ya no sirve para ver qué pasó. <code>unreachable</code> es un problema de SSH (puerto, usuario, clave); <code>failed</code>, un comando que falló o un <code>assert</code> que no se cumplió.</p>

<h2>Comandos</h2>
<pre>ansible-inventory -i inventario.ini --graph           <span class="c">¿están los tres?</span>
ansible frr -i inventario.ini -m raw -a "sudo vtysh -c 'show version'"   <span class="c">una tarea suelta</span>
ansible-playbook -i inventario.ini leer.yml
ansible-playbook -i inventario.ini syslog.yml -v      <span class="c">-v muestra la salida de cada tarea</span>
ansible-playbook -i inventario.ini syslog.yml --limit r1   <span class="c">solo en un equipo</span></pre>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>raw manda lo que le escribas.</strong> Una variable sin control dentro de un comando raw es una inyección de comandos con sudo en todos los routers. Las variables que vienen de afuera (un formulario, un ticket) no van en un comando sin validar.</li>
  <li><strong>Una clave en el inventario es una clave en Git.</strong> En el laboratorio la clave está en texto plano porque es <code>cisco</code>; en una red real va en un cofre cifrado o se usan claves SSH, y el usuario de automatización tiene solo el <code>sudo</code> que necesita (acá, <code>vtysh</code>; no todo).</li>
  <li><strong>El resumen es un registro.</strong> Guardar la salida de cada corrida (quién, cuándo, qué cambió en qué equipo) da un historial de cambios que se cruza con el syslog de los equipos.</li>
</ul>

<h2>Para leer más</h2>
<ul>
  <li>El laboratorio usa <a href="https://github.com/ciscoittech/containerlab-free-labs" target="_blank" rel="noopener">containerlab-free-labs</a> (MIT), el mismo de la lección de <a href="#/ospfv2">OSPFv2</a>.</li>
  <li>La tarea de la unidad, en <a href="#/troubleshooting">troubleshooting</a>, junta respaldo y control de cumplimiento en un solo playbook.</li>
</ul>
`,
  lab: {
    titulo: 'Ansible contra tres routers FRR',
    herramienta: 'containerlab + FRR + Ansible',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Levantá el lab <strong>ospf-basics</strong> de <code>containerlab-free-labs</code> (tres routers FRR en triángulo con OSPF) y manejalo con Ansible desde tu máquina: leer el estado, guardar las configuraciones, hacer un cambio idempotente y controlar que los tres cumplan una regla. Los playbooks los escribís vos; los del texto son un punto de partida.</p>
      <p>Necesitás Linux con <code>sudo</code>, Docker, containerlab, <code>git</code>, Python 3 con <code>ansible-core</code> y el paquete <code>sshpass</code> (para entrar con clave).</p>`,
    topologia: `            10.0.1.0/24
   r1 (:2221) ─────────── r2 (:2222)
        │                      │
        │ 10.0.2.0/24          │ 10.0.3.0/24
        └────── r3 (:2223) ────┘

   Nodo de control (tu Linux) ── SSH a 127.0.0.1:2221-2223 ── labshell / cisco`,
    pasos: [
      { titulo: 'Levantar el lab con SSH', html: `<pre>git clone https://github.com/ciscoittech/containerlab-free-labs
cd containerlab-free-labs
./build-frr-ssh.sh                       <span class="c">arma la imagen frr-ssh (con SSH y los usuarios)</span>
cd ospf-basics
sudo containerlab deploy -t topology.clab.yml
ssh -p 2221 labshell@127.0.0.1           <span class="c">clave cisco; salí con exit</span></pre>
<p>Esta vez sí hace falta la imagen <code>frr-ssh</code>: Ansible entra por SSH.</p>` },
      { titulo: 'Inventario', html: `<p>Fuera del repo del lab, en una carpeta tuya, creá <code>inventario.ini</code> y <code>ansible.cfg</code>:</p>
<pre><span class="c"># inventario.ini</span>
[frr]
r1 ansible_port=2221
r2 ansible_port=2222
r3 ansible_port=2223

[frr:vars]
ansible_host=127.0.0.1
ansible_user=labshell
ansible_password=cisco

<span class="c"># ansible.cfg</span>
[defaults]
host_key_checking = False</pre>
<pre>ansible frr -i inventario.ini -m raw -a "sudo vtysh -c 'show version'"</pre>
<p>Los tres tienen que contestar. Si dice <code>unreachable</code>, revisá el puerto y que esté <code>sshpass</code>.</p>` },
      { titulo: 'Leer', html: `<p>Escribí <code>leer.yml</code> (el del texto) y agregale una tarea con <code>show ip route ospf</code>. Corré dos veces. El resumen tiene que decir <code>changed=0</code> en los tres: si no, te faltó un <code>changed_when: false</code>.</p>` },
      { titulo: 'Respaldar', html: `<p>Escribí <code>respaldo.yml</code>: leé la running-config y guardala en el nodo de control, un archivo por equipo con la fecha en el nombre.</p>
<pre>    - name: guardar
      ansible.builtin.copy:
        content: "{{ corriendo.stdout }}"
        dest: "respaldos/{{ inventory_hostname }}-{{ lookup('pipe', 'date +%F') }}.cfg"
      delegate_to: localhost</pre>
<p>Creá antes la carpeta <code>respaldos</code>. Mirá un archivo: ¿es igual a lo que ves con <code>show running-config</code> en el router?</p>` },
      { titulo: 'Cambiar sin repetir', html: `<p>Corré <code>syslog.yml</code> (el del texto) dos veces. La primera: ¿cuántos <code>changed</code>? La segunda: ¿cuántos <code>skipped</code>? Ahora sacá el <code>when</code> y corré otra vez: ¿qué dice el resumen?</p>` },
      { titulo: 'Controlar', html: `<p>Escribí <code>cumple.yml</code> con un <code>assert</code> que falle si un router no tiene <code>log syslog informational</code> o no tiene <code>ospf router-id</code>. Después rompé r2 a mano y corré el control:</p>
<pre>docker exec clab-ospf-basics-r2 vtysh -c 'configure terminal' -c 'no log syslog informational'
ansible-playbook -i inventario.ini cumple.yml</pre>
<p>Al final: <code>sudo containerlab destroy -t topology.clab.yml</code>.</p>` },
    ],
    verificacion: `<pre>ansible frr -m raw ...                 <span class="c">r1, r2 y r3 contestan</span>
leer.yml, segunda vez                  <span class="c">changed=0 en los tres</span>
respaldos/                             <span class="c">r1-AAAA-MM-DD.cfg, r2-…, r3-… con hostname y router ospf</span>
syslog.yml, segunda vez                <span class="c">skipped=1, changed=0</span>
cumple.yml con r2 roto                 <span class="c">r2 failed=1; r1 y r3 ok</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> <code>raw</code> no necesita Python en el router, por eso funciona con un contenedor FRR mínimo. Si fallara con <code>sshpass</code>, alternativa: <code>ssh-copy-id -p 2221 labshell@127.0.0.1</code> y sacar <code>ansible_password</code>.</p>
<p><strong>Paso 3.</strong> Sin <code>changed_when: false</code>, las dos lecturas dicen <code>changed</code> en cada corrida aunque no tocaron nada. Con él, <code>ok=3 changed=0</code> (las dos lecturas y el debug).</p>
<p><strong>Paso 4.</strong> El archivo es la configuración que FRR tiene en memoria, igual a <code>show running-config</code>: <code>hostname</code>, las interfaces con <code>ip ospf area 0</code> y <code>router ospf</code> con su <code>router-id</code> y sus <code>network</code>. Se escribe en tu máquina porque la tarea va delegada a <code>localhost</code>. Si corrés el mismo día dos veces, <code>copy</code> compara el contenido y dice <code>ok</code> si no cambió: es idempotente por sí solo.</p>
<p><strong>Paso 5.</strong> Primera corrida: <code>changed=1</code> en los tres (el registro no está en las configuraciones del lab). Segunda: la tarea de configuración queda <code>skipped</code> y <code>changed=0</code>. Sin <code>when</code>, vuelve a decir <code>changed=1</code> en cada corrida: FRR acepta el comando repetido sin error, pero el resumen deja de distinguir un cambio real de uno que no pasó.</p>
<pre>    - name: control
      ansible.builtin.assert:
        that:
          - "'log syslog informational' in corriendo.stdout"
          - "'ospf router-id' in corriendo.stdout"
        fail_msg: "{{ inventory_hostname }} no cumple"</pre>
<p><strong>Paso 6.</strong> r2 sale <code>failed=1</code> con el mensaje “r2 no cumple”; r1 y r3, <code>ok</code>. Arreglarlo es correr <code>syslog.yml</code> otra vez: solo r2 dice <code>changed</code>. Ese es el ciclo de la tarea final: respaldar, controlar, corregir.</p>`,
    jeremy: [],
  },
  quiz: [
    { q: '¿Por qué el lab usa raw y no un módulo de configuración?', o: ['Porque es más rápido', 'Porque raw solo necesita SSH: los routers FRR no tienen Python ni módulos de Ansible en las fuentes', 'Porque raw es idempotente', 'Porque FRR no tiene CLI'], a: 1,
      e: 'raw corre el comando por SSH y trae la salida, sin nada del otro lado.' },
    { q: 'Una tarea raw solo corre un show. ¿Qué informa Ansible si no le decís nada?', o: ['ok', 'changed, siempre', 'skipped', 'failed'], a: 1,
      e: 'Ansible no sabe qué hizo el comando: hay que poner changed_when: false.' },
    { q: '¿Para qué sirve when en una tarea de configuración?', o: ['Para programarla a una hora', 'Para correrla solo si hace falta, por ejemplo si la línea no está en la running-config', 'Para que falle', 'Para guardar la salida'], a: 1,
      e: 'Así la segunda corrida dice skipped en vez de repetir el cambio.' },
    { q: 'La tarea que guarda el respaldo lleva delegate_to: localhost. ¿Por qué?', o: ['Para que sea más segura', 'Para que el archivo se escriba en el nodo de control y no en el router', 'Porque el router no tiene disco', 'Para no usar SSH'], a: 1,
      e: 'Corre en tu máquina, con las variables de cada router.' },
    { q: 'En el PLAY RECAP, r2 dice unreachable=1. ¿Qué revisás primero?', o: ['La configuración de OSPF', 'La conexión: puerto, usuario, clave o que el contenedor esté arriba', 'El assert', 'El when'], a: 1,
      e: 'unreachable es que Ansible no pudo entrar; failed es que entró y algo falló.' },
    { q: 'Un compañero pone en un comando raw una variable que viene de un formulario web, sin validar. ¿Qué riesgo hay?', o: ['Ninguno', 'Inyección de comandos con sudo en todos los routers', 'Que el playbook sea lento', 'Que el resumen diga changed'], a: 1,
      e: 'Lo que entra de afuera se valida antes de ir a un comando.' },
  ],
  sources: [
    { title: 'containerlab-free-labs: ospf-basics y build-frr-ssh.sh', ref: '70-labs/containerlab-free-labs/', url: 'https://github.com/ciscoittech/containerlab-free-labs',
      points: ['Topología ospf-basics (tres FRR, puertos SSH 2221–2223), configuraciones de los routers script de validación con vtysh -c y ejercicios que encadenan varios -c. Licencia MIT.', 'Imagen frr-ssh sobre FRR 10.4.4: usuarios admin (shell vtysh) y labshell (bash con sudo), clave cisco; no instala Python.'] },
    { title: 'Colección Ansible cisco.ios: ios_config', ref: '60-semisenior/automatizacion/cisco.ios-docs/cisco.ios.ios_config_module.md', url: 'https://github.com/ansible-collections/cisco.ios',
      points: ['Cómo logra la idempotencia un módulo de configuración (leer la running-config y mandar solo lo que falta), que acá se imita con when. GPL v3, solo resumido.'] },
  ],
};
