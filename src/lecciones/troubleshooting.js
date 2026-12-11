// Unidad 12, lección 5 (cierra la unidad, con la tarea). Método de troubleshooting: no hay fuente en la carpeta que lo
// desarrolle; es propio y va marcado. CNP3 (Bonaventure, CC BY 3.0), ejercicios de IPv6: depurar un traceroute que no
// llega mirando la tabla de reenvío de cada router hasta encontrar un bucle (adaptado con atribución). containerlab-free-
// labs ospf-basics (MIT): ejercicios de romper y arreglar (sin network, área distinta, hello distinto). Los comandos debug
// de IOS no tienen fuente: se marcan para Packet Tracer. Jeremy's IT Lab ENCOR 013 (Debug): solo se recomienda.
export const troubleshooting = {
  id: 'troubleshooting',
  unidad: 12,
  title: 'Troubleshooting: método y debug',
  keywords: 'troubleshooting resolucion de problemas metodo diagnostico hipotesis abajo hacia arriba bottom-up arriba hacia abajo top-down divide y venceras seguir el camino comparar linea de base debug terminal monitor undebug all logging buffered cpu show ping traceroute bucle documentar cambio respaldo cumplimiento',
  tldr: 'Resolver un problema de red es un método, no una corazonada: definir bien el síntoma, juntar datos, proponer una causa, probarla con un cambio por vez, verificar y dejarlo escrito. Para elegir por dónde mirar hay cuatro caminos: de abajo hacia arriba por las capas, de arriba hacia abajo, desde el medio (un ping divide en dos) y siguiendo el camino del paquete equipo por equipo. Los show muestran el estado; debug muestra los eventos en vivo, pero cuesta CPU y se usa acotado y con tiempo.',
  goals: [
    'Aplicar un método de troubleshooting de seis pasos.',
    'Elegir entre abajo hacia arriba, arriba hacia abajo, dividir y seguir el camino.',
    'Usar debug sin poner en riesgo el equipo.',
    'Usar respaldos y controles de cumplimiento para encontrar qué cambió.',
  ],
  body: `
<h2>El problema</h2>
<p>“No anda Internet” no es un problema que se pueda arreglar: es un síntoma. Detrás puede haber un cable, una VLAN, un DHCP, una ruta, un DNS o un firewall. Cambiar cosas al azar hasta que ande funciona a veces, pero deja la red peor documentada que antes y no sirve la próxima vez. Un método ordena la búsqueda.</p>
<div class="note verificar sin-fuente"><p>El método y los cuatro caminos no tienen fuente en la carpeta: son la práctica habitual, escrita con palabras propias.</p></div>

<h2>Cómo funciona</h2>
<h3>Seis pasos</h3>
<ol>
  <li><strong>Definir el problema.</strong> ¿Quién no llega a qué, desde cuándo, siempre o a veces? ¿Antes andaba? ¿Qué cambió? “Las PC del piso 3 no llegan al servidor de archivos desde las 9:40” ya es medio diagnóstico.</li>
  <li><strong>Juntar datos.</strong> <code>show</code>, <code>ping</code>, <code>traceroute</code>, el syslog, una captura, la configuración de ayer.</li>
  <li><strong>Proponer una causa</strong> que explique todos los síntomas, no solo uno.</li>
  <li><strong>Probarla</strong> con un cambio por vez. Si no era, se deshace antes de probar otra.</li>
  <li><strong>Verificar</strong> que el síntoma original se fue y que no apareció otro.</li>
  <li><strong>Documentar</strong>: qué pasó, por qué y qué se cambió. Es lo que hace más corto el próximo problema.</li>
</ol>

<h3>Por dónde mirar</h3>
<div class="table-wrap"><table>
  <tr><th>Camino</th><th>Cómo</th><th>Conviene cuando</th></tr>
  <tr><td><strong>De abajo hacia arriba</strong></td><td>Capa 1 (luz, cable, <code>show interfaces</code>), después 2 (VLAN, MAC, STP), 3 (IP, rutas), 4 y aplicación</td><td>El problema parece físico o no tenés idea; es lento pero no se saltea nada</td></tr>
  <tr><td><strong>De arriba hacia abajo</strong></td><td>Empezás por la aplicación y bajás</td><td>Solo falla una aplicación y las demás andan</td></tr>
  <tr><td><strong>Desde el medio</strong></td><td>Un <code>ping</code> divide: si anda, la capa 3 para abajo está bien y subís; si no, bajás</td><td>Casi siempre: es el más rápido para empezar</td></tr>
  <tr><td><strong>Seguir el camino</strong></td><td>Equipo por equipo por donde pasa el paquete: tabla de rutas, ARP, ACL de cada salto</td><td>Problemas de ruteo, de ida y vuelta distinta o de bucles</td></tr>
</table></div>
<p>Dos atajos: <strong>comparar</strong> con algo que anda (otra PC del mismo piso, otro switch igual) y con la <strong>línea de base</strong> (la configuración y el estado de cuando andaba). Por eso los respaldos de la lección anterior valen tanto: un <code>diff</code> entre la configuración de ayer y la de hoy muchas veces es el diagnóstico completo.</p>

<h2>La captura: un traceroute que no llega</h2>
<p>CNP3 trae un caso de sus ejercicios de IPv6, en una red de laboratorio con tres routers: un <code>traceroute6</code> desde un host muestra el primer salto y después solo asteriscos. Siguiendo el camino, se mira la tabla de reenvío de cada router. r3 manda bien los paquetes hacia r1. Pero cuando r1 genera su mensaje ICMPv6 de “límite de saltos excedido” de vuelta al host de origen, lo manda a r2, y r2 lo devuelve a r1: el paquete da vueltas entre los dos hasta que se le acaba el límite de saltos, y el host nunca recibe la respuesta.</p>
<pre>traceroute6 al destino
 1  r3                        <span class="c">contesta</span>
 2  *                         <span class="c">r1 contesta, pero su respuesta queda en el bucle r1 ↔ r2</span>
 3  *
 4  *</pre>
<p>La lección del ejemplo: los asteriscos no dicen “el problema está en el salto 2”. Dicen que <strong>la respuesta</strong> no volvió, y la vuelta puede ir por otro camino. Para encontrarlo hubo que mirar las tablas de ida y de vuelta.</p>
<p>Adaptado de O. Bonaventure, <em>Computer Networking: Principles, Protocols and Practice</em>, ejercicios de IPv6, CC BY 3.0.</p>

<h2>Comandos</h2>
<h3>debug en IOS</h3>
<p>Los <code>show</code> muestran una foto del estado. <code>debug</code> muestra los eventos a medida que pasan: cada Hello de OSPF, cada cambio de estado de un vecino. Es la herramienta para ver <em>por qué</em> algo no avanza. También es peligrosa: cada mensaje lo procesa la CPU, y un <code>debug</code> amplio en un router cargado lo puede dejar sin responder.</p>
<pre>show processes cpu sorted                  <span class="c">antes: ¿cuánta CPU hay libre?</span>
terminal monitor                           <span class="c">ver los mensajes en una sesión SSH (en consola se ven solos)</span>
debug ip ospf adj                          <span class="c">acotado: solo adyacencias OSPF</span>
debug ip ospf hello
show debugging                             <span class="c">qué debug hay prendidos</span>
undebug all                                <span class="c">apagar todo (atajo: u all)</span>
terminal no monitor</pre>
<p>Reglas: acotado (un protocolo, una interfaz, una vecindad), con poco tráfico, con el <code>undebug all</code> ya escrito, y mejor guardando los mensajes en el búfer (<code>logging buffered</code>) que inundando la consola. En un router con mucho tráfico, nunca <code>debug ip packet</code> sin filtro.</p>
<div class="note verificar"><p>Los comandos <code>debug</code> de IOS no tienen fuente en la carpeta: comprobalos en Packet Tracer. Para practicar más, el laboratorio 013 (Debug) del curso ENCOR de Jeremy’s IT Lab trabaja exactamente esto.</p></div>
<h3>En FRR</h3>
<pre>show ip ospf neighbor
show ip ospf interface eth1                <span class="c">área, hello, dead, tipo de red</span>
show running-config
show logging                               <span class="c">los mensajes de debug van al log</span></pre>
<p>Los ejercicios de romper y arreglar del lab <code>ospf-basics</code> sirven de práctica con el método: sacar un <code>network</code>, poner un área distinta en r3, cambiar el hello de una interfaz de r1. En cada uno, definí el síntoma antes de buscar la causa.</p>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Problema o ataque.</strong> Una adyacencia que se cae, rutas que cambian solas, un ARP que no cierra: casi siempre es un error, pero el método es el mismo que en un incidente (unidad 8). Si el <code>diff</code> de la configuración muestra un cambio que nadie hizo, deja de ser troubleshooting.</li>
  <li><strong>El debug también deja huellas.</strong> Un <code>debug</code> olvidado consume CPU y llena el log; uno prendido por alguien que no debía puede estar mirando tráfico. <code>show debugging</code> es parte de revisar un equipo.</li>
  <li><strong>Documentar es dejar evidencia.</strong> El registro de qué se cambió y por qué, con hora, es lo que permite separar después el cambio de quien arreglaba del cambio de un intruso.</li>
</ul>

<h2>Para leer más</h2>
<ul>
  <li>O. Bonaventure, <em>CNP3</em>, ejercicios de IPv6 (el caso del traceroute6 y el bucle).</li>
  <li><a href="https://github.com/ciscoittech/containerlab-free-labs" target="_blank" rel="noopener">containerlab-free-labs</a>, ospf-basics: “Troubleshooting Exercises”.</li>
  <li>La lección de <a href="#/diag-cliente">diagnóstico desde el cliente</a> tiene las herramientas de la PC.</li>
</ul>
`,
  quiz: [
    { q: '¿Cuál es el primer paso del método?', o: ['Reiniciar el router', 'Definir bien el problema: quién no llega a qué, desde cuándo y qué cambió', 'Prender debug', 'Llamar al proveedor'], a: 1,
      e: 'Un buen síntoma ya es medio diagnóstico.' },
    { q: 'Hacés ping al servidor y anda, pero la aplicación no. ¿Qué camino seguís?', o: ['Revisar los cables', 'Subir: capa 4 y aplicación (puerto, firewall, servicio)', 'Cambiar la VLAN', 'Reiniciar todo'], a: 1,
      e: 'El ping dividió: de la capa 3 para abajo está bien.' },
    { q: 'Probás una causa, cambiás algo y no se arregla. ¿Qué hacés antes de probar otra?', o: ['Nada, seguís', 'Deshacés el cambio', 'Cambiás dos cosas más', 'Guardás la configuración'], a: 1,
      e: 'Un cambio por vez; si no era, se deshace.' },
    { q: 'Un traceroute muestra el salto 1 y después asteriscos. ¿Qué sabés seguro?', o: ['Que el salto 2 está caído', 'Que las respuestas no vuelven: el problema puede estar en el camino de vuelta', 'Que es un firewall', 'Que hay un bucle en el salto 1'], a: 1,
      e: 'En el caso de CNP3, r1 contestaba pero su respuesta quedaba en un bucle entre r1 y r2.' },
    { q: '¿Por qué debug es riesgoso en un router de producción?', o: ['Porque borra la configuración', 'Porque cada mensaje lo procesa la CPU y un debug amplio puede dejarlo sin responder', 'Porque corta OSPF', 'No es riesgoso'], a: 1,
      e: 'Acotado, con poco tráfico y con undebug all a mano.' },
    { q: 'Ayer andaba y hoy no. ¿Qué es lo más rápido de mirar?', o: ['El manual del equipo', 'La diferencia entre la configuración respaldada ayer y la de hoy', 'La tabla ARP', 'El debug de todo'], a: 1,
      e: 'Para eso sirven los respaldos automáticos.' },
  ],
  tarea: {
    titulo: 'Respaldos diarios y un control de cumplimiento',
    escenario: `<p>Una empresa tiene 40 routers y switches Cisco IOS en tres sitios. Las configuraciones se guardan “cuando alguien se acuerda”, cada administrador entra con su usuario local y nadie sabe si todos los equipos tienen el NTP, el syslog y el SSH que pide la política. El mes pasado un switch perdió su configuración al reiniciarse (nunca se había guardado) y se tardó un día en rearmarla.</p>
<p>La política de la empresa dice que todo equipo tiene que:</p>
<ul>
  <li>sincronizar con <code>ntp server 10.0.0.10</code>;</li>
  <li>mandar syslog a <code>logging host 10.0.0.20</code>;</li>
  <li>aceptar solo SSH en las líneas VTY (<code>transport input ssh</code>);</li>
  <li>no tener <code>snmp-server community public</code>;</li>
  <li>tener la running-config guardada en la startup-config.</li>
</ul>
<p>Hay una máquina Linux en la red de gestión para instalar Ansible. Te piden automatizar los respaldos y el control, sin cambiar nada en los equipos en esta etapa.</p>`,
    entregables: [
      'El inventario: grupos, variables de conexión y dónde van las credenciales.',
      'El playbook de respaldo: qué módulo, qué parámetros, dónde y con qué nombre queda cada archivo, y cada cuánto corre.',
      'El playbook de cumplimiento: cómo controlás cada una de las cinco reglas y qué pasa cuando un equipo no cumple.',
      'Cómo comprobás que los dos playbooks no cambian nada en los equipos.',
      'Qué cuidados de seguridad tienen el nodo de control, las credenciales y los respaldos.',
      'Cómo usarías los respaldos el día que algo deja de andar.',
    ],
    criterios: [
      'Inventario por sitio (y por tipo si hace falta), con ansible_connection=ansible.netcommon.network_cli y ansible_network_os=cisco.ios.ios. Usuario propio de automatización (no el de una persona), por AAA si existe; la clave en un cofre cifrado o en una variable de entorno, nunca en texto plano en el repositorio.',
      'Respaldo con ios_config y backup: true más backup_options (dir_path por sitio, filename con equipo y fecha), o ios_command con show running-config y copy delegado a localhost. Corre todos los días (cron en el nodo de control) y los archivos van a un repositorio Git para ver diferencias.',
      'Cumplimiento sin cambiar nada: ios_command (o ios_facts) para traer la configuración y assert con cada regla, o ios_config con diff_against: intended e intended_config. Las cuatro primeras reglas se controlan buscando las líneas en la running-config (y la ausencia de la comunidad public); la quinta, con diff_against: startup o comparando running y startup.',
      'El que no cumple aparece como failed con un mensaje que dice qué regla rompe; el resultado se guarda (o se manda al syslog o a un ticket) en vez de quedar solo en la pantalla. Se usa ignore_errors o se juntan los resultados para que un equipo que falla no corte el control de los demás.',
      'Comprobación: --check --diff y dos corridas seguidas con changed=0 (o solo los respaldos nuevos). Nada de save_when, lines ni state que cambie.',
      'Seguridad: el nodo de control es crítico (acceso restringido, actualizado, registro); el usuario de automatización tiene solo los privilegios necesarios y sus accesos quedan en el accounting; los respaldos tienen hashes de claves y comunidades SNMP, así que el repositorio es privado y con acceso limitado.',
      'Uso: ante un problema, diff entre el respaldo de antes y el de hoy (línea de base); ante un equipo que pierde la configuración, se restaura desde el respaldo; un cambio en el diff que no tiene ticket se investiga como posible incidente.',
    ],
    solucion: `<p><strong>1. Inventario.</strong> Un grupo por sitio (<code>sitio_a</code>, <code>sitio_b</code>, <code>sitio_c</code>) dentro de un grupo <code>ios</code> con las variables comunes:</p>
<pre>[ios:children]
sitio_a
sitio_b
sitio_c

[ios:vars]
ansible_connection=ansible.netcommon.network_cli
ansible_network_os=cisco.ios.ios
ansible_user=automata
ansible_password="{{ vault_clave_automata }}"</pre>
<p>La clave vive en un archivo cifrado con Ansible Vault (o se pasa por variable de entorno en el cron). El usuario <code>automata</code> se crea en el servidor AAA con privilegio de solo lectura en esta etapa: no hace falta más para leer configuraciones.</p>
<p><strong>2. Respaldo.</strong></p>
<pre>- name: Respaldo diario
  hosts: ios
  gather_facts: false
  tasks:
    - name: guardar la running-config
      cisco.ios.ios_config:
        backup: true
        backup_options:
          dir_path: "respaldos/{{ group_names | first }}"
          filename: "{{ inventory_hostname }}.cfg"</pre>
<p>Sin <code>lines</code> ni <code>save_when</code>, el módulo solo lee y guarda. El nombre sin fecha es a propósito: los archivos van a un repositorio Git y la historia la lleva Git (<code>git diff</code> de ayer a hoy, <code>git log</code> por equipo). Corre todos los días con cron en el nodo de control, seguido de un <code>git commit</code>. Ojo: con privilegio de solo lectura, <code>show running-config</code> puede no mostrar todo; si es así, el usuario necesita el nivel justo para ese comando.</p>
<p><strong>3. Cumplimiento.</strong></p>
<pre>    - name: leer
      cisco.ios.ios_command:
        commands: show running-config
      register: rc

    - name: reglas
      ansible.builtin.assert:
        that:
          - "'ntp server 10.0.0.10' in rc.stdout[0]"
          - "'logging host 10.0.0.20' in rc.stdout[0]"
          - "'transport input ssh' in rc.stdout[0]"
          - "'snmp-server community public' not in rc.stdout[0]"
        fail_msg: "{{ inventory_hostname }} no cumple la política"
      ignore_errors: true

    - name: ¿está guardada?
      cisco.ios.ios_config:
        diff_against: startup
        diff_ignore_lines:
          - ntp clock .*</pre>
<p>La quinta regla sale del diff contra la startup, que se ve corriendo con <code>--diff</code>: si muestra diferencias, la running no está guardada. Más prolijo todavía: un <code>assert</code> por regla, cada uno con su mensaje, para que el informe diga cuál rompe. <code>transport input ssh</code> buscado así es débil (puede estar en una sola línea VTY): una versión mejor usa el módulo de recursos o <code>parents: line vty 0 4</code> con <code>diff_against: intended</code>. El resultado (<code>ansible-playbook … &gt; informe-FECHA.txt</code> o un callback que mande a syslog) queda guardado.</p>
<p><strong>4. Sin cambios.</strong> Primero <code>--check --diff</code> en un equipo (<code>--limit</code>), después en todos. Dos corridas seguidas: el respaldo dice <code>changed</code> solo si cambió el archivo, el control dice <code>ok</code> o <code>failed</code>, nunca <code>changed</code>. Ninguna tarea tiene <code>lines</code>, <code>save_when</code> ni <code>state</code>.</p>
<p><strong>5. Seguridad.</strong> El nodo de control tiene acceso a los 40 equipos: solo los administradores entran, se actualiza, y sus conexiones quedan registradas. El usuario <code>automata</code> tiene solo lectura y sus sesiones aparecen en el accounting de AAA. Los respaldos tienen los hashes de las claves y las comunidades SNMP: el repositorio es privado, cifrado en disco si se puede, y no se sube a un servicio público.</p>
<p><strong>6. Uso.</strong> Cuando algo deja de andar, el primer dato es <code>git diff</code> entre el respaldo de ayer y el de hoy de los equipos del camino. Si un switch pierde la configuración, se restaura desde el respaldo (y el control de la regla 5 avisa antes de que pase). Un cambio que aparece en el diff y no tiene ticket se investiga como incidente. Siguiente etapa: corregir los desvíos con <code>ios_config</code> y <code>save_when: modified</code>, primero en el laboratorio.</p>`,
  },
  sources: [
    { title: 'O. Bonaventure, Computer Networking: Principles, Protocols and Practice', ref: '10-libros/cnp3-bonaventure/exercises_ipv6.md', url: 'https://www.computer-networking.info/',
      points: ['Ejercicios de IPv6: un traceroute6 que no llega, depurado mirando la tabla de reenvío de cada router hasta encontrar el bucle r1 ↔ r2 del mensaje ICMPv6 de vuelta. CC BY 3.0, adaptado con atribución.'] },
    { title: 'containerlab-free-labs: ospf-basics, Troubleshooting Exercises', ref: '70-labs/containerlab-free-labs/ospf-basics/README.md', url: 'https://github.com/ciscoittech/containerlab-free-labs',
      points: ['Romper y arreglar: sacar un network, área distinta en r3, hello distinto en r1; síntoma, arreglo y verificación. Licencia MIT.'] },
    { title: 'Colección Ansible cisco.ios: ios_config e ios_command', ref: '60-semisenior/automatizacion/cisco.ios-docs/', url: 'https://github.com/ansible-collections/cisco.ios',
      points: ['Para la tarea: backup y backup_options (dir_path, filename), diff_against startup e intended, diff_ignore_lines, ios_command con commands. GPL v3, solo resumido.'] },
  ],
};
