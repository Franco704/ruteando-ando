// Unidad 12, lección 1. Temario CCNA v2.0, 5.3 (enfoques de gestión: por equipo, en la nube, por controlador, por
// automatización e infraestructura como código): solo como lista de temas. Cisco Campus LAN and WLAN Design Guide (2020),
// "Operate": ISE para AAA de administradores, DNA Center (diseño, política, aprovisionamiento, assurance, APIs REST
// hacia el norte con RBAC), Prime Infrastructure (inventario, archivo de configuraciones, plantillas, alarmas): solo
// resumida. Colección cisco.ios (README y docs): network_cli, datos estructurados. La gestión en la nube y la
// infraestructura como código no tienen fuente en la carpeta más allá del temario.
export const gestion = {
  id: 'gestion',
  unidad: 12,
  title: 'Enfoques de gestión de la red',
  keywords: 'gestion de red administracion plano de gestion por equipo cli ssh snmp syslog nube cloud controlador controller sdn northbound southbound api rest json yaml automatizacion ansible infraestructura como codigo iac git dna center prime plantillas inventario archivo de configuraciones rbac',
  tldr: 'Hay cinco maneras de administrar una red: equipo por equipo (CLI, SSH, SNMP), desde un tablero en la nube, desde un controlador que habla con los equipos y ofrece una API, con herramientas de automatización que repiten tareas en muchos equipos, y como código: la configuración deseada vive en archivos versionados y se aplica sola. No se excluyen: casi todas las redes mezclan varias. Lo que cambia es dónde está la verdad de la configuración y quién puede tocarla.',
  goals: [
    'Comparar la gestión por equipo, en la nube, por controlador, por automatización y como código.',
    'Explicar qué es una API hacia el norte y hacia el sur de un controlador.',
    'Reconocer qué tareas de operación conviene automatizar primero.',
    'Ubicar los riesgos de seguridad de cada enfoque.',
  ],
  body: `
<h2>El problema</h2>
<p>Hasta acá configuramos todo entrando a cada equipo por SSH. Con tres routers anda; con trescientos switches, cambiar el servidor NTP es una tarde de copiar y pegar, y alguno queda distinto. Con el tiempo cada equipo tiene su historia: nadie sabe con certeza cómo está configurada la red ni quién cambió qué. El temario de CCNA nombra cinco enfoques para salir de ahí.</p>

<h2>Cómo funciona</h2>
<h3>Los cinco enfoques</h3>
<div class="table-wrap"><table>
  <tr><th>Enfoque</th><th>Cómo es</th><th>Dónde está la verdad</th><th>Le cuesta</th></tr>
  <tr><td><strong>Por equipo</strong></td><td>CLI por SSH, una caja por vez; SNMP y syslog para mirar (unidad 5)</td><td>En cada equipo</td><td>Escalar, mantener todo igual, saber qué cambió</td></tr>
  <tr><td><strong>En la nube</strong></td><td>Los equipos se conectan a un tablero del fabricante en Internet; se configura y se mira desde el navegador</td><td>En la nube del fabricante</td><td>Depender de Internet y del proveedor; los datos de la red quedan afuera</td></tr>
  <tr><td><strong>Por controlador</strong></td><td>Un controlador propio arma la configuración de muchos equipos desde una intención (“estas VLAN en este edificio”) y ofrece una API</td><td>En el controlador</td><td>El controlador es crítico; cada fabricante tiene el suyo</td></tr>
  <tr><td><strong>Por automatización</strong></td><td>Una herramienta (Ansible, scripts) repite tareas en muchos equipos por SSH o por API</td><td>Repartida: en los playbooks y en los equipos</td><td>Si alguien sigue cambiando a mano, los equipos se alejan de lo escrito</td></tr>
  <tr><td><strong>Como código</strong> (IaC)</td><td>La configuración deseada se escribe en archivos de texto, vive en un repositorio con historia y revisión, y una herramienta la aplica</td><td>En el repositorio</td><td>Disciplina: nada se toca a mano</td></tr>
</table></div>
<div class="note verificar sin-fuente"><p>La gestión en la nube y la infraestructura como código no tienen fuente en la carpeta más allá del nombre en el temario de CCNA (5.3).</p></div>

<h3>El controlador y sus dos caras</h3>
<p>La guía de diseño de campus de Cisco describe a DNA Center como el controlador del campus, con cuatro áreas: <strong>diseño</strong> (sitios, direcciones, DNS, DHCP, imágenes de software), <strong>política</strong> (redes virtuales, grupos y quién habla con quién), <strong>aprovisionamiento</strong> (llevar todo eso a los equipos) y <strong>assurance</strong> (salud de equipos y clientes, trazas de camino). Un controlador tiene dos lados:</p>
<ul>
  <li><strong>Hacia el sur</strong> (<em>southbound</em>): cómo le habla a los equipos para configurarlos y leerlos.</li>
  <li><strong>Hacia el norte</strong> (<em>northbound</em>): la API con la que otros programas le piden cosas. La guía dice que todas las funciones del controlador están en una API REST hacia el norte, con el mismo control de acceso por roles (RBAC) que la interfaz web.</li>
</ul>
<p>La misma guía cuenta lo que hacía la generación anterior (Prime Infrastructure), que es lo mínimo que una red necesita aunque no tenga controlador: un <strong>inventario</strong> que se actualiza solo, un <strong>archivo de configuraciones</strong> con varias versiones de cada equipo, <strong>plantillas</strong> para aplicar la misma configuración a muchos equipos con sus valores propios, y <strong>alarmas</strong> con los eventos y el syslog. Y para la gente: un servidor AAA (ISE) con grupos de equipos y de administradores, para que la mesa de ayuda solo pueda correr comandos de consulta.</p>

<h3>Datos, no texto</h3>
<p>Lo que hace posible automatizar es pasar del texto de un <code>show</code>, pensado para una persona, a <strong>datos estructurados</strong> que un programa puede leer: JSON o YAML. La colección <code>cisco.ios</code> de Ansible lo muestra: el módulo <code>ios_vlans</code> en estado <code>gathered</code> se conecta, lee las VLAN y las devuelve como una lista de objetos; en estado <code>parsed</code>, convierte una salida de <code>show vlan</code> que ya tenías. Es lo mismo que hace un controlador por dentro.</p>
<pre><span class="c"># show vlan (texto para una persona)</span>
10   ventas                           active    Gi0/1, Gi0/2
<span class="c"># lo mismo como datos (YAML)</span>
- vlan_id: 10
  name: ventas
  state: active</pre>

<h3>Por dónde empezar</h3>
<p>No hace falta un controlador para dejar de trabajar a mano. Lo que más rinde, en orden:</p>
<ol>
  <li><strong>Leer</strong>: juntar inventario y estado de todos los equipos (no cambia nada, no rompe nada).</li>
  <li><strong>Respaldar</strong>: guardar la configuración de cada equipo todos los días, con fecha.</li>
  <li><strong>Comparar</strong>: controlar que cada equipo cumpla lo mínimo (NTP, syslog, SSH sin Telnet, banner) y avisar si no.</li>
  <li><strong>Cambiar</strong>: recién ahí, aplicar cambios desde la herramienta, primero en modo de prueba.</li>
</ol>
<p>Es el camino de esta unidad: Ansible en la lección siguiente, los playbooks en la otra y la tarea final, que hace los pasos 2 y 3.</p>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Cuanto más centralizado, más vale la llave.</strong> Un controlador, un tablero en la nube o el equipo donde corre Ansible pueden cambiar toda la red: sus credenciales y su API son un blanco de primera. RBAC, MFA y registro de cada pedido.</li>
  <li><strong>Los cambios dejan rastro, si se los busca.</strong> Con gestión por equipo, el rastro es el syslog de cada caja (<code>%SYS-5-CONFIG_I</code>, unidad 5) y el accounting de AAA (unidad 6). Con IaC, cada cambio es un commit con autor y revisión: un cambio en un equipo que no aparece en el repositorio es una alarma.</li>
  <li><strong>El archivo de configuraciones es evidencia.</strong> Comparar la configuración de hoy con la de ayer es la forma más rápida de ver qué cambió antes de un incidente. También es información sensible: tiene claves, comunidades SNMP y la topología.</li>
</ul>

<h2>Para leer más</h2>
<ul>
  <li>Cisco, <em>CCNA 200-301 v2.0 Exam Topics</em>, sección 5.0.</li>
  <li>Cisco, <em>Campus LAN and Wireless LAN Design Guide</em>: “Operate: Common Components in Campus Designs”.</li>
  <li>Las lecciones de <a href="#/snmp">SNMP</a> y <a href="#/syslog">syslog</a> son la base de la gestión por equipo.</li>
</ul>
`,
  lab: {
    titulo: 'Leer el estado como texto y como datos',
    herramienta: 'Linux (ip, jq)',
    verificar: 'sin-fuente',
    enunciado: `<p>Sin equipos de red ni permisos especiales: le pedís a tu propia máquina sus direcciones IPv4, primero recortando el texto que imprime <code>ip addr</code> y después con su salida en JSON. Ves cuál de los dos se rompe. Necesitás <code>iproute2</code> y <code>jq</code>.</p>`,
    pasos: [
      { titulo: 'Recortar texto', html: `<pre>ip addr
ip addr | grep inet | awk '{print $2}'</pre>
<p>Antes de mirar: ¿te devuelve solo direcciones IPv4?</p>` },
      { titulo: 'Pedir datos', html: `<pre>ip -j addr | jq '.[0]'
ip -j addr | jq -r '.[] | .ifname as $i | .addr_info[] | select(.family == "inet") | "\\($i) \\(.local)/\\(.prefixlen)"'</pre>
<p>¿Qué campos tiene cada dirección? ¿Por qué la segunda consulta no se confunde con IPv6?</p>` },
      { titulo: 'Lo mismo con las rutas', html: `<pre>ip route
ip -j route | jq -r '.[] | select(.dst == "default") | .gateway'</pre>
<p>Escribí la versión con <code>grep</code> y <code>awk</code> que saque el gateway por defecto. ¿Qué pasa si hay dos rutas por defecto con distinta métrica?</p>` },
    ],
    verificacion: `<pre><span class="c">paso 1: aparecen también las direcciones IPv6, porque "inet6" contiene "inet"</span>
<span class="c">paso 2: una línea por dirección IPv4, con el nombre de la interfaz</span>
<span class="c">paso 3: el gateway (o los gateways) por defecto, uno por línea</span></pre>`,
    solucion: `<p><strong>Paso 1.</strong> <code>grep inet</code> también encuentra las líneas <code>inet6</code>: la lista sale mezclada con IPv6. Se arregla con <code>grep 'inet '</code> (con un espacio)… hasta que otra versión del comando cambie el formato. El texto está pensado para una persona, y cualquier cambio de formato rompe el recorte sin avisar.</p>
<p><strong>Paso 2.</strong> En JSON cada dirección es un objeto con campos con nombre (<code>family</code>, <code>local</code>, <code>prefixlen</code>, <code>scope</code>…): se elige por <code>family == "inet"</code>, no por un pedazo de texto. Es la diferencia entre un <code>show vlan</code> y el <code>gathered</code> de <code>ios_vlans</code>.</p>
<p><strong>Paso 3.</strong> Con dos defaults, <code>jq</code> devuelve los dos gateways y podés elegir por <code>.metric</code>. La versión de texto (<code>ip route | awk '/^default/ {print $3}'</code>) también devuelve dos líneas, pero para quedarte con la de menor métrica tenés que adivinar en qué columna está, y esa columna no es siempre la misma.</p>`,
  },
  quiz: [
    { q: 'En la gestión por equipo, ¿dónde está la “verdad” de la configuración?', o: ['En un repositorio', 'En cada equipo, por separado', 'En el controlador', 'En la nube'], a: 1,
      e: 'Por eso cuesta saber si todos están iguales y quién cambió qué.' },
    { q: '¿Qué es la API hacia el norte de un controlador?', o: ['El protocolo con el que configura los switches', 'La interfaz con la que otros programas le piden cosas al controlador', 'Un cable', 'El syslog'], a: 1,
      e: 'Hacia el sur le habla a los equipos; hacia el norte, a las aplicaciones.' },
    { q: '¿Qué distingue a la infraestructura como código?', o: ['Que no usa SSH', 'Que la configuración deseada vive en archivos versionados y revisados, y una herramienta la aplica', 'Que corre en la nube', 'Que no necesita equipos'], a: 1,
      e: 'El repositorio es la verdad; un cambio a mano es un desvío.' },
    { q: '¿Por qué automatizar necesita datos estructurados?', o: ['Porque son más lindos', 'Porque un programa no puede interpretar con seguridad un texto pensado para personas; JSON o YAML se leen sin ambigüedad', 'Porque ocupan menos', 'Porque los pide SNMP'], a: 1,
      e: 'Es lo que hacen los estados gathered y parsed de los módulos de recursos.' },
    { q: '¿Qué conviene automatizar primero?', o: ['Los cambios de configuración en producción', 'La lectura: inventario, estado y respaldos', 'El borrado de VLAN', 'Las actualizaciones de software'], a: 1,
      e: 'No cambia nada y ya rinde.' },
    { q: 'Según la guía de Cisco, ¿cómo se controla qué puede hacer cada administrador?', o: ['Con una clave compartida', 'Con un servidor AAA que asigna permisos por grupo de usuarios y de equipos (RBAC)', 'Con VLAN', 'No se controla'], a: 1,
      e: 'La mesa de ayuda, solo comandos de consulta.' },
    { q: 'Un equipo cambió su configuración y no hay ningún commit que lo explique. En una red con IaC, ¿qué es eso?', o: ['Normal', 'Un desvío para investigar: alguien tocó a mano o algo no autorizado', 'Un error del repositorio', 'Una actualización'], a: 1,
      e: 'Con IaC, el repositorio y el equipo deberían coincidir.' },
    { q: 'Un script saca las IPv4 con <code>ip addr | grep inet</code>. ¿Qué problema tiene?', o: ['Ninguno', 'También agarra las líneas inet6: recortar texto se rompe con cualquier detalle del formato', 'Es más lento que JSON', 'No anda sin red'], a: 1,
      e: 'Con datos estructurados (ip -j, o gathered en Ansible) se elige por campo, no por un pedazo de texto.' },
  ],
  sources: [
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md', url: 'https://learningnetwork.cisco.com/s/ccna-exam-topics',
      points: ['5.3: enfoques de gestión (por equipo, nube, controlador, automatización, infraestructura como código). Solo como lista de temas.'] },
    { title: 'Cisco, Campus LAN and Wireless LAN Design Guide (2020)', ref: '60-semisenior/diseno/cisco-campus-lan-wlan-design-guide.md', url: 'https://www.cisco.com/c/en/us/td/docs/solutions/CVD/Campus/cisco-campus-lan-wlan-design-guide.html',
      points: ['“Operate”: ISE (AAA de administradores, grupos, privilegios), DNA Center (diseño, política, aprovisionamiento, assurance, API REST hacia el norte con RBAC), Prime Infrastructure (inventario, archivo de configuraciones, plantillas, alarmas). Solo resumido (© Cisco).'] },
    { title: 'Colección Ansible cisco.ios: ios_vlans', ref: '60-semisenior/automatizacion/cisco.ios-docs/cisco.ios.ios_vlans_module.md', url: 'https://github.com/ansible-collections/cisco.ios',
      points: ['Estados gathered y parsed: de la configuración del equipo o de una salida de show a datos estructurados. GPL v3, solo resumido.'] },
  ],
};
