// Fase 14, integrador N3: BGP entre sistemas autónomos con netlab + containerlab + FRR (unidades 9 a 11). Sobre el
// lab policy/a-locpref-route-map de bgplab (I. Pepelnjak, MIT): dos routers del cliente (AS 65000, OSPF e iBGP entre
// ellos), dos proveedores (AS 65100 y 65101) y tres AS detrás. Datos de la topología, direcciones y la política
// pedida (preferencia local 200 a lo originado en 65101, 50 a la ruta por defecto y al resto de 65101) del README del
// lab; resumidos. La sintaxis de FRR de la solución, el filtro de tránsito y la captura son propios: sin fuente.
export const integradorN3 = {
  id: 'integrador-n3',
  unidad: 13,
  title: 'Integrador N3: un cliente con dos proveedores',
  keywords: 'integrador n3 bgp ebgp ibgp ospf multihoming dos proveedores politica de ruteo route-map local preference preferencia local as-path access-list prefix-list transito no ser transito ruta por defecto netlab bgplab frr containerlab route refresh soft in captura update convergencia caida enlace',
  tldr: 'Una empresa (AS 65000) con dos routers de borde, cada uno conectado a un proveedor distinto, OSPF e iBGP por dentro. Tenés que lograr tres cosas: que la empresa no sea tránsito entre los proveedores, que el tráfico salga por el enlace principal salvo hacia el AS del segundo proveedor, y que si el principal se cae todo siga andando por el otro. Lo verificás con las tablas de BGP, una captura del intercambio y tirando el enlace.',
  goals: [
    'Leer una tabla BGP de dos proveedores y explicar por qué gana cada ruta.',
    'Escribir una política de entrada con preferencia local y una de salida contra el tránsito.',
    'Capturar y leer el intercambio que dispara un cambio de política.',
    'Probar la redundancia tirando el enlace principal.',
  ],
  body: `
<h2>El problema</h2>
<p>Con dos proveedores, BGP elige solo: por defecto gana el camino de AS más corto, y si empatan, otros desempates (<a href="#/mejor-ruta">mejor ruta</a>). El resultado rara vez es el que quiere la empresa. En el lab, de entrada, el router c2 manda por el enlace “de respaldo” (hacia el AS 65101) la ruta por defecto y el tráfico hacia tres AS distintos. Y hay un problema peor que no se ve en la tabla: la empresa le reanuncia a cada proveedor lo que aprendió del otro, así que podría terminar transportando tráfico entre ellos.</p>

<h2>Cómo encararlo</h2>
<ol>
  <li><strong>Mirar antes de tocar</strong>: vecinos OSPF y BGP arriba, y la tabla BGP de c1 y c2 (<a href="#/sesiones-bgp">sesiones BGP</a>).</li>
  <li><strong>No ser tránsito</strong>: hacia cada proveedor se anuncian solo las redes propias, las que tienen el AS_PATH vacío (<a href="#/politicas">políticas</a>).</li>
  <li><strong>Elegir la salida</strong>: preferencia local de entrada en c2. Más alta para lo originado en el AS 65101, más baja para todo lo demás que viene de ese proveedor, incluida su ruta por defecto. Como la preferencia local viaja por iBGP, c1 también se entera.</li>
  <li><strong>Verificar</strong>: tablas, una captura y una prueba de falla.</li>
</ol>
<p>Una trampa del lab: el proveedor anuncia la ruta por defecto como originada en su AS, con AS_PATH <code>65101</code>. Si la regla “termina en 65101” va primero, la ruta por defecto también recibe preferencia 200 y todo vuelve a salir por c2. El orden de las cláusulas del route-map importa.</p>

<h2>La captura: lo que dispara un cambio de política</h2>
<p>Cambiar un route-map de entrada no cambia la tabla: la política se aplica a las actualizaciones nuevas. Por eso, después de cambiarla, se pide un <code>soft in</code>. El router le manda al vecino un mensaje ROUTE-REFRESH y el vecino le reenvía todo su anuncio en mensajes UPDATE, que esta vez pasan por la política nueva. En la captura del enlace c2–x2 deberías ver un ROUTE-REFRESH de 10.1.0.9 y después los UPDATE de 10.1.0.10, sin que la sesión TCP se corte.</p>
<div class="note verificar sin-fuente"><p>El ROUTE-REFRESH (RFC 2918) no está en la carpeta, y lo que hace FRR con <code>soft in</code> (refresh si el vecino lo soporta; si no, necesita la configuración guardada) es a verificar en tu captura.</p></div>

<h2>Comandos</h2>
<pre>netlab connect c2                         <span class="c">entra a vtysh (FRR)</span>
show ip ospf neighbor
show bgp summary
show bgp ipv4 unicast                     <span class="c">la tabla completa</span>
show bgp ipv4 unicast neighbors 10.1.0.10 routes    <span class="c">lo aceptado de x2</span>
show bgp ipv4 unicast neighbors 10.1.0.2 advertised-routes   <span class="c">lo que c1 le anuncia a x1</span>
clear bgp ipv4 unicast 10.1.0.10 soft in</pre>
<div class="note verificar sin-fuente"><p>Los comandos y la sintaxis de FRR del lab y la solución no tienen fuente en la carpeta (el README del lab muestra salidas de Arista EOS). Comprobalos en el lab.</p></div>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Ser tránsito es un riesgo, no solo un gasto.</strong> Un cliente que reanuncia rutas de un proveedor al otro puede atraer tráfico ajeno (una fuga de rutas, unidad 9) y quedar en medio de un incidente de Internet. El filtro de salida va siempre, aunque el proveedor también filtre.</li>
  <li><strong>Las políticas son configuración crítica.</strong> Un route-map mal ordenado cambia por dónde sale toda la empresa sin que nadie lo note. Es un buen candidato para el control de cumplimiento de la unidad 12: comparar contra la configuración maestra todos los días.</li>
  <li><strong>Detectar una falla rápido.</strong> Con los temporizadores de BGP por defecto, una caída que no apaga la interfaz tarda minutos en detectarse; BFD (unidad 11) la baja a menos de un segundo.</li>
</ul>

<h2>Para leer más</h2>
<ul>
  <li>bgplab: <em>BGP Local Preference in a Complex Routing Policy</em> y <em>Filter Transit Routes</em> (<a href="https://bgplabs.net/" target="_blank" rel="noopener">bgplabs.net</a>).</li>
  <li><a href="#/mejor-ruta">Mejor ruta</a>, <a href="#/politicas">políticas</a> y <a href="#/alta-disponibilidad">alta disponibilidad</a>.</li>
</ul>
`,
  lab: {
    titulo: 'Dos proveedores, una política y una falla',
    herramienta: 'netlab + containerlab + FRR',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Levantás el lab <strong>policy/a-locpref-route-map</strong> de bgplab (licencia MIT; enlace en Fuentes). netlab configura direcciones, OSPF, las sesiones BGP y los anuncios; la política la escribís vos. Lo que tiene que pasar:</p>
<ul>
  <li>AS 65000 no le anuncia a ningún proveedor rutas aprendidas del otro.</li>
  <li>El tráfico hacia redes originadas en el AS 65101 sale por c2–x2; todo lo demás, incluida la ruta por defecto, por c1–x1.</li>
  <li>Si se cae c1–x1, todo sale por c2–x2 sin tocar nada.</li>
</ul>
<p>Necesitás Linux con <code>sudo</code>, Docker, containerlab, netlab (<code>pip3 install networklab</code>) y <code>tcpdump</code>. El lab completo tiene 7 routers; con poca memoria, usá <code>topology.4-router.yml</code>.</p>`,
    topologia: `      AS 65200        AS 65205  AS 65207
          │              │   ╱
   x1 (AS 65100) ──────── x2 (AS 65101)
   192.168.100.0/24       192.168.101.0/24
      │ 10.1.0.0/30          │ 10.1.0.8/30
      │ principal            │ respaldo
   c1 10.0.0.1 ── OSPF/iBGP ── c2 10.0.0.2
          AS 65000: 192.168.42.0/24`,
    pasos: [
      { titulo: 'Levantar y mirar', html: `<pre>git clone https://github.com/bgplab/bgplab
cd bgplab/policy/a-locpref-route-map
netlab up                         <span class="c">o: netlab up topology.4-router.yml</span>
netlab connect c2</pre>
<p>En c1 y c2: vecinos OSPF, sesiones BGP y tabla BGP. ¿Por qué enlace sale c2 hacia cada prefijo y hacia la ruta por defecto? ¿Por qué gana cada una (largo de AS_PATH, eBGP sobre iBGP)?</p>` },
      { titulo: 'Encontrar el tránsito', html: `<p>Mirá qué le anuncia c1 a x1 (<code>advertised-routes</code>). ¿Aparecen redes con AS_PATH que empieza en 65101? En x1, ¿hay un camino hacia 192.168.101.0/24 a través de 65000?</p>` },
      { titulo: 'Cortar el tránsito', html: `<p>En c1 y c2, un route-map de salida hacia su proveedor que deje pasar solo lo que tiene AS_PATH vacío (<code>^$</code>). Pedí un <code>soft out</code> y volvé a mirar lo anunciado.</p>` },
      { titulo: 'La política de c2, con captura', html: `<p>Escribí el route-map de entrada de c2 hacia x2. Antes de aplicarlo, empezá a capturar en el enlace c2–x2 desde el host:</p>
<pre>docker ps --format '{{.Names}}' | grep c2
PID=$(docker inspect -f '{{.State.Pid}}' &lt;nombre-de-c2&gt;)
sudo nsenter -t $PID -n tcpdump -i eth2 -w politica.pcap tcp port 179</pre>
<p>Aplicá el route-map, corré <code>clear bgp ipv4 unicast 10.1.0.10 soft in</code>, cortá la captura y mirala con el filtro <code>bgp</code>. Revisá las tablas de c2 y de c1.</p>` },
      { titulo: 'Tirar el principal', html: `<p>En c1: <code>configure terminal</code>, <code>interface eth1</code>, <code>shutdown</code>. ¿Qué ruta por defecto usa c1 ahora y con qué preferencia? ¿Llegás a 192.168.200.0/24? Volvé a levantar la interfaz y medí cuánto tarda en volver todo. Al final: <code>netlab down</code>.</p>` },
    ],
    verificacion: `<pre>c1 → x1 advertised-routes       <span class="c">solo 192.168.42.0/24</span>
c2: neighbors 10.1.0.10 routes  <span class="c">192.168.101.0/24 con LocPrf 200; el resto, 0.0.0.0/0 incluida, con 50</span>
c1: show bgp ipv4 unicast       <span class="c">0.0.0.0/0 y 192.168.205.0/24 por 10.1.0.2; 192.168.101.0/24 por 10.0.0.2 (200)</span>
politica.pcap                   <span class="c">ROUTE-REFRESH de c2 y UPDATE de x2, sin reabrir la sesión</span>
c1 con eth1 caída               <span class="c">0.0.0.0/0 por 10.0.0.2 con LocPrf 50</span></pre>`,
    solucion: `<p><strong>Paso 1.</strong> Como en la salida del README (que es de Arista, pero la lógica es la misma): c2 prefiere x2 para 0.0.0.0/0, 192.168.101.0/24, 192.168.205.0/24 y 192.168.207.0/24. La ruta por defecto y 192.168.205.0/24 empatan en largo de AS_PATH (por x1 o por x2 hay la misma cantidad de AS) y c2 se queda con la de eBGP sobre la de iBGP; 101 y 207 están a un AS menos por 65101. 192.168.100.0/24 y 192.168.200.0/24 salen por c1, que tiene un AS menos hacia ellos.</p>
<p><strong>Paso 2.</strong> c1 aprende por iBGP lo que c2 usa vía x2 y se lo anuncia a x1 con AS_PATH <code>65000 65101 …</code>. x1 tiene así un camino a la red de x2 a través de la empresa: tránsito.</p>
<p><strong>Paso 3</strong> (en c1, igual en c2 con su vecino 10.1.0.10):</p>
<pre>bgp as-path access-list PROPIAS seq 5 permit ^$
route-map SOLO-PROPIAS permit 10
 match as-path PROPIAS
router bgp 65000
 address-family ipv4 unicast
  neighbor 10.1.0.2 route-map SOLO-PROPIAS out
end
clear bgp ipv4 unicast 10.1.0.2 soft out</pre>
<p>Lo que no coincide con ninguna cláusula de un route-map se descarta: no hace falta un <code>deny</code> explícito. Ahora c1 anuncia solo 192.168.42.0/24.</p>
<p><strong>Paso 4.</strong></p>
<pre>ip prefix-list DEFAULT seq 5 permit 0.0.0.0/0
bgp as-path access-list ORIGEN-65101 seq 5 permit ^65101$
route-map X2-IN permit 10
 match ip address prefix-list DEFAULT
 set local-preference 50
route-map X2-IN permit 20
 match as-path ORIGEN-65101
 set local-preference 200
route-map X2-IN permit 30
 set local-preference 50
router bgp 65000
 address-family ipv4 unicast
  neighbor 10.1.0.10 route-map X2-IN in</pre>
<p>La 10 va primero por la trampa del texto: la ruta por defecto también tiene AS_PATH <code>65101</code>. La 30, sin <code>match</code>, atrapa todo lo demás y le baja la preferencia; sin ella, lo demás se descartaría. Resultado en c2: 192.168.101.0/24 con 200 (sale por x2), todo lo demás de x2 con 50, así que gana lo que llega por iBGP desde c1 con 100. c1 recibe de c2 solo 192.168.101.0/24 (con 200): c2 no reanuncia por iBGP lo que no usa. En la captura: un ROUTE-REFRESH de 10.1.0.9 a 10.1.0.10 y después UPDATE de x2 con sus prefijos, sobre la misma conexión TCP al puerto 179 (no hay SYN nuevo ni OPEN).</p>
<p><strong>Paso 5.</strong> Al caer eth1, c1 pierde la sesión con x1 y sus rutas (la interfaz cae, así que no espera el hold time). Le queda lo que le anuncia c2: ahora c2 sí usa la ruta por defecto de x2 (es la única) y se la pasa a c1 con preferencia 50. Todo sale por c2–x2. Al levantar eth1, la sesión con x1 se rearma en segundos y las rutas con 100 vuelven a ganar. Si el enlace fallara sin que la interfaz caiga (un switch en el medio), BGP tardaría hasta el hold time en notarlo: ahí entra BFD.</p>`,
    jeremy: [],
  },
  quiz: [
    { q: 'Sin políticas, ¿qué hace un cliente con dos proveedores con las rutas de uno?', o: ['Las descarta', 'Se las anuncia al otro, y puede terminar siendo tránsito', 'Las guarda sin usar', 'Las convierte en OSPF'], a: 1,
      e: 'Por eso el filtro de salida con AS_PATH vacío.' },
    { q: '¿Qué AS_PATH tienen las redes propias cuando salen hacia el proveedor, antes de que el router agregue su AS?', o: ['El del proveedor', 'Vacío (^$)', '65000 65000', 'Cualquiera'], a: 1,
      e: 'Lo aprendido de otros ya trae AS en el camino.' },
    { q: '¿Por qué la preferencia local sirve para elegir la salida de toda la empresa?', o: ['Porque viaja a los proveedores', 'Porque se comparte por iBGP con los routers del mismo AS y se compara antes que el largo del AS_PATH', 'Porque la usa OSPF', 'Porque baja el MED'], a: 1,
      e: 'Es un atributo interno del AS.' },
    { q: 'Si la cláusula “AS_PATH termina en 65101” va antes que la de la ruta por defecto, ¿qué pasa?', o: ['Nada', 'La ruta por defecto, con AS_PATH 65101, también recibe 200 y todo sale por c2', 'Se cae la sesión', 'Se descarta la ruta por defecto'], a: 1,
      e: 'El proveedor anuncia la ruta por defecto como propia.' },
    { q: 'Cambiaste un route-map de entrada y la tabla no cambió. ¿Qué falta?', o: ['Reiniciar el router', 'Un soft in, para que el vecino reenvíe sus rutas y pasen por la política nueva', 'Un shutdown del vecino', 'Guardar la configuración'], a: 1,
      e: 'La política se aplica a actualizaciones nuevas.' },
    { q: 'En la captura del soft in, ¿qué no deberías ver?', o: ['UPDATE', 'ROUTE-REFRESH', 'Un nuevo saludo TCP y un OPEN', 'KEEPALIVE'], a: 2,
      e: 'La sesión sigue; solo se pide reenviar las rutas.' },
    { q: 'El enlace principal falla sin que la interfaz caiga. ¿Qué acelera la detección?', o: ['Subir el hold time', 'BFD', 'Más preferencia local', 'Un prepend'], a: 1,
      e: 'BFD detecta en menos de un segundo; BGP solo, al vencer el hold time.' },
  ],
  sources: [
    { title: 'I. Pepelnjak, bgplab: BGP Local Preference in a Complex Routing Policy', ref: '70-labs/bgplab/docs/policy/a-locpref-route-map.md', url: 'https://github.com/bgplab/bgplab',
      points: ['Topología (c1 y c2 en AS 65000 con OSPF e iBGP, x1 en 65100, x2 en 65101, AS 65200, 65205 y 65207 detrás), direcciones, tabla inicial de c2, la política pedida (200 a lo originado en 65101, 50 a la ruta por defecto y al resto) y la advertencia sobre soft in. Licencia MIT; resumido.'] },
    { title: 'I. Pepelnjak, bgplab: Filter Transit Routes', ref: '70-labs/bgplab/policy/2-stop-transit/', url: 'https://github.com/bgplab/bgplab',
      points: ['El ejercicio de filtrar con AS_PATH para no ser tránsito, recomendado como práctica previa. Licencia MIT.'] },
  ],
};
