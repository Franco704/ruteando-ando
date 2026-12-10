// Unidad 6, lección 1. NIST SP 800-41r1 resumido (dominio público); log de firewall de The Ultimate PCAP leído con
// tshark; lab sobre vyos-firewall-basics de containerlab-free-labs (MIT, se clona, no se copia; sudo, sin fuente).
export const firewall = {
  id: 'firewall',
  unidad: 6,
  title: 'Firewalls y política de firewall',
  keywords: 'firewall cortafuegos politica deny by default denegar por defecto filtrado de paquetes stateless stateful tabla de estado establecido related proxy firewall de aplicacion ngfw utm dmz zona trust untrust ingress egress filtrado de salida spoofing reglas orden registro vyos containerlab',
  tldr: 'Un firewall controla qué tráfico pasa entre redes con distinta confianza. Los más simples miran cada paquete solo; los con estado recuerdan las conexiones y dejan volver las respuestas. Lo primero es la política: todo lo que no esté permitido explícitamente, se bloquea.',
  goals: [
    'Distinguir filtrado de paquetes sin estado, inspección con estado y firewalls de aplicación.',
    'Explicar “deny by default” y qué direcciones bloquear siempre en el perímetro.',
    'Ubicar firewalls en una red: perímetro, DMZ y capas internas.',
    'Probar en un firewall real (VyOS) una política con estado y abrir un servicio.',
  ],
  body: `
<h2>El problema</h2>
<p>Una red no es un bloque parejo: la LAN de usuarios, los servidores que dan servicio a Internet, la red de contabilidad e Internet misma tienen distinto nivel de confianza. Entre ellas hace falta un punto que decida qué tráfico pasa y cuál no, según una política escrita. Eso es un firewall: un equipo o un programa que controla el tráfico entre redes (o equipos) con distintas posturas de seguridad (NIST SP 800-41r1, §2).</p>

<h2>Cómo funciona</h2>
<h3>Tipos, de menos a más inteligencia</h3>
<ul>
  <li><strong>Filtro de paquetes (sin estado).</strong> Mira cada paquete por separado: origen, destino, protocolo, puertos, interfaz y sentido. Es lo que hace una ACL de router. No sabe si un paquete es la respuesta a algo que salió: para dejar volver las respuestas hay que abrir puertos enteros. Filtrar lo que entra se llama <em>ingress filtering</em>; lo que sale, <em>egress filtering</em>.</li>
  <li><strong>Inspección con estado (stateful).</strong> Lleva una <strong>tabla de estado</strong> con cada conexión (origen, puerto, destino, puerto, estado). La primera vez se consulta la política; si la conexión se permite, se anota, y los paquetes que siguen, incluidas las respuestas, pasan porque pertenecen a una conexión conocida. Un paquete que dice ser parte de una conexión que no existe se descarta. Con UDP, que no tiene conexión, la tabla recuerda direcciones y puertos con un tiempo de vida.</li>
  <li><strong>Firewall de aplicación.</strong> Además entiende el protocolo de aplicación: puede bloquear comandos raros de HTTP o un nombre de usuario de mil caracteres. Los <strong>proxies</strong> van más lejos: terminan la conexión y abren otra, así el cliente nunca habla directo con el servidor. Los equipos que juntan todo esto con antivirus, filtro web e IPS se venden como UTM o “next generation”.</li>
  <li><strong>Firewall de host.</strong> En cada servidor o PC: protege aunque el atacante ya esté dentro de la red.</li>
</ul>
<p>Un ejemplo de tabla de estado:</p>
<pre>origen              destino            estado
192.168.1.20:51544  203.0.113.80:443   establecida
192.168.1.31:40210  198.51.100.53:53   UDP, vence en 30 s
192.168.1.20:51560  203.0.113.80:443   iniciada (SYN enviado)</pre>
<p>Ojo con una confusión común: NAT no es una función de firewall, es de ruteo (NIST lo aclara en §2.1). Muchos equipos hacen las dos cosas.</p>

<h3>Lo que un firewall no ve</h3>
<p>Un firewall solo puede decidir sobre lo que entiende. Si el tráfico va cifrado (TLS, SSH, IPsec), no ve el contenido: la política tiene que decir qué hacer con el tráfico cifrado que no se puede inspeccionar.</p>

<h3>Dónde se ponen</h3>
<ul>
  <li><strong>En el perímetro</strong>, donde la red se abre a Internet: el punto donde está claro qué es adentro y qué es afuera.</li>
  <li><strong>Con una DMZ</strong>: una tercera zona para los servidores que Internet tiene que alcanzar (web, correo). Si uno cae, el atacante queda en la DMZ y para llegar a la LAN tiene que pasar otra vez por el firewall.</li>
  <li><strong>En capas internas</strong>: entre la LAN de usuarios y las redes sensibles (contabilidad, servidores, gestión). Un atacante adentro no debería ver todo.</li>
</ul>

<h3>La política</h3>
<p>La regla madre es <strong>deny by default</strong>: se bloquea todo lo que la política no permita explícitamente. Es más seguro que permitir todo salvo lo prohibido, porque las aplicaciones y los ataques cambian más rápido que cualquier lista de prohibiciones. Además, NIST recomienda:</p>
<ul>
  <li>Bloquear siempre direcciones inválidas: <code>127.0.0.0/8</code>, <code>0.0.0.0</code>, las link-local <code>169.254.0.0/16</code>.</li>
  <li>En el perímetro, bloquear lo que entra con origen privado (RFC 1918) y lo que sale con un origen que no sea de la organización (egress filtering): así un equipo infectado no puede atacar con direcciones falsificadas.</li>
  <li>Bloquear el ruteo de origen (source routing) y los broadcast dirigidos que vienen de afuera.</li>
  <li>Con ICMP, no cerrar todo: los “destino inalcanzable” (tipo 3) hacen falta para el descubrimiento del MTU del camino. El ping entrante muchas veces se bloquea para no dar pistas de la red interna.</li>
  <li>Dejar pasar ESP y AH (IPsec) solo hacia los equipos que son extremos autorizados de VPN.</li>
</ul>
<p>Las reglas se revisan en orden hasta la primera que coincide (en la mayoría de los equipos): el orden importa, y conviene poner arriba las que más tráfico reciben. Cada regla lleva un comentario con el porqué, y se registra lo que importa: cambios en las reglas, conexiones permitidas hacia adentro, bloqueos.</p>
<div class="note"><p>NIST escribe “ICMP code 3” para los mensajes de destino inalcanzable y “code 8” para el ping: son <strong>tipos</strong> (type 3 y type 8), como se vio en la lección de ICMP.</p></div>

<h2>La captura</h2>
<p>The Ultimate PCAP (Johannes Weber) trae logs de un firewall NetScreen mandados por syslog. Uno de ellos, resumido:</p>
<pre>policy_id=1 service=dns proto=17 src zone=Trust dst zone=Untrust action=Permit
start_time="2019-05-09 14:50:08" duration=59 sent=136 rcvd=0
src=193.24.227.196:41443 → dst=9.9.9.9:53     reason=Close - AGE OUT</pre>
<ul>
  <li>Es un log de <strong>sesión</strong>, escrito cuando la conexión terminó: un firewall con estado.</li>
  <li>La política 1 permite DNS de la zona Trust a Untrust. El equipo mandó 136 bytes y recibió <strong>0</strong>: la consulta nunca tuvo respuesta.</li>
  <li>La sesión se cerró por tiempo (“AGE OUT”) a los 59 segundos: UDP no tiene cierre, así que el firewall espera y la borra.</li>
  <li>Los campos <code>src-xlated</code> y <code>dst-xlated</code> son iguales al original: esta sesión no pasó por NAT.</li>
</ul>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>El log del firewall es la primera fuente.</strong> Sesiones permitidas y bloqueadas, con bytes y duración, responden “¿habló este equipo con esa IP?” y “¿cuánto mandó?”. Muchos bytes enviados y pocos recibidos, hacia afuera, es una señal de que algo está sacando datos.</li>
  <li><strong>Lo que sale también se filtra.</strong> Si los servidores no necesitan salir a Internet, no deberían poder: el malware casi siempre necesita “llamar a casa”.</li>
  <li><strong>Cambios en las reglas.</strong> Una regla nueva que abre algo hacia adentro, sin comentario ni pedido, es una alerta tanto como un ataque.</li>
  <li><strong>Reglas viejas.</strong> Un firewall con cientos de reglas sin comentario termina con agujeros que nadie recuerda haber abierto. Se revisan periódicamente.</li>
</ul>

<h2>Para leer más</h2>
<p>NIST SP 800-41r1 (<em>Guidelines on Firewalls and Firewall Policy</em>) es la fuente de esta lección: §2.1 los tipos de firewall, §2.3 los límites de la inspección, §3 las arquitecturas (DMZ, varias capas), §4 la política (deny by default, direcciones inválidas, IPv6, TCP y UDP, ICMP, IPsec) y §5.2 la configuración de reglas, su orden, comentarios y registros.</p>
`,
  lab: {
    titulo: 'Un firewall con estado en VyOS con containerlab',
    herramienta: 'containerlab',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Usás el lab <code>vyos-firewall-basics</code> de <em>containerlab-free-labs</em> (licencia MIT): un firewall VyOS entre una LAN y una “Internet”, con dos zonas. Comprobás que la política deja salir y no deja entrar, encontrás la regla que permite las respuestas y abrís un servicio hacia adentro.</p>
      <p>Necesitás Linux (no sirve una máquina donde no puedas cargar módulos del kernel), Docker, <a href="https://containerlab.dev/" target="_blank" rel="noopener">containerlab</a> y <code>sudo</code>. El lab no se copia acá: se clona de su repositorio.</p>`,
    topologia: `client1 192.168.100.10 ── eth2 [ fw1: VyOS ] eth1 ── internet 172.16.10.100
          zona lan                                   zona wan`,
    pasos: [
      { titulo: 'Levantar el lab', html: `<pre>git clone https://github.com/ciscoittech/containerlab-free-labs
cd containerlab-free-labs/vyos-firewall-basics
sudo modprobe br_netfilter            <span class="c"># sin esto, VyOS no aplica el firewall y deja pasar todo</span>
sudo containerlab deploy -t topology.clab.yml</pre>
<p>Esperá un minuto a que VyOS arranque.</p>` },
      { titulo: 'De adentro hacia afuera y al revés', html: `<pre>docker exec clab-vyos-firewall-basics-client1 ping -c 3 172.16.10.100
docker exec clab-vyos-firewall-basics-internet ping -c 3 -W 2 192.168.100.10</pre>
<p>Antes de mirar: ¿cuál anda? Si el firewall bloquea lo que entra desde wan, ¿cómo vuelven las respuestas del primer ping?</p>` },
      { titulo: 'Leer la política', html: `<pre>docker exec -it clab-vyos-firewall-basics-fw1 su - vyos
show configuration commands | match firewall</pre>
<p>Buscá el conjunto de reglas que se aplica al tráfico de wan hacia lan: ¿cuál es su acción por defecto? ¿Qué dice la regla 10 y qué la 20? ¿Qué pasa con el tráfico de lan hacia wan?</p>` },
      { titulo: 'Abrir un servicio', html: `<pre><span class="c"># terminal 1: un servicio en el cliente de la LAN</span>
docker exec -it clab-vyos-firewall-basics-client1 nc -l -p 8080

<span class="c"># terminal 2: desde internet</span>
docker exec -it clab-vyos-firewall-basics-internet sh -c 'echo hola | nc -w 2 192.168.100.10 8080'</pre>
<p>Antes de mirar: ¿llega el “hola”? Después agregá una regla en VyOS:</p>
<pre>configure
set firewall ipv4 name WAN-LAN rule 30 action accept
set firewall ipv4 name WAN-LAN rule 30 protocol tcp
set firewall ipv4 name WAN-LAN rule 30 destination address 192.168.100.10
set firewall ipv4 name WAN-LAN rule 30 destination port 8080
set firewall ipv4 name WAN-LAN rule 30 description "servicio de prueba del lab"
commit
exit</pre>
<p>Repetí la prueba. ¿Por qué la regla nueva no necesita otra regla para la respuesta?</p>` },
      { titulo: 'Contadores y limpieza', html: `<pre>show firewall                       <span class="c">dentro de VyOS: reglas con sus contadores</span>
exit
sudo containerlab destroy -t topology.clab.yml --cleanup</pre>` },
    ],
    verificacion: `<pre><span class="c">paso 2: el ping de client1 responde; el de internet, 100 % de pérdida</span>
<span class="c">paso 4: con la regla 30, el "hola" aparece en la terminal 1</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> Anda solo el primero. Las respuestas vuelven porque el firewall tiene estado: el pedido salió por una política que lo permite (lan → wan acepta todo), la conexión quedó en la tabla y la respuesta coincide con una conexión <em>established</em>.</p>
<p><strong>Paso 3.</strong> El conjunto WAN-LAN tiene acción por defecto <code>drop</code> (deny by default). La regla 10 acepta lo que está en estado <em>established</em> o <em>related</em>: las respuestas. La 20 descarta lo <em>invalid</em> (paquetes que no encajan en ninguna conexión). LAN-WAN tiene acción por defecto <code>accept</code>: la salida está abierta, algo que en una red real conviene restringir.</p>
<p><strong>Paso 4.</strong> Sin la regla, el primer paquete (el SYN) de internet hacia la LAN no coincide con ninguna conexión ni regla y cae en el <code>drop</code> por defecto. Con la regla 30 el SYN pasa, la conexión entra en la tabla y todo lo que sigue, en los dos sentidos, pasa por la regla 10. Una regla por servicio y por sentido de inicio: la respuesta la cubre el estado.</p>`,
  },
  quiz: [
    { q: '¿Qué hace un firewall con estado que no hace un filtro de paquetes?', o: ['Mira las direcciones IP', 'Recuerda cada conexión y deja pasar las respuestas que pertenecen a una conexión conocida', 'Cifra el tráfico', 'Traduce direcciones'], a: 1,
      e: 'El filtro sin estado tiene que abrir puertos enteros para las respuestas.' },
    { q: '¿Qué significa “deny by default”?', o: ['Bloquear solo lo que está en una lista negra', 'Bloquear todo lo que la política no permita explícitamente', 'Bloquear todo el tráfico de salida', 'Bloquear ICMP'], a: 1,
      e: 'NIST SP 800-41r1 §4: más seguro que permitir todo lo no prohibido.' },
    { q: 'Llega desde Internet un paquete con origen 10.4.4.4. ¿Qué hace un firewall de perímetro bien configurado?', o: ['Lo deja pasar', 'Lo bloquea: una dirección privada no puede venir de Internet', 'Lo traduce', 'Lo manda a la DMZ'], a: 1,
      e: 'Es una dirección falsificada o un equipo mal configurado.' },
    { q: '¿Para qué sirve filtrar el tráfico que sale (egress filtering)?', o: ['Para nada: lo de adentro es confiable', 'Para que un equipo infectado no ataque afuera con direcciones falsas y no pueda “llamar a casa” libremente', 'Para acelerar la navegación', 'Para que funcione el NAT'], a: 1,
      e: 'NIST recomienda dejar salir solo orígenes de la organización.' },
    { q: '¿Por qué no conviene bloquear todo ICMP?', o: ['Porque ICMP no se puede bloquear', 'Porque los “destino inalcanzable” (tipo 3) hacen falta, por ejemplo, para descubrir el MTU del camino', 'Porque el ping es seguro', 'Porque lo usa DHCP'], a: 1,
      e: 'Bloquearlos rompe conexiones de formas difíciles de diagnosticar.' },
    { q: 'El log de la captura dice <code>sent=136 rcvd=0 reason=Close - AGE OUT</code> para una sesión DNS. ¿Qué pasó?', o: ['El firewall bloqueó la consulta', 'La consulta salió (la política la permitió) pero nunca hubo respuesta, y la sesión se borró por tiempo', 'Se transfirió un archivo', 'El firewall se reinició'], a: 1,
      e: 'action=Permit y cero bytes recibidos.' },
    { q: 'En el lab, abriste el puerto 8080 hacia un equipo de la LAN. ¿Hace falta otra regla para la respuesta?', o: ['Sí, una de lan a wan con puerto de origen 8080', 'No: la conexión queda en la tabla de estado y la regla de established/related deja pasar el resto', 'Sí, en el cliente', 'No, porque es UDP'], a: 1,
      e: 'Una regla por sentido de inicio de la conexión.' },
  ],
  sources: [
    { title: 'NIST SP 800-41 Rev. 1, Guidelines on Firewalls and Firewall Policy', ref: '50-seguridad/nist/nist-sp800-41r1-firewalls.md', url: 'https://csrc.nist.gov/pubs/sp/800/41/r1/final',
      points: ['§2.1: filtrado de paquetes, inspección con estado (tabla de estado), firewalls de aplicación y proxies; NAT como función de ruteo.', '§2.3: límites con tráfico cifrado; §3: perímetro, DMZ y capas.', '§4: deny by default, direcciones inválidas, egress filtering, ICMP, IPsec; §5.2.2 y §5.2.3: orden de reglas, comentarios y registros.', 'Dominio público: resumido con palabras propias.'] },
    { title: 'containerlab-free-labs, vyos-firewall-basics', ref: '70-labs/containerlab-free-labs/vyos-firewall-basics/', url: 'https://github.com/ciscoittech/containerlab-free-labs',
      points: ['Topología, configuración de VyOS con zonas y requisito de br_netfilter. Licencia MIT: se clona, no se copia. Los pasos del lab son propios.'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Paquete 11831: log de sesión de un firewall NetScreen por syslog, leído con tshark.'] },
  ],
};
