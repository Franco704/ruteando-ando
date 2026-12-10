// Unidad 5, lección 7 (cierra la unidad: lleva la tarea). RFC 3022 resumida; trazas de NAT de Kurose y Ross leídas con
// tshark (solo campos, se enlazan). Lab en Packet Tracer; comandos IOS, términos de Cisco y salidas de la tarea a verificar.
export const nat = {
  id: 'nat',
  unidad: 5,
  title: 'NAT y PAT',
  keywords: 'nat pat napt network address translation traduccion de direcciones overload sobrecarga puerto inside outside local global estatica dinamica pool sesion tabla de traducciones ip nat inside source list interface overload show ip nat translations rfc 1918 privada cgnat alg ftp port forwarding',
  tldr: 'Una red con direcciones privadas sale a Internet por una sola dirección pública: el router reescribe el origen de cada paquete que sale y anota la traducción para deshacerla en la vuelta. Con PAT (NAPT) también cambia el puerto, y así miles de conexiones comparten una IP. Lo que entra sin que nadie lo pidiera no tiene traducción, salvo que se configure una estática.',
  goals: [
    'Explicar Basic NAT y NAPT (PAT) y qué campos reescribe el router.',
    'Seguir una conexión a través de un NAT con su tabla de traducciones.',
    'Configurar DHCP, PAT y NAT estático en un router de Packet Tracer.',
    'Diagnosticar por qué una red no navega: ACL del NAT, interfaces inside/outside, rutas.',
  ],
  body: `
<h2>El problema</h2>
<p>Las direcciones IPv4 públicas no alcanzan para todos los equipos, y las redes internas usan direcciones privadas (RFC 1918), que no se rutean en Internet: un servidor de afuera puede recibir un paquete de 192.168.10.11, pero su respuesta no tiene cómo volver. Hace falta que en el borde alguien cambie la dirección privada por una pública al salir, y la deshaga al volver.</p>

<h2>Cómo funciona</h2>
<h3>Basic NAT y NAPT</h3>
<ul>
  <li><strong>Basic NAT</strong> cambia solo la dirección: cada equipo interno que sale usa una dirección pública de un bloque. Hacen falta tantas públicas como equipos hablando a la vez.</li>
  <li><strong>NAPT</strong> (Cisco lo llama <strong>PAT</strong> u <em>overload</em>) cambia dirección y puerto: todos los equipos salen con la misma dirección pública y se distinguen por el puerto de origen. Es lo que hace cualquier router hogareño.</li>
</ul>
<p>Con PAT, el router arma una tabla con cada sesión:</p>
<pre>adentro                   afuera (lo que ve Internet)   destino
192.168.10.11:53924  ↔   203.0.113.2:53924             198.51.100.10:80
192.168.10.12:53924  ↔   203.0.113.2:1024              198.51.100.10:80   <span class="c">mismo puerto: el router elige otro</span>
192.168.10.12:40000  ↔   203.0.113.2:40000             192.0.2.53:53</pre>
<p>Cuando vuelve un paquete a <code>203.0.113.2:1024</code>, la tabla dice que es para <code>192.168.10.12:53924</code>. Si llega algo a un puerto que no está en la tabla, el router no sabe para quién es y lo descarta: las sesiones se abren desde adentro. Para publicar un servidor interno se agrega una traducción <strong>estática</strong> (de una dirección, o de un puerto: el “port forwarding” de los routers hogareños).</p>

<h3>Qué toca el router</h3>
<ul>
  <li>La dirección de origen (al salir) o de destino (al entrar) en la cabecera IP, y el puerto TCP o UDP con PAT. En ICMP, el identificador de la consulta hace de puerto.</li>
  <li>Las sumas de verificación: la de IP y la de TCP o UDP, que también cubre las direcciones.</li>
  <li>El contenido de los errores ICMP, que llevan adentro un pedazo del paquete original con las direcciones de adentro.</li>
  <li>Protocolos que escriben direcciones dentro de los datos, como FTP con su comando <code>PORT</code>: el router necesita un módulo que entienda ese protocolo (un ALG) o la conexión de datos no funciona.</li>
</ul>
<p>Las traducciones se borran cuando la sesión termina o después de un tiempo sin tráfico.</p>

<h3>Lo que se pierde</h3>
<p>NAT rompe la idea de que cada equipo se puede alcanzar con su dirección: desde afuera no se llega a nadie que no haya hablado primero. Eso a veces se vende como seguridad, pero no es un firewall: es una consecuencia. Y tiene un costo: desde afuera, todos los equipos de la red son la misma dirección.</p>
<div class="note verificar"><p>Los términos de Cisco <em>inside local</em> (la dirección privada del equipo), <em>inside global</em> (la pública con la que sale), <em>outside global</em> y <em>outside local</em> (el destino, visto de afuera y de adentro) no están en la RFC: a verificar en Packet Tracer con <code>show ip nat translations</code>.</p></div>

<h2>La captura</h2>
<p>El lab de NAT de Kurose y Ross trae dos trazas del mismo momento: una tomada adentro del router NAT y otra afuera. El mismo pedido HTTP en las dos (paquete 4 de cada una):</p>
<pre>adentro:  192.168.10.11:53924 → 138.76.29.8:80   TTL 64   GET /
afuera:   10.0.1.254:53924    → 138.76.29.8:80   TTL 63   GET /
vuelta:   138.76.29.8:80 → 10.0.1.254:53924   →   138.76.29.8:80 → 192.168.10.11:53924   200 OK</pre>
<ul>
  <li>Cambió el origen: la PC 192.168.10.11 aparece afuera como 10.0.1.254, la dirección del router en el lado de afuera (en este lab es otra red privada, haciendo de Internet).</li>
  <li>El puerto 53924 se mantuvo: estaba libre y el router no tuvo que cambiarlo.</li>
  <li>El TTL bajó de 64 a 63: el NAT es un router y cuenta como un salto.</li>
  <li>El servidor nunca supo que existía 192.168.10.11.</li>
</ul>
<p>Las trazas se enlazan desde la página del lab, en Fuentes.</p>

<h2>Comandos</h2>
<pre><span class="c">IOS: PAT con la dirección de la interfaz de salida</span>
R1(config)# access-list 1 permit 192.168.10.0 0.0.0.255        <span class="c">quiénes se traducen</span>
R1(config)# ip nat inside source list 1 interface g0/1 overload
R1(config)# interface g0/0
R1(config-if)# ip nat inside
R1(config)# interface g0/1
R1(config-if)# ip nat outside

<span class="c">IOS: NAT estático para publicar un servidor</span>
R1(config)# ip nat inside source static 192.168.10.5 203.0.113.5
R1(config)# ip nat inside source static tcp 192.168.10.5 443 203.0.113.2 443   <span class="c">solo un puerto</span>

<span class="c">IOS: NAT dinámico con un bloque de públicas</span>
R1(config)# ip nat pool PUBLICAS 203.0.113.3 203.0.113.6 netmask 255.255.255.248
R1(config)# ip nat inside source list 1 pool PUBLICAS

R1# show ip nat translations
R1# show ip nat statistics          <span class="c">aciertos, fallas, interfaces inside y outside</span>
R1# clear ip nat translation *
R1# debug ip nat</pre>
<div class="note verificar"><p>Comandos de IOS a verificar en Packet Tracer.</p></div>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>¿Quién fue?</strong> RFC 3022 lo advierte: si un equipo de adentro ataca o manda spam, afuera solo se ve la dirección del NAT. Para encontrarlo hacen falta los <strong>logs del NAT</strong> con dirección, puerto y hora, y los relojes sincronizados. Una denuncia que llega con “la IP 203.0.113.2 a las 14:03” no alcanza: hace falta el puerto.</li>
  <li><strong>Lo mismo con el proveedor.</strong> Con CGNAT (la lección de direcciones especiales mostró 100.64.0.0/10), el cliente entero comparte dirección con otros: el proveedor necesita los mismos registros.</li>
  <li><strong>Las estáticas son puertas.</strong> Cada traducción estática publica un servicio interno en Internet. Inventariarlas y revisar que sigan haciendo falta es parte del control.</li>
  <li><strong>NAT no es firewall.</strong> Una regla estática de más, un protocolo con ALG o un equipo de adentro que abre la conexión hacia afuera (como hace el malware) pasan igual.</li>
</ul>
<div class="note verificar sin-fuente"><p>Las prácticas de registro de NAT y CGNAT no tienen fuente en la carpeta.</p></div>

<h2>La RFC</h2>
<p>RFC 3022 describe el NAT “tradicional”. §2.1 presenta Basic NAT y §2.2 NAPT, con el ejemplo de una red 10.0.0.0/8 que sale por una sola dirección pública, y propone mapeos estáticos por puerto para dejar entrar conexiones. §3 divide la vida de una sesión en tres fases: crear la traducción, aplicarla y borrarla. §4.1 y §4.2 cuentan qué campos se reescriben y cómo ajustar las sumas de verificación; §4.3 los errores ICMP; §4.4 el problema de FTP. §5.2 recomienda las direcciones de RFC 1918 adentro. §6.1 dice que NAT da cierta privacidad y, por lo mismo, hace más difícil rastrear a un equipo que abusa; §6.2 trata las respuestas ARP para las direcciones públicas mapeadas.</p>
`,
  lab: {
    titulo: 'DHCP, PAT y NAT estático en Packet Tracer',
    herramienta: 'Packet Tracer',
    verificar: true,
    enunciado: `<p>Una oficina con direcciones privadas, un router de borde y un “proveedor” con un servidor web. El router reparte direcciones por DHCP, saca a todos por PAT y publica un servidor interno con NAT estático.</p>`,
    topologia: `PC-A   PC-B   Srv-Int (192.168.10.5)
   \\     |     /
        SW1
         │  LAN: 192.168.10.0/24
        G0/0 (.1, inside)
         R1
        G0/1 (203.0.113.2/29, outside)
         │
        G0/0 (203.0.113.1/29)
         ISP
        G0/1 (198.51.100.1/24)
         │
        Web (198.51.100.10)`,
    pasos: [
      { titulo: 'Direcciones y rutas', html: `<p>Configurá las interfaces de R1 e ISP, el servidor Web (gateway 198.51.100.1) y Srv-Int con IP fija (gateway 192.168.10.1). En R1, una default hacia el proveedor:</p>
<pre>R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1</pre>
<p>ISP <strong>no</strong> lleva ruta a 192.168.10.0/24: es una red privada y ningún proveedor la conoce.</p>` },
      { titulo: 'DHCP en R1', html: `<pre>R1(config)# ip dhcp excluded-address 192.168.10.1 192.168.10.10
R1(config)# ip dhcp pool OFICINA
R1(dhcp-config)# network 192.168.10.0 255.255.255.0
R1(dhcp-config)# default-router 192.168.10.1
R1(dhcp-config)# dns-server 198.51.100.10</pre>
<p>Poné PC-A y PC-B en DHCP. Mirá <code>show ip dhcp binding</code>. ¿Por qué Srv-Int, con .5, no choca con el pool?</p>` },
      { titulo: 'Sin NAT', html: `<p>Desde PC-A, <code>ping 198.51.100.10</code>. Antes de mirar: ¿llega el pedido al servidor? ¿Y la respuesta a PC-A? Para comprobarlo, usá el modo Simulation con un filtro de ICMP.</p>` },
      { titulo: 'PAT', html: `<pre>R1(config)# access-list 1 permit 192.168.10.0 0.0.0.255
R1(config)# ip nat inside source list 1 interface g0/1 overload
R1(config)# interface g0/0
R1(config-if)# ip nat inside
R1(config)# interface g0/1
R1(config-if)# ip nat outside</pre>
<p>Repetí el ping desde PC-A y desde PC-B, y abrí <code>http://198.51.100.10</code> en el navegador de las dos. Mirá <code>show ip nat translations</code>: ¿qué dirección tienen las dos PC del lado de afuera? ¿Cómo se distinguen?</p>` },
      { titulo: 'NAT estático', html: `<pre>R1(config)# ip nat inside source static 192.168.10.5 203.0.113.5</pre>
<p>Desde Web, abrí <code>http://203.0.113.5</code> (prendé el servicio HTTP de Srv-Int). ¿Cómo llega ISP a 203.0.113.5 si ninguna interfaz tiene esa dirección? Probá después <code>http://203.0.113.2</code>: ¿qué pasa y por qué?</p>` },
    ],
    verificacion: `<pre>R1# show ip nat translations     <span class="c">las dinámicas de PC-A y PC-B con 203.0.113.2 y la estática de .5</span>
R1# show ip nat statistics       <span class="c">interfaces inside y outside, aciertos</span>
PC-A> ipconfig                    <span class="c">una 192.168.10.11 o más, gateway .1, DNS 198.51.100.10</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> Las direcciones .1 a .10 están excluidas: el router no las reparte. Srv-Int usa una de ellas, fija.</p>
<p><strong>Paso 3.</strong> El pedido llega a Web: R1 lo manda por la default e ISP conoce 198.51.100.0/24. La respuesta, a 192.168.10.x, muere en ISP: no tiene ruta a esa red. Es lo que pasaría en Internet.</p>
<p><strong>Paso 4.</strong> Las dos PC salen como 203.0.113.2 y se distinguen por el puerto (en ICMP, por el identificador). Los pings y las conexiones HTTP aparecen como filas distintas, cada una con su <em>inside local</em> y su <em>inside global</em>.</p>
<p><strong>Paso 5.</strong> 203.0.113.5 está en la red 203.0.113.0/29 del enlace: ISP la busca por ARP y R1 responde por ella (el router contesta ARP por las direcciones públicas que traduce, el caso de RFC 3022 §6.2). <code>http://203.0.113.2</code> no anda: esa es la dirección de PAT, y una conexión que empieza afuera no tiene traducción.</p>`,
    jeremy: [{ curso: 'CCNA', dia: 'Day 39', tema: 'DHCP' }, { curso: 'CCNA', dia: 'Day 44', tema: 'NAT estático' }, { curso: 'CCNA', dia: 'Day 45', tema: 'NAT dinámico' }],
  },
  tarea: {
    titulo: 'Los usuarios nuevos no navegan',
    escenario: `<p>La sucursal Oeste tiene un router, R-OESTE, con subinterfaces para cada VLAN y un enlace al proveedor. Las direcciones se las da el servidor DHCP de la casa central, 10.0.0.10, que llega por una VPN. La semana pasada se agregó la VLAN 30 para los empleados nuevos, y desde entonces llegan tickets.</p>
<p><strong>Ticket 1</strong>: “Las PC nuevas no tienen red”. <strong>Ticket 2</strong> (al día siguiente): “Le puse IP fija a una PC nueva y llega a la impresora, pero no a Internet”.</p>
<pre><span class="c">R-OESTE# show running-config (partes)</span>
interface GigabitEthernet0/0.10
 encapsulation dot1Q 10
 ip address 10.20.10.1 255.255.255.0
 ip helper-address 10.0.0.10
 ip nat inside
interface GigabitEthernet0/0.20
 encapsulation dot1Q 20
 ip address 10.20.20.1 255.255.255.0
 ip helper-address 10.0.0.10
 ip nat inside
interface GigabitEthernet0/0.30
 encapsulation dot1Q 30
 ip address 10.20.30.1 255.255.255.0
interface GigabitEthernet0/1
 ip address 198.51.100.26 255.255.255.252
 ip nat outside
ip nat inside source list 1 interface GigabitEthernet0/1 overload
access-list 1 permit 10.20.10.0 0.0.0.255
access-list 1 permit 10.20.20.0 0.0.0.255

<span class="c">PC nueva (VLAN 30)&gt; ipconfig</span>
   Dirección IPv4 de configuración automática: 169.254.88.17
   Máscara de subred: 255.255.0.0
   Puerta de enlace predeterminada:

<span class="c">Servidor DHCP de la central: ámbitos</span>
   10.20.10.0/24  Oeste Ventas  (router 10.20.10.1)
   10.20.20.0/24  Oeste Admin   (router 10.20.20.1)

<span class="c">PC con IP fija 10.20.30.50&gt; ping 10.20.30.1   → responde</span>
<span class="c">PC con IP fija 10.20.30.50&gt; ping 8.8.8.8      → tiempo de espera agotado</span>

<span class="c">R-OESTE# show ip nat translations</span>
Pro  Inside global       Inside local        Outside local      Outside global
tcp  198.51.100.26:51022    10.20.10.33:51022   192.0.2.80:443   192.0.2.80:443
udp  198.51.100.26:40111    10.20.20.17:40111   8.8.8.8:53         8.8.8.8:53

<span class="c">R-OESTE: log (sin NTP)</span>
Mar  2 21:47:03: %SYS-5-CONFIG_I: Configured from console by tecnico2 on vty0 (10.0.5.20)
<span class="c">Servidor DHCP de la central: log</span>
2026-03-03 00:41:10  sin Discover recibidos desde 10.20.30.0/24</pre>
<div class="note verificar"><p>El formato de las salidas no tiene fuente en la carpeta: es ilustrativo.</p></div>`,
    entregables: [
      'Por qué las PC de la VLAN 30 tienen 169.254.x.x, con la evidencia, y qué hay que cambiar (en el router y en el servidor) para que reciban dirección.',
      'Por qué la PC con IP fija llega a su gateway pero no a Internet, y qué hay que cambiar. Si hay más de una causa, todas.',
      'Cómo comprobás que quedó resuelto: qué comandos y qué esperás ver.',
      'Qué te dicen los dos logs sobre cuándo y cómo se hizo el cambio, y qué problema tiene compararlos.',
      'Una medida para que la próxima VLAN no tenga los mismos problemas.',
    ],
    criterios: [
      'Identifico que Gi0/0.30 no tiene ip helper-address: el Discover es un broadcast y no sale de la VLAN; el log del servidor lo confirma (no recibe nada de 10.20.30.0/24).',
      'Agrego ip helper-address 10.0.0.10 en Gi0/0.30 y además un ámbito 10.20.30.0/24 en el servidor con router 10.20.30.1 (sin ámbito, el servidor recibe el Discover con giaddr 10.20.30.1 y no tiene qué ofrecer).',
      'Identifico dos causas del ticket 2: Gi0/0.30 no tiene ip nat inside y la ACL 1 no incluye 10.20.30.0/24. Con una sola de las dos correcciones, sigue sin andar.',
      'Explico que el ping a 8.8.8.8 sale con origen 10.20.30.50 sin traducir, y la respuesta a una dirección privada nunca vuelve.',
      'Verifico con ipconfig (dirección 10.20.30.x, gateway .1), el lease nuevo en el servidor, un ping a Internet y show ip nat translations con una fila de 10.20.30.x.',
      'Noto que el cambio lo hizo tecnico2 por vty desde 10.0.5.20, y que no se puede alinear con el log del servidor porque el router no tiene NTP ni zona horaria (21:47 sin zona frente a 00:41 del otro día): propongo NTP y timestamps con zona.',
      'Propongo una lista de pasos para cada VLAN nueva (helper, nat inside, ACL, ámbito) o una ACL de NAT que cubra el bloque de la sucursal (10.20.0.0 0.0.255.255), con su contra: traduce cualquier red nueva sin pensarlo.',
    ],
    solucion: `<p><strong>Ticket 1.</strong> Las PC nuevas mandan un DHCPDISCOVER en broadcast. Sin <code>ip helper-address</code> en Gi0/0.30, el router no lo reenvía, el servidor nunca se entera (su log lo dice) y las PC, sin respuesta, se ponen una 169.254. Hay que agregar el relay en la subinterfaz y, del lado del servidor, un ámbito para 10.20.30.0/24 con router 10.20.30.1: el relay pone 10.20.30.1 en <code>giaddr</code> y el servidor elige la subred por ese campo. Con el helper pero sin ámbito, el Discover llega y nadie responde.</p>
<pre>R-OESTE(config)# interface g0/0.30
R-OESTE(config-subif)# ip helper-address 10.0.0.10</pre>
<p><strong>Ticket 2.</strong> La PC con 10.20.30.50 llega a su gateway: la subinterfaz anda. Pero el paquete a 8.8.8.8 sale por Gi0/1 sin traducir, por dos razones: Gi0/0.30 no está marcada <code>ip nat inside</code> y la ACL 1, que dice quién se traduce, no tiene 10.20.30.0/24. Sale con origen privado y la respuesta no tiene cómo volver. La tabla de traducciones lo muestra: hay filas de 10.20.10.x y 10.20.20.x, ninguna de 10.20.30.x. Hay que corregir las dos cosas.</p>
<pre>R-OESTE(config)# interface g0/0.30
R-OESTE(config-subif)# ip nat inside
R-OESTE(config)# access-list 1 permit 10.20.30.0 0.0.0.255</pre>
<p><strong>Verificación.</strong> En una PC nueva: <code>ipconfig /release</code> y <code>/renew</code>, y esperar una 10.20.30.x con gateway 10.20.30.1. En el servidor, el lease nuevo. Un ping a 8.8.8.8 y una página web, y en el router <code>show ip nat translations</code> con filas cuyo <em>inside local</em> sea 10.20.30.x. La PC con IP fija conviene pasarla a DHCP (o reservarle la dirección), porque está dentro del ámbito y puede chocar con un lease.</p>
<p><strong>Logs.</strong> El router registra que tecnico2 cambió la configuración por vty, desde 10.0.5.20, el 2 de marzo a las 21:47 según su reloj. El servidor, con año y hora completos, dice 3 de marzo a las 00:41. Sin NTP ni zona horaria en el router no se sabe si son tres horas de diferencia real o un reloj en UTC contra otro en hora local. Para la investigación, el dato útil es quién y desde dónde; para la próxima, <code>ntp server</code> y <code>service timestamps log datetime msec localtime show-timezone</code> en todos los equipos.</p>
<p><strong>Para la próxima VLAN.</strong> Una lista de pasos de alta (subinterfaz, <code>ip helper-address</code>, <code>ip nat inside</code>, línea en la ACL del NAT, ámbito en el servidor, prueba de punta a punta) y que alguien la revise. Otra opción es que la ACL cubra el bloque de toda la sucursal (<code>permit 10.20.0.0 0.0.255.255</code>): no habría que tocarla más, pero cualquier red nueva saldría a Internet sin que nadie lo decida, y eso también es un riesgo.</p>`,
  },
  quiz: [
    { q: '¿Qué diferencia a PAT (NAPT) de Basic NAT?', o: ['PAT solo traduce el destino', 'PAT cambia también el puerto, así que muchos equipos comparten una dirección pública', 'PAT no necesita tabla', 'PAT es solo para IPv6'], a: 1,
      e: 'Basic NAT necesita una pública por equipo que habla a la vez.' },
    { q: 'En la traza de Kurose, la PC 192.168.10.11:53924 aparece afuera como 10.0.1.254:53924. ¿Qué pasó con el puerto?', o: ['Se perdió', 'Se mantuvo porque estaba libre: el router solo lo cambia si otra sesión ya lo usa', 'PAT nunca cambia puertos', 'Lo eligió el servidor'], a: 1,
      e: 'Y el TTL bajó de 64 a 63: el NAT cuenta como salto.' },
    { q: 'Llega desde Internet una conexión a la IP pública del PAT, a un puerto que no está en la tabla. ¿Qué hace el router?', o: ['La manda a todos los equipos de adentro', 'La descarta: no sabe para quién es', 'La manda al primer equipo de la ACL', 'Responde él'], a: 1,
      e: 'Para dejarla pasar hace falta una traducción estática.' },
    { q: 'Configuraste <code>ip nat inside source list 1 interface g0/1 overload</code> y nadie navega. <code>show ip nat translations</code> está vacío. ¿Qué revisás?', o: ['El DNS', 'Que las interfaces tengan ip nat inside y ip nat outside, y que la ACL 1 incluya la red de adentro', 'El cable de consola', 'La versión de IOS'], a: 1,
      e: 'Sin las marcas de inside y outside, o sin coincidencia en la ACL, no se traduce nada.' },
    { q: '¿Por qué FTP en modo activo puede fallar a través de un NAT sin ALG?', o: ['Porque usa UDP', 'Porque el comando PORT lleva la dirección privada del cliente dentro de los datos', 'Porque FTP está cifrado', 'Porque usa el puerto 80'], a: 1,
      e: 'RFC 3022 §4.4.' },
    { q: 'Llega una denuncia: “ataque desde 203.0.113.2 el 3/3 a las 14:03”. La dirección es la del PAT de tu empresa. ¿Qué te falta para encontrar al equipo?', o: ['Nada: es el router', 'El puerto de origen y los logs del NAT con hora sincronizada', 'La MAC del atacante', 'El DNS del atacante'], a: 1,
      e: 'Toda la empresa sale con esa dirección: sin puerto y sin registros, no se sabe quién fue.' },
    { q: 'En el lab, ¿por qué el ping desde PC-A al servidor Web falla antes de configurar PAT?', o: ['El pedido no sale de R1', 'El pedido llega, pero la respuesta va a una dirección privada que ISP no sabe rutear', 'El servidor no responde pings', 'Falta DHCP'], a: 1,
      e: 'Las privadas no se rutean fuera de la organización.' },
  ],
  sources: [
    { title: 'RFC 3022, Traditional IP Network Address Translator (Traditional NAT)', ref: '30-rfc/rfc3022.txt', url: 'https://www.rfc-editor.org/rfc/rfc3022',
      points: ['§2.1 y §2.2: Basic NAT y NAPT, con mapeos estáticos por puerto; §3: fases de una sesión.', '§4.1 a §4.4: campos reescritos, sumas de verificación, errores ICMP y FTP; §5.2: direcciones privadas.', '§6.1: privacidad y dificultad para rastrear abusos; §6.2: ARP para las direcciones mapeadas.'] },
    { title: 'J. Kurose y K. Ross, Wireshark Lab: NAT v9 y sus trazas', ref: '40-trafico/kurose-labs/Wireshark_NAT_v9.md', url: 'https://gaia.cs.umass.edu/kurose_ross/wireshark.php',
      points: ['Trazas nat-inside y nat-outside: direcciones, puertos y TTL del paquete 4 leídos con tshark. Se enlazan; no se copian consignas.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['4.3 Configure NAT/PAT on IOS XE routers. Solo nombra el tema.'] },
  ],
};
