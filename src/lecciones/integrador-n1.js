// Fase 14, integrador N1: una red completa en Packet Tracer con lo de las unidades 1 a 6 (VLSM, VLAN y trunk,
// router-on-a-stick, OSPF, DHCP, NAT, ACL, SSH, port security). Escenario y direcciones propios (RFC 5737 para lo
// "público"). Los comandos de IOS no tienen fuente en la carpeta: van con verificar: true, como en las unidades.
// Jeremy's IT Lab: el CCNA Mega Lab, solo recomendado.
export const integradorN1 = {
  id: 'integrador-n1',
  unidad: 13,
  title: 'Integrador N1: la red de una pyme en Packet Tracer',
  keywords: 'integrador n1 packet tracer red completa pyme dos sedes vlsm vlan trunk router on a stick ospf default-information originate dhcp nat overload pat acl estandar extendida ssh vty port security verificacion de abajo hacia arriba',
  tldr: 'Un integrador junta todo lo del nivel 1 en una sola red: dividir un bloque con VLSM, armar VLAN y un trunk, rutear entre VLAN, unir dos sedes con OSPF, dar direcciones por DHCP, salir a Internet con NAT, separar áreas con ACL y dejar los equipos administrables solo por SSH desde la red de gestión. Se construye de abajo hacia arriba y se verifica cada capa antes de pasar a la siguiente.',
  goals: [
    'Planificar un direccionamiento VLSM a partir de requisitos de hosts.',
    'Construir y verificar una red de dos sedes capa por capa.',
    'Combinar NAT, ACL y SSH sin que se pisen.',
    'Diagnosticar con show y ping qué capa falla.',
  ],
  body: `
<h2>El problema</h2>
<p>Cada unidad practicó un tema por separado. En una red real todo está junto, y los problemas aparecen en las uniones: la ACL que bloquea el DHCP, el NAT que no traduce porque la interfaz no está marcada como <code>inside</code>, la ruta por defecto que el router de la otra sede nunca aprendió. Este integrador es una red chica pero completa, para ver todas esas uniones.</p>

<h2>Cómo encararlo</h2>
<p>El orden importa: cada capa se apoya en la anterior. Si no verificás antes de seguir, un error de la capa 2 aparece mucho después como “no anda el NAT”.</p>
<ol>
  <li><strong>Papel primero</strong>: direcciones con VLSM, de la subred más grande a la más chica (<a href="#/subnetting">subnetting</a>). Una tabla con red, máscara, primera y última utilizable y gateway.</li>
  <li><strong>Capa 1 y 2</strong>: cables, VLAN, puertos de acceso, trunk. Verificás con <code>show vlan brief</code> y <code>show interfaces trunk</code>.</li>
  <li><strong>Capa 3 local</strong>: subinterfaces, direcciones, gateway en las PC. <code>ping</code> al gateway desde cada VLAN.</li>
  <li><strong>Ruteo</strong>: OSPF entre sedes, ruta por defecto hacia el proveedor y su propagación. <code>show ip ospf neighbor</code>, <code>show ip route</code>.</li>
  <li><strong>Servicios</strong>: DHCP, NAT. <code>show ip dhcp binding</code>, <code>show ip nat translations</code>.</li>
  <li><strong>Seguridad al final</strong>: ACL, SSH, port security. Si algo deja de andar, sabés que fue lo último que tocaste.</li>
</ol>

<h2>Las uniones que más fallan</h2>
<div class="table-wrap"><table>
  <tr><th>Síntoma</th><th>Causa habitual</th><th>Dónde mirar</th></tr>
  <tr><td>La PC queda con 169.254.x.x</td><td>No le llega el DHCP: puerto en otra VLAN, trunk sin esa VLAN, pool con otra red</td><td><code>show vlan brief</code>, <code>show interfaces trunk</code>, <code>show ip dhcp pool</code></td></tr>
  <tr><td>Ping al gateway sí, a la otra sede no</td><td>OSPF sin vecino (área, red, interfaz pasiva) o falta la red en <code>network</code></td><td><code>show ip ospf neighbor</code>, <code>show ip protocols</code></td></tr>
  <tr><td>La otra sede no sale a Internet</td><td>La ruta por defecto no se propaga, o su red no está en la ACL del NAT</td><td><code>show ip route</code> en R2 (¿hay <code>O*E2</code>?), <code>show access-lists</code></td></tr>
  <tr><td>Nadie sale a Internet</td><td>Interfaces sin <code>ip nat inside</code>/<code>outside</code>, o el proveedor no tiene ruta de vuelta (no la necesita si hay NAT)</td><td><code>show ip nat translations</code>, <code>show ip nat statistics</code></td></tr>
  <tr><td>SSH rechazado desde la PC correcta</td><td><code>access-class</code> sin la red de origen, falta la clave RSA o <code>login local</code></td><td><code>show ip ssh</code>, <code>show access-lists</code></td></tr>
</table></div>

<h2>La captura: el modo Simulación</h2>
<p>Packet Tracer no captura en un archivo, pero su modo Simulación muestra cada paquete salto por salto con sus cabeceras por capa. Dos para mirar en este integrador: el DISCOVER de DHCP de una PC de Ventas (¿por dónde viaja con la etiqueta 802.1Q?) y un ping de la sede 2 a Internet (¿en qué router cambia la dirección de origen?).</p>

<h2>Comandos de verificación</h2>
<pre>show vlan brief                 show interfaces trunk
show ip interface brief         show ip route
show ip ospf neighbor           show ip dhcp binding
show ip nat translations        show access-lists
show port-security interface f0/1</pre>
<div class="note verificar"><p>Los comandos de IOS del lab y de la solución no tienen fuente en la carpeta: son los de las unidades 1 a 6, comprobalos en Packet Tracer.</p></div>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>La red de gestión es la llave.</strong> VLAN 99 y la ACL de las VTY separan quién puede administrar. Si Ventas pudiera entrar por SSH a R1, una PC infectada tendría un camino directo al router.</li>
  <li><strong>El NAT esconde quién fue.</strong> Desde afuera, toda la pyme es 203.0.113.2. Si llega una denuncia por algo que salió de esa dirección, solo la tabla de traducciones (o un registro de NAT) dice qué PC fue: conviene guardarla.</li>
  <li><strong>Port security es una alarma barata.</strong> Una MAC nueva en un puerto de oficina puede ser un equipo personal o alguien enchufando algo que no debe. Con <code>restrict</code>, el puerto sigue andando para el equipo conocido y la violación queda contada y en el syslog.</li>
</ul>

<h2>Para leer más</h2>
<ul>
  <li>Repasá <a href="#/subnetting">subnetting</a>, <a href="#/inter-vlan">ruteo entre VLAN</a>, <a href="#/ospfv2">OSPFv2</a>, <a href="#/nat">NAT</a> y <a href="#/acl">ACL</a>.</li>
</ul>
`,
  lab: {
    titulo: 'Dos sedes, tres VLAN y salida a Internet',
    herramienta: 'Packet Tracer',
    sudo: false,
    verificar: true,
    enunciado: `<p>Una pyme tiene una sede central y una sucursal. Te dan el bloque <strong>192.168.10.0/24</strong> para todo lo interno y estos requisitos:</p>
<div class="table-wrap"><table>
  <tr><th>Red</th><th>Dónde</th><th>Hosts</th></tr>
  <tr><td>Ventas (VLAN 10)</td><td>Sede central</td><td>50</td></tr>
  <tr><td>LAN de la sucursal</td><td>Sucursal</td><td>25</td></tr>
  <tr><td>Administración (VLAN 20)</td><td>Sede central</td><td>20</td></tr>
  <tr><td>Gestión (VLAN 99)</td><td>Sede central</td><td>5</td></tr>
  <tr><td>Enlace R1–R2</td><td>Entre sedes</td><td>2</td></tr>
</table></div>
<p>El proveedor te da 203.0.113.2/30 (su router es 203.0.113.1) y tiene un servidor web y DNS en 198.51.100.10. Lo que tiene que pasar:</p>
<ul>
  <li>Las PC de Ventas, Administración y la sucursal reciben dirección por DHCP y salen a Internet.</li>
  <li>Ventas y Administración no se comunican entre sí.</li>
  <li>Todos los equipos de red se administran solo por SSH y solo desde Administración o Gestión.</li>
  <li>Cada puerto de acceso de SW1 acepta una sola MAC, aprendida sola; una MAC ajena se descarta y se cuenta.</li>
</ul>`,
    topologia: `                        ISP (203.0.113.1) ── Servidor 198.51.100.10
                         │ 203.0.113.0/30
       PC-V1  PC-V2      │
  (VLAN 10)  │   │   G0/2│
          ┌──┴───┴──┐ G0/1   ┌────┐ G0/0       G0/0 ┌────┐ G0/1   ┌─────┐
  PC-A1 ──┤  SW1    ├─trunk──┤ R1 ├─────────────────┤ R2 ├────────┤ SW2 ├── PC-S1, PC-S2
 (VLAN 20)└─────────┘        └────┘   enlace /30    └────┘        └─────┘
       SVI VLAN 99`,
    pasos: [
      { titulo: 'Direcciones', html: `<p>Armá la tabla VLSM, de la red más grande a la más chica, empezando en 192.168.10.0. Usá la primera utilizable de cada red para el router y reservá las diez primeras para equipos fijos.</p>` },
      { titulo: 'Capa 2', html: `<p>En SW1: VLAN 10, 20 y 99 con nombre, dos puertos de acceso en la 10 y uno en la 20, trunk hacia R1 con solo esas tres VLAN. SVI de la VLAN 99 con la segunda dirección de Gestión y <code>ip default-gateway</code>.</p>` },
      { titulo: 'Capa 3 y OSPF', html: `<p>Subinterfaces en R1 (router-on-a-stick), enlace con R2 y LAN de la sucursal. OSPF área 0 en los dos, con interfaces pasivas hacia las LAN. Ruta por defecto de R1 al ISP y que R2 la aprenda por OSPF.</p>` },
      { titulo: 'DHCP y NAT', html: `<p>Pools en R1 para Ventas y Administración y en R2 para la sucursal, con DNS 198.51.100.10. NAT con sobrecarga en R1 para todo 192.168.10.0/24. Probá desde una PC de la sucursal: <code>ping 198.51.100.10</code> y el navegador.</p>` },
      { titulo: 'Seguridad', html: `<p>ACL entre Ventas y Administración, SSH con usuario local y <code>access-class</code> en las VTY de R1, R2 y SW1, y port security en los puertos de acceso. Probá un SSH desde Ventas (tiene que fallar) y desde Administración (tiene que andar). Enchufá una PC nueva en un puerto de Ventas ya aprendido.</p>` },
    ],
    verificacion: `<pre>PC-V1 ipconfig                 <span class="c">192.168.10.11 a .62, gateway .1</span>
PC-S1 ping 198.51.100.10       <span class="c">anda (por R2, R1 y NAT)</span>
PC-V1 ping PC-A1               <span class="c">falla (ACL)</span>
R2# show ip route              <span class="c">O*E2 0.0.0.0/0 via 192.168.10.137</span>
R1# show ip nat translations   <span class="c">192.168.10.x → 203.0.113.2</span>
PC-A1 ssh -l admin 192.168.10.129   <span class="c">anda; desde PC-V1, rechazado</span>
SW1# show port-security interface f0/1   <span class="c">Security Violation Count 1 tras la PC ajena</span></pre>`,
    solucion: `<p><strong>VLSM.</strong></p>
<div class="table-wrap"><table>
  <tr><th>Red</th><th>Prefijo</th><th>Rango utilizable</th><th>Gateway</th></tr>
  <tr><td>Ventas (50)</td><td>192.168.10.0/26</td><td>.1 – .62</td><td>.1</td></tr>
  <tr><td>Sucursal (25)</td><td>192.168.10.64/27</td><td>.65 – .94</td><td>.65</td></tr>
  <tr><td>Administración (20)</td><td>192.168.10.96/27</td><td>.97 – .126</td><td>.97</td></tr>
  <tr><td>Gestión (5)</td><td>192.168.10.128/29</td><td>.129 – .134</td><td>.129 (SW1 .130)</td></tr>
  <tr><td>Enlace R1–R2</td><td>192.168.10.136/30</td><td>.137 – .138</td><td>—</td></tr>
</table></div>
<p>Sobra de 192.168.10.140 a .255 para crecer. La sucursal (25) y Administración (20) piden las dos una /27: el orden entre ellas da igual. Lo que no conviene es empezar por las chicas: dejan huecos donde la /26 ya no entra alineada.</p>
<p><strong>R1</strong> (lo esencial):</p>
<pre>interface g0/1.10
 encapsulation dot1Q 10
 ip address 192.168.10.1 255.255.255.192
 ip nat inside
 ip access-group VENTAS-IN in
interface g0/1.20
 encapsulation dot1Q 20
 ip address 192.168.10.97 255.255.255.224
 ip nat inside
interface g0/1.99
 encapsulation dot1Q 99
 ip address 192.168.10.129 255.255.255.248
interface g0/0
 ip address 192.168.10.137 255.255.255.252
 ip nat inside
interface g0/2
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
ip route 0.0.0.0 0.0.0.0 203.0.113.1
router ospf 1
 router-id 1.1.1.1
 passive-interface default
 no passive-interface g0/0
 network 192.168.10.0 0.0.0.255 area 0
 default-information originate
ip dhcp excluded-address 192.168.10.1 192.168.10.10
ip dhcp excluded-address 192.168.10.97 192.168.10.106
ip dhcp pool VENTAS
 network 192.168.10.0 255.255.255.192
 default-router 192.168.10.1
 dns-server 198.51.100.10
ip dhcp pool ADMIN
 network 192.168.10.96 255.255.255.224
 default-router 192.168.10.97
 dns-server 198.51.100.10
access-list 1 permit 192.168.10.0 0.0.0.255
ip nat inside source list 1 interface g0/2 overload
ip access-list extended VENTAS-IN
 deny ip 192.168.10.0 0.0.0.63 192.168.10.96 0.0.0.31
 permit ip any any
ip access-list standard GESTION
 permit 192.168.10.96 0.0.0.31
 permit 192.168.10.128 0.0.0.7
line vty 0 4
 login local
 transport input ssh
 access-class GESTION in</pre>
<p>Más <code>hostname</code>, <code>ip domain-name</code>, <code>username admin secret …</code>, <code>crypto key generate rsa</code> (2048) e <code>ip ssh version 2</code>. La ACL va <em>entrando</em> a la subinterfaz de Ventas: corta lo que Ventas manda a Administración, y con eso también las respuestas, así que las dos quedan separadas en los dos sentidos. No bloquea el DHCP (sale de 0.0.0.0 a 255.255.255.255).</p>
<p><strong>R2</strong>: <code>g0/0</code> 192.168.10.138/30, <code>g0/1</code> 192.168.10.65/27, OSPF igual (pasiva <code>g0/1</code>), pool de la sucursal (red .64/27, gateway .65, excluidas .65 a .74) y el mismo SSH con <code>access-class</code>. No necesita NAT ni ruta por defecto estática: la aprende como <code>O*E2</code>.</p>
<p><strong>SW1</strong>:</p>
<pre>interface range f0/1 - 2
 switchport mode access
 switchport access vlan 10
 switchport port-security
 switchport port-security maximum 1
 switchport port-security mac-address sticky
 switchport port-security violation restrict
interface g0/1
 switchport mode trunk
 switchport trunk allowed vlan 10,20,99
interface vlan 99
 ip address 192.168.10.130 255.255.255.248
ip default-gateway 192.168.10.129</pre>
<p>Con <code>restrict</code> la PC ajena no pasa, el puerto sigue arriba para la conocida y el contador sube. Con <code>shutdown</code> (por defecto) el puerto queda err-disabled y deja sin red también a la PC legítima.</p>
<p><strong>Si algo falla</strong>, el orden del texto: VLAN y trunk, gateway, vecino OSPF, ruta por defecto en R2, NAT (las dos interfaces marcadas y la ACL 1 que cubre la sucursal), y recién después las ACL de seguridad.</p>`,
    jeremy: [{ curso: 'CCNA', dia: 'Mega Lab', tema: 'una red completa con todo el temario' }],
  },
  quiz: [
    { q: 'Con VLSM, ¿en qué orden se asignan las subredes?', o: ['De la más chica a la más grande', 'De la más grande a la más chica', 'Alfabético', 'Da igual'], a: 1,
      e: 'Así cada bloque grande empieza alineado y no quedan huecos inservibles.' },
    { q: 'Una red de 50 hosts necesita al menos…', o: ['/27', '/26', '/25', '/28'], a: 1,
      e: '/26 da 62 utilizables; /27 solo 30.' },
    { q: 'R2 no tiene ruta por defecto aunque R1 sí. ¿Qué falta, lo más probable?', o: ['NAT en R2', 'default-information originate en el OSPF de R1', 'Una VLAN', 'DHCP'], a: 1,
      e: 'Sin eso, R1 no anuncia su ruta por defecto en OSPF.' },
    { q: 'Las PC de la sucursal no salen a Internet, pero las de la sede sí. ¿Qué revisás en R1?', o: ['El trunk', 'Que la ACL del NAT incluya la red de la sucursal y que g0/0 sea ip nat inside', 'El port security', 'La VLAN 99'], a: 1,
      e: 'El NAT solo traduce lo que entra por una interfaz inside y coincide con la ACL.' },
    { q: 'Ponés una ACL que niega Ventas → Administración entrando a la subinterfaz de Ventas. ¿Qué pasa con el ping de Administración a Ventas?', o: ['Anda', 'Falla: la respuesta de Ventas es tráfico de Ventas hacia Administración', 'Anda solo la ida', 'Depende del NAT'], a: 1,
      e: 'Una ACL sin estado corta también las respuestas.' },
    { q: 'Un puerto con port security en modo restrict recibe una MAC ajena. ¿Qué pasa?', o: ['El puerto se apaga', 'La trama ajena se descarta, el contador sube y el equipo conocido sigue andando', 'Se aprende la nueva MAC', 'Nada'], a: 1,
      e: 'shutdown (por defecto) dejaría el puerto err-disabled.' },
    { q: '¿Por qué conviene configurar la seguridad al final?', o: ['Porque es menos importante', 'Porque si algo deja de andar, sabés que fue lo último que tocaste', 'Porque Packet Tracer lo exige', 'Para ahorrar tiempo'], a: 1,
      e: 'Verificás que la red anda y recién después la cerrás.' },
  ],
  sources: [
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md', url: 'https://learningnetwork.cisco.com/s/ccna-exam-topics',
      points: ['Secciones 1 a 4: direccionamiento, VLAN y trunk, OSPF, DHCP, NAT, ACL, SSH y port security. Solo como lista de temas; el escenario es propio.'] },
    { title: 'RFC 1918, Address Allocation for Private Internets', ref: '30-rfc/rfc1918.txt', url: 'https://www.rfc-editor.org/rfc/rfc1918',
      points: ['192.168.0.0/16 para lo interno. Las direcciones “públicas” del ejemplo (203.0.113.0/24 y 198.51.100.0/24) son las de documentación de la RFC 5737, que no está en la carpeta.'] },
  ],
};
